import { computeHistoryAnalytics } from '../../shared/scoring';
import type { HistoryMetrics, HistorySessionRecord, Level, Role } from '../../shared/types';
import { CRITERION_LABELS, formatDateVN, formatScore } from './formatters';
import { toNumberOrNull, type SessionListRow } from './viewModels';

export const CHART_MIN_SESSIONS_NOTE = 'Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ';

export interface HistoryRow extends SessionListRow {
  avg_accuracy: number | string | null;
  avg_structure: number | string | null;
  avg_examples: number | string | null;
}

export interface HistoryFilterState {
  role: Role | 'all';
  level: Level | 'all';
}

export type HistoryAction = 'report' | 'continue' | 'regrade';

export interface HistoryTableRow {
  id: string;
  role: Role;
  level: Level;
  status: HistoryRow['status'];
  startedAt: string;
  answeredCount: number;
  targetQuestionCount: number;
  /** Chỉ có giá trị với buổi `completed`/`ended_early`. */
  totalScore: number | null;
  accuracy: number | null;
  structure: number | null;
  examples: number | null;
  delta: number | null;
  action: HistoryAction;
}

export type HistoryTrendPoint = HistoryMetrics['trendPoints'][number];

export type HistoryState =
  | { kind: 'empty' }
  | { kind: 'filter_empty' }
  | {
      kind: 'list';
      rows: HistoryTableRow[];
      metrics: HistoryMetrics;
      showChart: boolean;
      chartNote: string | null;
    };

function isFinished(status: HistoryRow['status']): boolean {
  return status === 'completed' || status === 'ended_early';
}

function toRecord(r: HistoryRow): HistorySessionRecord {
  return {
    id: r.id,
    role: r.role,
    level: r.level,
    targetQuestionCount: r.target_question_count,
    answeredCount: r.answered_count,
    status: r.status,
    totalScore: toNumberOrNull(r.total_score),
    avgAccuracy: toNumberOrNull(r.avg_accuracy),
    avgStructure: toNumberOrNull(r.avg_structure),
    avgExamples: toNumberOrNull(r.avg_examples),
    startedAt: r.started_at,
    completedAt: r.completed_at,
  };
}

function actionFor(status: HistoryRow['status']): HistoryAction {
  if (status === 'in_progress') return 'continue';
  if (status === 'grading_failed') return 'regrade';
  return 'report';
}

/** Trạng thái màn Lịch sử: loại `cancelled`; thẻ/delta/biểu đồ chỉ tính buổi đã kết thúc (AC-25 → AC-28). */
export function buildHistoryState(rows: ReadonlyArray<HistoryRow>, filter: HistoryFilterState): HistoryState {
  const visible = rows.filter((r) => r.status !== 'cancelled');
  if (visible.length === 0) return { kind: 'empty' };

  const filtered = visible.filter(
    (r) => (filter.role === 'all' || r.role === filter.role) && (filter.level === 'all' || r.level === filter.level)
  );
  if (filtered.length === 0) return { kind: 'filter_empty' };

  // Delta luôn tính trên toàn bộ lịch sử, so với buổi liền trước cùng vị trí–mức độ.
  const { deltaBySessionId } = computeHistoryAnalytics(visible.map(toRecord));
  const metrics = computeHistoryAnalytics(filtered.map(toRecord), filter);

  const tableRows = filtered.map((r): HistoryTableRow => {
    const finished = isFinished(r.status);
    return {
      id: r.id,
      role: r.role,
      level: r.level,
      status: r.status,
      startedAt: r.started_at,
      answeredCount: r.answered_count,
      targetQuestionCount: r.target_question_count,
      totalScore: finished ? toNumberOrNull(r.total_score) : null,
      accuracy: finished ? toNumberOrNull(r.avg_accuracy) : null,
      structure: finished ? toNumberOrNull(r.avg_structure) : null,
      examples: finished ? toNumberOrNull(r.avg_examples) : null,
      delta: finished ? (deltaBySessionId[r.id] ?? null) : null,
      action: actionFor(r.status),
    };
  });

  const showChart = metrics.finishedCount >= 2;
  return { kind: 'list', rows: tableRows, metrics, showChart, chartNote: showChart ? null : CHART_MIN_SESSIONS_NOTE };
}

export function formatDelta(delta: number | null): string {
  if (delta === null) return '--';
  if (delta === 0) return '±0.0';
  return `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`;
}

export type TrendSeriesKey = 'total' | 'accuracy' | 'structure' | 'examples';

export interface TrendTooltipData {
  date: string;
  lengthLabel: string;
  ratioLabel: string;
  scores: Array<{ key: TrendSeriesKey; label: string; value: string }>;
}

export function trendTooltip(p: HistoryTrendPoint): TrendTooltipData {
  return {
    date: formatDateVN(p.dateIso),
    lengthLabel: `Buổi ${p.targetQuestionCount} câu`,
    ratioLabel: `Đã trả lời ${p.answeredCount}/${p.targetQuestionCount} câu`,
    scores: [
      { key: 'total', label: 'Điểm tổng', value: formatScore(p.totalScore) },
      { key: 'accuracy', label: CRITERION_LABELS.accuracy, value: formatScore(p.avgAccuracy) },
      { key: 'structure', label: CRITERION_LABELS.structure, value: formatScore(p.avgStructure) },
      { key: 'examples', label: CRITERION_LABELS.examples, value: formatScore(p.avgExamples) },
    ],
  };
}
