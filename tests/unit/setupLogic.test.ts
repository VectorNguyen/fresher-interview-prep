import { describe, expect, it } from 'vitest';
import { ApiClientError } from '../../src/lib/apiClient';
import {
  addCustomSkill,
  buildSuggestedSkills,
  canStartSession,
  removeSkill,
  resolveCreateSessionError,
  toggleCuratedSkill,
} from '../../src/lib/setupLogic';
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

describe('Setup V2 skill selection logic (AC-V2-03, AC-V2-04, AC-V2-05, RF #3)', () => {
  it('pre-suggests curated skills for all 5 roles without locking selection', () => {
    expect(buildSuggestedSkills('mobile').map((s) => (s.type === 'curated' ? s.slug : s.label))).toEqual([
      'javascript-typescript',
      'oop-dsa',
      'git',
    ]);
    expect(buildSuggestedSkills('devops').map((s) => (s.type === 'curated' ? s.slug : s.label))).toEqual([
      'docker-cicd',
      'git',
      'python',
      'sql-db',
    ]);
  });

  it('toggles curated skills, adds/removes custom skills, and blocks K=0 or K=4 when N=3', () => {
    const suggested = buildSuggestedSkills('fullstack'); // 4 skills
    const state = computeSetupState([]);
    expect(canStartSession(state, false, suggested, 5)).toBe(true);
    expect(canStartSession(state, false, suggested, 3)).toBe(false);
    expect(canStartSession(state, false, [], 5)).toBe(false);

    // Removing 1 skill makes N=3 valid again
    const reduced = removeSkill(suggested, suggested[3]);
    expect(reduced).toHaveLength(3);
    expect(canStartSession(state, false, reduced, 3)).toBe(true);

    // Adding a 4th skill when max=3 returns friendly error
    const blockedToggle = toggleCuratedSkill(reduced, { slug: 'git', label: 'Git' }, 3);
    expect(blockedToggle.error).toBeTruthy();
    expect(blockedToggle.next).toHaveLength(3);

    // Adding custom skill normalizes spaces and rejects duplicates & >40 chars
    const added = addCustomSkill(reduced, '  Flutter   SDK  ', 4);
    expect(added.error).toBeNull();
    expect(added.next).toHaveLength(4);
    expect(added.next[3]).toEqual({ type: 'custom', label: 'Flutter SDK' });

    const dup = addCustomSkill(added.next.slice(0, 3), 'react', 4);
    expect(dup.error).toBeTruthy();

    const tooLong = addCustomSkill([], 'X'.repeat(41), 4);
    expect(tooLong.error).toBeTruthy();
  });
});
