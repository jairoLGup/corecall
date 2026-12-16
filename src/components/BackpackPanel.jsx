import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Backpack, Plus, X, Wand2, ClipboardPaste } from 'lucide-react';
import { SUGGESTED_PHRASES } from '../data/seedScenarios.js';
import { Card } from './ui.jsx';

export const MAX_BACKPACK = 5;

export default function BackpackPanel({ backpack, level, onChange, deployed = [], className = '' }) {
  const [input, setInput] = useState('');

  const addMany = (raw) => {
    const items = raw.split(/[\n,;]+/).map((s) => s.trim().replace(/^["“”']+|["“”']+$/g, '')).filter(Boolean);
    const next = [...backpack];
    for (const it of items) {
      if (next.length >= MAX_BACKPACK) break;
      if (!next.some((p) => p.toLowerCase() === it.toLowerCase())) next.push(it);
    }
    onChange(next);
    setInput('');
  };

  const pasteFromClipboard = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) addMany(t); } catch { /* permiso denegado */ }
  };

  const suggested = SUGGESTED_PHRASES[level] || [];

  return (
    <Card className={`p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-[15px] font-bold">
            <Backpack className="h-4 w-4 text-[#14FFEC]" /> Mochila de Frases
            <span className="rounded-full bg-[#14FFEC]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#14FFEC]">Misión extra</span>
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Trae 1-5 chunks de tus otras apps. Si los dices en la llamada, oirás un <span className="text-zinc-300">ding</span> cristalino: <span className="font-semibold text-emerald-400">+30 XP</span> cada una.
          </p>
        </div>
        <span className="shrink-0 text-xs font-bold text-zinc-500 tnum">{backpack.length}/{MAX_BACKPACK}</span>
      </div>

      <div className="mt-4 flex min-h-[36px] flex-wrap gap-2">
        <AnimatePresence initial={false}>
          {backpack.map((p) => {
            const done = deployed.includes(p);
            return (
              <motion.span
                key={p}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={`group inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${done ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-white/10 bg-white/5 text-zinc-200'}`}
              >
                “{p}”
                <button onClick={() => onChange(backpack.filter((x) => x !== p))} className="text-zinc-500 hover:text-rose-400" aria-label={`Quitar ${p}`}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.span>
            );
          })}
        </AnimatePresence>
        {!backpack.length && <span className="text-sm text-zinc-600">Mochila vacía — opcional, pero vale oro.</span>}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (input.trim()) addMany(input); }}
        className="mt-4 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={backpack.length >= MAX_BACKPACK}
          placeholder={backpack.length >= MAX_BACKPACK ? 'Mochila llena' : 'ej. figure out, the thing is…'}
          className="h-11 min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 text-sm outline-none placeholder:text-zinc-600 focus:border-[#14FFEC]/50"
        />
        <button type="submit" disabled={!input.trim() || backpack.length >= MAX_BACKPACK} className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-zinc-100 hover:bg-white/15 disabled:opacity-30" aria-label="Agregar">
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" onClick={pasteFromClipboard} disabled={backpack.length >= MAX_BACKPACK} className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-zinc-100 hover:bg-white/15 disabled:opacity-30" aria-label="Pegar desde portapapeles" title="Pegar (separa con comas o saltos de línea)">
          <ClipboardPaste className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => addMany(suggested.join('\n'))}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-semibold text-violet-300 hover:bg-[#8B5CF6]/25"
        >
          <Wand2 className="h-3.5 w-3.5" /> 3 sugeridas {level}
        </button>
        {suggested.map((s) => <span key={s} className="text-[11px] text-zinc-500">· {s}</span>)}
        {backpack.length > 0 && <button onClick={() => onChange([])} className="ml-auto text-[11px] text-zinc-500 hover:text-rose-400">Vaciar</button>}
      </div>
    </Card>
  );
}
