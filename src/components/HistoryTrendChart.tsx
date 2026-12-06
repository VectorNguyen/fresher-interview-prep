import { useState } from 'react';
import { score5To100, trendTooltip, type HistoryTrendPoint, type TrendSeriesKey } from '../lib/historyLogic';
import { formatDateVN } from '../lib/formatters';

/** Biểu đồ đường SVG thuần (Swiss Editorial Slate): Điểm tổng + 3 tiêu chí trên trục Y 0–100 (chỉ Thi thật). */

const WIDTH = 640;
const HEIGHT = 260;
const PAD = { top: 16, right: 20, bottom: 36, left: 42 };
const PLOT_W = WIDTH - PAD.left - PAD.right;
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;
const Y_TICKS = [0, 20, 40, 60, 80, 100];

const SERIES: Array<{ key: TrendSeriesKey; label: string; color: string; dash?: string; width: number }> = [
  { key: 'total', label: 'Điểm tổng', color: '#1D4ED8', width: 3 },
  { key: 'accuracy', label: 'Độ đúng kỹ thuật', color: '#0F766E', width: 2 },
  { key: 'structure', label: 'Cấu trúc trình bày', color: '#B45309', width: 2, dash: '6 4' },
  { key: 'examples', label: 'Ví dụ cụ thể', color: '#475569', width: 2, dash: '2 4' },
];

function value100Of(p: HistoryTrendPoint, key: TrendSeriesKey): number {
  if (key === 'total') return score5To100(p.totalScore);
  if (key === 'accuracy') return score5To100(p.avgAccuracy);
  if (key === 'structure') return score5To100(p.avgStructure);
  return score5To100(p.avgExamples);
}

function xAt(i: number, n: number): number {
  return PAD.left + (n <= 1 ? PLOT_W / 2 : (i / (n - 1)) * PLOT_W);
}

function yAt(v100: number): number {
  return PAD.top + PLOT_H - (Math.max(0, Math.min(100, v100)) / 100) * PLOT_H;
}

export function HistoryTrendChart({ points }: { points: HistoryTrendPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const n = points.length;
  const slot = n <= 1 ? PLOT_W : PLOT_W / (n - 1);
  const activePoint = active === null ? null : points[active];
  const tip = activePoint ? trendTooltip(activePoint) : null;
  const tipLeftPct = active === null ? 0 : (xAt(active, n) / WIDTH) * 100;

  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary" aria-hidden="true">
        {SERIES.map((s) => (
          <li className="flex items-center gap-1.5" key={s.key}>
            <svg height="8" width="20">
              <line stroke={s.color} strokeDasharray={s.dash} strokeWidth={s.width} x1="0" x2="20" y1="4" y2="4" />
            </svg>
            {s.label}
          </li>
        ))}
      </ul>
      <div className="relative" onMouseLeave={() => setActive(null)}>
        <svg
          aria-label={`Biểu đồ xu hướng điểm thang 100 qua ${n} buổi Thi thật`}
          className="w-full h-auto"
          role="img"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        >
          {Y_TICKS.map((t) => (
            <g key={t}>
              <line stroke="#E2E8F0" strokeWidth="1" x1={PAD.left} x2={WIDTH - PAD.right} y1={yAt(t)} y2={yAt(t)} />
              <text fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace" textAnchor="end" x={PAD.left - 8} y={yAt(t) + 4}>
                {t}
              </text>
            </g>
          ))}
          {points.map((p, i) => (
            <text
              fill="#64748B"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              key={p.sessionId}
              textAnchor="middle"
              x={xAt(i, n)}
              y={HEIGHT - 12}
            >
              {formatDateVN(p.dateIso).slice(0, 5)}
            </text>
          ))}
          {active !== null ? (
            <line
              stroke="#94A3B8"
              strokeDasharray="4 4"
              x1={xAt(active, n)}
              x2={xAt(active, n)}
              y1={PAD.top}
              y2={PAD.top + PLOT_H}
            />
          ) : null}
          {SERIES.map((s) => (
            <g key={s.key}>
              <polyline
                fill="none"
                points={points.map((p, i) => `${xAt(i, n)},${yAt(value100Of(p, s.key))}`).join(' ')}
                stroke={s.color}
                strokeDasharray={s.dash}
                strokeLinejoin="round"
                strokeWidth={s.width}
              />
              {points.map((p, i) => (
                <circle
                  cx={xAt(i, n)}
                  cy={yAt(value100Of(p, s.key))}
                  fill={active === i ? s.color : '#FFFFFF'}
                  key={p.sessionId}
                  r={active === i ? 5 : 3.5}
                  stroke={s.color}
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
          {points.map((p, i) => {
            const t = trendTooltip(p);
            return (
              <rect
                aria-label={`${t.date}, ${t.lengthLabel}, ${t.ratioLabel}, ${t.scores
                  .map((s) => `${s.label} ${s.value}`)
                  .join(', ')}`}
                className="cursor-pointer focus:outline-none"
                fill={active === i ? 'rgba(29,78,216,0.06)' : 'transparent'}
                height={PLOT_H}
                key={p.sessionId}
                onBlur={() => setActive(null)}
                onFocus={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                role="button"
                tabIndex={0}
                width={slot}
                x={xAt(i, n) - slot / 2}
                y={PAD.top}
              />
            );
          })}
        </svg>
        {tip ? (
          <div
            className="pointer-events-none absolute top-2 z-10 w-56 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-white shadow-lg text-xs"
            role="tooltip"
            style={{ left: `clamp(7rem, ${tipLeftPct}%, calc(100% - 7rem))` }}
          >
            <p className="font-semibold font-mono">{tip.date}</p>
            <p className="text-white/80">
              {tip.lengthLabel} · {tip.ratioLabel}
            </p>
            <ul className="mt-1.5 space-y-0.5">
              {tip.scores.map((s) => (
                <li className="flex justify-between gap-3" key={s.key}>
                  <span className="text-white/80">{s.label}</span>
                  <span className="font-mono font-semibold">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
