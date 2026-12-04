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

describe('canStartSession (AC-V2-02, AC-06, AC-07)', () => {
  it('không có buổi dở → được bắt đầu kể cả sau nhiều buổi cùng ngày (không giới hạn quota)', () => {
    const state = computeSetupState(
      ['a', 'b', 'c', 'd', 'e'].map((id) => ({
        ...base,
        id,
        status: 'completed' as const,
        started_at: '2026-12-02T01:00:00Z',
      }))
    );
    expect(state.activeSession).toBeNull();
    expect(canStartSession(state, false)).toBe(true);
    expect(canStartSession(state, true)).toBe(false);
    expect(canStartSession(null, false)).toBe(false);
  });

  it('buổi grading_failed không chặn tạo buổi mới (AC-07)', () => {
    const state = computeSetupState([
      { ...base, id: 'g', status: 'grading_failed', started_at: '2026-12-02T01:00:00Z' },
    ]);
    expect(state.activeSession).toBeNull();
    expect(canStartSession(state, false)).toBe(true);
  });

  it('có buổi in_progress → khóa nút bắt đầu (AC-06)', () => {
    const active = computeSetupState([
      { ...base, id: 'p', status: 'in_progress', started_at: '2026-12-02T01:00:00Z' },
    ]);
    expect(active.activeSession?.id).toBe('p');
    expect(canStartSession(active, false)).toBe(false);
  });
});

describe('resolveCreateSessionError (409)', () => {
  it('409 ACTIVE_SESSION_EXISTS kèm id → chuyển tới buổi đang dở', () => {
    const e = new ApiClientError('ACTIVE_SESSION_EXISTS', 'dở', 409, { activeSessionId: 's9' });
    expect(resolveCreateSessionError(e)).toEqual({ kind: 'redirect', sessionId: 's9' });
  });

  it('lỗi khác → thông điệp thân thiện', () => {
    expect(resolveCreateSessionError(new ApiClientError('NOT_ENOUGH_QUESTIONS', 'Chưa đủ câu', 409))).toEqual({
      kind: 'message',
      message: 'Chưa đủ câu',
    });
    expect(resolveCreateSessionError('boom')).toEqual({ kind: 'message', message: 'Không thể tạo buổi phỏng vấn.' });
  });
});
