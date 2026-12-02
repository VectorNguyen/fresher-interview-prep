import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { HistoryTrendChart } from '../components/HistoryTrendChart';
import { apiFetch } from '../lib/api';
import {
  CRITERION_LABELS,
  formatDateTimeVN,
  formatScore,
  LEVEL_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
} from '../lib/formatters';
import { buildHistoryState, formatDelta, type HistoryFilterState, type HistoryRow, type HistoryTableRow } from '../lib/historyLogic';
import { listHistorySessions } from '../lib/sessionData';
import type { HistoryMetrics, Level, Role } from '../../shared/types';

const ALL_FILTER: HistoryFilterState = { role: 'all', level: 'all' };

const PRIMARY_BTN =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
const LINK_BTN = 'text-primary font-semibold hover:underline disabled:opacity-60 disabled:no-underline';

const STATUS_BADGE: Record<HistoryTableRow['status'], string> = {
  completed: 'bg-secondary-container text-on-surface',
  ended_early: 'bg-primary-fixed text-on-surface',
  in_progress: 'bg-surface-container-high text-on-surface',
  grading_failed: 'bg-error-container text-on-error-container',
  cancelled: 'bg-surface-container text-on-surface-variant',
};

function deltaClass(delta: number | null): string {
  if (delta === null || delta === 0) return 'text-on-surface-variant';
  return delta > 0 ? 'text-secondary' : 'text-error';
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
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Lịch sử &amp; Tiến bộ</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Theo dõi điểm các buổi phỏng vấn văn bản đã kết thúc và tiến bộ theo 3 tiêu chí.
            </p>
          </div>
          {showFilters && <Filters filter={filter} onChange={setFilter} />}
        </div>

        {error && (
          <div
            className="p-4 rounded-xl bg-error-container text-on-error-container flex flex-wrap items-center justify-between gap-3"
            role="alert"
          >
            <span>Không tải được lịch sử: {error}</span>
            <button className={PRIMARY_BTN} onClick={retry} type="button">
              Thử lại
            </button>
          </div>
        )}

        {!error && state === null && <HistorySkeleton />}

        {state?.kind === 'empty' && (
          <div className="p-8 rounded-xl bg-surface-container-lowest shadow-sm space-y-3 text-center">
            <span className="material-symbols-outlined text-[40px] text-primary">history</span>
            <p className="font-headline-sm text-headline-sm text-on-surface">Bạn chưa có buổi phỏng vấn nào</p>
            <p className="text-on-surface-variant">Hoàn thành buổi đầu tiên để bắt đầu theo dõi tiến bộ.</p>
            <Link className={PRIMARY_BTN} to="/setup">
              Bắt đầu buổi phỏng vấn đầu tiên
            </Link>
          </div>
        )}

        {state?.kind === 'filter_empty' && (
          <div className="p-8 rounded-xl bg-surface-container-lowest shadow-sm space-y-3 text-center">
            <p className="font-headline-sm text-headline-sm text-on-surface">Không có buổi nào khớp bộ lọc</p>
            <p className="text-on-surface-variant">Hãy chọn vị trí hoặc mức độ khác.</p>
            <button className={PRIMARY_BTN} onClick={() => setFilter(ALL_FILTER)} type="button">
              Xóa bộ lọc
            </button>
          </div>
        )}

        {state?.kind === 'list' && (
          <>
            <SummaryCards metrics={state.metrics} />

            <section className="bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-3">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Xu hướng tiến bộ</h2>
              {state.showChart ? (
                <HistoryTrendChart points={state.metrics.trendPoints} />
              ) : (
                <p className="p-4 rounded-lg bg-surface-container-low text-on-surface-variant" role="status">
                  {state.chartNote}
                </p>
              )}
            </section>

            {regradeError && (
              <div className="p-3 rounded-lg bg-error-container text-on-error-container" role="alert">
                {regradeError}
              </div>
            )}
            {regradingId && (
              <p className="flex items-center gap-2 text-on-surface-variant" role="status">
                <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                Đang tạo lại báo cáo — có thể mất tới 45 giây, vui lòng chờ...
              </p>
            )}

            <HistoryTable onRecover={(sid) => void recover(sid)} regradingId={regradingId} rows={state.rows} />
          </>
        )}
      </div>
    </AppLayout>
  );
}

function Filters({ filter, onChange }: { filter: HistoryFilterState; onChange: (f: HistoryFilterState) => void }) {
  const selectClass =
    'px-3 py-2 rounded-lg bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary';
  return (
    <div className="flex flex-wrap gap-3">
      <label className="flex flex-col gap-1 font-body-sm text-body-sm text-on-surface-variant">
        Vị trí
        <select
          className={selectClass}
          onChange={(e) => onChange({ ...filter, role: e.target.value as Role | 'all' })}
          value={filter.role}
        >
          <option value="all">Tất cả</option>
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 font-body-sm text-body-sm text-on-surface-variant">
        Mức độ
        <select
          className={selectClass}
          onChange={(e) => onChange({ ...filter, level: e.target.value as Level | 'all' })}
          value={filter.level}
        >
          <option value="all">Tất cả</option>
          {(Object.keys(LEVEL_LABELS) as Level[]).map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABELS[l]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function SummaryCards({ metrics: m }: { metrics: HistoryMetrics }) {
  const criteria = [
    ['accuracy', m.avgAccuracy],
    ['structure', m.avgStructure],
    ['examples', m.avgExamples],
  ] as const;
  const card = 'bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-2';
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className={card}>
        <p className="font-body-sm text-body-sm text-on-surface-variant">Điểm buổi gần nhất</p>
        <p>
          <span className="font-headline-lg text-headline-lg text-primary font-bold">{formatScore(m.latestScore)}</span>
          <span className="text-on-surface-variant"> / 5.0</span>
        </p>
        <p className="font-body-sm text-body-sm">
          <span className={`font-semibold ${deltaClass(m.latestDeltaSameRoleLevel)}`}>
            {formatDelta(m.latestDeltaSameRoleLevel)}
          </span>{' '}
          <span className="text-on-surface-variant">
            {m.latestDeltaSameRoleLevel === null
              ? 'Chưa có buổi trước cùng vị trí–mức độ để so sánh'
              : 'so với buổi trước cùng vị trí–mức độ'}
          </span>
        </p>
      </div>
      <div className={card}>
        <p className="font-body-sm text-body-sm text-on-surface-variant">Trung bình theo tiêu chí</p>
        <ul className="space-y-1">
          {criteria.map(([key, value]) => (
            <li className="flex items-center justify-between gap-2" key={key}>
              <span className="text-on-surface">
                {CRITERION_LABELS[key]}
                {m.weakestCriterion === key && (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-body-sm text-body-sm">
                    Yếu nhất
                  </span>
                )}
              </span>
              <span className="font-semibold text-on-surface">{formatScore(value)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={card}>
        <p className="font-body-sm text-body-sm text-on-surface-variant">Buổi đã kết thúc</p>
        <p className="font-headline-lg text-headline-lg text-primary font-bold">{m.finishedCount}</p>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Trung bình trả lời {formatScore(m.avgAnsweredCount)}/{formatScore(m.avgTargetCount)} câu
          {m.avgCompletionRatio !== null ? ` (${Math.round(m.avgCompletionRatio * 100)}%)` : ''}
        </p>
      </div>
    </div>
  );
}

function HistoryTable({
  rows,
  regradingId,
  onRecover,
}: {
  rows: HistoryTableRow[];
  regradingId: string | null;
  onRecover: (sessionId: string) => void;
}) {
  return (
    <div className="overflow-x-auto bg-surface-container-lowest rounded-xl shadow-sm">
      <table className="w-full text-left font-body-md text-body-md">
        <thead className="bg-surface-container-low text-on-surface-variant font-body-sm text-body-sm">
          <tr>
            <th className="px-4 py-3 whitespace-nowrap">Ngày/giờ</th>
            <th className="px-4 py-3">Vị trí &amp; mức độ</th>
            <th className="px-4 py-3 whitespace-nowrap">M/N câu</th>
            <th className="px-4 py-3">Điểm tổng</th>
            <th className="px-4 py-3">Delta</th>
            <th className="px-4 py-3 whitespace-nowrap">Kỹ thuật · Cấu trúc · Ví dụ</th>
            <th className="px-4 py-3">Trạng thái</th>
            <th className="px-4 py-3">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr className="border-t border-surface-container" key={r.id}>
              <td className="px-4 py-3 whitespace-nowrap">{formatDateTimeVN(r.startedAt)}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                {ROLE_LABELS[r.role]} · {LEVEL_LABELS[r.level]}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {r.answeredCount}/{r.targetQuestionCount} câu
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {r.totalScore === null ? '--' : `${formatScore(r.totalScore)} / 5.0`}
              </td>
              <td className={`px-4 py-3 whitespace-nowrap font-semibold ${deltaClass(r.delta)}`}>{formatDelta(r.delta)}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                {r.totalScore === null
                  ? '--'
                  : `${formatScore(r.accuracy)} · ${formatScore(r.structure)} · ${formatScore(r.examples)}`}
              </td>
              <td className="px-4 py-3">
                <span className={`px-2.5 py-1 rounded-full whitespace-nowrap font-body-sm text-body-sm ${STATUS_BADGE[r.status]}`}>
                  {STATUS_LABELS[r.status]}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {r.action === 'continue' && (
                  <Link className={LINK_BTN} to={`/sessions/${r.id}`}>
                    Làm tiếp
                  </Link>
                )}
                {r.action === 'report' && (
                  <Link className={LINK_BTN} to={`/reports/${r.id}`}>
                    Xem báo cáo
                  </Link>
                )}
                {r.action === 'regrade' && (
                  <button
                    className={LINK_BTN}
                    disabled={regradingId !== null}
                    onClick={() => onRecover(r.id)}
                    type="button"
                  >
                    {regradingId === r.id ? 'Đang tạo lại...' : 'Tạo lại báo cáo'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div aria-busy="true" className="space-y-4" role="status">
      <span className="sr-only">Đang tải lịch sử...</span>
      <div aria-hidden="true" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-28 rounded-xl bg-surface-container animate-pulse"></div>
        <div className="h-28 rounded-xl bg-surface-container animate-pulse"></div>
        <div className="h-28 rounded-xl bg-surface-container animate-pulse"></div>
      </div>
      <div aria-hidden="true" className="h-64 rounded-xl bg-surface-container animate-pulse"></div>
      <div aria-hidden="true" className="h-48 rounded-xl bg-surface-container animate-pulse"></div>
    </div>
  );
}

export default HistoryPage;
