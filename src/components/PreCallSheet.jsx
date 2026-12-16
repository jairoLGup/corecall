import { motion } from 'framer-motion';
import { X, Phone, Target, Hand, Headphones, Trophy, Trash2 } from 'lucide-react';
import { Button, LevelPill, ScenarioIcon, Segmented } from './ui.jsx';
import BackpackPanel from './BackpackPanel.jsx';

export default function PreCallSheet({ scenario, bestScore, settings, backpack, onBackpack, onMode, onStart, onClose, onDelete }) {
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-[2rem] border border-white/10 bg-[#1d1d20] safe-bottom md:rounded-[2rem]"
      >
        <div className="relative overflow-hidden p-6 pb-4">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#14FFEC]/10 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/5 text-[#14FFEC]">
                <ScenarioIcon name={scenario.icon} className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <LevelPill level={scenario.nivel} />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{scenario.categoria}</span>
                </div>
                <h2 className="mt-1.5 text-xl font-extrabold leading-tight">{scenario.titulo}</h2>
                <p className="mt-1 text-sm text-zinc-400">Hablarás con <span className="font-semibold text-zinc-200">{scenario.rol_ia.nombre}</span> · {scenario.rol_ia.rol}</p>
              </div>
            </div>
            <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/5 text-zinc-400 hover:text-white" aria-label="Cerrar"><X className="h-4 w-4" /></button>
          </div>

          <p className="relative mt-4 rounded-2xl border border-white/5 bg-black/20 p-4 text-sm leading-relaxed text-zinc-300">{scenario.situacion_brief}</p>
        </div>

        <div className="space-y-4 px-6">
          <div className="rounded-3xl border border-white/10 bg-[#27272A]/70 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold"><Target className="h-4 w-4 text-[#14FFEC]" /> Objetivos de misión</h3>
              {bestScore != null && <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300"><Trophy className="h-3.5 w-3.5" /> Mejor score: <span className="tnum">{bestScore}</span></span>}
            </div>
            <ol className="space-y-2">
              {scenario.objetivos_mision.map((o, i) => (
                <li key={i} className="flex gap-3 text-sm text-zinc-300">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/5 text-xs font-bold text-zinc-400 tnum">{i + 1}</span>
                  <span className="pt-0.5">{o.texto} <span className="font-semibold text-emerald-400/80">+20 XP</span></span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[11px] text-zinc-500">Memorízalos: durante la llamada la pantalla no los mostrará. 😉</p>
          </div>

          <BackpackPanel backpack={backpack} level={scenario.nivel} onChange={onBackpack} />

          <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-[#27272A]/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold">Modo de turno</p>
              <p className="text-xs text-zinc-500">{settings.mode === 'handsfree' ? `El micro se abre solo tras el bip y envía tras ${(settings.silenceMs / 1000).toFixed(1)}s de silencio.` : 'Toca (o mantén) el botón para hablar y suelta/toca para enviar.'}</p>
            </div>
            <Segmented
              value={settings.mode}
              onChange={onMode}
              options={[{ value: 'handsfree', label: 'Manos libres' }, { value: 'ptt', label: 'Push-to-Talk' }]}
            />
          </div>
        </div>

        <div className="sticky bottom-0 mt-4 flex items-center gap-3 border-t border-white/5 bg-[#1d1d20]/95 p-6 backdrop-blur">
          {onDelete && (
            <button onClick={onDelete} className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 text-zinc-500 hover:text-rose-400" aria-label="Eliminar escenario"><Trash2 className="h-5 w-5" /></button>
          )}
          <div className="hidden flex-1 items-center gap-2 text-xs text-zinc-500 sm:flex">
            {settings.mode === 'handsfree' ? <Headphones className="h-4 w-4" /> : <Hand className="h-4 w-4" />}
            Recomendado: auriculares para evitar eco.
          </div>
          <Button size="lg" onClick={onStart} className="flex-1 sm:flex-none sm:px-8">
            <Phone className="h-5 w-5" /> Iniciar Llamada
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
