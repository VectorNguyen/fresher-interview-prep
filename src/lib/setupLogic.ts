import { ApiClientError } from './apiClient';
import type { SetupState } from './viewModels';

/** Chỉ cho bắt đầu khi đã tải xong, còn lượt, không có buổi `in_progress` và không đang gửi. */
export function canStartSession(state: SetupState | null, submitting: boolean): boolean {
  return state !== null && state.remaining > 0 && state.activeSession === null && !submitting;
}

export type CreateSessionErrorAction =
  | { kind: 'redirect'; sessionId: string }
  | { kind: 'quota_exhausted'; message: string }
  | { kind: 'message'; message: string };

/** Ánh xạ lỗi `POST /api/sessions` (409 buổi dở → chuyển tới buổi đó; 429 hết lượt). */
export function resolveCreateSessionError(error: unknown): CreateSessionErrorAction {
  if (error instanceof ApiClientError) {
    if (error.code === 'ACTIVE_SESSION_EXISTS') {
      const id = (error.details as { activeSessionId?: string } | undefined)?.activeSessionId;
      if (id) return { kind: 'redirect', sessionId: id };
    }
    if (error.status === 429 || error.code === 'DAILY_QUOTA_EXCEEDED') {
      return { kind: 'quota_exhausted', message: error.message };
    }
    return { kind: 'message', message: error.message };
  }
  return { kind: 'message', message: error instanceof Error ? error.message : 'Không thể tạo buổi phỏng vấn.' };
}
