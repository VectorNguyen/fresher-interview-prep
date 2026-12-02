import type { ReportRubricItem } from '../data/placeholder';

interface RubricCardProps {
  item: ReportRubricItem;
}

export function RubricCard({ item }: RubricCardProps) {
  return (
    <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.iconContainerClass}`}
          >
            <span className="material-symbols-outlined text-[20px]">
              {item.icon}
            </span>
          </div>
          <div>
            <h4 className="font-headline-sm text-headline-sm text-on-surface">
              {item.title}
            </h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {item.subtitle}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="font-headline-md text-headline-md text-primary font-bold">
            {item.score}
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            / 5.0
          </span>
        </div>
      </div>
      <div className="mt-3 w-full bg-surface-container rounded-full h-2 overflow-hidden">
        <div
          className={`${item.barClass} h-full rounded-full transition-all duration-700`}
          style={{ width: `${item.percent}%` }}
        ></div>
      </div>
      <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low p-2.5 rounded-lg">
        {item.summary}
      </p>
    </div>
  );
}
