import { computeHistoryAnalytics, toScore100, toScore100OrNull } from '../../shared/scoring';
import type {
  HistoryMetrics,
  HistorySessionRecord,
  InterviewLanguage,
  Level,
  Role,
  SessionMode,
} from '../../shared/types';
import { CRITERION_LABELS, formatDateVN, formatScore100 } from './formatters';
import { toNumberOrNull, type SessionListRow } from './viewModels';

export const CHART_MIN_SESSIONS_NOTE = 'Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ';
export const PRACTICE_FILTER_ANALYTICS_NOTE =
  'Biểu đồ xu hướng và chỉ số tiến bộ chỉ tính các buổi Thi thật. Bảng bên dưới vẫn hiển thị đầy đủ các buổi Ôn tập của bạn.';

export interface HistoryRow extends SessionListRow {
  avg_accuracy: number | string | null;
  avg_structure: number | string | null;
  avg_examples: number | string | null;
}

export interface HistoryFilterState {
  role: Role | 'all';
  level: Level | 'all';
  mode?: SessionMode | 'all';
}

export type HistoryAction = 'report' | 'continue' | 'regrade';

export interface HistoryTableRow {
  id: string;
  role: Role;
  level: Level;
  mode: SessionMode;
  language: InterviewLanguage;
  selectedSkills: string[];
  status: HistoryRow['status'];
  startedAt: string;
  answeredCount: number;
  targetQuestionCount: number;
  /** Chỉ có giá trị với buổi `completed`/`ended_early`. */
  totalScore: number | null;
  accuracy: number | null;
  structure: number | null;
  examples: number | null;
  totalScore100: number | null;
  accuracy100: number | null;
  structure100: number | null;
  examples100: number | null;
  delta: number | null;
  delta100: number | null;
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
      showExamAnalytics: boolean;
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
    mode: r.mode ?? 'exam',
    language: r.language ?? 'vi',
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

function toDelta100(delta5: number | null): number | null {
  if (delta5 === null) return null;
  return Math.round(delta5 * 20);
}

/**
 * Trạng thái màn Lịch sử V2:
 * - Loại `cancelled`; lọc theo `mode` (`all`/`exam`/`practice`), `role` (5 vị trí), `level`.
 * - Thẻ tổng quan, Delta và Biểu đồ đường trục 0–100 CHỈ tính buổi Thi thật đã kết thúc (AC-V2-21, AC-V2-22).
 */
export function buildHistoryState(rows: ReadonlyArray<HistoryRow>, filter: HistoryFilterState): HistoryState {
  const visible = rows.filter((r) => r.status !== 'cancelled');
  if (visible.length === 0) return { kind: 'empty' };

  const modeFilter = filter.mode ?? 'all';
  const filtered = visible.filter(
    (r) =>
      (modeFilter === 'all' || (r.mode ?? 'exam') === modeFilter) &&
      (filter.role === 'all' || r.role === filter.role) &&
      (filter.level === 'all' || r.level === filter.level)
  );
  if (filtered.length === 0) return { kind: 'filter_empty' };

  // Delta luôn tính trên toàn bộ lịch sử Thi thật, so với buổi liền trước cùng vị trí–mức độ.
  const { deltaBySessionId } = computeHistoryAnalytics(visible.map(toRecord));
  const metrics = computeHistoryAnalytics(filtered.map(toRecord), filter);

  const tableRows = filtered.map((r): HistoryTableRow => {
    const finished = isFinished(r.status);
    const mode: SessionMode = r.mode ?? 'exam';
    const totalScore = finished ? toNumberOrNull(r.total_score) : null;
    const accuracy = finished ? toNumberOrNull(r.avg_accuracy) : null;
    const structure = finished ? toNumberOrNull(r.avg_structure) : null;
    const examples = finished ? toNumberOrNull(r.avg_examples) : null;
    const delta = finished && mode === 'exam' ? (deltaBySessionId[r.id] ?? null) : null;
    return {
      id: r.id,
      role: r.role,
      level: r.level,
      mode,
      language: r.language ?? 'vi',
      selectedSkills: r.selected_skills ?? [],
      status: r.status,
      startedAt: r.started_at,
      answeredCount: r.answered_count,
      targetQuestionCount: r.target_question_count,
      totalScore,
      accuracy,
      structure,
      examples,
      totalScore100: toScore100OrNull(totalScore),
      accuracy100: toScore100OrNull(accuracy),
      structure100: toScore100OrNull(structure),
      examples100: toScore100OrNull(examples),
      delta,
      delta100: toDelta100(delta),
      action: actionFor(r.status),
    };
  });

  const showExamAnalytics = modeFilter !== 'practice';
  const showChart = showExamAnalytics && metrics.finishedCount >= 2;
  const chartNote = !showExamAnalytics
    ? PRACTICE_FILTER_ANALYTICS_NOTE
    : showChart
      ? null
      : CHART_MIN_SESSIONS_NOTE;

  return { kind: 'list', rows: tableRows, metrics, showExamAnalytics, showChart, chartNote };
}

export function formatDelta(delta: number | null): string {
  if (delta === null) return '--';
  if (delta === 0) return '±0.0';
  return `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`;
}

export function formatDelta100(delta5: number | null): string {
  if (delta5 === null) return '--';
  const d = Math.round(delta5 * 20);
  if (d === 0) return '±0';
  return `${d > 0 ? '+' : ''}${d}`;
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
      { key: 'total', label: 'Điểm tổng', value: formatScore100(p.totalScore) },
      { key: 'accuracy', label: CRITERION_LABELS.accuracy, value: formatScore100(p.avgAccuracy) },
      { key: 'structure', label: CRITERION_LABELS.structure, value: formatScore100(p.avgStructure) },
      { key: 'examples', label: CRITERION_LABELS.examples, value: formatScore100(p.avgExamples) },
    ],
  };
}

export function score5To100(score5: number): number {
  return toScore100(score5);
}
