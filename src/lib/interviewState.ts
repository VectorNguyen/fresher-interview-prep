import { getSessionExitActions, MAX_FOLLOWUPS } from '../../shared/stateMachine';
import { ApiClientError } from './apiClient';
import type { SessionQuestionView, SessionView } from './viewModels';

/**
 * M = số câu đã trả lời: câu `answered`/`ungraded` + câu đang dở đã có ≥ 1 lượt chấm xong.
 * Khớp với điều kiện backend dùng cho `cancel` (409 khi M ≥ 1).
 */
export function countAnsweredOrActiveGraded(view: SessionView): number {
  return view.questions.filter((q) => {
    if (q.status === 'answered' || q.status === 'ungraded') return true;
    if (q.status !== 'in_progress') return false;
    return q.turns.some((t) => t.gradingStatus === 'graded');
  }).length;
}

/** Số câu đã trả lời xong hiển thị ở thanh tiến độ: `answered` + `ungraded` (đã trả lời, chờ chấm bù). */
export function countFinishedAnswers(view: SessionView): number {
  return view.questions.filter((q) => q.status === 'answered' || q.status === 'ungraded').length;
}

/** M = 0 → chỉ "Hủy buổi"; M ≥ 1 → chỉ "Kết thúc sớm" (AC-15, AC-16). */
export function deriveExitActions(view: SessionView): { canCancel: boolean; canEndEarly: boolean } {
  return getSessionExitActions(countAnsweredOrActiveGraded(view));
}

/** Bỏ qua câu thứ N khi chưa trả lời câu nào → hỏi "Bạn chưa trả lời câu nào — buổi sẽ bị hủy" (AC-29). */
export function shouldConfirmCancelOnSkip(view: SessionView, current: SessionQuestionView): boolean {
  if (current.orderIndex < view.session.targetQuestionCount) return false;
  const others = view.questions.filter(
    (q) => q.id !== current.id && (q.status === 'answered' || q.status === 'ungraded')
  );
  return others.length === 0;
}

export function followupLabel(followupCount: number): string {
  return `Follow-up ${followupCount}/${MAX_FOLLOWUPS}`;
}

/** Phiên không tồn tại / không thuộc quyền sở hữu / id sai → hiện Empty state thay vì lỗi chung. */
export function isSessionMissing(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false;
  return error.status === 404 || error.code === 'SESSION_NOT_FOUND' || error.code === 'INVALID_SESSION_ID';
}

export const SKIP_CANCEL_CONFIRM_TEXT = 'Bạn chưa trả lời câu nào — buổi sẽ bị hủy';
