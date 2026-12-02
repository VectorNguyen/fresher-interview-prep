import { describe, expect, it } from 'vitest';
import { ApiClientError } from '../../src/lib/apiClient';
import { canStartSession, resolveCreateSessionError } from '../../src/lib/setupLogic';
import { computeSetupState, type SessionListRow } from '../../src/lib/viewModels';

const base: Omit<SessionListRow, 'id' | 'status' | 'started_at'> = {
  role: 'backend',
  level: 'intern',
  target_question_count: 5,
  answered_count: 0,
  total_score: null,
  completed_at: null,
};
const NOW = new Date('2026-12-02T05:00:00Z');

describe('canStartSession (AC-05, AC-06, AC-07)', () => {
  it('còn lượt, không có buổi dở → được bắt đầu', () => {
    const state = computeSetupState([{ ...base, id: 'a', status: 'completed', started_at: '2026-12-02T01:00:00Z' }], NOW);
    expect(canStartSession(state, false)).toBe(true);
    expect(canStartSession(state, true)).toBe(false);
    expect(canStartSession(null, false)).toBe(false);
  });

  it('buổi grading_failed không chặn tạo buổi mới (AC-07)', () => {
    const state = computeSetupState(
      [{ ...base, id: 'g', status: 'grading_failed', started_at: '2026-12-02T01:00:00Z' }],
      NOW
    );
    expect(state.activeSession).toBeNull();
    expect(state.remaining).toBe(2);
    expect(canStartSession(state, false)).toBe(true);
  });

  it('có buổi in_progress hoặc hết 0/3 → khóa nút', () => {
    const active = computeSetupState([{ ...base, id: 'p', status: 'in_progress', started_at: '2026-12-02T01:00:00Z' }], NOW);
    expect(canStartSession(active, false)).toBe(false);
    const exhausted = computeSetupState(
      ['a', 'b', 'c'].map((id) => ({ ...base, id, status: 'completed' as const, started_at: '2026-12-02T01:00:00Z' })),
      NOW
    );
    expect(exhausted.remaining).toBe(0);
    expect(canStartSession(exhausted, false)).toBe(false);
  });
});

describe('resolveCreateSessionError (409 / 429)', () => {
  it('409 ACTIVE_SESSION_EXISTS kèm id → chuyển tới buổi đang dở', () => {
    const e = new ApiClientError('ACTIVE_SESSION_EXISTS', 'dở', 409, { activeSessionId: 's9' });
    expect(resolveCreateSessionError(e)).toEqual({ kind: 'redirect', sessionId: 's9' });
  });

  it('429 → hết lượt, giữ thông báo reset UTC+7 và đánh dấu quota = 0', () => {
    const e = new ApiClientError('DAILY_QUOTA_EXCEEDED', 'Bạn đã dùng hết 3/3 buổi hôm nay.', 429);
    expect(resolveCreateSessionError(e)).toEqual({ kind: 'quota_exhausted', message: 'Bạn đã dùng hết 3/3 buổi hôm nay.' });
  });

  it('lỗi khác → thông điệp thân thiện', () => {
    expect(resolveCreateSessionError(new ApiClientError('NOT_ENOUGH_QUESTIONS', 'Chưa đủ câu', 409))).toEqual({
      kind: 'message',
      message: 'Chưa đủ câu',
    });
    expect(resolveCreateSessionError('boom')).toEqual({ kind: 'message', message: 'Không thể tạo buổi phỏng vấn.' });
  });
});
