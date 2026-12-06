import type { AnswerSeconds } from './types.js';

export const DEFAULT_ANSWER_SECONDS: AnswerSeconds = 60;
export const ANSWER_SECONDS_OPTIONS: readonly AnswerSeconds[] = [30, 45, 60];
export const SUBMISSION_GRACE_SECONDS = 10;

function toEpochMs(value: string | Date | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Tính số giây còn lại của một câu hỏi có giới hạn thời gian.
 * Trả về số nguyên trong khoảng [0, limitSec].
 */
export function remainingSeconds(
  startedAt: string | Date | null | undefined,
  limitSec: number,
  now: string | Date | number = Date.now()
): number {
  const limit = Math.max(0, Math.floor(limitSec));
  const startMs = toEpochMs(startedAt);
  const nowMs = toEpochMs(now);
  if (startMs === null || nowMs === null) return limit;

  const elapsedMs = nowMs - startMs;
  if (elapsedMs <= 0) return limit;
  const remainingMs = limit * 1000 - elapsedMs;
  if (remainingMs <= 0) return 0;
  return Math.min(limit, Math.ceil(remainingMs / 1000));
}

/**
 * Kiểm tra bài nộp có vượt quá giới hạn thời gian + biên độ trễ mạng (mặc định 10 giây) không.
 */
export function isLateSubmission(
  startedAt: string | Date | null | undefined,
  limitSec: number,
  now: string | Date | number = Date.now(),
  graceSec: number = SUBMISSION_GRACE_SECONDS
): boolean {
  const startMs = toEpochMs(startedAt);
  const nowMs = toEpochMs(now);
  if (startMs === null || nowMs === null) return false;

  const allowedMs = (Math.max(0, limitSec) + Math.max(0, graceSec)) * 1000;
  return nowMs - startMs > allowedMs;
}
