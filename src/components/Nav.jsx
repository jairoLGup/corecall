import { Phone, History, Settings2, LayoutGrid } from 'lucide-react';
import { motion } from 'framer-motion';

export const NAV_ITEMS = [
  { id: 'lobby', label: 'Escenarios', icon: LayoutGrid },
  { id: 'history', label: 'Historial', icon: History },
  { id: 'settings', label: 'Ajustes', icon: Settings2 },
];

export function Sidebar({ view, onChange, minutes }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/5 bg-[#141416] px-4 py-6 md:flex lg:w-64">
      <div className="mb-8 flex items-center gap-2.5 px-2">
        <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-[#14FFEC] text-[#0b0b0d] shadow-[0_0_24px_rgba(20,255,236,0.35)]">
          <Phone className="h-4 w-4" strokeWidth={2.4} />
        </div>
        <div>
          <p className="text-[15px] font-extrabold tracking-tight">CoreCall</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Voice-first English</p>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((it) => {
          const active = view === it.id;
          const I = it.icon;
          return (
            <button
              key={it.id}
              onClick={() => onChange(it.id)}
              className={`relative flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-semibold transition ${active ? 'text-white' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-200'}`}
            >
              {active && <motion.span layoutId="side-active" className="absolute inset-0 rounded-2xl border border-white/10 bg-white/[0.07]" />}
              <I className={`relative h-4 w-4 ${active ? 'text-[#14FFEC]' : ''}`} />
              <span className="relative">{it.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="mt-auto rounded-3xl border border-white/10 bg-gradient-to-br from-[#14FFEC]/10 to-transparent p-4">
        <p className="text-[11px] uppercase tracking-wider text-zinc-500">Inglés real hablado</p>
        <p className="mt-1 text-2xl font-extrabold tnum">{minutes}<span className="ml-1 text-sm font-semibold text-zinc-400">min</span></p>
        <p className="mt-1 text-[11px] leading-snug text-zinc-500">Cada minuto cuenta solo cuando hablas tú.</p>
      </div>
    </aside>
  );
}

export function BottomNav({ view, onChange }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#18181B]/90 backdrop-blur-xl safe-bottom md:hidden">
      <div className="mx-auto flex max-w-md justify-around px-2 pt-2">
        {NAV_ITEMS.map((it) => {
          const active = view === it.id;
          const I = it.icon;
          return (
            <button key={it.id} onClick={() => onChange(it.id)} className="flex flex-1 flex-col items-center gap-1 py-1">
              <span className={`grid h-8 w-14 place-items-center rounded-full transition ${active ? 'bg-[#14FFEC]/15 text-[#14FFEC]' : 'text-zinc-500'}`}>
                <I className="h-5 w-5" />
              </span>
              <span className={`text-[10px] font-semibold ${active ? 'text-zinc-100' : 'text-zinc-500'}`}>{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
