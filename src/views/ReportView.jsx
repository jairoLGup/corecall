import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock, MessageSquareText, Gauge, PieChart, Target, Backpack, EyeOff, Eye, Volume2, Plus, Check,
  RotateCcw, Phone, ChevronDown, Sparkles, AlertTriangle, Trophy, Loader2, ArrowLeft, Bot, Cpu,
} from 'lucide-react';
import { Card, Button, LevelPill, formatTime, formatDate } from '../components/ui.jsx';
import { tokenizeMarked } from '../utils/conversationAnalyzer.js';
import { VoiceEngine } from '../utils/voiceEngine.js';
import { voiceOptions } from '../utils/ttsClient.js';

const TYPE_STYLE = {
  good: { label: 'Natural', ring: 'border-emerald-400/25', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  improve: { label: 'Mejorable', ring: 'border-amber-400/25', dot: 'bg-amber-400', text: 'text-amber-300' },
  error: { label: 'Error / Spanglish', ring: 'border-rose-400/30', dot: 'bg-rose-400', text: 'text-rose-300' },
};

export default function ReportView({ report, vault, settings, onSavePhrase, onRepeat, onNew, onBack }) {
  const engineRef = useRef(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playing, setPlaying] = useState(null);

  useEffect(() => {
    engineRef.current = new VoiceEngine();
    return () => engineRef.current?.destroy();
  }, []);

  if (!report || report.status === 'analyzing') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }} className="grid h-16 w-16 place-items-center rounded-full border-2 border-amber-400/30 border-t-amber-400" />
        <div>
          <p className="text-lg font-bold">Analizando tu llamada…</p>
          <p className="mt-1 text-sm text-zinc-500">{report?.aiMode ? 'La IA está revisando cada intervención tuya.' : 'Midiendo fluidez, muletillas y misiones.'}</p>
        </div>
        <Loader2 className="hidden" />
      </div>
    );
  }

  const r = report.record;
  const m = r.metrics;
  const achieved = r.objectives.filter((o) => o.achieved).length;
  const eyesFree = m.spies === 0;
  const savedSet = new Set(vault.map((v) => v.native.toLowerCase()));

  const play = async (text, key) => {
    setPlaying(key);
    await engineRef.current?.speak(text, voiceOptions(settings, r.personaje));
    setPlaying((p) => (p === key ? null : p));
  };

  const beatBest = r.prevBest != null && r.score > r.prevBest;

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white"><ArrowLeft className="h-4 w-4" /> Volver</button>

      {/* Hero resumen de partido */}
      <Card className="relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#14FFEC]/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <LevelPill level={r.nivel} />
              <span>{formatDate(r.date)}</span>
              <span className="inline-flex items-center gap-1">{r.provider === 'local' ? <Cpu className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}{r.provider === 'local' ? 'Análisis local' : `Análisis IA · ${r.provider}`}</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">{r.titulo}</h1>
            <p className="mt-1 text-sm text-zinc-400">Llamada con {r.personaje}</p>
            {r.summary && <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300">{r.summary}</p>}
            {r.warning && <p className="mt-3 flex items-start gap-2 text-xs text-amber-300/80"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{r.warning}</p>}
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="relative grid h-28 w-28 place-items-center">
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                  <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.08)" strokeWidth="8" fill="none" />
                  <motion.circle cx="50" cy="50" r="44" stroke="#14FFEC" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={276.5} initial={{ strokeDashoffset: 276.5 }} animate={{ strokeDashoffset: 276.5 * (1 - r.score / 100) }} transition={{ duration: 1.2, ease: 'easeOut' }} />
                </svg>
                <div>
                  <p className="text-3xl font-extrabold tnum">{r.score}</p>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500">Score</p>
                </div>
              </div>
              {r.prevBest != null && (
                <p className={`mt-1 text-[11px] font-semibold ${beatBest ? 'text-emerald-400' : 'text-zinc-500'}`}>{beatBest ? '¡Nuevo récord!' : `Récord: ${r.prevBest}`}</p>
              )}
            </div>
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4, type: 'spring' }} className="rounded-3xl border border-emerald-400/25 bg-emerald-400/10 px-5 py-4 text-center">
              <p className="text-3xl font-extrabold text-emerald-300 tnum">+{r.xp}</p>
              <p className="text-[10px] uppercase tracking-wider text-emerald-300/70">XP ganada</p>
            </motion.div>
          </div>
        </div>
      </Card>

      {/* Métricas clave */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric icon={Clock} label="Duración" value={formatTime(m.durationSec)} />
        <Metric icon={MessageSquareText} label="Palabras tuyas" value={m.userWords} sub={`${m.userTurns} turnos`} />
        <Metric icon={Gauge} label="Velocidad" value={m.wpm} sub="palabras/min" tone={m.wpm >= 100 ? 'good' : m.wpm >= 70 ? 'warn' : 'bad'} />
        <Metric icon={PieChart} label="Tiempo hablando" value={`${Math.round(m.talkRatio * 100)}%`} sub={m.talkRatio >= 0.5 ? 'Meta cumplida ✓' : 'Meta: >50%'} tone={m.talkRatio >= 0.5 ? 'good' : 'warn'} />
        <Metric icon={Target} label="Objetivos" value={`${achieved}/${r.objectives.length}`} tone={achieved === r.objectives.length ? 'good' : achieved ? 'warn' : 'bad'} />
        <Metric icon={Backpack} label="Mochila" value={`${m.deployed.length}/${m.backpackTotal}`} sub="desplegadas" tone={m.deployed.length ? 'good' : undefined} />
        <Metric icon={AlertTriangle} label="Muletillas · Spanglish" value={`${m.fillers} · ${m.spanglish}`} tone={m.fillers + m.spanglish === 0 ? 'good' : m.spanglish ? 'bad' : 'warn'} />
        <div className={`flex flex-col justify-between rounded-3xl border p-4 ${eyesFree ? 'border-[#14FFEC]/30 bg-[#14FFEC]/10' : 'border-white/10 bg-[#27272A]/70'}`}>
          {eyesFree ? <EyeOff className="h-5 w-5 text-[#14FFEC]" /> : <Eye className="h-5 w-5 text-zinc-500" />}
          <div>
            <p className={`mt-3 text-base font-extrabold ${eyesFree ? 'text-[#14FFEC]' : 'text-zinc-400'}`}>{eyesFree ? 'Ojos Libres' : `${m.spies} espiada${m.spies === 1 ? '' : 's'}`}</p>
            <p className="text-[11px] text-zinc-500">{eyesFree ? 'Badge desbloqueado' : 'Sin bonus de pantalla'}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Objetivos */}
        <Card className="p-5 lg:col-span-3">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold"><Target className="h-4 w-4 text-[#14FFEC]" /> Objetivos de misión</h3>
          <ul className="space-y-2.5">
            {r.objectives.map((o) => (
              <li key={o.index} className="flex items-start gap-3">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${o.achieved ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/5 text-zinc-600'}`}>
                  {o.achieved ? <Check className="h-3.5 w-3.5" /> : <span className="text-xs">–</span>}
                </span>
                <div>
                  <p className={`text-sm ${o.achieved ? 'text-zinc-100' : 'text-zinc-500'}`}>{o.texto}</p>
                  {o.evidence && <p className="text-[11px] italic text-zinc-500">{o.evidence}</p>}
                </div>
              </li>
            ))}
          </ul>
          {m.deployed.length > 0 && (
            <div className="mt-5 border-t border-white/5 pt-4">
              <p className="mb-2 text-xs font-semibold text-zinc-500">Frases de la mochila desplegadas</p>
              <div className="flex flex-wrap gap-2">{m.deployed.map((p) => <span key={p} className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">“{p}” +30</span>)}</div>
            </div>
          )}
        </Card>

        {/* Desglose XP */}
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold"><Trophy className="h-4 w-4 text-amber-300" /> Desglose de XP</h3>
          {r.xpItems?.length ? (
            <ul className="space-y-2">
              {r.xpItems.map((it, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-zinc-400">{it.label}</span>
                  <span className="shrink-0 font-bold text-emerald-300 tnum">+{it.xp}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-zinc-500">Haz al menos 4 turnos y cumple objetivos para ganar XP.</p>}
          {r.milestones?.length > 0 && <p className="mt-4 rounded-2xl bg-[#14FFEC]/10 p-3 text-xs font-semibold text-[#14FFEC]">🎉 Hito desbloqueado: {r.milestones.join(', ')} minutos reales hablados</p>}
        </Card>
      </div>

      {/* Jugada por jugada */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-[15px] font-bold"><Sparkles className="h-4 w-4 text-[#14FFEC]" /> Revisión jugada por jugada</h3>
        <div className="mb-3 flex flex-wrap gap-3 text-[11px] text-zinc-500">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> muletillas</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-400" /> Spanglish</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#14FFEC]" /> versión nativa</span>
        </div>
        <div className="space-y-3">
          {r.turnReviews.map((t) => {
            const st = TYPE_STYLE[t.type] || TYPE_STYLE.improve;
            const saved = savedSet.has((t.native || '').toLowerCase());
            return (
              <motion.div key={t.index} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(t.index * 0.05, 0.4) }}>
                <Card className={`p-5 ${st.ring}`}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 tnum">Turno {t.index + 1}</span>
                    <span className={`flex items-center gap-1.5 text-[11px] font-semibold ${st.text}`}><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</span>
                  </div>
                  <p className="text-[15px] leading-relaxed text-zinc-300">
                    <span className="mr-1 text-zinc-600">Dijiste:</span>
                    {tokenizeMarked(t.original).map((seg, i) => (
                      <span key={i} className={seg.kind === 'filler' ? 'rounded bg-amber-400/15 px-0.5 text-amber-300' : seg.kind === 'spanglish' ? 'rounded bg-rose-400/15 px-0.5 text-rose-300' : ''}>{seg.t}</span>
                    ))}
                  </p>
                  {t.native && (
                    <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-[#14FFEC]/15 bg-[#14FFEC]/[0.05] p-3.5 sm:flex-row sm:items-center">
                      <p className="flex-1 text-[15px] font-medium leading-relaxed text-[#14FFEC]">{t.native}</p>
                      <div className="flex shrink-0 gap-2">
                        <button onClick={() => play(t.native, `t${t.index}`)} className={`grid h-10 w-10 place-items-center rounded-xl border border-[#14FFEC]/25 text-[#14FFEC] hover:bg-[#14FFEC]/10 ${playing === `t${t.index}` ? 'animate-pulse' : ''}`} aria-label="Escuchar versión nativa">
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          disabled={saved}
                          onClick={() => onSavePhrase({ original: t.original, native: t.native, context: r.titulo })}
                          className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${saved ? 'bg-emerald-400/15 text-emerald-300' : 'bg-[#14FFEC] text-black hover:bg-[#5ffff3]'}`}
                        >
                          {saved ? <><Check className="h-3.5 w-3.5" /> Guardada</> : <><Plus className="h-3.5 w-3.5" /> Guardar Frase</>}
                        </button>
                      </div>
                    </div>
                  )}
                  {t.notes?.length > 0 && (
                    <ul className="mt-3 space-y-1">{t.notes.map((n, i) => <li key={i} className="text-xs leading-relaxed text-zinc-500">• {n}</li>)}</ul>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Errores + frases nuevas */}
      {(r.errors?.length > 0 || r.newPhrases?.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {r.errors?.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-rose-300">Errores detectados</h3>
              <ul className="space-y-3">
                {r.errors.map((e, i) => (
                  <li key={i} className="text-sm">
                    <span className="text-rose-300 line-through decoration-rose-400/50">{e.original}</span>
                    <span className="mx-2 text-zinc-600">→</span>
                    <span className="font-semibold text-emerald-300">{e.fix}</span>
                    {e.why && <p className="mt-0.5 text-xs text-zinc-500">{e.why}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {r.newPhrases?.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#14FFEC]">3 frases nuevas para tu próxima llamada</h3>
              <ul className="space-y-3">
                {r.newPhrases.map((p, i) => {
                  const saved = savedSet.has((p.phrase || '').toLowerCase());
                  return (
                    <li key={i} className="flex items-start gap-3">
                      <div className="flex-1">
                        <p className="font-semibold">{p.phrase}</p>
                        <p className="text-xs text-zinc-500">{p.meaning_es}</p>
                        {p.example && <p className="mt-0.5 text-xs italic text-zinc-400">“{p.example}”</p>}
                      </div>
                      <button onClick={() => play(p.example || p.phrase, `p${i}`)} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-zinc-300" aria-label="Escuchar"><Volume2 className="h-4 w-4" /></button>
                      <button disabled={saved} onClick={() => onSavePhrase({ original: p.meaning_es || '', native: p.phrase, context: `${r.titulo} · sugerida` })} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-zinc-300 disabled:text-emerald-300" aria-label="Guardar">
                        {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      )}

      {/* Transcript completo */}
      {r.transcript?.length > 0 && (
        <Card className="p-5">
          <button onClick={() => setShowTranscript(!showTranscript)} className="flex w-full items-center justify-between text-sm font-bold">
            Transcripción completa <ChevronDown className={`h-4 w-4 transition ${showTranscript ? 'rotate-180' : ''}`} />
          </button>
          {showTranscript && (
            <div className="mt-4 space-y-2">
              {r.transcript.map((t, i) => (
                <div key={i} className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${t.role === 'ai' ? 'bg-white/5 text-zinc-300' : 'ml-auto bg-[#14FFEC]/10 text-[#b8fff9]'}`}>
                  <span className="mr-1 text-[10px] font-bold uppercase text-zinc-500">{t.role === 'ai' ? r.personaje : 'Tú'}</span> {t.text}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="flex flex-col gap-3 pb-4 sm:flex-row">
        <Button size="lg" className="flex-1" onClick={() => onRepeat(r.scenarioId)}><RotateCcw className="h-5 w-5" /> Repetir Escenario (Superar Score)</Button>
        <Button size="lg" variant="ghost" className="flex-1" onClick={onNew}><Phone className="h-5 w-5" /> Nueva Llamada</Button>
      </div>
    </div>
  );
}

function Metric({ icon: I, label, value, sub, tone }) {
  const color = tone === 'good' ? 'text-emerald-300' : tone === 'warn' ? 'text-amber-300' : tone === 'bad' ? 'text-rose-300' : 'text-zinc-100';
  return (
    <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#27272A]/70 p-4">
      <I className="h-5 w-5 text-zinc-500" />
      <div className="mt-3">
        <p className={`text-2xl font-extrabold tnum ${color}`}>{value}</p>
        <p className="text-[11px] text-zinc-500">{label}{sub ? ` · ${sub}` : ''}</p>
      </div>
    </div>
  );
}
