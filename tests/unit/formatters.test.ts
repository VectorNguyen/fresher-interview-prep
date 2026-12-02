import { describe, expect, it } from 'vitest';
import { formatDateTimeVN, formatDateVN, formatScore, STATUS_LABELS } from '../../src/lib/formatters';

describe('formatters', () => {
  it('định dạng ngày theo UTC+7 (qua mốc nửa đêm)', () => {
    // 2026-12-01T17:30Z = 00:30 ngày 02/12 giờ Việt Nam
    expect(formatDateVN('2026-12-01T17:30:00Z')).toBe('02/12/2026');
    expect(formatDateTimeVN('2026-12-01T17:30:00Z')).toContain('00:30');
  });

  it('formatScore', () => {
    expect(formatScore(null)).toBe('--');
    expect(formatScore(undefined)).toBe('--');
    expect(formatScore(7.25)).toBe('7.3');
    expect(formatScore(8)).toBe('8.0');
  });

  it('nhãn trạng thái tiếng Việt', () => {
    expect(STATUS_LABELS.in_progress).toBe('Đang làm dở');
    expect(STATUS_LABELS.grading_failed).toBe('Chờ chấm');
  });
});
