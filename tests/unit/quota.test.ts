import { describe, expect, it } from 'vitest';
import {
  DAILY_SESSION_LIMIT,
  computeRemainingQuota,
  countQuotaUsedSessions,
  getVietnamDayBoundsUtc,
} from '../../shared/quota';

describe('shared/quota (Asia/Ho_Chi_Minh UTC+7)', () => {
  it('computes exact UTC bounds around Vietnam midnight (16:59:59Z vs 17:00:00Z)', () => {
    const beforeMidnightVn = getVietnamDayBoundsUtc(new Date('2026-12-02T16:59:59.000Z'));
    expect(beforeMidnightVn.startUtc.toISOString()).toBe('2026-12-01T17:00:00.000Z');
    expect(beforeMidnightVn.endUtc.toISOString()).toBe('2026-12-02T17:00:00.000Z');
    expect(beforeMidnightVn.resetAtIso).toBe('2026-12-02T17:00:00.000Z');

    const atMidnightVn = getVietnamDayBoundsUtc(new Date('2026-12-02T17:00:00.000Z'));
    expect(atMidnightVn.startUtc.toISOString()).toBe('2026-12-02T17:00:00.000Z');
    expect(atMidnightVn.endUtc.toISOString()).toBe('2026-12-03T17:00:00.000Z');
    expect(atMidnightVn.resetAtIso).toBe('2026-12-03T17:00:00.000Z');
  });

  it('computes remaining quota clamped at 0..DAILY_SESSION_LIMIT', () => {
    expect(DAILY_SESSION_LIMIT).toBe(3);
    expect(computeRemainingQuota(0)).toBe(3);
    expect(computeRemainingQuota(1)).toBe(2);
    expect(computeRemainingQuota(3)).toBe(0);
    expect(computeRemainingQuota(5)).toBe(0);
  });

  it('counts in_progress, completed, ended_early, grading_failed within VN day and excludes cancelled', () => {
    const now = new Date('2026-12-02T10:00:00.000Z'); // 17:00 VN on 2026-12-02
    const used = countQuotaUsedSessions(
      [
        { status: 'completed', startedAt: '2026-12-01T17:00:00.000Z' }, // 00:00 VN -> counted
        { status: 'grading_failed', startedAt: '2026-12-02T05:00:00.000Z' }, // counted
        { status: 'cancelled', startedAt: '2026-12-02T06:00:00.000Z' }, // excluded
        { status: 'completed', startedAt: '2026-12-01T16:59:59.000Z' }, // previous VN day -> excluded
      ],
      now
    );
    expect(used).toBe(2);
  });
});
