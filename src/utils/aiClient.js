// ─────────────────────────────────────────────────────────────
// aiClient · Motor conversacional dual
//  1) IA real: Google Gemini (REST) u OpenAI (Chat Completions), con la
//     API Key del usuario guardada solo en localStorage.
//  2) Simulador local: guion reactivo por escenario (sin API Key).
// ─────────────────────────────────────────────────────────────
import { apiKeys } from './storage.js';
import { analyzeLocally, localNativeVersion } from './conversationAnalyzer.js';

const RULES = (level) => `
VOICE CALL RULES (critical, never break them):
- This is a live PHONE CALL. Stay 100% in character. Never say you are an AI, a tutor or a language model.
- Reply with 1 to 3 short, natural spoken sentences. No lists, no markdown, no emojis, no stage directions, no asterisks.
- Adapt vocabulary, idioms and sentence length to CEFR level ${level}${level === 'A2' ? ' (simple words, short sentences, speak clearly)' : level === 'C1' ? ' (native speed, idioms, nuance)' : ''}.
- Do NOT correct the caller's grammar or pronunciation during the call. React like a real person would.
- Keep the conversation going: end most turns with an open question that pushes the caller to speak more (why, how, tell me more...).
- If the caller seems confused, rephrase more simply while staying in character.
- If the caller says goodbye, close the call naturally in one sentence.`;

export function buildSystemPrompt(scenario) {
  return `${scenario.system_prompt}

Character: ${scenario.rol_ia.nombre} — ${scenario.rol_ia.rol}. Personality: ${scenario.rol_ia.personalidad}.
Situation (context for you): ${scenario.situacion_brief}
The caller is a Spanish speaker practising English. Their hidden mission goals: ${scenario.objetivos_mision.map((o, i) => `${i + 1}) ${o.texto}`).join('; ')}. Give them natural opportunities to achieve them, but never list or reveal the goals.
${RULES(scenario.nivel)}`;
}

function getKey(settings) {
  return apiKeys.get(settings.provider);
}

export function isAIMode(settings) {
  return (settings.provider === 'gemini' || settings.provider === 'openai') && !!getKey(settings);
}

async function withTimeout(promise, ms = 20000) {
  let t;
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(new Error('Tiempo de espera agotado')), ms); });
  try { return await Promise.race([promise, timeout]); } finally { clearTimeout(t); }
}

// ───────── Gemini ─────────
async function geminiGenerate({ key, model, system, contents, json = false, maxTokens = 220 }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig = { temperature: json ? 0.3 : 0.9, maxOutputTokens: maxTokens };
  if (/2\.5-flash/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  if (json) generationConfig.responseMimeType = 'application/json';
  const res = await withTimeout(fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig }),
  }), json ? 45000 : 20000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) throw new Error('Gemini devolvió una respuesta vacía');
  return text.trim();
}

function toGeminiContents(messages) {
  const contents = [{ role: 'user', parts: [{ text: '(The phone call connects. Answer the phone in character.)' }] }];
  messages.forEach((m) => contents.push({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] }));
  return contents;
}

// ───────── OpenAI ─────────
async function openaiChat({ key, model, messages, json = false, maxTokens = 220 }) {
  const res = await withTimeout(fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages,
      temperature: json ? 0.3 : 0.9,
      max_tokens: maxTokens,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  }), json ? 45000 : 20000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `OpenAI HTTP ${res.status}`);
  const text = data?.choices?.[0]?.message?.content || '';
  if (!text) throw new Error('OpenAI devolvió una respuesta vacía');
  return text.trim();
}

function toOpenAIMessages(system, messages) {
  return [
    { role: 'system', content: system },
    { role: 'user', content: '(The phone call connects. Answer the phone in character.)' },
    ...messages.map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text })),
  ];
}

/** Respuesta conversacional de la IA real. messages = [{role:'ai'|'user', text}] */
export async function aiReply({ settings, scenario, messages }) {
  const key = getKey(settings);
  const system = buildSystemPrompt(scenario);
  if (settings.provider === 'gemini') {
    return geminiGenerate({ key, model: settings.geminiModel, system, contents: toGeminiContents(messages) });
  }
  return openaiChat({ key, model: settings.openaiModel, messages: toOpenAIMessages(system, messages) });
}

export async function testConnection(settings, key) {
  const k = key ?? getKey(settings);
  if (!k) throw new Error('Pega primero tu API Key');
  const t0 = performance.now();
  let text;
  if (settings.provider === 'gemini') {
    text = await geminiGenerate({ key: k, model: settings.geminiModel, system: 'Reply with exactly: Connection OK', contents: [{ role: 'user', parts: [{ text: 'Ping' }] }], maxTokens: 20 });
  } else if (settings.provider === 'openai') {
    text = await openaiChat({ key: k, model: settings.openaiModel, messages: [{ role: 'system', content: 'Reply with exactly: Connection OK' }, { role: 'user', content: 'Ping' }], maxTokens: 10 });
  } else {
    throw new Error('Elige Gemini u OpenAI');
  }
  return { text, ms: Math.round(performance.now() - t0) };
}

// ───────── Análisis final con IA (JSON estricto) ─────────
const ANALYSIS_SCHEMA = `{
  "objectives": [{"index": 0, "achieved": true, "evidence": "short quote from the caller"}],
  "turns": [{"index": 0, "original": "exact caller sentence", "native": "how a native speaker would naturally say it", "type": "good|improve|error", "notes": ["short explanation in Spanish"]}],
  "errors": [{"type": "grammar|vocabulary|spanglish|filler|calque", "original": "...", "fix": "...", "why": "explanation in Spanish"}],
  "new_phrases": [{"phrase": "useful chunk in English", "meaning_es": "significado en español", "example": "example sentence in context"}],
  "summary_es": "2 sentences of encouraging, specific feedback in Spanish"
}`;

export async function aiAnalyze({ settings, scenario, turns }) {
  const key = getKey(settings);
  const transcript = turns.map((t) => `${t.role === 'ai' ? scenario.rol_ia.nombre.toUpperCase() : 'CALLER'}: ${t.text}`).join('\n');
  const userTurns = turns.filter((t) => t.role === 'user' && t.text);
  const prompt = `You are an expert English speaking coach for Spanish speakers (CEFR ${scenario.nivel}).
Analyze this phone-call role-play. Situation: ${scenario.situacion_brief}
Mission goals (index: goal):
${scenario.objetivos_mision.map((o, i) => `${i}: ${o.texto}`).join('\n')}

Transcript (speech-to-text, ignore missing punctuation):
${transcript}

Return ONLY valid JSON with this exact shape:
${ANALYSIS_SCHEMA}
Rules:
- "objectives": one entry per goal, judged on the caller's lines only.
- "turns": exactly ${userTurns.length} entries, one per CALLER line, in order (index 0..${userTurns.length - 1}). "native" must keep the caller's meaning and sound natural for a native speaker on the phone. "type": good = natural already, improve = understandable but unnatural, error = grammar mistake, Spanish word or calque.
- "errors": up to 6 most important patterns.
- "new_phrases": exactly 3 chunks the caller could have used in THIS situation.
- All explanations in Spanish, all English examples in English.`;

  let raw;
  if (settings.provider === 'gemini') {
    raw = await geminiGenerate({ key, model: settings.geminiModel, system: 'You output strict JSON only.', contents: [{ role: 'user', parts: [{ text: prompt }] }], json: true, maxTokens: 4000 });
  } else {
    raw = await openaiChat({ key, model: settings.openaiModel, messages: [{ role: 'system', content: 'You output strict JSON only.' }, { role: 'user', content: prompt }], json: true, maxTokens: 3000 });
  }
  const parsed = safeJSON(raw);
  if (!parsed) throw new Error('El análisis no devolvió JSON válido');

  const objectives = scenario.objetivos_mision.map((o, i) => {
    const f = (parsed.objectives || []).find((x) => Number(x.index) === i);
    return { index: i, texto: o.texto, achieved: !!f?.achieved, evidence: f?.evidence || '' };
  });
  const turnReviews = userTurns.map((t, i) => {
    const f = (parsed.turns || []).find((x) => Number(x.index) === i) || (parsed.turns || [])[i];
    return {
      index: i,
      original: t.text,
      native: f?.native || localNativeVersion(t.text),
      type: ['good', 'improve', 'error'].includes(f?.type) ? f.type : 'improve',
      notes: Array.isArray(f?.notes) ? f.notes : [],
    };
  });
  return {
    source: settings.provider,
    objectives,
    turnReviews,
    errors: Array.isArray(parsed.errors) ? parsed.errors : [],
    newPhrases: Array.isArray(parsed.new_phrases) ? parsed.new_phrases.slice(0, 3) : [],
    summary: parsed.summary_es || '',
  };
}

function safeJSON(raw) {
  try { return JSON.parse(raw); } catch { /* sigue */ }
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* noop */ } }
  return null;
}

/** Análisis final: IA si hay key, si falla → local. */
export async function analyzeCall({ settings, scenario, turns }) {
  if (isAIMode(settings) && turns.some((t) => t.role === 'user' && t.text)) {
    try { return await aiAnalyze({ settings, scenario, turns }); } catch (e) {
      const local = analyzeLocally({ scenario, turns });
      return { ...local, warning: `No se pudo usar la IA (${e.message}). Se usó el analizador local.` };
    }
  }
  return analyzeLocally({ scenario, turns });
}

// ─────────────────────────────────────────────────────────────
// Simulador Inteligente Local
// ─────────────────────────────────────────────────────────────
const CONFUSED = ['sorry', 'repeat', 'pardon', 'what do you mean', "didn't understand", "don't understand", 'again', 'slower', 'what?'];
const BYE = ['bye', 'goodbye', 'have to go', 'gotta go', 'see you', 'talk later', 'hang up'];
const GENERIC_FOLLOWUPS = [
  "Interesting. Tell me more about that.",
  "Really? Why do you say that?",
  "Okay, and how do you feel about it?",
  "Got it. What else should I know?",
  "Fair enough. What would you do next?",
];

export class LocalSimulator {
  constructor(scenario) {
    this.s = scenario;
    this.step = 0;
    this.extra = 0;
    this.lastReply = scenario.opening_line;
    this.ended = false;
  }

  reply(userText) {
    const n = ` ${userText.toLowerCase().replace(/[^a-z0-9'\s?]/g, ' ').replace(/\s+/g, ' ')} `;
    const has = (k) => n.includes(` ${k}`) || n.includes(`${k} `);

    if (BYE.some(has) && this.step >= 2) { this.ended = true; return this._out(this.s.closing); }
    if (CONFUSED.some(has) && n.trim().split(' ').length <= 8) {
      return this._out(`No worries, let me say it again. ${simplify(this.lastReply)}`, false);
    }
    const script = this.s.localScript || [];
    if (this.step < script.length) {
      const st = script[this.step];
      const hit = st.branches.find((b) => b.keys.some(has));
      // Si la respuesta es demasiado corta y no hubo coincidencia, pedimos más sin avanzar (máx 1 vez por paso)
      if (!hit && n.trim().split(' ').length < 3 && !this._nudged) {
        this._nudged = true;
        return this._out(pick(["Sorry, could you say a bit more?", "Hmm, can you give me a few more details?", "Go on, I'm listening."]), false);
      }
      this._nudged = false;
      this.step++;
      return this._out(hit ? hit.reply : st.fallback);
    }
    // Guion agotado
    this.extra++;
    if (this.extra >= 2) { this.ended = true; return this._out(this.s.closing); }
    return this._out(GENERIC_FOLLOWUPS[(this.extra + this.step) % GENERIC_FOLLOWUPS.length]);
  }

  _out(text, store = true) {
    if (store) this.lastReply = text;
    return text;
  }
}

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function simplify(t) { return t.replace(/,? (huh|mate|man|dude)\b/gi, ''); }

/** Pista para el botón Espiar: primer objetivo aún no detectado. */
export function hintFor(scenario, achievedIdx = []) {
  const o = scenario.objetivos_mision.find((_, i) => !achievedIdx.includes(i)) || scenario.objetivos_mision[scenario.objetivos_mision.length - 1];
  return o ? { objetivo: o.texto, pista: o.pista } : null;
}

export { localNativeVersion };
