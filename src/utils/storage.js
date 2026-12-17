// ─────────────────────────────────────────────────────────────
// storage · Persistencia local (preparada para Supabase)
//
// Toda la app lee/escribe a través de `storage.load()` / `storage.save()`.
// Para migrar a Supabase, implementa un adapter con la misma interfaz
// (ver `supabaseAdapterTemplate` abajo) y cámbialo en `activeAdapter`.
// La API Key NUNCA forma parte del estado sincronizable: vive aparte,
// sólo en localStorage del dispositivo.
// ─────────────────────────────────────────────────────────────

const STATE_KEY = 'corecall:state:v1';
const KEY_PREFIX = 'corecall:apikey:';

export const DEFAULT_SETTINGS = {
  provider: 'local', // 'local' | 'gemini' | 'openai'
  geminiModel: 'gemini-2.5-flash',
  openaiModel: 'gpt-4o-mini',
  accent: 'en-US',
  rate: 1,
  silenceMs: 2500,
  mode: 'handsfree', // 'handsfree' | 'ptt'
  muted: false,
  level: 'B1',
  // Voz del interlocutor
  ttsProvider: 'system', // 'system' | 'openai' | 'gemini'
  ttsVoiceOpenai: 'auto',
  ttsVoiceGemini: 'auto',
  openaiTtsModel: 'gpt-4o-mini-tts',
  geminiTtsModel: 'gemini-2.5-flash-preview-tts',
  systemVoice: '', // '' = automática (mejor voz disponible)
};

export const dayKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const daysAgo = (n, h = 19, m = 0) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return d; };

export function emptyState() {
  return {
    version: 1,
    profile: { xp: 0, activeDays: [], totalSpeakSec: 0, milestones: [] },
    history: [],
    vault: [],
    backpack: [],
    customScenarios: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

/** Estado demo: 2 llamadas pasadas, racha de 3 días, 14 min hablados, 310 XP. */
export function seedState() {
  const s = emptyState();
  const c1 = daysAgo(2, 20, 10);
  const c2 = daysAgo(1, 8, 45);
  s.profile = {
    xp: 310,
    activeDays: [dayKey(daysAgo(3)), dayKey(c1), dayKey(c2)],
    totalSpeakSec: 14 * 60,
    milestones: [],
  };
  s.backpack = ['the thing is', 'figure out', 'as soon as possible'];
  s.history = [
    {
      id: 'seed-1', scenarioId: 'coffee-wrong-order', titulo: 'Café equivocado en Nueva York', nivel: 'A2', personaje: 'Mia',
      date: c1.toISOString(), provider: 'local', xp: 140, score: 68,
      metrics: { durationSec: 412, userTurns: 6, userWords: 318, userSpeakSec: 380, aiSpeakSec: 190, wpm: 92, talkRatio: 0.58, fillers: 7, spanglish: 2, spies: 1, deployed: ['by the way'], backpackTotal: 3 },
      objectives: [
        { index: 0, texto: 'Explica que tu pedido vino equivocado', achieved: true, evidence: 'Detectado: "wrong"' },
        { index: 1, texto: 'Pide el cambio educadamente', achieved: true, evidence: 'Detectado: "could you"' },
        { index: 2, texto: 'Pregunta cuánto tardará', achieved: false, evidence: '' },
      ],
      turnReviews: [
        { index: 0, original: 'Um hi, I think is wrong my coffee, I order with oat milk', native: 'Hi, I think there’s a mistake with my coffee. I ordered it with oat milk.', type: 'improve', notes: ['Falta el sujeto "there\'s" y el pasado "ordered".'] },
        { index: 1, original: 'Yes pero could you make me other one please', native: 'Yes, but could you make me another one, please?', type: 'error', notes: ['Se coló "pero".', '"Another one", no "other one".'] },
      ],
      errors: [{ type: 'spanglish', original: 'pero', fix: 'but' }],
      newPhrases: [],
      transcript: [],
    },
    {
      id: 'seed-2', scenarioId: 'weekend-plans', titulo: 'Planear el finde con tu roomie', nivel: 'B1', personaje: 'Sam',
      date: c2.toISOString(), provider: 'local', xp: 170, score: 77,
      metrics: { durationSec: 495, userTurns: 7, userWords: 452, userSpeakSec: 460, aiSpeakSec: 210, wpm: 104, talkRatio: 0.69, fillers: 5, spanglish: 0, spies: 0, deployed: ['the thing is'], backpackTotal: 3 },
      objectives: [
        { index: 0, texto: 'Propón un plan concreto', achieved: true, evidence: 'Detectado: "how about"' },
        { index: 1, texto: 'Negocia cuando Sam ponga peros', achieved: true, evidence: 'Detectado: "but"' },
        { index: 2, texto: 'Acuerda la hora y el punto de encuentro', achieved: false, evidence: '' },
      ],
      turnReviews: [
        { index: 0, original: 'How about we go to the beach, the thing is we always stay in home', native: 'How about going to the beach? The thing is, we always stay at home.', type: 'improve', notes: ['"Stay at home", no "in home".'] },
      ],
      errors: [],
      newPhrases: [],
      transcript: [],
    },
  ];
  s.vault = [
    { id: 'v-seed-1', original: 'I think is wrong my coffee', native: 'I think there’s a mistake with my coffee.', context: 'Café equivocado en Nueva York', date: c1.toISOString() },
  ];
  return s;
}

// ───────── Adapters ─────────
const localAdapter = {
  load() {
    try { const raw = localStorage.getItem(STATE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
  },
  save(state) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* cuota llena */ }
  },
  clear() { try { localStorage.removeItem(STATE_KEY); } catch { /* noop */ } },
};

/*
// Plantilla para Supabase (tabla `corecall_state` con columnas user_id, state jsonb, updated_at):
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export const supabaseAdapterTemplate = {
  async load(userId) { const { data } = await supabase.from('corecall_state').select('state').eq('user_id', userId).single(); return data?.state ?? null; },
  async save(state, userId) { await supabase.from('corecall_state').upsert({ user_id: userId, state, updated_at: new Date().toISOString() }); },
  async clear(userId) { await supabase.from('corecall_state').delete().eq('user_id', userId); },
};
*/

const activeAdapter = localAdapter;

function migrate(state) {
  const base = emptyState();
  return {
    ...base,
    ...state,
    profile: { ...base.profile, ...(state.profile || {}) },
    settings: { ...DEFAULT_SETTINGS, ...(state.settings || {}) },
  };
}

export const storage = {
  load() {
    const s = activeAdapter.load();
    if (!s) { const seeded = seedState(); activeAdapter.save(seeded); return seeded; }
    return migrate(s);
  },
  save(state) { activeAdapter.save(state); },
  resetToZero() { const s = emptyState(); activeAdapter.save(s); return s; },
  resetToDemo() { const s = seedState(); activeAdapter.save(s); return s; },
  importBackup(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    const state = data?.state ?? data;
    if (!state || !state.profile || !Array.isArray(state.history)) throw new Error('Archivo de respaldo no válido');
    const merged = migrate(state);
    activeAdapter.save(merged);
    return merged;
  },
};

// ───────── API Keys (sólo este dispositivo) ─────────
export const apiKeys = {
  get(provider) { try { return localStorage.getItem(KEY_PREFIX + provider) || ''; } catch { return ''; } },
  set(provider, key) { try { key ? localStorage.setItem(KEY_PREFIX + provider, key.trim()) : localStorage.removeItem(KEY_PREFIX + provider); } catch { /* noop */ } },
};

// ───────── Exportaciones ─────────
export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Formato compatible para importar en CoreFluency / CoreLoop. */
export function vaultExportPayload(vault) {
  return {
    app: 'CoreCall',
    format: 'core-phrases',
    version: 1,
    exportedAt: new Date().toISOString(),
    targets: ['CoreFluency', 'CoreLoop'],
    items: vault.map((v) => ({
      id: v.id,
      front: v.original,
      back: v.native,
      phrase: v.native,
      original: v.original,
      context: v.context,
      tags: ['corecall', 'speaking', ...(v.tags || [])],
      createdAt: v.date,
    })),
  };
}

export function fullBackupPayload(state) {
  return { app: 'CoreCall', format: 'full-backup', version: 1, exportedAt: new Date().toISOString(), state };
}
