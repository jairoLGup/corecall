// ─────────────────────────────────────────────────────────────
// voiceEngine · Manejo robusto anti-eco de SpeechRecognition + speechSynthesis
//
// Reglas de oro:
//  1. SIEMPRE se detiene el reconocimiento ANTES de speechSynthesis.speak().
//  2. El micrófono solo se reactiva en utterance.onend + 350 ms de buffer.
//  3. Silencio configurable (paciencia) → envía el turno automáticamente.
//  4. destroy() limpia recognition, speechSynthesis.cancel() y todos los timers.
// ─────────────────────────────────────────────────────────────

import { synthesize } from './ttsClient.js';
import { getCtx } from './audioJuice.js';

export const ECHO_BUFFER_MS = 350;

export function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export const isRecognitionSupported = () => !!getRecognitionCtor();
export const isSynthesisSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Limpia markdown, asteriscos, acotaciones y emojis antes de hablar. */
export function cleanForSpeech(text = '') {
  return String(text)
    .replace(/\*[^*\n]{1,60}\*/g, ' ') // *smiles*
    .replace(/\[[^\]]{1,60}\]/g, ' ') // [laughs]
    .replace(/\((?:laughs|sighs|smiles|pause|chuckles)[^)]*\)/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_#`>~|]/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\u200d\ufe0f]/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

let voicesCache = [];
export function loadVoices() {
  if (!isSynthesisSupported()) return Promise.resolve([]);
  const v = window.speechSynthesis.getVoices();
  if (v.length) { voicesCache = v; return Promise.resolve(v); }
  return new Promise((resolve) => {
    const done = () => { voicesCache = window.speechSynthesis.getVoices(); resolve(voicesCache); };
    window.speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
    setTimeout(done, 1200);
  });
}

// Voces preferidas por acento (las más naturales de iOS/macOS, Chrome y Windows)
const PREFERRED = {
  'en-US': ['Ava', 'Zoe', 'Evan', 'Nathan', 'Allison', 'Susan', 'Tom', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Guy', 'Samantha'],
  'en-GB': ['Serena', 'Daniel', 'Kate', 'Oliver', 'Arthur', 'Martha', 'Stephanie', 'Google UK English Female', 'Google UK English Male', 'Microsoft Sonia', 'Microsoft Ryan'],
  'en-AU': ['Karen', 'Lee', 'Matilda', 'Catherine', 'Google Australian English', 'Microsoft Natasha', 'Microsoft William'],
};
// Voces de broma o muy robóticas de Apple (Eloquence / novedad): nunca por defecto
const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|fred|junior|ralph|kathy|princess|deranged|hysterical|pipe organ)\b/i;

const normLang = (l) => (l || '').replace('_', '-').toLowerCase();

/** Puntuación de calidad de una voz: más alto = más natural. */
export function voiceScore(v, lang = 'en-US') {
  if (!v) return -999;
  let s = 0;
  const l = normLang(v.lang);
  if (l === lang.toLowerCase()) s += 50;
  else if (l.startsWith('en')) s += 10;
  else return -999;
  if (/premium/i.test(v.name)) s += 45;
  else if (/enhanced|neural|natural|siri/i.test(v.name)) s += 35;
  else if (/google/i.test(v.name)) s += 25;
  else if (/microsoft .*online/i.test(v.name)) s += 30;
  const pref = (PREFERRED[lang] || []).findIndex((n) => v.name.includes(n));
  if (pref >= 0) s += 15 - pref;
  if (NOVELTY.test(v.name)) s -= 200;
  return s;
}

function allVoices() {
  return voicesCache.length ? voicesCache : (isSynthesisSupported() ? window.speechSynthesis.getVoices() : []);
}

/** Voces en inglés ordenadas de mejor a peor (para el selector de Ajustes). */
export function listVoices(lang = 'en-US') {
  return allVoices()
    .filter((v) => normLang(v.lang).startsWith('en') && !NOVELTY.test(v.name))
    .map((v) => ({ voice: v, score: voiceScore(v, lang) }))
    .sort((a, b) => b.score - a.score)
    .map(({ voice, score }) => ({ name: voice.name, lang: voice.lang, quality: score >= 85 ? 'premium' : score >= 70 ? 'buena' : 'básica' }));
}

export function pickVoice(lang = 'en-US', preferredName = '') {
  const voices = allVoices();
  if (preferredName) {
    const hit = voices.find((v) => v.name === preferredName);
    if (hit) return hit;
  }
  let best = null;
  let bestScore = -Infinity;
  for (const v of voices) {
    const sc = voiceScore(v, lang);
    if (sc > bestScore) { best = v; bestScore = sc; }
  }
  return bestScore > -999 ? best : null;
}

/**
 * VoiceEngine
 * callbacks: onListenStart, onInterim(text), onEnergy(), onFinal({text, durationMs}),
 *            onSpeakStart, onSpeakEnd({durationMs}), onError(code), onCloudError(err)
 */
export class VoiceEngine {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.rec = null;
    this.wantListening = false;
    this.finalizing = false;
    this.committed = '';
    this.sessionText = '';
    this.firstResultAt = 0;
    this.lastResultAt = 0;
    this.silenceMs = 2500;
    this.silenceTimer = null;
    this.restartTimer = null;
    this.finalizeTimer = null;
    this.speakSafetyTimer = null;
    this.echoTimer = null;
    this.utterance = null;
    this.source = null;
    this.speakId = 0;
    this.pendingResolve = null;
    this.destroyed = false;
    this.restartCount = 0;
  }

  // ───────── TTS ─────────
  /**
   * Habla un texto. Detiene SIEMPRE el micrófono antes.
   * Resuelve con { durationMs } en onend + buffer anti-eco de 350 ms.
   * opts: { lang, rate, voiceName, cloud } — `cloud` = config de voz IA (ver ttsClient.js)
   */
  speak(text, opts = {}) {
    this.stopListening(true);
    this.stopSpeaking();
    const clean = cleanForSpeech(text);
    const id = ++this.speakId;
    return new Promise((resolve) => {
      this.pendingResolve = resolve;
      const done = (durationMs) => {
        if (id !== this.speakId) return; // reemplazado o cancelado
        clearTimeout(this.speakSafetyTimer);
        // Buffer anti-eco: esperamos 350 ms antes de devolver el control.
        this.echoTimer = setTimeout(() => {
          if (id !== this.speakId) return;
          this.pendingResolve = null;
          this.cb.onSpeakEnd?.({ durationMs });
          resolve({ durationMs });
        }, ECHO_BUFFER_MS);
      };
      if (this.destroyed || !clean) { done(0); return; }
      if (opts.cloud) this._speakCloud(id, clean, opts, done);
      else this._speakSystem(id, clean, opts, done);
    });
  }

  async _speakCloud(id, clean, opts, done) {
    try {
      const buffer = await synthesize(opts.cloud, clean, { lang: opts.lang, rate: opts.rate ?? 1 });
      if (id !== this.speakId || this.destroyed) return;
      const ctx = getCtx();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      this.source = src;
      const started = Date.now();
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (this.source === src) this.source = null;
        done(Date.now() - started);
      };
      src.onended = finish;
      this.speakSafetyTimer = setTimeout(() => { try { src.stop(); } catch { /* noop */ } finish(); }, buffer.duration * 1000 + 3000);
      this.cb.onSpeakStart?.();
      src.start();
    } catch (err) {
      if (id !== this.speakId || this.destroyed) return;
      this.cb.onCloudError?.(err);
      this._speakSystem(id, clean, opts, done); // respaldo: voz del sistema
    }
  }

  _speakSystem(id, clean, { lang = 'en-US', rate = 1, voiceName = '' }, done) {
    if (!isSynthesisSupported()) {
      // Sin TTS: simulamos duración de lectura
      const ms = Math.min(6000, 400 + clean.split(' ').length * 280);
      this.cb.onSpeakStart?.();
      this.speakSafetyTimer = setTimeout(() => done(ms), ms);
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    const voice = pickVoice(lang, voiceName);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || lang;
    u.rate = rate;
    u.pitch = 1;
    this.utterance = u; // referencia viva (bug de GC en Chrome)
    let started = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      this.utterance = null;
      done(started ? Date.now() - started : 0);
    };
    u.onstart = () => { started = Date.now(); this.cb.onSpeakStart?.(); };
    u.onend = finish;
    u.onerror = finish;
    // Red de seguridad: algunos navegadores (iOS/Chrome) no disparan onend.
    const words = clean.split(/\s+/).length;
    const estMs = (words / (2.6 * rate)) * 1000 + 4000;
    this.speakSafetyTimer = setTimeout(() => { synth.cancel(); finish(); }, estMs);
    synth.speak(u);
    // iOS a veces queda en pausa
    if (synth.paused) synth.resume();
  }

  /** Corta la voz actual (sistema o IA). La promesa pendiente se resuelve al instante. */
  stopSpeaking() {
    this.speakId++;
    clearTimeout(this.speakSafetyTimer);
    clearTimeout(this.echoTimer);
    if (this.source) { try { this.source.stop(); } catch { /* noop */ } this.source = null; }
    if (isSynthesisSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel();
    this.utterance = null;
    const r = this.pendingResolve;
    this.pendingResolve = null;
    if (r) r({ durationMs: 0, cancelled: true });
  }

  // ───────── STT ─────────
  /**
   * Empieza a escuchar.
   * @param {object} opts { lang, silenceMs (Infinity = push-to-talk manual) }
   */
  listen({ lang = 'en-US', silenceMs = 2500 } = {}) {
    if (this.destroyed) return false;
    const Ctor = getRecognitionCtor();
    if (!Ctor) { this.cb.onError?.('unsupported'); return false; }
    // Nunca escuchar mientras la IA habla
    if (this.source || (isSynthesisSupported() && window.speechSynthesis.speaking)) this.stopSpeaking();
    this.stopListening(true);

    this.wantListening = true;
    this.finalizing = false;
    this.committed = '';
    this.sessionText = '';
    this.firstResultAt = 0;
    this.lastResultAt = 0;
    this.silenceMs = silenceMs;
    this.lang = lang;
    this.restartCount = 0;
    this._startRec();
    this.cb.onListenStart?.();
    return true;
  }

  _startRec() {
    const Ctor = getRecognitionCtor();
    const rec = new Ctor();
    rec.lang = this.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let finals = '';
      let interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finals += r[0].transcript + ' ';
        else interim += r[0].transcript + ' ';
      }
      this.sessionText = (finals + interim).trim();
      const now = Date.now();
      if (!this.firstResultAt) this.firstResultAt = now;
      this.lastResultAt = now;
      this.cb.onInterim?.(this.currentText());
      this.cb.onEnergy?.();
      this._armSilence();
    };

    rec.onerror = (e) => {
      const code = e.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        this.wantListening = false;
        this.cb.onError?.('not-allowed');
      } else if (code === 'audio-capture') {
        this.wantListening = false;
        this.cb.onError?.('no-mic');
      }
      // 'no-speech', 'aborted', 'network' → onend decide si reinicia
    };

    rec.onend = () => {
      if (this.rec !== rec) return;
      // Conservamos lo dicho en esta sesión
      if (this.sessionText) {
        this.committed = (this.committed + ' ' + this.sessionText).trim();
        this.sessionText = '';
      }
      this.rec = null;
      if (this.finalizing) { this._deliver(); return; }
      if (this.wantListening && !this.destroyed) {
        // Chrome corta tras silencios largos / iOS tras unos segundos: reiniciamos.
        this.restartCount++;
        const delay = this.restartCount > 20 ? 1500 : 120;
        this.restartTimer = setTimeout(() => { if (this.wantListening && !this.destroyed) this._safeStart(); }, delay);
      }
    };

    this.rec = rec;
    this._safeStartRec(rec);
  }

  _safeStart() { try { this._startRec(); } catch { /* noop */ } }
  _safeStartRec(rec) {
    try { rec.start(); } catch (err) { if (err?.name !== 'InvalidStateError') this.cb.onError?.('start-failed'); }
  }

  currentText() { return (this.committed + ' ' + this.sessionText).replace(/\s+/g, ' ').trim(); }

  _armSilence() {
    clearTimeout(this.silenceTimer);
    if (!Number.isFinite(this.silenceMs)) return; // push-to-talk
    this.silenceTimer = setTimeout(() => this.finalize(), this.silenceMs);
  }

  /** Termina el turno del usuario y entrega el texto (silencio o botón). */
  finalize() {
    if (!this.wantListening || this.finalizing) return;
    clearTimeout(this.silenceTimer);
    clearTimeout(this.restartTimer);
    this.finalizing = true;
    this.wantListening = false;
    if (this.rec) {
      try { this.rec.stop(); } catch { /* noop */ }
      // Si onend tarda, entregamos igual
      this.finalizeTimer = setTimeout(() => this._deliver(), 1200);
    } else {
      this._deliver();
    }
  }

  _deliver() {
    if (!this.finalizing) return;
    clearTimeout(this.finalizeTimer);
    this.finalizing = false;
    if (this.sessionText) { this.committed = (this.committed + ' ' + this.sessionText).trim(); this.sessionText = ''; }
    const text = this.committed.trim();
    const durationMs = this.firstResultAt ? Math.max(600, this.lastResultAt - this.firstResultAt + 600) : 0;
    this.committed = '';
    this.firstResultAt = 0;
    this.lastResultAt = 0;
    if (this.rec) { try { this.rec.abort(); } catch { /* noop */ } this.rec = null; }
    this.cb.onFinal?.({ text, durationMs });
  }

  /** Detiene la escucha sin entregar texto. */
  stopListening(silent = true) {
    this.wantListening = false;
    this.finalizing = false;
    clearTimeout(this.silenceTimer);
    clearTimeout(this.restartTimer);
    clearTimeout(this.finalizeTimer);
    const rec = this.rec;
    this.rec = null;
    if (rec) { try { rec.abort(); } catch { /* noop */ } }
    if (!silent) this.cb.onFinal?.({ text: '', durationMs: 0 });
  }

  get listening() { return this.wantListening; }

  destroy() {
    this.destroyed = true;
    this.stopListening(true);
    this.stopSpeaking();
    clearTimeout(this.echoTimer);
    this.cb = {};
  }
}

/** Pide permiso de micrófono explícitamente (útil para detectar bloqueo temprano). */
export async function requestMicPermission() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) return 'unknown';
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch (e) {
    return e?.name === 'NotAllowedError' ? 'denied' : 'unavailable';
  }
}
