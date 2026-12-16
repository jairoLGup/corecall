// ─────────────────────────────────────────────────────────────
// gamification · Rangos, niveles, rachas, XP e hitos de minutos
// ─────────────────────────────────────────────────────────────
import { dayKey } from './storage.js';

export const RANKS = [
  { name: 'Silent Caller', min: 0 },
  { name: 'Icebreaker', min: 250 },
  { name: 'Street Speaker', min: 700 },
  { name: 'Smooth Talker', min: 1500 },
  { name: 'Real-Time B2', min: 3000 },
  { name: 'Native Caller', min: 6000 },
];

export const XP_PER_LEVEL = 150;
export const MINUTE_MILESTONES = [15, 30, 60, 120, 300, 600, 1000];

export const XP_RULES = {
  completeCall: 50, // llamada de ≥4 turnos
  backpackPhrase: 30,
  eyesFree: 40,
  objective: 20,
};

export function rankFor(xp) {
  let idx = 0;
  RANKS.forEach((r, i) => { if (xp >= r.min) idx = i; });
  const current = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  return { current, next, index: idx };
}

export function levelFor(xp) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const into = xp % XP_PER_LEVEL;
  return { level, into, needed: XP_PER_LEVEL, pct: into / XP_PER_LEVEL };
}

export function computeStreak(activeDays = []) {
  const set = new Set(activeDays);
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (set.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

export function computeXP({ metrics, objectives }) {
  const items = [];
  if (metrics.userTurns >= 4) items.push({ label: 'Llamada completada (≥4 turnos)', xp: XP_RULES.completeCall });
  metrics.deployed.forEach((p) => items.push({ label: `Mochila desplegada: “${p}”`, xp: XP_RULES.backpackPhrase }));
  if (metrics.spies === 0 && metrics.userTurns >= 2) items.push({ label: 'Bonus Ojos Libres (0 espiadas)', xp: XP_RULES.eyesFree });
  objectives.filter((o) => o.achieved).forEach((o) => items.push({ label: `Objetivo: ${o.texto}`, xp: XP_RULES.objective }));
  return { total: items.reduce((s, i) => s + i.xp, 0), items };
}

export function crossedMilestones(prevSec, nextSec, already = []) {
  return MINUTE_MILESTONES.filter((m) => prevSec < m * 60 && nextSec >= m * 60 && !already.includes(m));
}

export function nextMilestone(totalSec) {
  return MINUTE_MILESTONES.find((m) => totalSec < m * 60) || null;
}
