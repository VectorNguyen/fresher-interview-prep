import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ANSWER_SECONDS,
  SUBMISSION_GRACE_SECONDS,
  isLateSubmission,
  remainingSeconds,
} from '../../shared/timer';
import { CreateSessionSchema } from '../../shared/schemas';

describe('shared/timer (AC-V3-03, AC-V3-09)', () => {
  it('computes remainingSeconds accurately and clamps to [0, limit]', () => {
    const start = '2026-12-06T10:00:00.000Z';
    expect(remainingSeconds(start, 60, new Date('2026-12-06T10:00:00.000Z'))).toBe(60);
    expect(remainingSeconds(start, 60, new Date('2026-12-06T10:00:25.000Z'))).toBe(35);
    expect(remainingSeconds(start, 45, new Date('2026-12-06T10:00:44.200Z'))).toBe(1);
    expect(remainingSeconds(start, 30, new Date('2026-12-06T10:00:30.000Z'))).toBe(0);
    expect(remainingSeconds(start, 30, new Date('2026-12-06T10:05:00.000Z'))).toBe(0);
    // Clock skew in past clamps to limit
    expect(remainingSeconds(start, 45, new Date('2026-12-06T09:59:50.000Z'))).toBe(45);
    // Missing startedAt returns full limit
    expect(remainingSeconds(null, 60, new Date('2026-12-06T10:00:20.000Z'))).toBe(60);
  });

  it('detects late submissions beyond limit + graceSec (default 10s)', () => {
    const start = '2026-12-06T10:00:00.000Z';
    expect(SUBMISSION_GRACE_SECONDS).toBe(10);
    expect(DEFAULT_ANSWER_SECONDS).toBe(60);

    // Within limit
    expect(isLateSubmission(start, 60, new Date('2026-12-06T10:00:59.000Z'))).toBe(false);
    // Within 10s grace window
    expect(isLateSubmission(start, 60, new Date('2026-12-06T10:01:10.000Z'))).toBe(false);
    // 1ms past limit + grace -> late
    expect(isLateSubmission(start, 60, new Date('2026-12-06T10:01:10.001Z'))).toBe(true);
    // Custom grace window
    expect(isLateSubmission(start, 30, new Date('2026-12-06T10:00:36.000Z'), 5)).toBe(true);
    // Null startedAt is not treated as late
    expect(isLateSubmission(null, 60, new Date('2026-12-06T10:10:00.000Z'))).toBe(false);
  });

  it('validates answerSeconds (30|45|60, default 60) in CreateSessionSchema', () => {
    const def = CreateSessionSchema.parse({ role: 'frontend', level: 'intern' });
    expect(def.answerSeconds).toBe(60);

    const s30 = CreateSessionSchema.parse({ role: 'backend', level: 'fresher', answerSeconds: 30 });
    expect(s30.answerSeconds).toBe(30);

    const bad = CreateSessionSchema.safeParse({ role: 'backend', level: 'fresher', answerSeconds: 90 });
    expect(bad.success).toBe(false);
  });
});
