import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';

import GamificationHeader from './components/GamificationHeader.jsx';
import { Sidebar, BottomNav } from './components/Nav.jsx';
import { Toasts } from './components/ui.jsx';
import PreCallSheet from './components/PreCallSheet.jsx';
import CustomScenarioModal from './components/CustomScenarioModal.jsx';

import LobbyView from './views/LobbyView.jsx';
import CallView from './views/CallView.jsx';
import ReportView from './views/ReportView.jsx';
import HistoryView from './views/HistoryView.jsx';
import SettingsView from './views/SettingsView.jsx';

import { getAllScenarios } from './data/seedScenarios.js';
import { storage, dayKey } from './utils/storage.js';
import { isAIMode, analyzeCall } from './utils/aiClient.js';
import { computeMetrics, computeScore } from './utils/conversationAnalyzer.js';
import { computeXP, crossedMilestones, levelFor, rankFor } from './utils/gamification.js';
import { loadVoices } from './utils/voiceEngine.js';
import * as juice from './utils/audioJuice.js';

const CYAN_CONFETTI = ['#14FFEC', '#5ffff3', '#0D9488', '#38BDF8', '#ffffff'];

function fireConfetti() {
  const base = { colors: CYAN_CONFETTI, disableForReducedMotion: true, zIndex: 120 };
  confetti({ ...base, particleCount: 90, spread: 75, origin: { y: 0.65 } });
  setTimeout(() => confetti({ ...base, particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }), 220);
  setTimeout(() => confetti({ ...base, particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }), 380);
}

export default function App() {
  const [state, setState] = useState(() => storage.load());
  const [view, setView] = useState('lobby');
  const [preCall, setPreCall] = useState(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [activeCall, setActiveCall] = useState(null);
  const [report, setReport] = useState(null);
  const [toasts, setToasts] = useState([]);
  const finalizingRef = useRef(false);
  const mainRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const { settings, profile } = state;
  const scenarios = useMemo(() => getAllScenarios(state.customScenarios), [state.customScenarios]);
  const aiMode = isAIMode(settings);

  // Persistencia
  useEffect(() => { storage.save(state); }, [state]);
  useEffect(() => { juice.setMuted(settings.muted); }, [settings.muted]);
  useEffect(() => { loadVoices(); }, []);
  useEffect(() => { mainRef.current?.scrollTo?.({ top: 0 }); window.scrollTo({ top: 0 }); }, [view]);

  const toast = useCallback((msg, tone = 'default') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-2), { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const updateSettings = useCallback((patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })), []);
  const setBackpack = useCallback((backpack) => setState((s) => ({ ...s, backpack })), []);

  // ───────── Llamada ─────────
  const startCall = (scenario) => {
    // Desbloqueo de audio dentro del gesto del usuario (iOS Safari)
    juice.unlockAudio();
    try {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch { /* noop */ }
    finalizingRef.current = false;
    setPreCall(null);
    setActiveCall({ scenario, key: Date.now() });
  };

  const finalizeCall = useCallback(async (raw) => {
    if (finalizingRef.current) return;
    finalizingRef.current = true;
    const scenario = raw.scenario;
    setActiveCall(null);
    setView('report');
    setReport({ status: 'analyzing', aiMode: raw.provider !== 'local' });

    const metrics = computeMetrics(raw);
    const analysis = await analyzeCall({ settings: { ...settings, provider: raw.provider === 'local' ? 'local' : settings.provider }, scenario, turns: raw.turns });
    const objectives = analysis.objectives;
    const { total: xp, items: xpItems } = computeXP({ metrics, objectives });
    const score = computeScore(metrics, objectives);

    const s0 = stateRef.current;
    const prev = s0.history.filter((h) => h.scenarioId === scenario.id).map((h) => h.score ?? 0);
    const prevBest = prev.length ? Math.max(...prev) : null;
    const prevSec = s0.profile.totalSpeakSec;
    const milestones = crossedMilestones(prevSec, prevSec + metrics.userSpeakSec, s0.profile.milestones);
    const beforeXp = s0.profile.xp;
    const record = {
      id: `call-${Date.now()}`,
      scenarioId: scenario.id,
      titulo: scenario.titulo,
      nivel: scenario.nivel,
      personaje: scenario.rol_ia.nombre,
      date: new Date(raw.startedAt).toISOString(),
      provider: analysis.source || raw.provider,
      xp,
      xpItems,
      score,
      prevBest,
      milestones,
      metrics,
      objectives,
      turnReviews: analysis.turnReviews,
      errors: analysis.errors,
      newPhrases: analysis.newPhrases,
      summary: analysis.summary,
      warning: analysis.warning,
      transcript: raw.turns.map((t) => ({ role: t.role, text: t.text })),
    };
    const today = dayKey();
    setState((s) => ({
      ...s,
      history: [...s.history, record].slice(-200),
      profile: {
        ...s.profile,
        xp: s.profile.xp + xp,
        activeDays: s.profile.activeDays.includes(today) ? s.profile.activeDays : [...s.profile.activeDays, today],
        totalSpeakSec: s.profile.totalSpeakSec + metrics.userSpeakSec,
        milestones: [...new Set([...s.profile.milestones, ...milestones])],
      },
    }));
    setReport({ status: 'ready', record });

    // Juice
    juice.playVictory();
    const allObj = objectives.length > 0 && objectives.every((o) => o.achieved);
    if (allObj || milestones.length) fireConfetti();
    const afterXp = beforeXp + xp;
    if (levelFor(afterXp).level > levelFor(beforeXp).level) toast(`⬆️ ¡Subiste a nivel ${levelFor(afterXp).level}!`, 'cyan');
    if (rankFor(afterXp).index > rankFor(beforeXp).index) { toast(`🏆 Nuevo rango: ${rankFor(afterXp).current.name}`, 'good'); fireConfetti(); }
    if (milestones.length) toast(`🎉 Hito: ${milestones[milestones.length - 1]} minutos reales hablados`, 'good');
  }, [settings, toast]);

  const abortCall = useCallback((msg) => {
    setActiveCall(null);
    if (msg) toast(msg);
  }, [toast]);

  // ───────── Bóveda / custom / datos ─────────
  const savePhrase = (p) => {
    setState((s) => (s.vault.some((v) => v.native.toLowerCase() === p.native.toLowerCase()) ? s : {
      ...s,
      vault: [...s.vault, { id: `v-${Date.now()}`, ...p, date: new Date().toISOString() }],
    }));
    juice.playTap();
    toast('Guardada en tu Bóveda ✓', 'good');
  };

  const createCustom = (sc) => {
    setState((s) => ({ ...s, customScenarios: [...s.customScenarios, sc] }));
    setCustomOpen(false);
    setPreCall(sc);
  };

  const deleteCustom = (id) => {
    setState((s) => ({ ...s, customScenarios: s.customScenarios.filter((c) => c.id !== id) }));
    setPreCall(null);
    toast('Escenario eliminado');
  };

  const openHistoryCall = (id) => {
    const record = state.history.find((h) => h.id === id);
    if (record) { setReport({ status: 'ready', record }); setView('report'); }
  };

  const importBackup = (text) => {
    const s = storage.importBackup(text);
    setState(s);
    toast('Respaldo importado ✓', 'good');
  };

  const bestScore = preCall ? (() => {
    const xs = state.history.filter((h) => h.scenarioId === preCall.id).map((h) => h.score ?? 0);
    return xs.length ? Math.max(...xs) : null;
  })() : null;

  // ───────── Render ─────────
  if (activeCall) {
    return (
      <>
        <CallView
          key={activeCall.key}
          scenario={activeCall.scenario}
          settings={settings}
          backpack={state.backpack}
          aiMode={aiMode}
          muted={settings.muted}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onSettings={updateSettings}
          onHangup={finalizeCall}
          onAbort={abortCall}
          toast={toast}
        />
        <Toasts toasts={toasts} />
      </>
    );
  }

  const navView = view === 'report' ? 'history' : view;

  return (
    <div className="flex min-h-screen bg-[#18181B] bg-[radial-gradient(ellipse_70%_40%_at_70%_-10%,rgba(20,255,236,0.07),transparent),radial-gradient(ellipse_50%_30%_at_0%_100%,rgba(139,92,246,0.06),transparent)]">
      <Sidebar view={navView} onChange={(v) => { setView(v); setReport(null); }} minutes={Math.floor(profile.totalSpeakSec / 60)} />
      <div ref={mainRef} className="min-w-0 flex-1">
        <GamificationHeader profile={profile} muted={settings.muted} onToggleMute={() => updateSettings({ muted: !settings.muted })} />
        <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 md:px-8 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div key={view + (report?.record?.id || '')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
              {view === 'lobby' && (
                <LobbyView
                  scenarios={scenarios}
                  settings={settings}
                  backpack={state.backpack}
                  history={state.history}
                  aiMode={aiMode}
                  onLevel={(level) => updateSettings({ level })}
                  onBackpack={setBackpack}
                  onPick={setPreCall}
                  onCreateCustom={() => setCustomOpen(true)}
                  onGoSettings={() => setView('settings')}
                />
              )}
              {view === 'report' && (
                <ReportView
                  report={report}
                  vault={state.vault}
                  settings={settings}
                  onSavePhrase={savePhrase}
                  onRepeat={(id) => { const sc = scenarios.find((x) => x.id === id); if (sc) setPreCall(sc); }}
                  onNew={() => { setView('lobby'); setReport(null); }}
                  onBack={() => { setView('history'); setReport(null); }}
                />
              )}
              {view === 'history' && (
                <HistoryView
                  state={state}
                  onOpenCall={openHistoryCall}
                  onDeletePhrase={(id) => setState((s) => ({ ...s, vault: s.vault.filter((v) => v.id !== id) }))}
                  onImport={importBackup}
                  toast={toast}
                />
              )}
              {view === 'settings' && (
                <SettingsView
                  settings={settings}
                  onSettings={updateSettings}
                  onResetZero={() => setState(storage.resetToZero())}
                  onResetDemo={() => setState(storage.resetToDemo())}
                  toast={toast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <BottomNav view={navView} onChange={(v) => { setView(v); setReport(null); }} />

      <AnimatePresence>
        {preCall && (
          <PreCallSheet
            scenario={preCall}
            bestScore={bestScore}
            settings={settings}
            backpack={state.backpack}
            onBackpack={setBackpack}
            onMode={(mode) => updateSettings({ mode })}
            onStart={() => startCall(preCall)}
            onClose={() => setPreCall(null)}
            onDelete={preCall.custom ? () => deleteCustom(preCall.id) : undefined}
          />
        )}
        {customOpen && <CustomScenarioModal defaultLevel={settings.level} onClose={() => setCustomOpen(false)} onCreate={createCustom} />}
      </AnimatePresence>
      <Toasts toasts={toasts} />
    </div>
  );
}
