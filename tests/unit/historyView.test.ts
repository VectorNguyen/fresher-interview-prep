import { describe, expect, it } from 'vitest';
import {
  CHART_MIN_SESSIONS_NOTE,
  PRACTICE_FILTER_ANALYTICS_NOTE,
  buildHistoryState,
  formatDelta,
  formatDelta100,
  trendTooltip,
  type HistoryRow,
} from '../../src/lib/historyLogic';

function row(partial: Partial<HistoryRow> & Pick<HistoryRow, 'id' | 'started_at'>): HistoryRow {
  return {
    role: 'backend',
    level: 'intern',
    target_question_count: 5,
    answered_count: 5,
    status: 'completed',
    total_score: '3.0',
    completed_at: partial.started_at,
    avg_accuracy: '3.0',
    avg_structure: '3.0',
    avg_examples: '3.0',
    ...partial,
  };
}

const ALL = { role: 'all', level: 'all' } as const;

describe('buildHistoryState — empty states (AC-28)', () => {
  it('0 buổi → empty kèm CTA /setup', () => {
    expect(buildHistoryState([], ALL)).toEqual({ kind: 'empty' });
  });

  it('chỉ có buổi cancelled → coi như 0 buổi', () => {
    expect(buildHistoryState([row({ id: 'c', started_at: '2026-12-01T01:00:00Z', status: 'cancelled' })], ALL)).toEqual({
      kind: 'empty',
    });
  });

  it('có buổi nhưng bộ lọc không khớp → filter_empty', () => {
    const rows = [row({ id: 'a', started_at: '2026-12-01T01:00:00Z' })];
    expect(buildHistoryState(rows, { role: 'frontend', level: 'all' })).toEqual({ kind: 'filter_empty' });
  });

  it('1 buổi đã kết thúc → ẩn biểu đồ, hiện ghi chú cần ≥ 2 buổi', () => {
    const state = buildHistoryState([row({ id: 'a', started_at: '2026-12-01T01:00:00Z' })], ALL);
    if (state.kind !== 'list') throw new Error('expected list');
    expect(state.showChart).toBe(false);
    expect(state.chartNote).toBe(CHART_MIN_SESSIONS_NOTE);
    expect(CHART_MIN_SESSIONS_NOTE).toBe('Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ');
    expect(state.rows[0].delta).toBeNull();
  });
});

describe('buildHistoryState — ≥ 2 buổi lẫn in_progress & grading_failed (AC-25, AC-26, AC-27)', () => {
  const rows: HistoryRow[] = [
    // listMySessions trả về started_at DESC
    row({ id: 'p', started_at: '2026-12-02T05:00:00Z', status: 'in_progress', total_score: null, completed_at: null, avg_accuracy: null, avg_structure: null, avg_examples: null, answered_count: 1 }),
    row({ id: 'g', started_at: '2026-12-02T04:00:00Z', status: 'grading_failed', total_score: null, avg_accuracy: null, avg_structure: null, avg_examples: null }),
    row({ id: 'fe', started_at: '2026-12-02T03:00:00Z', role: 'frontend', total_score: '4.5', avg_accuracy: '4.5', avg_structure: '4.5', avg_examples: '4.5' }),
    row({ id: 'b2', started_at: '2026-12-02T02:00:00Z', status: 'ended_early', answered_count: 2, target_question_count: 3, total_score: '2.5', avg_accuracy: '3.0', avg_structure: '2.0', avg_examples: '1.0' }),
    row({ id: 'b1', started_at: '2026-12-01T01:00:00Z', total_score: '2.0' }),
    row({ id: 'x', started_at: '2026-11-30T01:00:00Z', status: 'cancelled' }),
  ];

  it('bảng loại cancelled, giữ đủ 4 trạng thái theo thứ tự mới nhất, gắn đúng hành động', () => {
    const state = buildHistoryState(rows, ALL);
    if (state.kind !== 'list') throw new Error('expected list');
    expect(state.rows.map((r) => [r.id, r.status, r.action])).toEqual([
      ['p', 'in_progress', 'continue'],
      ['g', 'grading_failed', 'regrade'],
      ['fe', 'completed', 'report'],
      ['b2', 'ended_early', 'report'],
      ['b1', 'completed', 'report'],
    ]);
  });

  it('delta từng dòng so với buổi liền trước CÙNG vị trí–mức độ; buổi chưa kết thúc không có điểm/delta', () => {
    const state = buildHistoryState(rows, ALL);
    if (state.kind !== 'list') throw new Error('expected list');
    const byId = Object.fromEntries(state.rows.map((r) => [r.id, r]));
    expect(byId.b2.delta).toBe(0.5);
    expect(byId.fe.delta).toBeNull();
    expect(byId.b1.delta).toBeNull();
    expect(byId.p.totalScore).toBeNull();
    expect(byId.g.delta).toBeNull();
    expect(byId.b2).toMatchObject({ totalScore: 2.5, accuracy: 3, structure: 2, examples: 1 });
  });

  it('thẻ tổng quan chỉ tính buổi completed/ended_early', () => {
    const state = buildHistoryState(rows, ALL);
    if (state.kind !== 'list') throw new Error('expected list');
    const m = state.metrics;
    expect(m.finishedCount).toBe(3);
    expect(m.latestSessionId).toBe('fe');
    expect(m.latestScore).toBe(4.5);
    expect(m.latestDeltaSameRoleLevel).toBeNull();
    expect(m.weakestCriterion).toBe('examples');
    expect(m.avgAnsweredCount).toBe(4);
    expect(state.showChart).toBe(true);
    expect(state.chartNote).toBeNull();
  });

  it('lọc Vị trí Backend: thẻ 1 là buổi backend mới nhất kèm delta cùng vị trí–mức độ', () => {
    const state = buildHistoryState(rows, { role: 'backend', level: 'intern' });
    if (state.kind !== 'list') throw new Error('expected list');
    expect(state.rows.map((r) => r.id)).toEqual(['p', 'g', 'b2', 'b1']);
    expect(state.metrics.latestSessionId).toBe('b2');
    expect(state.metrics.latestDeltaSameRoleLevel).toBe(0.5);
    expect(state.metrics.trendPoints.map((p) => p.sessionId)).toEqual(['b1', 'b2']);
  });
});

describe('formatDelta', () => {
  it('có dấu và 1 chữ số thập phân; null → --', () => {
    expect(formatDelta(0.5)).toBe('+0.5');
    expect(formatDelta(-0.25)).toBe('-0.3');
    expect(formatDelta(0)).toBe('±0.0');
    expect(formatDelta(null)).toBe('--');
  });
});

describe('trendTooltip (AC-27)', () => {
  it('đủ ngày, độ dài buổi 3/5/7 câu, M/N và 4 điểm', () => {
    const tip = trendTooltip({
      sessionId: 'b2',
      dateIso: '2026-12-02T02:00:00Z',
      role: 'backend',
      level: 'intern',
      targetQuestionCount: 3,
      answeredCount: 2,
      totalScore: 2.5,
      avgAccuracy: 3,
      avgStructure: 2,
      avgExamples: 1,
    });
    expect(tip.date).toBe('02/12/2026');
    expect(tip.lengthLabel).toBe('Buổi 3 câu');
    expect(tip.ratioLabel).toBe('Đã trả lời 2/3 câu');
    expect(tip.scores).toEqual([
      { key: 'total', label: 'Điểm tổng', value: '50/100' },
      { key: 'accuracy', label: 'Độ đúng kỹ thuật', value: '60/100' },
      { key: 'structure', label: 'Cấu trúc trình bày', value: '40/100' },
      { key: 'examples', label: 'Ví dụ cụ thể', value: '20/100' },
    ]);
  });
});

describe('History V2: /100 conversion, mode filter & Exam-only analytics (AC-V2-20, AC-V2-21, AC-V2-22)', () => {
  const mixed: HistoryRow[] = [
    row({
      id: 'ex2',
      role: 'fullstack',
      level: 'fresher',
      mode: 'exam',
      language: 'en',
      started_at: '2026-12-03T02:00:00Z',
      total_score: '3.8',
      avg_accuracy: '4.0',
      avg_structure: '3.5',
      avg_examples: '3.5',
    }),
    row({
      id: 'pr1',
      role: 'fullstack',
      level: 'fresher',
      mode: 'practice',
      language: 'vi',
      started_at: '2026-12-02T02:00:00Z',
      total_score: '4.5',
      avg_accuracy: '4.5',
      avg_structure: '4.5',
      avg_examples: '4.5',
    }),
    row({
      id: 'ex1',
      role: 'fullstack',
      level: 'fresher',
      mode: 'exam',
      language: 'vi',
      started_at: '2026-12-01T02:00:00Z',
      total_score: '3.4',
      avg_accuracy: '3.4',
      avg_structure: '3.4',
      avg_examples: '3.4',
    }),
  ];

  it('converts V1/V2 scores to /100 and excludes practice sessions from Exam KPI/delta/trend', () => {
    const state = buildHistoryState(mixed, { role: 'all', level: 'all', mode: 'all' });
    if (state.kind !== 'list') throw new Error('expected list');
    expect(state.showExamAnalytics).toBe(true);
    expect(state.showChart).toBe(true);
    expect(state.metrics.trendPoints.map((p) => p.sessionId)).toEqual(['ex1', 'ex2']);
    expect(formatDelta100(state.metrics.latestDeltaSameRoleLevel)).toBe('+8');

    const byId = Object.fromEntries(state.rows.map((r) => [r.id, r]));
    expect(byId.ex2.totalScore100).toBe(76);
    expect(byId.ex2.delta100).toBe(8);
    expect(byId.pr1.totalScore100).toBe(90);
    expect(byId.pr1.delta100).toBeNull();
  });

  it('hides Exam analytics and shows neutral note when filtering mode=practice', () => {
    const state = buildHistoryState(mixed, { role: 'all', level: 'all', mode: 'practice' });
    if (state.kind !== 'list') throw new Error('expected list');
    expect(state.showExamAnalytics).toBe(false);
    expect(state.showChart).toBe(false);
    expect(state.chartNote).toBe(PRACTICE_FILTER_ANALYTICS_NOTE);
    expect(state.rows.map((r) => r.id)).toEqual(['pr1']);
  });
});
