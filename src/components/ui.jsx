import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee, Hotel, Dumbbell, Droplets, Plane, GraduationCap, PartyPopper, Code2, CreditCard, Car,
  Briefcase, Mic, Volume2, Sparkles, Phone,
} from 'lucide-react';

const ICONS = { Coffee, Hotel, Dumbbell, Droplets, Plane, GraduationCap, PartyPopper, Code2, CreditCard, Car, Briefcase, Mic, Volume2, Sparkles };
export function ScenarioIcon({ name, className = 'w-5 h-5' }) {
  const I = ICONS[name] || Phone;
  return <I className={className} strokeWidth={1.8} />;
}

export const LEVEL_COLORS = {
  A2: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
  B1: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
  B2: 'text-violet-300 bg-violet-400/10 border-violet-400/20',
  C1: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
};

export function LevelPill({ level, className = '' }) {
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold tracking-wide tnum ${LEVEL_COLORS[level] || 'text-zinc-300 border-white/10'} ${className}`}>{level}</span>;
}

export function Card({ className = '', children, ...rest }) {
  return (
    <div className={`rounded-3xl border border-white/10 bg-[#27272A]/80 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-sm ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...rest }) {
  const base = 'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold rounded-2xl transition active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14FFEC]/60';
  const sizes = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4 text-sm', lg: 'h-14 px-6 text-base' };
  const variants = {
    primary: 'bg-[#14FFEC] text-[#0b0b0d] hover:bg-[#5ffff3] shadow-[0_0_30px_rgba(20,255,236,0.25)]',
    ghost: 'bg-white/5 text-zinc-200 hover:bg-white/10 border border-white/10',
    danger: 'bg-[#F43F5E] text-white hover:bg-[#fb5a75]',
    subtle: 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5',
  };
  return <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...rest}>{children}</button>;
}

export function SectionTitle({ icon: Icon, title, subtitle, right }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <div>
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-zinc-100">
          {Icon && <Icon className="w-4 h-4 text-[#14FFEC]" />} {title}
        </h2>
        {subtitle && <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Toasts({ toasts }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-4 safe-top">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            className={`pointer-events-auto max-w-md rounded-2xl border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md ${
              t.tone === 'good' ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                : t.tone === 'bad' ? 'bg-rose-500/15 border-rose-400/30 text-rose-200'
                  : t.tone === 'cyan' ? 'bg-[#14FFEC]/10 border-[#14FFEC]/30 text-[#9ffff8]'
                    : 'bg-zinc-800/90 border-white/10 text-zinc-200'
            }`}
          >
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 rounded-full transition ${checked ? 'bg-[#14FFEC]' : 'bg-zinc-700'}`}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`inline-flex rounded-2xl bg-black/30 border border-white/10 p-1 ${className}`}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        const active = v === value;
        return (
          <button
            key={v}
            onClick={() => onChange(v)}
            className={`relative px-3 h-8 rounded-xl text-xs font-semibold transition ${active ? 'text-[#0b0b0d]' : 'text-zinc-400 hover:text-zinc-100'}`}
          >
            {active && <motion.span layoutId={`seg-${options.map((x) => (typeof x === 'string' ? x : x.value)).join('')}`} className="absolute inset-0 rounded-xl bg-[#14FFEC]" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="relative">{l}</span>
          </button>
        );
      })}
    </div>
  );
}

export function formatTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}
