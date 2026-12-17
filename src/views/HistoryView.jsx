import { useEffect, useRef, useState } from 'react';
import { History, Download, Upload, Trash2, Volume2, Vault, ChevronRight, CalendarDays, TrendingUp, EyeOff } from 'lucide-react';
import { Card, SectionTitle, LevelPill, formatDate, formatTime, Segmented } from '../components/ui.jsx';
import Heatmap from '../components/Heatmap.jsx';
import { VoiceEngine } from '../utils/voiceEngine.js';
import { voiceOptions } from '../utils/ttsClient.js';
import { downloadJSON, vaultExportPayload, fullBackupPayload } from '../utils/storage.js';

export default function HistoryView({ state, onOpenCall, onDeletePhrase, onImport, toast }) {
  const { history, vault, profile, settings } = state;
  const [tab, setTab] = useState('calls');
  const engineRef = useRef(null);
  const fileRef = useRef(null);
  useEffect(() => { engineRef.current = new VoiceEngine(); return () => engineRef.current?.destroy(); }, []);

  const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
  const chrono = [...sorted].reverse().slice(-12);
  const avgWpm = history.length ? Math.round(history.reduce((s, h) => s + (h.metrics?.wpm || 0), 0) / history.length) : 0;
  const eyesFree = history.filter((h) => h.metrics?.spies === 0).length;

  const importFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { onImport(await f.text()); } catch (err) { toast(err.message, 'bad'); }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Historial & Bóveda</h1>
        <p className="mt-1 text-sm text-zinc-400">Tu evolución real hablando y las frases que ya mejoraste.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Llamadas" value={history.length} />
        <Stat label="Minutos reales hablados" value={Math.floor(profile.totalSpeakSec / 60)} accent />
        <Stat label="WPM promedio" value={avgWpm} />
        <Stat label="Llamadas Ojos Libres" value={eyesFree} icon={EyeOff} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <SectionTitle icon={TrendingUp} title="Evolución" subtitle="Últimas 12 llamadas · barras = minutos hablados por ti · línea = WPM" />
          <EvolutionChart calls={chrono} />
        </Card>
        <Card className="p-5 lg:col-span-2">
          <SectionTitle icon={CalendarDays} title="Constancia · 90 días" />
          <Heatmap activeDays={profile.activeDays} history={history} />
        </Card>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Segmented value={tab} onChange={setTab} options={[{ value: 'calls', label: `Llamadas (${history.length})` }, { value: 'vault', label: `Bóveda (${vault.length})` }]} />
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importFile} />
          <button onClick={() => fileRef.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-semibold text-zinc-300 hover:bg-white/5" title="Importar respaldo completo"><Upload className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Importar</span></button>
          <button onClick={() => downloadJSON(`corecall-backup-${new Date().toISOString().slice(0, 10)}.json`, fullBackupPayload(state))} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-semibold text-zinc-300 hover:bg-white/5" title="Respaldo completo (sin API Key)"><Download className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Respaldo</span></button>
        </div>
      </div>

      {tab === 'calls' ? (
        <div className="space-y-2">
          {!sorted.length && <Card className="p-8 text-center text-sm text-zinc-500">Aún no hay llamadas. ¡Haz la primera!</Card>}
          {sorted.map((h) => {
            const ok = h.objectives?.filter((o) => o.achieved).length || 0;
            return (
              <button key={h.id} onClick={() => onOpenCall(h.id)} className="group flex w-full items-center gap-4 rounded-3xl border border-white/10 bg-[#27272A]/70 p-4 text-left transition hover:bg-[#2c2c30]">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-black/30 text-lg font-extrabold text-[#14FFEC] tnum">{h.score ?? '–'}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><p className="truncate font-semibold">{h.titulo}</p><LevelPill level={h.nivel} /></div>
                  <p className="mt-0.5 text-xs text-zinc-500 tnum">
                    {formatDate(h.date)} · {formatTime(h.metrics.durationSec)} · {h.metrics.wpm} WPM · {ok}/{h.objectives?.length || 3} obj.{h.metrics.spies === 0 ? ' · 👁️‍🗨️ Ojos libres' : ''}
                  </p>
                </div>
                <span className="hidden text-sm font-bold text-emerald-300 sm:block tnum">+{h.xp} XP</span>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-white" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold"><Vault className="h-4 w-4 text-[#14FFEC]" /> Bóveda Personal</p>
              <p className="mt-0.5 text-xs text-zinc-500">Exporta en formato <code className="text-zinc-400">core-phrases</code> para importarlo en CoreFluency o CoreLoop.</p>
            </div>
            <button disabled={!vault.length} onClick={() => downloadJSON(`corecall-boveda-${new Date().toISOString().slice(0, 10)}.json`, vaultExportPayload(vault))} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#14FFEC] px-4 text-xs font-bold text-black disabled:opacity-30">
              <Download className="h-4 w-4" /> Exportar JSON
            </button>
          </Card>
          {!vault.length && <Card className="p-8 text-center text-sm text-zinc-500">Guarda versiones nativas desde tus reportes con “+ Guardar Frase”.</Card>}
          {[...vault].reverse().map((v) => (
            <Card key={v.id} className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#14FFEC]">{v.native}</p>
                {v.original && <p className="mt-1 text-xs text-zinc-500 line-through decoration-zinc-600">{v.original}</p>}
                <p className="mt-1 text-[11px] text-zinc-600">{v.context} · {formatDate(v.date)}</p>
              </div>
              <button onClick={() => engineRef.current?.speak(v.native, voiceOptions(settings))} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-zinc-300 hover:text-[#14FFEC]" aria-label="Escuchar"><Volume2 className="h-4 w-4" /></button>
              <button onClick={() => onDeletePhrase(v.id)} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-zinc-500 hover:text-rose-400" aria-label="Eliminar"><Trash2 className="h-4 w-4" /></button>
            </Card>
          ))}
        </div>
      )}
      <History className="hidden" />
    </div>
  );
}

function Stat({ label, value, accent, icon: I }) {
  return (
    <div className={`rounded-3xl border p-4 ${accent ? 'border-[#14FFEC]/25 bg-[#14FFEC]/[0.07]' : 'border-white/10 bg-[#27272A]/70'}`}>
      <div className="flex items-center justify-between">
        <p className={`text-2xl font-extrabold tnum ${accent ? 'text-[#14FFEC]' : ''}`}>{value}</p>
        {I && <I className="h-4 w-4 text-zinc-500" />}
      </div>
      <p className="mt-1 text-[11px] text-zinc-500">{label}</p>
    </div>
  );
}

function EvolutionChart({ calls }) {
  if (calls.length < 1) return <p className="py-10 text-center text-sm text-zinc-500">Sin datos todavía.</p>;
  const W = 600, H = 200, P = 28;
  const maxMin = Math.max(1, ...calls.map((c) => (c.metrics.userSpeakSec || 0) / 60));
  const maxWpm = Math.max(60, ...calls.map((c) => c.metrics.wpm || 0));
  const step = (W - P * 2) / calls.length;
  const bw = Math.min(28, step * 0.55);
  const pts = calls.map((c, i) => [P + step * i + step / 2, H - P - ((c.metrics.wpm || 0) / maxWpm) * (H - P * 2)]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full" role="img" aria-label="Minutos hablados y WPM por llamada">
      {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={P} x2={W - P} y1={H - P - g * (H - P * 2)} y2={H - P - g * (H - P * 2)} stroke="rgba(255,255,255,0.05)" />)}
      {calls.map((c, i) => {
        const h = ((c.metrics.userSpeakSec || 0) / 60 / maxMin) * (H - P * 2);
        const x = P + step * i + step / 2 - bw / 2;
        return (
          <g key={c.id}>
            <rect x={x} y={H - P - h} width={bw} height={Math.max(2, h)} rx={6} fill="rgba(20,255,236,0.35)" />
            <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#71717A">{new Date(c.date).getDate()}/{new Date(c.date).getMonth() + 1}</text>
          </g>
        );
      })}
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#8B5CF6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="4" fill="#18181B" stroke="#8B5CF6" strokeWidth="2" />
          <text x={x} y={y - 9} textAnchor="middle" fontSize="10" fill="#C4B5FD">{calls[i].metrics.wpm}</text>
        </g>
      ))}
    </svg>
  );
}
