import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Plus, Trash2 } from 'lucide-react';
import { LEVELS, buildCustomScenario } from '../data/seedScenarios.js';
import { Button, Segmented } from './ui.jsx';

const ATTITUDES = ['Amigable', 'Directo/Rápido', 'Escéptico/Retador'];

export default function CustomScenarioModal({ onClose, onCreate, defaultLevel = 'B1' }) {
  const [situacion, setSituacion] = useState('');
  const [nivel, setNivel] = useState(defaultLevel);
  const [actitud, setActitud] = useState('Amigable');
  const [objetivos, setObjetivos] = useState(['']);

  const valid = situacion.trim().length > 8 && objetivos.some((o) => o.trim());

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    onCreate(buildCustomScenario({ situacion: situacion.trim(), nivel, actitud, objetivos }));
  };

  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#212121] p-6 safe-bottom sm:rounded-3xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-[#14FFEC]" /> Crear escenario propio</h2>
          <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-zinc-400 hover:text-white" aria-label="Cerrar"><X className="h-4 w-4" /></button>
        </div>

        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Situación</label>
        <textarea
          value={situacion}
          onChange={(e) => setSituacion(e.target.value)}
          rows={3}
          autoFocus
          placeholder="ej. Explicar mi proyecto de app a un reclutador de una startup"
          className="mt-2 w-full resize-none rounded-2xl border border-white/10 bg-black/30 p-4 text-sm outline-none placeholder:text-zinc-600 focus:border-[#14FFEC]/50"
        />

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Nivel CEFR</label>
            <div className="mt-2"><Segmented options={LEVELS} value={nivel} onChange={setNivel} /></div>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Actitud del interlocutor</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {ATTITUDES.map((a) => (
                <button type="button" key={a} onClick={() => setActitud(a)} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${actitud === a ? 'border-[#14FFEC]/60 bg-[#14FFEC]/10 text-[#14FFEC]' : 'border-white/10 text-zinc-400 hover:text-white'}`}>{a}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Objetivos de misión (1-3)</label>
          <div className="mt-2 space-y-2">
            {objetivos.map((o, i) => (
              <div key={i} className="flex gap-2">
                <span className="grid h-11 w-8 place-items-center text-sm font-bold text-zinc-500 tnum">{i + 1}.</span>
                <input
                  value={o}
                  onChange={(e) => setObjetivos(objetivos.map((x, j) => (j === i ? e.target.value : x)))}
                  placeholder={['ej. Explain what problem my app solves', 'ej. Justify why I chose React', 'ej. Ask about the team'][i]}
                  className="h-11 min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 text-sm outline-none placeholder:text-zinc-600 focus:border-[#14FFEC]/50"
                />
                {objetivos.length > 1 && (
                  <button type="button" onClick={() => setObjetivos(objetivos.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center rounded-2xl text-zinc-500 hover:text-rose-400" aria-label="Quitar objetivo"><Trash2 className="h-4 w-4" /></button>
                )}
              </div>
            ))}
            {objetivos.length < 3 && (
              <button type="button" onClick={() => setObjetivos([...objetivos, ''])} className="ml-10 inline-flex items-center gap-1 text-xs font-semibold text-[#14FFEC]"><Plus className="h-3.5 w-3.5" /> Añadir objetivo</button>
            )}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">Tip: escribe los objetivos en inglés con palabras clave; así el simulador local también puede detectarlos. Con IA real se evalúan con precisión.</p>
        </div>

        <Button type="submit" size="lg" disabled={!valid} className="mt-6 w-full">Guardar y preparar llamada</Button>
      </motion.form>
    </motion.div>
  );
}
