import { V2Alert, V2Badge, V2EmptyState, V2ScorePill } from './primitives';
import type { UiScreenState } from './types';

export type HistoryModeFilter = 'all' | 'exam' | 'practice';

export interface HistoryFrameProps {
  uiState?: UiScreenState;
  modeFilter?: HistoryModeFilter;
}

const SAMPLE_TREND = [
  { label: '01/12', score: 62 },
  { label: '02/12', score: 68 },
  { label: '03/12', score: 70 },
  { label: '04/12', score: 78 },
];

export function HistoryFrame({
  uiState = 'default',
  modeFilter = 'all',
}: HistoryFrameProps) {
  const isFocus = uiState === 'focus';

  if (uiState === 'loading') {
    return (
      <section aria-label="Lịch sử phỏng vấn (đang tải)" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="flex justify-between items-center">
          <div className="dm-skeleton h-8 w-56" />
          <div className="dm-skeleton h-10 w-64" />
        </div>
        <div className="dm-card p-6 space-y-3">
          <div className="dm-skeleton h-5 w-48" />
          <div className="dm-skeleton h-40 w-full" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="dm-card p-4 dm-skeleton h-20 w-full" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Lịch sử buổi phỏng vấn V2" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-ink">Lịch sử luyện phỏng vấn</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Theo dõi xu hướng điểm thang 100 của các buổi Thi thật và xem lại báo cáo chi tiết mọi buổi đã làm.
          </p>
        </div>

        {/* Mode filter segmented control */}
        <div
          role="tablist"
          aria-label="Lọc theo chế độ phỏng vấn"
          className="inline-flex rounded-lg border border-hairline-strong bg-surface-subtle p-1 self-start sm:self-auto"
        >
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'exam', label: 'Thi thật' },
              { id: 'practice', label: 'Ôn tập' },
            ] as const
          ).map((tab) => {
            const active = modeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  active ? 'bg-card text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                } ${isFocus && active ? 'ring-2 ring-ring' : ''}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {uiState === 'error' ? (
        <V2Alert
          tone="danger"
          title="Không thể tải danh sách lịch sử"
          message="Kết nối tới cơ sở dữ liệu bị gián đoạn. Vui lòng thử tải lại."
          action={
            <button type="button" className="dm-btn-primary text-xs px-3 min-h-[38px]">
              Thử lại
            </button>
          }
        />
      ) : null}

      {uiState === 'empty' ? (
        <V2EmptyState
          title="Chưa có buổi phỏng vấn nào ở bộ lọc này"
          description="Hoàn thành buổi Ôn tập hoặc Thi thật đầu tiên để hệ thống lưu báo cáo và vẽ biểu đồ tiến bộ thang 100."
          action={
            <button type="button" className="dm-btn-accent">
              Bắt đầu buổi phỏng vấn đầu tiên
            </button>
          }
        />
      ) : (
        <>
          {/* Progress chart (Exam only; hidden with notice when filtering Practice) */}
          {modeFilter === 'practice' ? (
            <div className="rounded-lg border border-hairline bg-surface-subtle px-4 py-3.5 text-sm text-ink-secondary">
              Biểu đồ tiến bộ chỉ tính các buổi <strong className="text-ink">Thi thật</strong> (chuyển bộ lọc sang <em>Tất cả</em> hoặc <em>Thi thật</em> để xem biểu đồ).
            </div>
          ) : (
            <div className="dm-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-headline-sm text-ink">Biểu đồ tiến bộ (Thi thật · thang 100)</h2>
                  <p className="text-xs text-ink-secondary">
                    Không tính các buổi Ôn tập · Buổi V1 cũ tự quy đổi sang thang 100 khi hiển thị.
                  </p>
                </div>
                <V2Badge tone="practice">Fullstack · Fresher: +8 điểm</V2Badge>
              </div>

              {/* Clean minimalist SVG line chart (0-100) */}
              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 600 170" className="w-full h-40 min-w-[320px]" role="img" aria-label="Biểu đồ tiến bộ điểm Thi thật từ 62 đến 78 trên 100">
                  {[25, 50, 75, 100].map((v) => {
                    const y = 145 - (v / 100) * 120;
                    return (
                      <g key={v}>
                        <line x1="42" y1={y} x2="580" y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                        <text x="34" y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                          {v}
                        </text>
                      </g>
                    );
                  })}
                  <polyline
                    fill="none"
                    stroke="#1D4ED8"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    points="80,70.6 240,63.4 400,61.0 540,51.4"
                  />
                  {SAMPLE_TREND.map((pt, i) => {
                    const xs = [80, 240, 400, 540];
                    const x = xs[i];
                    const y = 145 - (pt.score / 100) * 120;
                    return (
                      <g key={pt.label}>
                        <circle cx={x} cy={y} r="4.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={x} y={y - 10} textAnchor="middle" className="fill-slate-900 text-[11px] font-mono font-semibold">
                          {pt.score}
                        </text>
                        <text x={x} y="164" textAnchor="middle" className="fill-slate-500 text-[11px] font-mono">
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Session list */}
          <div className="space-y-3">
            {[
              {
                id: 's-1',
                date: '04/12/2026 · 21:15',
                mode: 'exam' as const,
                role: 'Fullstack',
                level: 'Fresher',
                lang: 'VI',
                skills: 'React, Node.js, SQL, Flutter (AI)',
                progress: '5/5 câu',
                score: 78,
                delta: '+8',
              },
              {
                id: 's-2',
                date: '04/12/2026 · 19:40',
                mode: 'practice' as const,
                role: 'Frontend',
                level: 'Intern',
                lang: 'EN',
                skills: 'JavaScript/TypeScript, React, HTML/CSS',
                progress: '5/5 câu',
                score: 84,
                delta: null,
              },
              {
                id: 's-3',
                date: '03/12/2026 · 20:05',
                mode: 'exam' as const,
                role: 'Fullstack',
                level: 'Fresher',
                lang: 'VI',
                skills: 'V1 Legacy (quy đổi 3.5/5)',
                progress: '5/5 câu',
                score: 70,
                delta: '+2',
              },
            ]
              .filter((s) => modeFilter === 'all' || s.mode === modeFilter)
              .map((s) => (
                <article
                  key={s.id}
                  className={`dm-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:border-hairline-strong transition-colors ${
                    isFocus && s.id === 's-1' ? 'ring-2 ring-ring ring-offset-2' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <V2Badge tone={s.mode === 'practice' ? 'practice' : 'exam'}>
                        {s.mode === 'practice' ? 'Ôn tập' : 'Thi thật'}
                      </V2Badge>
                      <span className="text-sm font-semibold text-ink">
                        {s.role} · {s.level}
                      </span>
                      <V2Badge tone="neutral">{s.lang}</V2Badge>
                      <span className="font-mono text-xs text-ink-subtle">{s.progress}</span>
                    </div>
                    <p className="text-xs text-ink-secondary truncate">{s.skills}</p>
                    <p className="font-mono text-[11px] text-ink-subtle">{s.date}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <V2ScorePill score={s.score} />
                      {s.delta ? (
                        <span className="font-mono text-xs font-semibold text-practice">{s.delta}</span>
                      ) : null}
                    </div>
                    <button type="button" className="dm-btn-outline text-xs px-3 min-h-[38px]">
                      Xem báo cáo
                    </button>
                  </div>
                </article>
              ))}
          </div>
        </>
      )}
    </section>
  );
}
