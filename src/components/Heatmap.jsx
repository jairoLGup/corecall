import { dayKey } from '../utils/storage.js';

/** Heatmap de constancia de 90 días (columnas = semanas). */
export default function Heatmap({ activeDays = [], history = [], days = 90 }) {
  const perDay = {};
  history.forEach((h) => {
    const k = dayKey(new Date(h.date));
    perDay[k] = (perDay[k] || 0) + (h.metrics?.userSpeakSec || 60);
  });
  activeDays.forEach((k) => { if (!perDay[k]) perDay[k] = 30; });

  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  // Alinear al lunes
  const offset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - offset);

  const cells = [];
  const d = new Date(start);
  while (d <= end) {
    const k = dayKey(d);
    cells.push({ k, v: perDay[k] || 0, future: false });
    d.setDate(d.getDate() + 1);
  }
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const active = Object.keys(perDay).length;

  const color = (v) => {
    if (!v) return 'bg-white/[0.05]';
    if (v < 120) return 'bg-[#14FFEC]/25';
    if (v < 300) return 'bg-[#14FFEC]/50';
    if (v < 600) return 'bg-[#14FFEC]/75';
    return 'bg-[#14FFEC]';
  };

  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto pb-1">
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {w.map((c) => (
              <div key={c.k} title={`${c.k} · ${Math.round(c.v / 60)} min`} className={`h-3 w-3 rounded-[4px] ${color(c.v)} ${c.k === dayKey() ? 'ring-1 ring-white/60' : ''}`} />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
        <span className="tnum">{active} días activos en 90</span>
        <span className="flex items-center gap-1">Menos
          {['bg-white/[0.05]', 'bg-[#14FFEC]/25', 'bg-[#14FFEC]/50', 'bg-[#14FFEC]/75', 'bg-[#14FFEC]'].map((c) => <span key={c} className={`h-2.5 w-2.5 rounded-[3px] ${c}`} />)}
        Más</span>
      </div>
    </div>
  );
}
