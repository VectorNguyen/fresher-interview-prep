import type { QuestionStatus } from '../../shared/types';
import { formatScore } from './formatters';
import type { ReportEvidence, ReportQuestion, ReportView, SessionView, TurnView } from './viewModels';

/** Nhãn cố định theo Spec 5.3 / 8.4 — không được diễn đạt lại. */
export const SKIPPED_QUESTION_TEXT = 'Câu hỏi bị bỏ qua — không có nội dung trả lời';
export const UNVERIFIED_TEXT = 'Chưa có trích dẫn nguyên văn hợp lệ — hãy đối chiếu lại câu trả lời gốc';
export const MISSING_CONTENT_TEXT = 'Không có nội dung tương ứng trong câu trả lời';
export const LOW_CONFIDENCE_QUESTION_TEXT =
  'Độ tin cậy dẫn chứng thấp: ít nhất 2/3 tiêu chí của câu này chưa có trích dẫn nguyên văn hợp lệ.';

/** Ngưỡng tỷ lệ trích dẫn hợp lệ của buổi (khớp `LOW_CITATION_RATIO_THRESHOLD` ở API). */
export const LOW_CITATION_RATIO_THRESHOLD = 0.7;

export interface EvidenceDisplay {
  /** Chỉ có giá trị khi trích dẫn đã được xác minh nguyên văn. */
  quote: string | null;
  note: string | null;
  tone: 'normal' | 'muted' | 'warning';
}

export function describeEvidence(e: ReportEvidence): EvidenceDisplay {
  if (e.citationStatus === 'unverified') return { quote: null, note: UNVERIFIED_TEXT, tone: 'warning' };
  if (e.citationStatus === 'missing_content') return { quote: null, note: MISSING_CONTENT_TEXT, tone: 'muted' };
  const quote = e.originalQuote?.trim() ? e.originalQuote : null;
  return { quote, note: null, tone: 'normal' };
}

export function questionScoreText(q: ReportQuestion): string {
  return `${formatScore(q.status === 'skipped' ? 0 : q.score)} / 5.0`;
}

export function questionScore100Text(score100: number | null, status: QuestionStatus): string {
  return `${status === 'skipped' ? 0 : score100 ?? 0} / 100`;
}

/** Cảnh báo mức câu khi ≥ 2/3 tiêu chí `unverified` (cờ `low_citation_confidence` từ DB hoặc tự đếm). */
export function isQuestionLowConfidence(q: ReportQuestion): boolean {
  if (q.status === 'skipped') return false;
  if (q.lowCitationConfidence) return true;
  return q.evidence.filter((e) => e.citationStatus === 'unverified').length >= 2;
}

/** Banner `< 70%` (AC-23) và nút "Chấm lại báo cáo" chỉ khi chưa dùng lượt chấm lại thủ công (AC-24). */
export function citationBanner(report: ReportView): { show: boolean; canRegrade: boolean } {
  const finished = report.status === 'completed' || report.status === 'ended_early';
  const ratio = report.validCitationRatio;
  const show = finished && ratio !== null && ratio < LOW_CITATION_RATIO_THRESHOLD;
  return { show, canRegrade: show && report.manualRegradeCount === 0 };
}

/** Lượt hỏi-đáp gốc (câu chính + follow-up) của từng câu, theo thứ tự đã diễn ra. */
export function turnsByQuestion(view: SessionView | null): Record<string, TurnView[]> {
  const result: Record<string, TurnView[]> = {};
  for (const q of view?.questions ?? []) {
    result[q.id] = [...q.turns].sort((a, b) => a.turnIndex - b.turnIndex);
  }
  return result;
}

/** Định dạng thời gian làm buổi phỏng vấn (vd "2 phút 15 giây", "45 giây"). */
export function formatDurationVN(startedAt: string | null | undefined, completedAt: string | null | undefined): string {
  if (!startedAt || !completedAt) return '--';
  const start = Date.parse(startedAt);
  const end = Date.parse(completedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '--';
  const totalSec = Math.round((end - start) / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins} phút ${secs} giây`;
}

export function hasGradingQuestions(questions: ReadonlyArray<{ gradingState?: string }>): boolean {
  return questions.some((q) => q.gradingState === 'grading');
}
