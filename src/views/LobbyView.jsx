import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, Plus, Zap, KeyRound, ArrowRight, Target, Clock } from 'lucide-react';
import { CATEGORIES, LEVELS, LEVEL_INFO, quickCallOfTheDay } from '../data/seedScenarios.js';
import { Card, LevelPill, ScenarioIcon, Segmented, SectionTitle } from '../components/ui.jsx';
import BackpackPanel from '../components/BackpackPanel.jsx';

export default function LobbyView({ scenarios, settings, backpack, history, aiMode, onLevel, onBackpack, onPick, onCreateCustom, onGoSettings }) {
  const [cat, setCat] = useState('Todos');
  const [onlyLevel, setOnlyLevel] = useState(false);
  const level = settings.level;
  const quick = useMemo(() => quickCallOfTheDay(level), [level]);

  const bestBy = useMemo(() => {
    const m = {};
    history.forEach((h) => { m[h.scenarioId] = Math.max(m[h.scenarioId] ?? 0, h.score ?? 0); });
    return m;
  }, [history]);

  const list = scenarios.filter((s) => (cat === 'Todos' || s.categoria === cat) && (!onlyLevel || s.nivel === level));
  const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; })();

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-zinc-500">{greeting} 👋</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">¿A quién llamamos hoy?</h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">Situaciones reales, cero lectura. Guarda el móvil en el bolsillo y habla.</p>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <Segmented options={LEVELS} value={level} onChange={onLevel} />
          <span className="text-[11px] text-zinc-500">{LEVEL_INFO[level].desc}</span>
        </div>
      </div>

      {!aiMode && (
        <button onClick={onGoSettings} className="group flex w-full items-center gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-left">
          <KeyRound className="h-4 w-4 shrink-0 text-amber-300" />
          <p className="flex-1 text-xs leading-relaxed text-amber-100/80">
            Estás en <span className="font-semibold text-amber-200">Simulador Local</span> (5-6 turnos guiados). Conecta tu API Key de Gemini u OpenAI para conversación libre e ilimitada.
          </p>
          <ArrowRight className="h-4 w-4 text-amber-300 transition group-hover:translate-x-0.5" />
        </button>
      )}

      {/* Quick call + Mochila */}
      <div className="grid gap-4 lg:grid-cols-5">
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onPick(quick)}
          className="relative overflow-hidden rounded-3xl border border-[#14FFEC]/20 bg-gradient-to-br from-[#14FFEC]/15 via-[#27272A] to-[#8B5CF6]/15 p-6 text-left lg:col-span-3"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#14FFEC]/20 blur-3xl" />
          <div className="relative flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#14FFEC]">
            <Zap className="h-3.5 w-3.5" fill="currentColor" /> Llamada rápida del día
          </div>
          <div className="relative mt-4 flex items-start gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-black/30 text-[#14FFEC]"><ScenarioIcon name={quick.icon} className="h-6 w-6" /></div>
            <div className="min-w-0">
              <h3 className="text-xl font-extrabold leading-tight">{quick.titulo}</h3>
              <p className="mt-1 text-sm text-zinc-400">{quick.rol_ia.nombre} · {quick.rol_ia.rol}</p>
              <p className="mt-3 line-clamp-2 text-sm text-zinc-300">{quick.situacion_brief}</p>
            </div>
          </div>
          <div className="relative mt-6 flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <LevelPill level={quick.nivel} />
              <span className="flex items-center gap-1"><Target className="h-3.5 w-3.5" /> 3 objetivos</span>
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~4 min</span>
            </div>
            <span className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#14FFEC] px-5 text-sm font-bold text-[#0b0b0d] shadow-[0_0_30px_rgba(20,255,236,0.35)]">
              <Phone className="h-4 w-4" /> Llamar
            </span>
          </div>
        </motion.button>

        <BackpackPanel backpack={backpack} level={level} onChange={onBackpack} className="lg:col-span-2" />
      </div>

      {/* Biblioteca */}
      <section>
        <SectionTitle
          title="Biblioteca de situaciones"
          subtitle={`${scenarios.length} escenarios · elige uno y lee el brief antes de llamar`}
          right={
            <button onClick={() => setOnlyLevel(!onlyLevel)} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${onlyLevel ? 'border-[#14FFEC]/50 text-[#14FFEC]' : 'border-white/10 text-zinc-400'}`}>
              Solo {level}
            </button>
          }
        />
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {['Todos', ...CATEGORIES, 'Personalizado'].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${cat === c ? 'border-white/20 bg-white text-[#18181B]' : 'border-white/10 text-zinc-400 hover:text-white'}`}>
              {c}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={onCreateCustom}
            className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-zinc-400 hover:border-[#14FFEC]/40 hover:text-[#14FFEC]"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/5"><Plus className="h-5 w-5" /></span>
            <span className="text-sm font-bold">Crear Escenario Personalizado</span>
            <span className="text-[11px] text-zinc-500">Tu situación, tu nivel, tus objetivos</span>
          </motion.button>

          {list.map((s, i) => (
            <motion.button
              key={s.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onPick(s)}
              className={`group flex flex-col rounded-3xl border bg-[#27272A]/70 p-5 text-left transition hover:bg-[#2c2c30] ${s.nivel === level ? 'border-white/10' : 'border-white/5 opacity-80'}`}
            >
              <div className="flex items-start justify-between">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/5 text-zinc-300 group-hover:text-[#14FFEC]"><ScenarioIcon name={s.icon} /></div>
                <div className="flex items-center gap-2">
                  {bestBy[s.id] != null && <span className="text-[11px] font-bold text-amber-300/90 tnum">★ {bestBy[s.id]}</span>}
                  <LevelPill level={s.nivel} />
                </div>
              </div>
              <h3 className="mt-4 font-bold leading-snug">{s.titulo}</h3>
              <p className="mt-1 text-xs text-zinc-500">{s.rol_ia.nombre} · {s.rol_ia.rol}</p>
              <div className="mt-auto flex items-center justify-between pt-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">{s.categoria}</span>
                <Phone className="h-4 w-4 text-zinc-600 transition group-hover:text-[#14FFEC]" />
              </div>
            </motion.button>
          ))}
        </div>
        {!list.length && <Card className="mt-3 p-6 text-center text-sm text-zinc-500">No hay escenarios con este filtro.</Card>}
      </section>
    </div>
  );
}
