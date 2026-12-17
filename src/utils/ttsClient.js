// ─────────────────────────────────────────────────────────────
// ttsClient · Voz natural con IA (OpenAI o Gemini)
// Usa la misma API Key del usuario (solo en localStorage).
// Devuelve un AudioBuffer listo para reproducir con Web Audio.
// Si algo falla, voiceEngine vuelve a la voz del sistema.
// ─────────────────────────────────────────────────────────────
import { apiKeys } from './storage.js';
import { getCtx } from './audioJuice.js';

export const CLOUD_VOICES = {
  openai: {
    female: ['coral', 'nova', 'shimmer', 'sage'],
    male: ['ash', 'onyx', 'echo', 'verse'],
  },
  gemini: {
    female: ['Kore', 'Aoede', 'Leda', 'Zephyr'],
    male: ['Puck', 'Charon', 'Fenrir', 'Orus'],
  },
};

const FEMALE_NAMES = new Set(['mia', 'karen', 'priya', 'rachel', 'sam', 'emma', 'olivia', 'sophie', 'lucy']);

/** Género aproximado del personaje para elegir una voz coherente. */
export function genderFor(name = '') {
  const first = name.toLowerCase().replace(/^(mr|mrs|ms|miss|dr|professor|prof)\.?\s+/, '').split(/\s+/)[0];
  return FEMALE_NAMES.has(first) ? 'female' : 'male';
}

/** Configuración de voz IA para un personaje, o null si se usa la del sistema. */
export function resolveCloudTts(settings, characterName = '') {
  const provider = settings.ttsProvider;
  if (provider !== 'openai' && provider !== 'gemini') return null;
  const key = apiKeys.get(provider);
  if (!key) return null;
  const chosen = provider === 'openai' ? settings.ttsVoiceOpenai : settings.ttsVoiceGemini;
  const voice = !chosen || chosen === 'auto' ? CLOUD_VOICES[provider][genderFor(characterName)][0] : chosen;
  const model = provider === 'openai' ? settings.openaiTtsModel : settings.geminiTtsModel;
  return { provider, key, model, voice };
}

/** Opciones completas para voiceEngine.speak(). */
export function voiceOptions(settings, characterName = '', rateMul = 1) {
  return {
    lang: settings.accent,
    rate: settings.rate * rateMul,
    voiceName: settings.systemVoice || '',
    cloud: resolveCloudTts(settings, characterName),
  };
}

const ACCENT = { 'en-US': 'American', 'en-GB': 'British', 'en-AU': 'Australian' };

function styleFor(lang, rate) {
  const pace = rate < 0.9 ? 'slowly and clearly' : rate > 1.1 ? 'at a brisk, natural native pace' : 'at a relaxed, natural pace';
  return `Speak like a real person on a casual phone call, with a natural ${ACCENT[lang] || 'American'} English accent, ${pace}. Sound warm and human, never robotic.`;
}

// Caché pequeña: repetir una frase o reescucharla no vuelve a gastar API
const cache = new Map();
const MAX_CACHE = 24;

async function withTimeout(promise, ms) {
  let t;
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(new Error('La voz IA tardó demasiado')), ms); });
  try { return await Promise.race([promise, timeout]); } finally { clearTimeout(t); }
}

export async function synthesize(cfg, text, { lang = 'en-US', rate = 1 } = {}) {
  const ctx = getCtx();
  if (!ctx) throw new Error('Web Audio no disponible');
  const cacheKey = `${cfg.provider}|${cfg.model}|${cfg.voice}|${lang}|${rate.toFixed(2)}|${text}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const buffer = cfg.provider === 'openai'
    ? await withTimeout(openaiSpeech(ctx, cfg, text, lang, rate), 15000)
    : await withTimeout(geminiSpeech(ctx, cfg, text, lang, rate), 15000);

  cache.set(cacheKey, buffer);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  return buffer;
}

// ───────── OpenAI · /v1/audio/speech ─────────
async function openaiSpeech(ctx, cfg, text, lang, rate) {
  const steerable = /gpt-4o/i.test(cfg.model); // gpt-4o-mini-tts acepta "instructions"
  const body = { model: cfg.model, voice: cfg.voice, input: text, response_format: 'mp3' };
  if (steerable) body.instructions = styleFor(lang, rate);
  else body.speed = Math.min(4, Math.max(0.25, rate));
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `OpenAI TTS HTTP ${res.status}`);
  }
  const data = await res.arrayBuffer();
  return decode(ctx, data);
}

// ───────── Gemini · generateContent con salida AUDIO (PCM 16-bit) ─────────
async function geminiSpeech(ctx, cfg, text, lang, rate) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${styleFor(lang, rate)} Say exactly this: ${text}` }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.voice } } },
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Gemini TTS HTTP ${res.status}`);
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error('Gemini no devolvió audio');
  const mime = part.inlineData.mimeType || '';
  const sampleRate = Number((mime.match(/rate=(\d+)/) || [])[1]) || 24000;
  return pcm16ToBuffer(ctx, base64ToBytes(part.inlineData.data), sampleRate);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function pcm16ToBuffer(ctx, bytes, sampleRate) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = Math.floor(bytes.byteLength / 2);
  const buf = ctx.createBuffer(1, n, sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
  return buf;
}

function decode(ctx, arrayBuffer) {
  // Forma con callbacks: compatible con Safari antiguo y moderno
  return new Promise((resolve, reject) => {
    const p = ctx.decodeAudioData(arrayBuffer, resolve, () => reject(new Error('No se pudo decodificar el audio')));
    if (p && typeof p.then === 'function') p.catch(() => {});
  });
}
