import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  PhoneOff, Rewind, Eye, Headphones, Hand, Mic, MicOff, Keyboard, Send, Volume2, VolumeX,
  SlidersHorizontal, X, Sparkles, Bot, Cpu,
} from 'lucide-react';
import VoiceOrb from '../components/VoiceOrb.jsx';
import { Segmented, formatTime } from '../components/ui.jsx';
import { VoiceEngine, isRecognitionSupported, requestMicPermission } from '../utils/voiceEngine.js';
import { LocalSimulator, aiReply, hintFor } from '../utils/aiClient.js';
import { voiceOptions } from '../utils/ttsClient.js';
import { detectBackpack, detectObjectives, words } from '../utils/conversationAnalyzer.js';
import * as juice from '../utils/audioJuice.js';

const STATUS = {
  connecting: 'Llamando…',
  speaking: 'Hablando…',
  thinking: 'Pensando…',
  listening: 'Te escucho…',
  waiting: 'Tu turno',
  paused: 'Micrófono en pausa',
  ended: 'Llamada finalizada',
};
const AMBIENT = {
  connecting: 'rgba(113,113,122,0.20)',
  speaking: 'rgba(139,92,246,0.22)',
  thinking: 'rgba(245,158,11,0.16)',
  listening: 'rgba(20,255,236,0.18)',
  waiting: 'rgba(20,255,236,0.08)',
  paused: 'rgba(63,63,70,0.15)',
  ended: 'rgba(63,63,70,0.10)',
};
const BYE_RE = /\b(bye|goodbye|have to go|gotta go|talk (to you )?later|hang up)\b/i;
const AI_BYE_RE = /\b(bye|goodbye|take care|talk soon|see you|have a (great|good|nice|lovely) (day|evening|night|one))\b/i;

export default function CallView({ scenario, settings, backpack, aiMode, muted, onToggleMute, onSettings, onHangup, onAbort, toast }) {
  const [phase, setPhase] = useState('connecting');
  const [elapsed, setElapsed] = useState(0);
  const [energy, setEnergy] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [deployed, setDeployed] = useState([]);
  const [spies, setSpies] = useState(0);
  const [spy, setSpy] = useState(null);
  const [paused, setPaused] = useState(false);
  const [textMode, setTextMode] = useState(false);
  const [micIssue, setMicIssue] = useState(isRecognitionSupported() ? null : 'unsupported');
  const [draft, setDraft] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [lastAi, setLastAi] = useState('');
  const [usingFallback, setUsingFallback] = useState(false);

  const engineRef = useRef(null);
  const simRef = useRef(new LocalSimulator(scenario));
  const turnsRef = useRef([]);
  const phaseRef = useRef('connecting');
  const settingsRef = useRef(settings);
  const pausedRef = useRef(false);
  const textModeRef = useRef(false);
  const micIssueRef = useRef(micIssue);
  const deployedRef = useRef([]);
  const spiesRef = useRef(0);
  const startedAtRef = useRef(0);
  const endedRef = useRef(false);
  const runRef = useRef(0);
  const speakTokenRef = useRef(0);
  const closingRef = useRef(false);
  const busyRef = useRef(false);
  const usingFallbackRef = useRef(false);
  const cloudWarnedRef = useRef(false);
  const pressRef = useRef({ t: 0, ignoreUp: false });
  const energyTimer = useRef(null);
  const spyTimer = useRef(null);
  const endTimer = useRef(null);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { textModeRef.current = textMode; }, [textMode]);
  useEffect(() => { micIssueRef.current = micIssue; }, [micIssue]);

  const go = (p) => { phaseRef.current = p; setPhase(p); };

  // ───────── Escucha ─────────
  const startListening = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || endedRef.current) return;
    if (pausedRef.current) { go('paused'); return; }
    if (textModeRef.current || micIssueRef.current) { go('waiting'); return; }
    const s = settingsRef.current;
    setWordCount(0);
    const ok = engine.listen({ lang: 'en-US', silenceMs: s.mode === 'ptt' ? Infinity : s.silenceMs });
    if (ok) go('listening'); else go('waiting');
  }, []);

  // Después de que la IA habla: bip + micro (manos libres) o espera (PTT)
  const afterAiSpoke = useCallback(() => {
    if (endedRef.current) return;
    if (closingRef.current) {
      go('ended');
      endTimer.current = setTimeout(() => hangupRef.current?.(), 900);
      return;
    }
    if (pausedRef.current) { go('paused'); return; }
    const s = settingsRef.current;
    if (s.mode === 'handsfree' && !textModeRef.current && !micIssueRef.current) {
      juice.playYourTurn();
      const token = speakTokenRef.current;
      setTimeout(() => { if (!endedRef.current && token === speakTokenRef.current) startListening(); }, 160);
    } else {
      juice.playYourTurn();
      go('waiting');
    }
  }, [startListening]);

  // ───────── Habla de la IA (anti-eco: el engine detiene el micro antes) ─────────
  const aiSay = useCallback(async (text, { record = true, rateMul = 1 } = {}) => {
    const engine = engineRef.current;
    if (!engine || endedRef.current) return;
    const s = settingsRef.current;
    const token = ++speakTokenRef.current;
    let turn = null;
    if (record) {
      turn = { role: 'ai', text, at: Date.now(), durationMs: 0 };
      turnsRef.current.push(turn);
      setLastAi(text);
    }
    const opts = voiceOptions(s, scenario.rol_ia.nombre, rateMul);
    if (cloudWarnedRef.current) opts.cloud = null; // la voz IA falló: resto de la llamada con voz del sistema
    // Con voz IA mostramos "pensando" hasta que el audio empieza a sonar
    go(opts.cloud ? 'thinking' : 'speaking');
    const res = await engine.speak(text, opts);
    if (turn) turn.durationMs = res?.durationMs || 0;
    if (token !== speakTokenRef.current || endedRef.current) return;
    afterAiSpoke();
  }, [afterAiSpoke, scenario]);

  // ───────── Turno del usuario ─────────
  const handleUserText = useCallback(async (raw, durationMs = 0) => {
    const text = raw.trim();
    if (!text || endedRef.current || busyRef.current) return;
    busyRef.current = true;
    const turn = { role: 'user', text, at: Date.now(), durationMs: durationMs || words(text).length * 500 };
    turnsRef.current.push(turn);

    // Mochila: detección en segundo plano + ding cristalino
    const hits = detectBackpack(text, backpack).filter((p) => !deployedRef.current.includes(p));
    if (hits.length) {
      deployedRef.current = [...deployedRef.current, ...hits];
      setDeployed(deployedRef.current);
      hits.forEach((p, i) => setTimeout(() => juice.playDing(), i * 350));
      toast(`💎 “${hits.join('”, “')}” desplegada · +${hits.length * 30} XP`, 'good');
    }

    go('thinking');
    const userSaidBye = BYE_RE.test(text);
    let reply = '';
    const s = settingsRef.current;
    if (aiMode && !usingFallbackRef.current) {
      try {
        const msgs = turnsRef.current.map((t) => ({ role: t.role, text: t.text }));
        reply = await aiReply({ settings: s, scenario, messages: msgs });
        if (userSaidBye && AI_BYE_RE.test(reply)) closingRef.current = true;
      } catch (e) {
        usingFallbackRef.current = true;
        setUsingFallback(true);
        toast(`IA no disponible (${e.message.slice(0, 60)}). Sigo con el simulador local.`, 'bad');
      }
    }
    if (!reply) {
      await new Promise((r) => setTimeout(r, 450 + Math.random() * 450));
      reply = simRef.current.reply(text);
      if (simRef.current.ended) closingRef.current = true;
    }
    busyRef.current = false;
    if (endedRef.current) return;
    aiSay(reply);
  }, [aiMode, backpack, scenario, aiSay, toast]);

  const hangupRef = useRef(null);
  const hangup = useCallback(() => {
    if (endedRef.current && phaseRef.current === 'gone') return;
    endedRef.current = true;
    phaseRef.current = 'gone';
    speakTokenRef.current++;
    clearTimeout(endTimer.current);
    engineRef.current?.destroy();
    juice.playHangup();
    const userTurns = turnsRef.current.filter((t) => t.role === 'user');
    if (!userTurns.length) { onAbort('Llamada sin turnos tuyos: no se guardó.'); return; }
    onHangup({
      scenario,
      turns: turnsRef.current.map((t) => ({ ...t })),
      startedAt: startedAtRef.current || Date.now(),
      endedAt: Date.now(),
      spies: spiesRef.current,
      deployed: deployedRef.current,
      backpack,
      provider: aiMode && !usingFallbackRef.current ? settingsRef.current.provider : 'local',
    });
  }, [scenario, backpack, aiMode, onHangup, onAbort]);
  hangupRef.current = hangup;

  // ───────── Montaje: crear engine, sonar, descolgar ─────────
  useEffect(() => {
    const runId = ++runRef.current;
    endedRef.current = false;
    const engine = new VoiceEngine({
      onSpeakStart: () => {
        if (runRef.current === runId && !endedRef.current && phaseRef.current === 'thinking') go('speaking');
      },
      onCloudError: (err) => {
        if (cloudWarnedRef.current) return;
        cloudWarnedRef.current = true;
        toast(`Voz IA no disponible (${String(err?.message || err).slice(0, 50)}). Uso la voz del sistema.`, 'bad');
      },
      onInterim: (t) => setWordCount(words(t).length),
      onEnergy: () => {
        setEnergy(0.55 + Math.random() * 0.45);
        clearTimeout(energyTimer.current);
        energyTimer.current = setTimeout(() => setEnergy(0.1), 180);
      },
      onFinal: ({ text, durationMs }) => {
        if (runRef.current !== runId || endedRef.current) return;
        if (!text.trim()) {
          // Nada capturado: seguimos escuchando en manos libres
          if (settingsRef.current.mode === 'handsfree' && !pausedRef.current && !textModeRef.current) startListening();
          else go('waiting');
          return;
        }
        handleUserTextRef.current(text, durationMs);
      },
      onError: (code) => {
        if (code === 'not-allowed' || code === 'no-mic' || code === 'unsupported') {
          setMicIssue(code);
          micIssueRef.current = code;
          setTextMode(true);
          textModeRef.current = true;
          go('waiting');
          toast(code === 'not-allowed' ? 'Micrófono bloqueado: puedes seguir escribiendo rápido.' : 'Sin micrófono disponible: usa el modo texto.', 'bad');
        }
      },
    });
    engineRef.current = engine;

    (async () => {
      if (isRecognitionSupported()) {
        const perm = await requestMicPermission();
        if (runRef.current !== runId) return;
        if (perm === 'denied') { setMicIssue('not-allowed'); micIssueRef.current = 'not-allowed'; setTextMode(true); textModeRef.current = true; }
      } else {
        setTextMode(true); textModeRef.current = true;
      }
      go('connecting');
      await juice.playRing(2);
      if (runRef.current !== runId || endedRef.current) return;
      juice.playConnect();
      startedAtRef.current = Date.now();
      await new Promise((r) => setTimeout(r, 400));
      if (runRef.current !== runId) return;
      aiSay(scenario.opening_line);
    })();

    const tick = setInterval(() => {
      if (startedAtRef.current && !endedRef.current) setElapsed((Date.now() - startedAtRef.current) / 1000);
    }, 500);

    return () => {
      runRef.current++;
      speakTokenRef.current++;
      clearInterval(tick);
      clearTimeout(energyTimer.current);
      clearTimeout(spyTimer.current);
      clearTimeout(endTimer.current);
      engine.destroy();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUserTextRef = useRef(handleUserText);
  handleUserTextRef.current = handleUserText;

  // ───────── Controles ─────────
  const onTalkDown = () => {
    const p = phaseRef.current;
    pressRef.current = { t: Date.now(), ignoreUp: false };
    if (p === 'speaking') {
      // Barge-in: interrumpe a la IA y te da el turno
      speakTokenRef.current++;
      engineRef.current?.stopSpeaking();
      pressRef.current.ignoreUp = true;
      setTimeout(() => { juice.playYourTurn(); startListening(); }, 350);
      go('thinking');
      return;
    }
    if (p === 'listening') { pressRef.current.ignoreUp = true; engineRef.current?.finalize(); return; }
    if (p === 'waiting' || p === 'paused') {
      if (textModeRef.current) { setTextMode(false); textModeRef.current = false; }
      if (micIssueRef.current) { toast('El micrófono no está disponible. Escribe tu respuesta.', 'bad'); setTextMode(true); textModeRef.current = true; return; }
      if (pausedRef.current) { setPaused(false); pausedRef.current = false; }
      juice.playTap();
      startListening();
    }
  };
  const onTalkUp = () => {
    const { t, ignoreUp } = pressRef.current;
    if (ignoreUp) return;
    if (phaseRef.current === 'listening' && Date.now() - t > 450) engineRef.current?.finalize(); // hold-to-talk
  };

  const repeatSlower = () => {
    const last = [...turnsRef.current].reverse().find((t) => t.role === 'ai');
    if (!last || phaseRef.current === 'thinking' || phaseRef.current === 'connecting') return;
    engineRef.current?.stopListening(true);
    aiSay(last.text, { record: false, rateMul: 0.8 });
  };

  const doSpy = () => {
    if (phaseRef.current === 'connecting') return;
    spiesRef.current += 1;
    setSpies(spiesRef.current);
    const achieved = detectObjectives(scenario, turnsRef.current.filter((t) => t.role === 'user').map((t) => t.text)).filter((o) => o.achieved).map((o) => o.index);
    setSpy({ ai: lastAi, hint: hintFor(scenario, achieved) });
    clearTimeout(spyTimer.current);
    spyTimer.current = setTimeout(() => setSpy(null), 8000);
  };

  const togglePause = () => {
    const next = !pausedRef.current;
    setPaused(next);
    pausedRef.current = next;
    if (next) {
      if (phaseRef.current === 'listening') { engineRef.current?.stopListening(true); go('paused'); }
    } else if (phaseRef.current === 'paused') {
      if (settingsRef.current.mode === 'handsfree') { juice.playYourTurn(); startListening(); } else go('waiting');
    }
  };

  const toggleMode = () => {
    const mode = settingsRef.current.mode === 'handsfree' ? 'ptt' : 'handsfree';
    onSettings({ mode });
    settingsRef.current = { ...settingsRef.current, mode };
    // Si estaba escuchando, reiniciamos con la nueva configuración de silencio
    if (phaseRef.current === 'listening') { engineRef.current?.stopListening(true); startListening(); }
    toast(mode === 'handsfree' ? 'Manos libres: el micro se abre solo tras el bip' : 'Push-to-Talk: toca o mantén para hablar', 'cyan');
  };

  const toggleText = () => {
    const next = !textModeRef.current;
    setTextMode(next);
    textModeRef.current = next;
    if (next && phaseRef.current === 'listening') { engineRef.current?.stopListening(true); go('waiting'); }
    if (!next && phaseRef.current === 'waiting' && settingsRef.current.mode === 'handsfree' && !micIssueRef.current) startListening();
  };

  const sendDraft = (e) => {
    e.preventDefault();
    if (!draft.trim() || ['thinking', 'speaking', 'connecting'].includes(phaseRef.current)) return;
    engineRef.current?.stopListening(true);
    handleUserText(draft, 0);
    setDraft('');
  };

  const orbState = phase === 'gone' ? 'ended' : phase === 'paused' ? 'paused' : phase;
  const mode = settings.mode;
  const talkLabel = phase === 'speaking' ? 'Interrumpir' : phase === 'listening' ? (mode === 'ptt' ? 'Enviar' : 'Enviar ya') : phase === 'thinking' ? '…' : 'Hablar';

  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#18181B] text-white">
      {/* Ambiente reactivo */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        animate={{ background: `radial-gradient(ellipse 80% 60% at 50% 42%, ${AMBIENT[orbState] || AMBIENT.paused}, transparent 70%), linear-gradient(180deg, #18181B 0%, #212121 100%)` }}
        transition={{ duration: 0.8 }}
      />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 safe-top md:px-8">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${aiMode && !usingFallback ? 'border-[#14FFEC]/30 bg-[#14FFEC]/10 text-[#14FFEC]' : 'border-amber-400/30 bg-amber-400/10 text-amber-300'}`}>
            {aiMode && !usingFallback ? <Bot className="h-3.5 w-3.5" /> : <Cpu className="h-3.5 w-3.5" />}
            {aiMode && !usingFallback ? `IA real · ${settings.provider === 'gemini' ? 'Gemini' : 'OpenAI'}` : 'Simulador local'}
          </span>
          <span className="hidden text-xs text-zinc-500 sm:inline">{scenario.titulo}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onToggleMute} className="grid h-10 w-10 place-items-center rounded-full bg-white/5 text-zinc-300" aria-label={muted ? 'Activar sonidos' : 'Silenciar sonidos'}>
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button onClick={() => setQuickOpen(true)} className="grid h-10 w-10 place-items-center rounded-full bg-white/5 text-zinc-300" aria-label="Ajustes rápidos">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Centro absoluto */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6">
        <div className="scale-[0.78] sm:scale-90 md:scale-100">
          <VoiceOrb state={orbState} energy={energy} size={220} />
        </div>
        <div className="-mt-6 text-center md:-mt-4">
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{scenario.rol_ia.nombre}</h1>
          <p className="mt-0.5 text-xs text-zinc-500">{scenario.rol_ia.rol}</p>
          <p className="mt-3 text-4xl font-light tracking-tight text-zinc-100 tnum md:text-5xl">{formatTime(elapsed)}</p>
          <AnimatePresence mode="wait">
            <motion.p
              key={phase + (phase === 'waiting' ? mode : '')}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className={`mt-2 text-sm font-semibold ${phase === 'listening' ? 'text-[#14FFEC]' : phase === 'thinking' ? 'text-amber-400' : phase === 'speaking' ? 'text-sky-400' : 'text-zinc-400'}`}
            >
              {phase === 'waiting' ? (textMode ? 'Tu turno · escribe tu respuesta' : mode === 'ptt' ? 'Tu turno · toca o mantén para hablar' : 'Tu turno · toca para hablar') : STATUS[phase] || ''}
            </motion.p>
          </AnimatePresence>
          <div className="mt-2 h-5 text-xs text-zinc-500 tnum">
            {phase === 'listening' && (wordCount > 0 ? `● ${wordCount} palabra${wordCount === 1 ? '' : 's'}` : mode === 'handsfree' ? `envío tras ${(settings.silenceMs / 1000).toFixed(1)}s de silencio` : 'toca de nuevo para enviar')}
          </div>
          {/* Mochila: marcadores discretos */}
          {backpack.length > 0 && (
            <div className="mt-2 flex justify-center gap-1.5" aria-label={`Mochila: ${deployed.length} de ${backpack.length} desplegadas`}>
              {backpack.map((p) => (
                <motion.span key={p} animate={{ scale: deployed.includes(p) ? [1, 1.6, 1] : 1 }} className={`h-1.5 w-6 rounded-full ${deployed.includes(p) ? 'bg-emerald-400' : 'bg-white/10'}`} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Espiar / Pista */}
      <AnimatePresence>
        {spy && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="relative z-20 mx-4 mb-3 md:mx-auto md:w-full md:max-w-xl">
            <div className="overflow-hidden rounded-3xl border border-amber-400/20 bg-[#27272A]/95 p-4 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Espiar · {scenario.rol_ia.nombre} dijo</p>
                <button onClick={() => setSpy(null)} className="text-zinc-500 hover:text-white" aria-label="Cerrar"><X className="h-4 w-4" /></button>
              </div>
              <p className="mt-1.5 text-[15px] leading-snug text-zinc-100">{spy.ai || '—'}</p>
              {spy.hint && (
                <div className="mt-3 rounded-2xl bg-black/30 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#14FFEC]"><Sparkles className="h-3.5 w-3.5" /> Pista · {spy.hint.objetivo}</p>
                  <p className="mt-1 text-sm italic text-zinc-300">“{spy.hint.pista}”</p>
                </div>
              )}
              <p className="mt-2 text-[10px] text-zinc-500">Espiar quita el bonus “Ojos Libres” (+40 XP). Espiadas: <span className="tnum">{spies}</span></p>
              <motion.div className="mt-2 h-0.5 rounded-full bg-amber-400/60" initial={{ width: '100%' }} animate={{ width: '0%' }} transition={{ duration: 8, ease: 'linear' }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Texto rápido (fallback) */}
      <AnimatePresence>
        {textMode && (
          <motion.form onSubmit={sendDraft} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="relative z-20 mx-4 mb-3 flex gap-2 md:mx-auto md:w-full md:max-w-xl">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={micIssue ? 'Micro no disponible · escribe en inglés…' : 'Escribe tu respuesta en inglés…'}
              className="h-12 min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#27272A] px-4 text-[16px] outline-none placeholder:text-zinc-600 focus:border-[#14FFEC]/50"
              autoComplete="off"
              autoCapitalize="sentences"
            />
            <button type="submit" disabled={!draft.trim() || ['thinking', 'speaking', 'connecting'].includes(phase)} className="grid h-12 w-12 place-items-center rounded-2xl bg-[#14FFEC] text-black disabled:opacity-30" aria-label="Enviar">
              <Send className="h-5 w-5" />
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Controles inferiores: grandes y fáciles sin mirar */}
      <div className="relative z-10 px-4 pb-4 safe-bottom md:pb-8">
        <div className="mx-auto max-w-xl">
          <div className="mb-5 flex items-center justify-center gap-6">
            <CircleBtn onClick={togglePause} label={paused ? 'Reanudar micro' : 'Pausar micro'} active={paused}>
              {paused ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </CircleBtn>
            <motion.button
              whileTap={{ scale: 0.92 }}
              onPointerDown={onTalkDown}
              onPointerUp={onTalkUp}
              onContextMenu={(e) => e.preventDefault()}
              disabled={phase === 'connecting' || phase === 'thinking' || phase === 'ended' || phase === 'gone'}
              className={`no-select relative grid h-24 w-24 place-items-center rounded-full text-sm font-bold transition disabled:opacity-40 ${
                phase === 'listening' ? 'bg-[#14FFEC] text-black shadow-[0_0_50px_rgba(20,255,236,0.55)]'
                  : phase === 'speaking' ? 'bg-white/10 text-sky-300 ring-2 ring-sky-400/40'
                    : 'bg-white text-black'
              }`}
              aria-label={talkLabel}
            >
              <span className="flex flex-col items-center gap-1">
                {phase === 'listening' ? <Send className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                <span className="text-[11px]">{talkLabel}</span>
              </span>
            </motion.button>
            <CircleBtn onClick={toggleText} label={textMode ? 'Ocultar teclado' : 'Modo texto'} active={textMode}>
              <Keyboard className="h-5 w-5" />
            </CircleBtn>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <BigBtn onClick={toggleMode} icon={mode === 'handsfree' ? Headphones : Hand} label={mode === 'handsfree' ? 'Manos libres' : 'Push-to-Talk'} accent />
            <BigBtn onClick={repeatSlower} icon={Rewind} label="Repetir lento" disabled={!lastAi || phase === 'thinking' || phase === 'connecting'} />
            <BigBtn onClick={doSpy} icon={Eye} label={spies ? `Espiar (${spies})` : 'Espiar'} subtle />
            <BigBtn onClick={hangup} icon={PhoneOff} label="Colgar" danger />
          </div>
        </div>
      </div>

      {/* Ajustes rápidos */}
      <AnimatePresence>
        {quickOpen && (
          <motion.div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuickOpen(false)}>
            <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} className="w-full max-w-md rounded-t-3xl border border-white/10 bg-[#212121] p-6 safe-bottom md:rounded-3xl">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-bold">Ajustes rápidos</h3>
                <button onClick={() => setQuickOpen(false)} className="text-zinc-500" aria-label="Cerrar"><X className="h-5 w-5" /></button>
              </div>
              <QuickRow label="Acento">
                <Segmented value={settings.accent} onChange={(v) => onSettings({ accent: v, systemVoice: '' })} options={[{ value: 'en-US', label: 'US' }, { value: 'en-GB', label: 'UK' }, { value: 'en-AU', label: 'AU' }]} />
              </QuickRow>
              <QuickRow label="Velocidad">
                <Segmented value={settings.rate} onChange={(v) => onSettings({ rate: v })} options={[{ value: 0.85, label: '0.85x' }, { value: 1, label: '1.0x' }, { value: 1.15, label: '1.15x' }]} />
              </QuickRow>
              <QuickRow label={`Paciencia del micro · ${(settings.silenceMs / 1000).toFixed(1)}s`}>
                <input type="range" min={1500} max={4000} step={100} value={settings.silenceMs} onChange={(e) => onSettings({ silenceMs: Number(e.target.value) })} className="w-40" />
              </QuickRow>
              <p className="mt-2 text-[11px] text-zinc-500">Los cambios se aplican desde el siguiente turno.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CircleBtn({ children, onClick, label, active }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={`grid h-14 w-14 place-items-center rounded-full border transition active:scale-95 ${active ? 'border-[#14FFEC]/50 bg-[#14FFEC]/15 text-[#14FFEC]' : 'border-white/10 bg-white/5 text-zinc-300'}`}>
      {children}
    </button>
  );
}

function BigBtn({ icon: I, label, onClick, danger, subtle, accent, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-3xl border text-[11px] font-semibold transition active:scale-95 disabled:opacity-35 ${
        danger ? 'border-rose-400/30 bg-[#F43F5E] text-white shadow-[0_8px_30px_rgba(244,63,94,0.35)]'
          : subtle ? 'border-white/5 bg-white/[0.03] text-zinc-500'
            : accent ? 'border-[#14FFEC]/20 bg-[#14FFEC]/[0.07] text-[#14FFEC]'
              : 'border-white/10 bg-[#27272A] text-zinc-200'
      }`}
    >
      <I className="h-5 w-5" />
      <span className="leading-tight">{label}</span>
    </button>
  );
}

function QuickRow({ label, children }) {
  return (
    <div className="flex flex-col gap-2 border-b border-white/5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm text-zinc-300">{label}</span>
      {children}
    </div>
  );
}
