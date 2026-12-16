// ─────────────────────────────────────────────────────────────
// voiceEngine · Manejo robusto anti-eco de SpeechRecognition + speechSynthesis
//
// Reglas de oro:
//  1. SIEMPRE se detiene el reconocimiento ANTES de speechSynthesis.speak().
//  2. El micrófono solo se reactiva en utterance.onend + 350 ms de buffer.
//  3. Silencio configurable (paciencia) → envía el turno automáticamente.
//  4. destroy() limpia recognition, speechSynthesis.cancel() y todos los timers.
// ─────────────────────────────────────────────────────────────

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

const PREFERRED = {
  'en-US': ['Samantha', 'Google US English', 'Ava', 'Allison', 'Microsoft Aria', 'Microsoft Jenny', 'Alex'],
  'en-GB': ['Daniel', 'Google UK English Female', 'Google UK English Male', 'Serena', 'Kate', 'Microsoft Sonia', 'Arthur'],
  'en-AU': ['Karen', 'Lee', 'Catherine', 'Microsoft Natasha', 'Google Australian English'],
};

export function pickVoice(lang = 'en-US') {
  const voices = voicesCache.length ? voicesCache : (isSynthesisSupported() ? window.speechSynthesis.getVoices() : []);
  const norm = (l) => (l || '').replace('_', '-').toLowerCase();
  const exact = voices.filter((v) => norm(v.lang) === lang.toLowerCase());
  for (const name of PREFERRED[lang] || []) {
    const hit = exact.find((v) => v.name.includes(name));
    if (hit) return hit;
  }
  const enhanced = exact.find((v) => /enhanced|premium|natural|neural/i.test(v.name));
  return enhanced || exact[0] || voices.find((v) => norm(v.lang).startsWith('en')) || null;
}

/**
 * VoiceEngine
 * callbacks: onListenStart, onInterim(text), onEnergy(), onFinal({text, durationMs}),
 *            onSpeakStart, onSpeakEnd({durationMs}), onError(code)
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
    this.destroyed = false;
    this.restartCount = 0;
  }

  // ───────── TTS ─────────
  /** Habla un texto. Detiene SIEMPRE el micrófono antes. Resuelve en onend + buffer anti-eco. */
  speak(text, { lang = 'en-US', rate = 1 } = {}) {
    this.stopListening(true);
    const clean = cleanForSpeech(text);
    return new Promise((resolve) => {
      if (this.destroyed || !clean || !isSynthesisSupported()) {
        // Sin TTS: simulamos duración de lectura
        const ms = Math.min(6000, 400 + clean.split(' ').length * 280);
        this.cb.onSpeakStart?.();
        this.echoTimer = setTimeout(() => { this.cb.onSpeakEnd?.({ durationMs: ms }); resolve(); }, ms);
        return;
      }
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      const voice = pickVoice(lang);
      if (voice) u.voice = voice;
      u.lang = lang;
      u.rate = rate;
      u.pitch = 1;
      this.utterance = u; // referencia viva (bug de GC en Chrome)
      let started = 0;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(this.speakSafetyTimer);
        const durationMs = started ? Date.now() - started : 0;
        this.utterance = null;
        // Buffer anti-eco: esperamos 350 ms antes de devolver el control.
        this.echoTimer = setTimeout(() => {
          this.cb.onSpeakEnd?.({ durationMs });
          resolve();
        }, ECHO_BUFFER_MS);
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
    });
  }

  stopSpeaking() {
    clearTimeout(this.speakSafetyTimer);
    clearTimeout(this.echoTimer);
    if (isSynthesisSupported()) window.speechSynthesis.cancel();
    this.utterance = null;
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
    if (isSynthesisSupported() && window.speechSynthesis.speaking) this.stopSpeaking();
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
