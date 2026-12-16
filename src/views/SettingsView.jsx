import { useState } from 'react';
import { KeyRound, Cpu, Bot, Eye, EyeOff, Wifi, Loader2, Check, AlertTriangle, Volume2, Mic, RotateCcw, Trash2, ShieldCheck } from 'lucide-react';
import { Card, Segmented, SectionTitle, Toggle, Button } from '../components/ui.jsx';
import { apiKeys } from '../utils/storage.js';
import { testConnection } from '../utils/aiClient.js';
import { VoiceEngine, isRecognitionSupported, isSynthesisSupported } from '../utils/voiceEngine.js';

export default function SettingsView({ settings, onSettings, onResetZero, onResetDemo, toast }) {
  const [keys, setKeys] = useState({ gemini: apiKeys.get('gemini'), openai: apiKeys.get('openai') });
  const [show, setShow] = useState(false);
  const [test, setTest] = useState({ state: 'idle', msg: '' });
  const [confirm, setConfirm] = useState(null);
  const p = settings.provider;

  const saveKey = (prov, v) => { setKeys((k) => ({ ...k, [prov]: v })); apiKeys.set(prov, v); setTest({ state: 'idle', msg: '' }); };

  const runTest = async () => {
    setTest({ state: 'loading', msg: '' });
    try {
      const r = await testConnection(settings, keys[p]);
      setTest({ state: 'ok', msg: `Conectado en ${r.ms} ms · “${r.text.slice(0, 40)}”` });
    } catch (e) {
      setTest({ state: 'error', msg: e.message });
    }
  };

  const preview = () => {
    const eng = new VoiceEngine();
    eng.speak("Hi! This is how I'll sound on your calls. Ready when you are.", { lang: settings.accent, rate: settings.rate }).then(() => eng.destroy());
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Ajustes de Voz e IA</h1>
        <p className="mt-1 text-sm text-zinc-400">Todo se guarda solo en este dispositivo.</p>
      </div>

      {/* Motor */}
      <Card className="p-5 md:p-6">
        <SectionTitle icon={KeyRound} title="Motor conversacional" subtitle="IA real para conversación libre, o simulador local para probar ya." />
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { id: 'local', title: 'Simulador local', desc: 'Sin API Key · 5-6 turnos guiados', icon: Cpu },
            { id: 'gemini', title: 'Google Gemini', desc: 'Recomendado · rápido y económico', icon: Bot },
            { id: 'openai', title: 'OpenAI', desc: 'gpt-4o-mini por defecto', icon: Bot },
          ].map((o) => (
            <button key={o.id} onClick={() => { onSettings({ provider: o.id }); setTest({ state: 'idle', msg: '' }); }} className={`rounded-2xl border p-4 text-left transition ${p === o.id ? 'border-[#14FFEC]/50 bg-[#14FFEC]/[0.07]' : 'border-white/10 hover:bg-white/5'}`}>
              <o.icon className={`h-5 w-5 ${p === o.id ? 'text-[#14FFEC]' : 'text-zinc-500'}`} />
              <p className="mt-2 text-sm font-bold">{o.title}</p>
              <p className="text-[11px] text-zinc-500">{o.desc}</p>
            </button>
          ))}
        </div>

        {p !== 'local' && (
          <div className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">API Key de {p === 'gemini' ? 'Google AI Studio' : 'OpenAI'}</label>
              <div className="mt-2 flex gap-2">
                <input
                  type={show ? 'text' : 'password'}
                  value={keys[p]}
                  onChange={(e) => saveKey(p, e.target.value)}
                  placeholder={p === 'gemini' ? 'AIza…' : 'sk-…'}
                  autoComplete="off"
                  spellCheck={false}
                  className="h-11 min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 font-mono text-sm outline-none placeholder:text-zinc-600 focus:border-[#14FFEC]/50"
                />
                <button onClick={() => setShow(!show)} className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 text-zinc-400" aria-label={show ? 'Ocultar' : 'Mostrar'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] text-zinc-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /> Se guarda solo en localStorage de este navegador, nunca en respaldos ni exportaciones. Las peticiones van directo de tu dispositivo a {p === 'gemini' ? 'Google' : 'OpenAI'}.</p>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Modelo</label>
              <input
                value={p === 'gemini' ? settings.geminiModel : settings.openaiModel}
                onChange={(e) => onSettings(p === 'gemini' ? { geminiModel: e.target.value.trim() } : { openaiModel: e.target.value.trim() })}
                className="mt-2 h-11 w-full rounded-2xl border border-white/10 bg-black/30 px-4 font-mono text-sm outline-none focus:border-[#14FFEC]/50"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="ghost" onClick={runTest} disabled={!keys[p] || test.state === 'loading'}>
                {test.state === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />} Probar conexión
              </Button>
              {test.state === 'ok' && <span className="flex items-center gap-1.5 text-xs text-emerald-300"><Check className="h-4 w-4" /> {test.msg}</span>}
              {test.state === 'error' && <span className="flex items-center gap-1.5 text-xs text-rose-300"><AlertTriangle className="h-4 w-4" /> {test.msg}</span>}
            </div>
            {!keys[p] && <p className="text-xs text-amber-300/80">Sin API Key se usará el Simulador local automáticamente.</p>}
          </div>
        )}
      </Card>

      {/* Voz */}
      <Card className="p-5 md:p-6">
        <SectionTitle icon={Volume2} title="Voz del interlocutor" right={<Button size="sm" variant="ghost" onClick={preview}><Volume2 className="h-4 w-4" /> Probar voz</Button>} />
        <Row label="Acento" hint="Voces del sistema (iOS/macOS ofrecen las más naturales)">
          <Segmented value={settings.accent} onChange={(v) => onSettings({ accent: v })} options={[{ value: 'en-US', label: '🇺🇸 US' }, { value: 'en-GB', label: '🇬🇧 UK' }, { value: 'en-AU', label: '🇦🇺 AU' }]} />
        </Row>
        <Row label="Velocidad">
          <Segmented value={settings.rate} onChange={(v) => onSettings({ rate: v })} options={[{ value: 0.85, label: '0.85x' }, { value: 1, label: '1.0x' }, { value: 1.15, label: '1.15x' }]} />
        </Row>
      </Card>

      {/* Micro */}
      <Card className="p-5 md:p-6">
        <SectionTitle icon={Mic} title="Micrófono y turnos" />
        <Row label="Modo por defecto">
          <Segmented value={settings.mode} onChange={(v) => onSettings({ mode: v })} options={[{ value: 'handsfree', label: 'Manos libres' }, { value: 'ptt', label: 'Push-to-Talk' }]} />
        </Row>
        <Row label={<>Paciencia del micrófono <span className="font-bold text-[#14FFEC] tnum">{(settings.silenceMs / 1000).toFixed(1)}s</span></>} hint="Silencio antes de enviar tu turno automáticamente (manos libres).">
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-zinc-500">1.5s</span>
            <input type="range" min={1500} max={4000} step={100} value={settings.silenceMs} onChange={(e) => onSettings({ silenceMs: Number(e.target.value) })} className="w-44" />
            <span className="text-[11px] text-zinc-500">4.0s</span>
          </div>
        </Row>
        <Row label="Sonidos de la app" hint="Tono de llamada, bip de turno, ding de mochila y acorde de victoria.">
          <Toggle checked={!settings.muted} onChange={(v) => onSettings({ muted: !v })} label="Sonidos" />
        </Row>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
          <span className={`rounded-full px-2.5 py-1 ${isRecognitionSupported() ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>Reconocimiento de voz: {isRecognitionSupported() ? 'disponible' : 'no soportado (usa Chrome/Safari/Edge)'}</span>
          <span className={`rounded-full px-2.5 py-1 ${isSynthesisSupported() ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>Síntesis de voz: {isSynthesisSupported() ? 'disponible' : 'no soportada'}</span>
        </div>
      </Card>

      {/* Datos */}
      <Card className="p-5 md:p-6">
        <SectionTitle icon={RotateCcw} title="Datos" subtitle="El progreso se guarda en este dispositivo (preparado para sincronizar con Supabase)." />
        <div className="flex flex-wrap gap-3">
          {confirm === 'zero' ? (
            <>
              <Button variant="danger" onClick={() => { onResetZero(); setConfirm(null); toast('Progreso reiniciado desde cero', 'cyan'); }}><Trash2 className="h-4 w-4" /> Sí, borrar todo</Button>
              <Button variant="subtle" onClick={() => setConfirm(null)}>Cancelar</Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setConfirm('zero')}><Trash2 className="h-4 w-4" /> Reiniciar desde cero</Button>
          )}
          <Button variant="subtle" onClick={() => { onResetDemo(); toast('Datos demo restaurados', 'cyan'); }}><RotateCcw className="h-4 w-4" /> Restaurar demo</Button>
        </div>
      </Card>
    </div>
  );
}

function Row({ label, hint, children }) {
  return (
    <div className="flex flex-col gap-2 border-b border-white/5 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm text-zinc-200">{label}</p>
        {hint && <p className="text-[11px] text-zinc-500">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
