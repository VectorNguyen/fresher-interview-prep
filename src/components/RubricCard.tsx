import { formatScore } from '../lib/formatters';

interface RubricCardProps {
  title: string;
  weightLabel: string;
  icon: string;
  score: number | null;
}

export function RubricCard({ title, weightLabel, icon, score }: RubricCardProps) {
  const percent = score === null ? 0 : Math.max(0, Math.min(100, (score / 5) * 100));
  return (
    <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-surface-container text-primary">
            <span className="material-symbols-outlined text-[20px]">{icon}</span>
          </div>
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">{title}</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">{weightLabel}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="font-headline-md text-headline-md text-primary font-bold">{formatScore(score)}</span>
          <span className="font-body-sm text-body-sm text-on-surface-variant"> / 5.0</span>
        </div>
      </div>
      <div className="mt-3 w-full bg-surface-container rounded-full h-2 overflow-hidden">
        <div className="bg-primary-container h-full rounded-full transition-all duration-700" style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
}
