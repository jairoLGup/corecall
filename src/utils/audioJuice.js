// ─────────────────────────────────────────────────────────────
// audioJuice · Sonidos táctiles 100% sintetizados con Web Audio API
// (cero MP3 externos). Todos respetan el estado Mute.
// ─────────────────────────────────────────────────────────────

let ctx = null;
let muted = false;

export function setMuted(v) { muted = !!v; }
export function isMuted() { return muted; }

export function getCtx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Llamar dentro de un gesto del usuario (click) para desbloquear audio en iOS. */
export function unlockAudio() {
  const c = getCtx();
  if (!c) return;
  const buf = c.createBuffer(1, 1, 22050);
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(c.destination);
  src.start(0);
}

function tone({ freq, start = 0, dur = 0.15, type = 'sine', gain = 0.12, attack = 0.008, endFreq }) {
  const c = getCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Tono suave de llamada (dos "rings" estilo teléfono moderno). Resuelve al terminar. */
export async function playRing(times = 2) {
  for (let i = 0; i < times; i++) {
    tone({ freq: 440, dur: 0.9, gain: 0.05 });
    tone({ freq: 480, dur: 0.9, gain: 0.05 });
    await wait(1350);
  }
}

/** Chime de conexión al descolgar. */
export function playConnect() {
  tone({ freq: 660, dur: 0.18, gain: 0.08 });
  tone({ freq: 990, start: 0.1, dur: 0.28, gain: 0.07 });
}

/** Bip discreto: "te toca hablar". */
export function playYourTurn() {
  tone({ freq: 880, dur: 0.09, gain: 0.06, type: 'sine' });
}

/** Ding cristalino: frase de la mochila desplegada. */
export function playDing() {
  tone({ freq: 1568, dur: 0.9, gain: 0.08, type: 'sine' });
  tone({ freq: 2349, start: 0.04, dur: 0.8, gain: 0.05, type: 'sine' });
  tone({ freq: 3136, start: 0.08, dur: 0.6, gain: 0.025, type: 'triangle' });
}

/** Acorde de victoria al colgar. */
export function playVictory() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone({ freq: f, start: i * 0.09, dur: 1.1 - i * 0.1, gain: 0.06, type: 'triangle' })
  );
}

/** Tono de colgar. */
export function playHangup() {
  tone({ freq: 480, dur: 0.18, gain: 0.07, endFreq: 320 });
}

/** Feedback táctil suave en UI. */
export function playTap() {
  tone({ freq: 1200, dur: 0.035, gain: 0.03 });
}

export function playError() {
  tone({ freq: 220, dur: 0.2, gain: 0.06, type: 'square' });
}
