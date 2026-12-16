// ─────────────────────────────────────────────────────────────
// conversationAnalyzer · Analizador local (sin IA)
// Mide WPM, muletillas, Spanglish/calcos, frases de la mochila,
// objetivos de misión (por claves) y genera una "versión nativa" heurística.
// ─────────────────────────────────────────────────────────────

export const FILLERS = ['um', 'uh', 'uhm', 'umm', 'erm', 'er', 'hmm', 'ah', 'eh', 'like', 'you know', 'i mean', 'basically', 'literally', 'kind of', 'sort of'];

// Palabras españolas que se cuelan (Spanglish)
const SPANISH_WORDS = ['pero', 'entonces', 'bueno', 'o sea', 'osea', 'pues', 'porque', 'que', 'como', 'también', 'tambien', 'verdad', 'digamos', 'nada', 'este', 'ehh', 'vale', 'claro', 'mira', 'oye', 'cómo', 'qué', 'sí', 'cosa', 'nosotros', 'tengo', 'quiero', 'gracias', 'perdón', 'perdon', 'disculpa'];

// Calcos y errores típicos de hispanohablantes: [regex, reemplazo, explicación]
export const CALQUES = [
  [/\bi have (\d+) years( old)?\b/gi, "I'm $1 years old", 'La edad se dice con "to be", no con "have".'],
  [/\bi am agree\b/gi, 'I agree', '"Agree" ya es verbo: no necesita "am".'],
  [/\bi'?m agree\b/gi, 'I agree', '"Agree" ya es verbo: no necesita "am".'],
  [/\bmake (a|some|the) questions?\b/gi, 'ask $1 question', 'Las preguntas se "ask", no se "make".'],
  [/\bexplain me\b/gi, 'explain to me', '"Explain" necesita "to" antes de la persona.'],
  [/\bsay me\b/gi, 'tell me', 'Con persona se usa "tell me", no "say me".'],
  [/\bdepends of\b/gi, 'depends on', 'Es "depend on", no "of".'],
  [/\bin the night\b/gi, 'at night', 'Se dice "at night".'],
  [/\bpeople is\b/gi, 'people are', '"People" es plural.'],
  [/\bthe people are\b/gi, 'people are', 'En general se omite "the" (people are...).'],
  [/\bthe life is\b/gi, 'life is', 'Conceptos generales van sin "the".'],
  [/\bsince (\d+|two|three|four|five|six|a few) (years|months|days|weeks)\b/gi, 'for $1 $2', 'Para duración se usa "for", no "since".'],
  [/\bmake a party\b/gi, 'throw a party', 'Las fiestas se "throw" o "have".'],
  [/\bi have (hungry|cold|hot|thirsty|sleepy)\b/gi, "I'm $1", 'Sensaciones se expresan con "to be".'],
  [/\bi have (fear|sleep)\b/gi, "I'm $1", 'Calco del español: usa "I\'m scared" / "I\'m sleepy".'],
  [/\b(he|she|it) don'?t\b/gi, "$1 doesn't", 'Tercera persona: "doesn\'t".'],
  [/\b(he|she|it) have\b/gi, '$1 has', 'Tercera persona: "has".'],
  [/\bdidn'?t (went|did|saw|came|made|had|said|got)\b/gi, (m, v) => `didn't ${{ went: 'go', did: 'do', saw: 'see', came: 'come', made: 'make', had: 'have', said: 'say', got: 'get' }[v.toLowerCase()]}`, 'Después de "didn\'t" va el verbo en forma base.'],
  [/\binformations\b/gi, 'information', '"Information" es incontable.'],
  [/\badvices\b/gi, 'advice', '"Advice" es incontable.'],
  [/\bmore (better|easier|faster|bigger)\b/gi, '$1', 'No se duplica el comparativo.'],
  [/\bfor to\b/gi, 'to', 'Calco de "para": basta con "to".'],
  [/\bassist to\b/gi, 'attend', '"Asistir a" = "attend" (falso amigo).'],
  [/\bactually i am\b/gi, 'currently I am', '"Actualmente" = "currently" ("actually" = en realidad).'],
  [/\bthe last (week|month|year)\b/gi, 'last $1', 'Sin "the" para tiempo pasado: "last week".'],
  [/\bis very funny\b/gi, 'is a lot of fun', 'Si es "divertido" (plan), mejor "fun".'],
  [/\bi want that you\b/gi, 'I want you to', 'Estructura: "want + persona + to".'],
  [/\bwin money\b/gi, 'earn money', '"Ganar dinero" trabajando = "earn".'],
  [/\bin internet\b/gi, 'on the internet', 'Se dice "on the internet".'],
  [/\bdiscuss about\b/gi, 'discuss', '"Discuss" no lleva "about".'],
];

const WORD_RE = /[a-zA-ZáéíóúñÁÉÍÓÚÑ']+/g;

export function words(text = '') {
  return (text.match(WORD_RE) || []);
}

export function normalize(text = '') {
  return ' ' + text.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-záéíóúñ0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

const NON_FILLER_LIKE_BEFORE = new Set(['i', 'you', 'we', 'they', 'would', "i'd", "you'd", "we'd", "they'd", 'do', "don't", 'dont', 'look', 'looks', 'feel', 'feels', 'sounds', 'sound', 'seems', 'just', 'really', 'also', 'not', "didn't", "doesn't", 'he', 'she', 'it', 'things', 'something', 'anything', 'nothing', 'more', 'much', 'stuff', 'liked']);

/** Devuelve segmentos marcados para resaltar: [{t, kind: 'filler'|'spanglish'|null}] */
export function tokenizeMarked(text = '') {
  const tokens = text.split(/(\s+)/);
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i];
    const w = raw.toLowerCase().replace(/[^a-záéíóúñ']/g, '');
    let kind = null;
    if (w) {
      if (['um', 'uh', 'uhm', 'umm', 'erm', 'er', 'hmm', 'ah', 'eh', 'basically', 'literally'].includes(w)) kind = 'filler';
      else if (w === 'like') {
        const prev = (tokens[i - 2] || '').toLowerCase().replace(/[^a-z']/g, '');
        if (!NON_FILLER_LIKE_BEFORE.has(prev)) kind = 'filler';
      } else if (SPANISH_WORDS.includes(w) || /[áéíóúñ]/.test(w)) kind = 'spanglish';
    }
    out.push({ t: raw, kind });
  }
  return out;
}

export function countFillers(text = '') {
  const n = normalize(text);
  let count = 0;
  const found = {};
  for (const f of ['you know', 'i mean', 'kind of', 'sort of']) {
    const m = n.split(` ${f} `).length - 1;
    if (m) { count += m; found[f] = m; }
  }
  for (const seg of tokenizeMarked(text)) {
    if (seg.kind === 'filler') {
      const w = seg.t.toLowerCase().replace(/[^a-z]/g, '');
      found[w] = (found[w] || 0) + 1;
      count++;
    }
  }
  return { count, found };
}

export function detectSpanglish(text = '') {
  const items = [];
  for (const seg of tokenizeMarked(text)) {
    if (seg.kind === 'spanglish') items.push({ type: 'spanglish', original: seg.t.trim(), fix: 'Mantén el inglés: usa "well", "so", "I mean" o una pausa breve.' });
  }
  for (const [re, rep, why] of CALQUES) {
    re.lastIndex = 0;
    const m = text.match(re);
    if (m) {
      m.forEach((orig) => {
        re.lastIndex = 0;
        items.push({ type: 'calque', original: orig, fix: orig.replace(re, rep), why });
      });
    }
  }
  return items;
}

// ───────── Mochila de frases ─────────
const PARTICLES = new Set(['out', 'up', 'off', 'on', 'down', 'over', 'back', 'in', 'through', 'around', 'away']);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stemPattern(word) {
  const w = word.toLowerCase();
  if (w.length <= 3 || w.includes("'")) return esc(w);
  if (w.endsWith('e')) return `${esc(w.slice(0, -1))}(?:e|es|ed|ing)`;
  if (w.endsWith('y')) return `${esc(w.slice(0, -1))}(?:y|ies|ied|ying)`;
  return `${esc(w)}(?:s|es|ed|ing)?`;
}

/** Construye un regex tolerante: figure out → figured it out, figuring out… */
export function phraseRegex(phrase) {
  const ws = phrase.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9'\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!ws.length) return null;
  let pat = stemPattern(ws[0]);
  for (let i = 1; i < ws.length; i++) {
    const sep = ws.length === 2 && PARTICLES.has(ws[i]) ? '\\s+(?:[a-z\']+\\s+){0,2}?' : '\\s+';
    pat += sep + esc(ws[i]);
  }
  return new RegExp(`(?:^|\\s)${pat}(?=\\s|$)`, 'i');
}

export function detectBackpack(text, phrases = []) {
  const n = normalize(text).trim();
  return phrases.filter((p) => {
    const re = phraseRegex(p);
    return re ? re.test(n) : false;
  });
}

// ───────── Objetivos de misión (local) ─────────
export function detectObjectives(scenario, userTexts = []) {
  const all = normalize(userTexts.join(' '));
  return (scenario?.objetivos_mision || []).map((o, index) => {
    const hit = (o.claves || []).find((k) => all.includes(` ${k.toLowerCase()}`) || all.includes(`${k.toLowerCase()} `));
    return { index, texto: o.texto, achieved: !!hit, evidence: hit ? `Detectado: "${hit}"` : '' };
  });
}

// ───────── Versión nativa heurística ─────────
export function localNativeVersion(text = '') {
  let out = ' ' + text + ' ';
  for (const [re, rep] of CALQUES) { re.lastIndex = 0; out = out.replace(re, rep); }
  out = out
    .replace(/\b(um+|uh+|uhm|erm|er|hmm+|ah|eh+)\b[,.]?/gi, '')
    .replace(/\b(you know|i mean|basically|literally)\b,?/gi, '')
    .replace(/\b(pero|entonces|bueno|o sea|osea|pues|este|digamos)\b/gi, (m) => ({ pero: 'but', entonces: 'so', bueno: 'well', 'o sea': 'I mean', osea: 'I mean', pues: 'well', este: '', digamos: "let's say" }[m.toLowerCase()] ?? ''))
    .replace(/\b(\w+) \1\b/gi, '$1')
    .replace(/\bi\b/g, 'I')
    .replace(/\s+/g, ' ')
    .trim();
  if (!out) return '';
  out = out.charAt(0).toUpperCase() + out.slice(1);
  if (!/[.!?]$/.test(out)) out += /^(what|how|why|when|where|who|could|can|would|do|does|is|are|will)\b/i.test(out) ? '?' : '.';
  return out;
}

// ───────── Métricas de la llamada ─────────
export function computeMetrics({ turns, startedAt, endedAt, spies, deployed, backpack }) {
  const userTurns = turns.filter((t) => t.role === 'user' && t.text);
  const aiTurns = turns.filter((t) => t.role === 'ai');
  const userWords = userTurns.reduce((s, t) => s + words(t.text).length, 0);
  const userSpeakMs = userTurns.reduce((s, t) => s + (t.durationMs || words(t.text).length * 500), 0);
  const aiSpeakMs = aiTurns.reduce((s, t) => s + (t.durationMs || words(t.text).length * 380), 0);
  const wpm = userSpeakMs > 0 ? Math.round(userWords / (userSpeakMs / 60000)) : 0;
  const talkRatio = userSpeakMs + aiSpeakMs > 0 ? userSpeakMs / (userSpeakMs + aiSpeakMs) : 0;
  const fillers = userTurns.reduce((s, t) => s + countFillers(t.text).count, 0);
  const spanglish = userTurns.reduce((s, t) => s + detectSpanglish(t.text).length, 0);
  return {
    durationSec: Math.max(1, Math.round((endedAt - startedAt) / 1000)),
    userTurns: userTurns.length,
    userWords,
    userSpeakSec: Math.round(userSpeakMs / 1000),
    aiSpeakSec: Math.round(aiSpeakMs / 1000),
    wpm: Math.min(wpm, 260),
    talkRatio,
    fillers,
    spanglish,
    spies,
    deployed,
    backpackTotal: backpack.length,
  };
}

/** Análisis local completo (fallback sin API). */
export function analyzeLocally({ scenario, turns }) {
  const userTurns = turns.filter((t) => t.role === 'user' && t.text);
  const objectives = detectObjectives(scenario, userTurns.map((t) => t.text));
  const turnReviews = userTurns.map((t, i) => {
    const issues = detectSpanglish(t.text);
    const f = countFillers(t.text);
    const native = localNativeVersion(t.text);
    const type = issues.length ? 'error' : f.count > 1 || words(t.text).length < 4 ? 'improve' : 'good';
    const notes = [];
    if (f.count) notes.push(`Muletillas: ${Object.keys(f.found).join(', ')}`);
    issues.filter((x) => x.type === 'calque').forEach((x) => notes.push(`${x.original} → ${x.fix}. ${x.why}`));
    if (issues.some((x) => x.type === 'spanglish')) notes.push('Se coló español: entrena "well…", "so…" como pausas en inglés.');
    if (words(t.text).length < 4) notes.push('Respuesta muy corta: añade un "because…" o un detalle extra.');
    return { index: i, original: t.text, native, type, notes };
  });
  const errors = userTurns.flatMap((t) => detectSpanglish(t.text)).slice(0, 8);
  return { source: 'local', objectives, turnReviews, errors, newPhrases: [], summary: '' };
}

/** Score 0-100 para "Superar Score". */
export function computeScore(metrics, objectives) {
  const objPct = objectives.length ? objectives.filter((o) => o.achieved).length / objectives.length : 0;
  const bp = metrics.backpackTotal ? metrics.deployed.length / metrics.backpackTotal : 0;
  const talk = Math.min(1, metrics.talkRatio / 0.55);
  const fluency = metrics.userWords ? Math.max(0, 1 - (metrics.fillers + metrics.spanglish * 2) / Math.max(10, metrics.userWords / 4)) : 0;
  const eyes = metrics.spies === 0 && metrics.userTurns > 0 ? 1 : Math.max(0, 1 - metrics.spies * 0.35);
  const engagement = Math.min(1, metrics.userTurns / 5);
  return Math.round(objPct * 35 + bp * 15 + talk * 15 + fluency * 15 + eyes * 10 + engagement * 10);
}
