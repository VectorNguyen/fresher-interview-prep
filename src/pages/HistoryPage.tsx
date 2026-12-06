import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toScore100OrNull } from '../../shared/scoring';
import type { HistoryMetrics, Level, Role, SessionMode } from '../../shared/types';
import { AppLayout } from '../components/AppLayout';
import { HistoryTrendChart } from '../components/HistoryTrendChart';
import { V2Alert, V2Badge, V2EmptyState } from '../components/v2/primitives';
import { apiFetch } from '../lib/api';
import {
  CRITERION_LABELS,
  LEVEL_LABELS,
  MODE_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
  formatDateTimeVN,
} from '../lib/formatters';
import {
  buildHistoryState,
  formatDelta100,
  type HistoryFilterState,
  type HistoryRow,
  type HistoryTableRow,
} from '../lib/historyLogic';
import { listHistorySessions } from '../lib/sessionData';

const ALL_FILTER: HistoryFilterState = { mode: 'all', role: 'all', level: 'all' };

function deltaToneClass(delta: number | null): string {
  if (delta === null || delta === 0) return 'text-ink-subtle';
  return delta > 0 ? 'text-practice font-semibold' : 'text-danger font-semibold';
}

export function HistoryPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<HistoryFilterState>(ALL_FILTER);
  const [regradingId, setRegradingId] = useState<string | null>(null);
  const [regradeError, setRegradeError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listHistorySessions()
      .then((data) => active && setRows(data))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : 'Không tải được lịch sử.'));
    return () => {
      active = false;
    };
  }, []);

  const retry = useCallback(() => {
    setError(null);
    setRows(null);
    listHistorySessions().then(setRows, (e: unknown) =>
      setError(e instanceof Error ? e.message : 'Không tải được lịch sử.')
    );
  }, []);

  const state = useMemo(() => (rows === null ? null : buildHistoryState(rows, filter)), [rows, filter]);

  const recover = async (sessionId: string) => {
    if (regradingId) return;
    setRegradingId(sessionId);
    setRegradeError(null);
    try {
      await apiFetch(`/api/sessions/${sessionId}/regrade`, { body: { reason: 'recover_failed' } });
      navigate(`/reports/${sessionId}`);
    } catch (e) {
      setRegradeError(e instanceof Error ? e.message : 'Không tạo lại được báo cáo. Vui lòng thử lại.');
      setRegradingId(null);
    }
  };

  const showFilters = state !== null && state.kind !== 'empty';

  return (
    <AppLayout>
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-headline-lg-mobile sm:text-headline-lg text-ink">Lịch sử &amp; Tiến bộ</h1>
            <p className="text-sm text-ink-secondary">
              Theo dõi toàn bộ buổi Ôn tập &amp; Thi thật thang 100. Chỉ số tiến bộ &amp; biểu đồ chỉ tính các buổi Thi
              thật.
            </p>
          </div>
          {showFilters ? <Filters filter={filter} onChange={setFilter} /> : null}
        </div>

        {error ? (
          <V2Alert
            tone="danger"
            title="Không tải được lịch sử"
            message={error}
            action={
              <button className="dm-btn-primary" onClick={retry} type="button">
                Thử lại
              </button>
            }
          />
        ) : null}

        {!error && state === null ? (
          <div className="space-y-4" aria-busy="true" role="status">
            <span className="sr-only">Đang tải lịch sử...</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="dm-skeleton h-24" />
              ))}
            </div>
            <div className="dm-skeleton h-56 w-full" />
          </div>
        ) : null}

        {state?.kind === 'empty' ? (
          <V2EmptyState
            title="Bạn chưa có buổi phỏng vấn nào"
            description="Hoàn thành buổi đầu tiên để bắt đầu theo dõi điểm thang 100 và tiến bộ theo 3 tiêu chí."
            action={
              <Link className="dm-btn-accent" to="/setup">
                Bắt đầu buổi phỏng vấn đầu tiên
              </Link>
            }
          />
        ) : null}

        {state?.kind === 'filter_empty' ? (
          <V2EmptyState
            title="Không có buổi nào khớp bộ lọc"
            description="Thử chọn lại Chế độ, Vị trí hoặc Mức độ để xem toàn bộ lịch sử."
            action={
              <button className="dm-btn-outline" onClick={() => setFilter(ALL_FILTER)} type="button">
                Xóa bộ lọc
              </button>
            }
          />
        ) : null}

        {state?.kind === 'list' ? (
          <>
            {regradeError ? <V2Alert tone="danger" title="Không tạo lại được báo cáo" message={regradeError} /> : null}

            {/* Exam-only KPI cards & Trend Chart */}
            {state.showExamAnalytics ? (
              <>
                <ExamSummaryCards metrics={state.metrics} />
                <section className="dm-card p-5 space-y-3" aria-label="Biểu đồ xu hướng Thi thật">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-headline-sm text-ink">Xu hướng điểm Thi thật (thang 0–100)</h2>
                    <V2Badge tone="exam">Chỉ tính buổi Thi thật</V2Badge>
                  </div>
                  {state.showChart ? (
                    <HistoryTrendChart points={state.metrics.trendPoints} />
                  ) : (
                    <p className="text-sm text-ink-secondary py-4 text-center bg-surface-subtle rounded-lg border border-hairline">
                      {state.chartNote}
                    </p>
                  )}
                </section>
              </>
            ) : (
              <V2Alert
                tone="accent"
                title="Đang lọc chế độ Ôn tập"
                message={state.chartNote ?? ''}
              />
            )}

            {/* Session list (desktop table + mobile cards, 0 overflow on 375px) */}
            <section className="dm-card overflow-hidden" aria-label="Danh sách buổi phỏng vấn">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-2">
                <h2 className="text-headline-sm text-ink">Danh sách buổi phỏng vấn ({state.rows.length})</h2>
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-hairline bg-surface-subtle text-xs text-ink-secondary">
                      <th className="py-3 px-4 font-semibold">Ngày</th>
                      <th className="py-3 px-4 font-semibold">Chế độ / Ngôn ngữ</th>
                      <th className="py-3 px-4 font-semibold">Vị trí &amp; Kỹ năng</th>
                      <th className="py-3 px-4 font-semibold">Trạng thái</th>
                      <th className="py-3 px-4 font-semibold">Trả lời</th>
                      <th className="py-3 px-4 font-semibold">Điểm</th>
                      <th className="py-3 px-4 font-semibold">Tiến bộ</th>
                      <th className="py-3 px-4 font-semibold text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {state.rows.map((r) => (
                      <tr key={r.id} className="hover:bg-surface-subtle/50">
                        <td className="py-3 px-4 font-mono text-xs text-ink-secondary whitespace-nowrap">
                          {formatDateTimeVN(r.startedAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <V2Badge tone={r.mode === 'practice' ? 'practice' : 'exam'}>
                              {MODE_LABELS[r.mode]}
                            </V2Badge>
                            <V2Badge tone="neutral">{r.language.toUpperCase()}</V2Badge>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-ink">
                            {ROLE_LABELS[r.role]} · {LEVEL_LABELS[r.level]}
                          </p>
                          {r.selectedSkills.length > 0 ? (
                            <p className="text-xs text-ink-subtle truncate max-w-[220px]">
                              {r.selectedSkills.join(', ')}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <V2Badge tone={r.status === 'grading_failed' ? 'danger' : 'neutral'}>
                            {STATUS_LABELS[r.status]}
                          </V2Badge>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-ink">
                          {r.answeredCount}/{r.targetQuestionCount}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-ink whitespace-nowrap">
                          {r.totalScore100 !== null ? `${r.totalScore100}/100` : '--'}
                        </td>
                        <td className={`py-3 px-4 font-mono text-xs whitespace-nowrap ${deltaToneClass(r.delta)}`}>
                          {formatDelta100(r.delta)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <RowAction row={r} busy={regradingId === r.id} onRecover={recover} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-hairline">
                {state.rows.map((r) => (
                  <div key={r.id} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <V2Badge tone={r.mode === 'practice' ? 'practice' : 'exam'}>{MODE_LABELS[r.mode]}</V2Badge>
                        <V2Badge tone="neutral">{r.language.toUpperCase()}</V2Badge>
                      </div>
                      <span className="font-mono text-sm font-bold text-ink">
                        {r.totalScore100 !== null ? `${r.totalScore100}/100` : '--'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
                      <span className="font-medium text-ink">
                        {ROLE_LABELS[r.role]} · {LEVEL_LABELS[r.level]}
                      </span>
                      <span className="font-mono">{formatDateTimeVN(r.startedAt)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-ink-subtle">
                        {STATUS_LABELS[r.status]} · {r.answeredCount}/{r.targetQuestionCount} câu
                      </span>
                      <RowAction row={r} busy={regradingId === r.id} onRecover={recover} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}
      </div>
    </AppLayout>
  );
}

function Filters({
  filter,
  onChange,
}: {
  filter: HistoryFilterState;
  onChange: (next: HistoryFilterState) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="region" aria-label="Bộ lọc lịch sử">
      <select
        aria-label="Lọc chế độ"
        className="dm-input w-auto min-h-[40px] py-1.5 text-sm"
        value={filter.mode ?? 'all'}
        onChange={(e) => onChange({ ...filter, mode: e.target.value as SessionMode | 'all' })}
      >
        <option value="all">Tất cả chế độ</option>
        <option value="exam">Thi thật</option>
        <option value="practice">Ôn tập</option>
      </select>

      <select
        aria-label="Lọc vị trí"
        className="dm-input w-auto min-h-[40px] py-1.5 text-sm"
        value={filter.role}
        onChange={(e) => onChange({ ...filter, role: e.target.value as Role | 'all' })}
      >
        <option value="all">Tất cả vị trí</option>
        <option value="frontend">Frontend</option>
        <option value="backend">Backend</option>
        <option value="fullstack">Fullstack</option>
        <option value="mobile">Mobile</option>
        <option value="devops">DevOps</option>
      </select>

      <select
        aria-label="Lọc mức độ"
        className="dm-input w-auto min-h-[40px] py-1.5 text-sm"
        value={filter.level}
        onChange={(e) => onChange({ ...filter, level: e.target.value as Level | 'all' })}
      >
        <option value="all">Tất cả mức độ</option>
        <option value="intern">Intern</option>
        <option value="fresher">Fresher</option>
      </select>
    </div>
  );
}

function ExamSummaryCards({ metrics }: { metrics: HistoryMetrics }) {
  const latest100 = toScore100OrNull(metrics.latestScore);
  const acc100 = toScore100OrNull(metrics.avgAccuracy);
  const str100 = toScore100OrNull(metrics.avgStructure);
  const ex100 = toScore100OrNull(metrics.avgExamples);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Tổng quan Thi thật">
      <div className="dm-card p-4 space-y-1">
        <p className="text-xs text-ink-secondary">Buổi Thi thật gần nhất</p>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-2xl font-bold text-ink">
            {latest100 !== null ? `${latest100}/100` : '--'}
          </span>
          <span className={`font-mono text-xs ${deltaToneClass(metrics.latestDeltaSameRoleLevel)}`}>
            {formatDelta100(metrics.latestDeltaSameRoleLevel)}
          </span>
        </div>
        <p className="text-[11px] text-ink-subtle">So với buổi Thi thật trước cùng vị trí–mức độ</p>
      </div>

      <div className="dm-card p-4 space-y-1">
        <p className="text-xs text-ink-secondary">Trung bình 3 tiêu chí</p>
        <p className="font-mono text-sm font-semibold text-ink">
          {acc100 !== null ? `${acc100} · ${str100} · ${ex100}` : '--'}
        </p>
        <p className="text-[11px] text-ink-subtle">Đúng KT · Cấu trúc · Ví dụ (/100)</p>
      </div>

      <div className="dm-card p-4 space-y-1">
        <p className="text-xs text-ink-secondary">Tiêu chí yếu nhất</p>
        <p className="text-base font-bold text-ink">
          {metrics.weakestCriterion ? CRITERION_LABELS[metrics.weakestCriterion] : '--'}
        </p>
        <p className="text-[11px] text-ink-subtle">Ưu tiên cải thiện ở buổi Thi thật tới</p>
      </div>

      <div className="dm-card p-4 space-y-1">
        <p className="text-xs text-ink-secondary">Số buổi Thi thật đã xong</p>
        <p className="font-mono text-2xl font-bold text-ink">{metrics.finishedCount}</p>
        <p className="text-[11px] text-ink-subtle">
          {metrics.avgCompletionRatio !== null
            ? `Hoàn thành TB: ${Math.round(metrics.avgCompletionRatio * 100)}% câu`
            : 'Chưa có buổi Thi thật hoàn thành'}
        </p>
      </div>
    </div>
  );
}

function RowAction({
  row,
  busy,
  onRecover,
}: {
  row: HistoryTableRow;
  busy: boolean;
  onRecover: (id: string) => Promise<void>;
}) {
  if (row.action === 'continue') {
    return (
      <Link className="text-xs font-semibold text-accent hover:underline" to={`/sessions/${row.id}`}>
        Làm tiếp →
      </Link>
    );
  }
  if (row.action === 'regrade') {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => void onRecover(row.id)}
        className="text-xs font-semibold text-danger hover:underline disabled:opacity-50"
      >
        {busy ? 'Đang tạo...' : 'Tạo lại báo cáo'}
      </button>
    );
  }
  return (
    <Link className="text-xs font-semibold text-accent hover:underline" to={`/reports/${row.id}`}>
      Xem báo cáo →
    </Link>
  );
}

export default HistoryPage;
