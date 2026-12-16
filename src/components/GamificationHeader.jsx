import { motion } from 'framer-motion';
import { Flame, Clock, Volume2, VolumeX, Trophy } from 'lucide-react';
import { rankFor, levelFor, computeStreak, nextMilestone } from '../utils/gamification.js';

export default function GamificationHeader({ profile, muted, onToggleMute }) {
  const { current, next } = rankFor(profile.xp);
  const lvl = levelFor(profile.xp);
  const streak = computeStreak(profile.activeDays);
  const minutes = Math.floor(profile.totalSpeakSec / 60);
  const nm = nextMilestone(profile.totalSpeakSec);

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-[#18181B]/80 backdrop-blur-xl safe-top">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-8">
        {/* Nivel + rango */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#14FFEC]/25 to-[#8B5CF6]/20 border border-white/10">
            <span className="text-sm font-extrabold tnum">{lvl.level}</span>
            <Trophy className="absolute -right-1 -top-1 h-4 w-4 text-amber-300" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-bold">{current.name}</span>
              <span className="text-[11px] text-zinc-500 tnum">{profile.xp} XP</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#14FFEC] to-[#38BDF8]"
                initial={false}
                animate={{ width: `${Math.max(4, lvl.pct * 100)}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
            </div>
            <p className="mt-1 hidden text-[10px] text-zinc-500 sm:block tnum">
              {lvl.into}/{lvl.needed} al nivel {lvl.level + 1}{next ? ` · ${next.min - profile.xp} XP para ${next.name}` : ''}
            </p>
          </div>
        </div>

        {/* Racha */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2" title="Racha diaria">
          <Flame className={`h-4 w-4 ${streak ? 'text-orange-400' : 'text-zinc-600'}`} fill={streak ? 'currentColor' : 'none'} />
          <span className="text-sm font-bold tnum">{streak}</span>
        </div>

        {/* Minutos reales hablados */}
        <div className="hidden items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 sm:flex" title={nm ? `Próximo hito: ${nm} min` : 'Minutos reales hablados en inglés'}>
          <Clock className="h-4 w-4 text-[#14FFEC]" />
          <span className="text-sm font-bold tnum">{minutes}</span>
          <span className="text-[11px] text-zinc-500">min hablados</span>
        </div>

        <button
          onClick={onToggleMute}
          className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/5 text-zinc-300 hover:text-white"
          aria-label={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
