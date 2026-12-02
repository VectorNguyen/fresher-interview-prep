import type { SessionStatus } from './types.js';

export const DAILY_SESSION_LIMIT = 3;
export const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const QUOTA_COUNTED_STATUSES: ReadonlySet<SessionStatus> = new Set([
  'in_progress',
  'completed',
  'ended_early',
  'grading_failed',
]);

export interface VietnamDayBounds {
  startUtc: Date;
  endUtc: Date;
  resetAtIso: string;
}

export function getVietnamDayBoundsUtc(now: Date = new Date()): VietnamDayBounds {
  const vnShiftedMs = now.getTime() + VIETNAM_UTC_OFFSET_MS;
  const vnMidnightMs = Math.floor(vnShiftedMs / DAY_MS) * DAY_MS;
  const startUtc = new Date(vnMidnightMs - VIETNAM_UTC_OFFSET_MS);
  const endUtc = new Date(startUtc.getTime() + DAY_MS);
  return {
    startUtc,
    endUtc,
    resetAtIso: endUtc.toISOString(),
  };
}

export function computeRemainingQuota(usedCount: number): number {
  const safeUsed = Math.max(0, Math.floor(usedCount));
  return Math.max(0, DAILY_SESSION_LIMIT - safeUsed);
}

export function countQuotaUsedSessions(
  sessions: ReadonlyArray<{ status: SessionStatus; startedAt: string }>,
  now: Date = new Date()
): number {
  const { startUtc, endUtc } = getVietnamDayBoundsUtc(now);
  const startMs = startUtc.getTime();
  const endMs = endUtc.getTime();

  let count = 0;
  for (const s of sessions) {
    if (!QUOTA_COUNTED_STATUSES.has(s.status)) continue;
    const startedMs = Date.parse(s.startedAt);
    if (Number.isNaN(startedMs)) continue;
    if (startedMs >= startMs && startedMs < endMs) {
      count += 1;
    }
  }
  return count;
}
