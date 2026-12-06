import { describe, expect, it } from 'vitest';
import {
  MISSING_CONTENT_TEXT,
  SKIPPED_QUESTION_TEXT,
  UNVERIFIED_TEXT,
  citationBanner,
  describeEvidence,
  formatDurationVN,
  hasGradingQuestions,
  isQuestionLowConfidence,
  questionScore100Text,
  questionScoreText,
  turnsByQuestion,
} from '../../src/lib/reportLogic';
import {
  buildReportView,
  type ReportEvidence,
  type ReportQuestion,
  type ReportSessionRow,
  type SessionView,
} from '../../src/lib/viewModels';

function ev(partial: Partial<ReportEvidence> = {}): ReportEvidence {
  return {
    criterion: 'accuracy',
    feedbackText: 'Nhận xét',
    originalQuote: 'trích dẫn gốc',
    citationStatus: 'verified',
    ...partial,
  };
}

function question(partial: Partial<ReportQuestion> = {}): ReportQuestion {
  return {
    id: 'q1',
    orderIndex: 1,
    promptText: 'Câu hỏi',
    status: 'answered',
    accuracy: 4,
    structure: 3,
    examples: 2,
    score: 3.3,
    lowCitationConfidence: false,
    evidence: [],
    ...partial,
  };
}

const sessionRow: ReportSessionRow = {
  id: 's1',
  role: 'backend',
  level: 'intern',
  target_question_count: 3,
  answered_count: 2,
  status: 'completed',
  total_score: '2.3',
  started_at: '2026-12-02T03:00:00Z',
  completed_at: '2026-12-02T03:20:00Z',
  avg_accuracy: '3.0',
  avg_structure: '2.0',
  avg_examples: '1.7',
  valid_citation_ratio: '0.667',
  manual_regrade_count: 0,
};

describe('describeEvidence (AC-21, AC-22)', () => {
  it('verified → hiện thẻ trích dẫn nguyên văn, không có nhãn', () => {
    expect(describeEvidence(ev())).toEqual({ quote: 'trích dẫn gốc', note: null, tone: 'normal' });
  });

  it('unverified → nhãn chuẩn spec và KHÔNG render thẻ quote dù có chuỗi trích dẫn', () => {
    expect(describeEvidence(ev({ citationStatus: 'unverified', originalQuote: 'bịa ra' }))).toEqual({
      quote: null,
      note: UNVERIFIED_TEXT,
      tone: 'warning',
    });
    expect(UNVERIFIED_TEXT).toBe('Chưa có trích dẫn nguyên văn hợp lệ — hãy đối chiếu lại câu trả lời gốc');
  });

  it('missing_content → nhãn "Không có nội dung tương ứng trong câu trả lời"', () => {
    expect(describeEvidence(ev({ citationStatus: 'missing_content', originalQuote: null }))).toEqual({
      quote: null,
      note: MISSING_CONTENT_TEXT,
      tone: 'muted',
    });
    expect(MISSING_CONTENT_TEXT).toBe('Không có nội dung tương ứng trong câu trả lời');
  });

  it('verified nhưng chuỗi trích dẫn rỗng → không render thẻ quote', () => {
    expect(describeEvidence(ev({ originalQuote: '  ' })).quote).toBeNull();
  });
});

describe('questionScoreText / câu bỏ qua (Spec 5.3)', () => {
  it('câu skipped hiện 0.0 / 5.0 và nhãn cố định', () => {
    expect(questionScoreText(question({ status: 'skipped', score: 0 }))).toBe('0.0 / 5.0');
    expect(SKIPPED_QUESTION_TEXT).toBe('Câu hỏi bị bỏ qua — không có nội dung trả lời');
  });

  it('câu đã chấm hiện điểm 1 chữ số thập phân và thang /100 V2', () => {
    expect(questionScoreText(question({ score: 3.25 }))).toBe('3.3 / 5.0');
    expect(questionScore100Text(76, 'answered')).toBe('76 / 100');
    expect(questionScore100Text(null, 'skipped')).toBe('0 / 100');
  });
});

describe('isQuestionLowConfidence (cảnh báo mức câu)', () => {
  it('bật khi low_citation_confidence hoặc ≥ 2/3 tiêu chí unverified', () => {
    expect(isQuestionLowConfidence(question({ lowCitationConfidence: true }))).toBe(true);
    const twoUnverified = question({
      evidence: [
        ev({ criterion: 'accuracy', citationStatus: 'unverified' }),
        ev({ criterion: 'structure', citationStatus: 'unverified' }),
        ev({ criterion: 'examples' }),
      ],
    });
    expect(isQuestionLowConfidence(twoUnverified)).toBe(true);
  });

  it('tắt khi chỉ 1 tiêu chí unverified hoặc câu bị bỏ qua', () => {
    const one = question({
      evidence: [ev({ citationStatus: 'unverified' }), ev({ criterion: 'structure' }), ev({ criterion: 'examples' })],
    });
    expect(isQuestionLowConfidence(one)).toBe(false);
    expect(isQuestionLowConfidence(question({ status: 'skipped', lowCitationConfidence: true }))).toBe(false);
  });
});

describe('citationBanner (AC-23, AC-24)', () => {
  it('< 70% và chưa chấm lại → banner + nút "Chấm lại báo cáo"', () => {
    const report = buildReportView(sessionRow, [], []);
    expect(report.validCitationRatio).toBeCloseTo(0.667);
    expect(report.manualRegradeCount).toBe(0);
    expect(citationBanner(report)).toEqual({ show: true, canRegrade: true });
  });

  it('đã chấm lại 1 lần → vẫn cảnh báo nhưng ẩn nút', () => {
    const report = buildReportView({ ...sessionRow, manual_regrade_count: 1 }, [], []);
    expect(citationBanner(report)).toEqual({ show: true, canRegrade: false });
  });

  it('≥ 70% hoặc chưa có tỷ lệ → không có banner', () => {
    expect(citationBanner(buildReportView({ ...sessionRow, valid_citation_ratio: '0.7' }, [], []))).toEqual({
      show: false,
      canRegrade: false,
    });
    expect(citationBanner(buildReportView({ ...sessionRow, valid_citation_ratio: null }, [], []))).toEqual({
      show: false,
      canRegrade: false,
    });
  });

  it('buổi grading_failed không bao giờ hiện banner < 70%', () => {
    const report = buildReportView({ ...sessionRow, status: 'grading_failed' }, [], []);
    expect(citationBanner(report)).toEqual({ show: false, canRegrade: false });
  });
});

describe('turnsByQuestion (mục mở rộng lượt hỏi-đáp gốc)', () => {
  it('nhóm lượt theo câu, sắp theo turnIndex', () => {
    const view: SessionView = {
      session: {
        id: 's1',
        role: 'backend',
        level: 'intern',
        targetQuestionCount: 3,
        status: 'completed',
        answeredCount: 1,
        startedAt: '2026-12-02T03:00:00Z',
      },
      questions: [
        {
          id: 'q1',
          orderIndex: 1,
          promptText: 'P',
          status: 'answered',
          followupCount: 1,
          turns: [
            {
              id: 't2',
              turnIndex: 2,
              promptType: 'follow_up',
              promptText: 'Hỏi thêm',
              userAnswer: 'trả lời 2',
              aiFollowUpQuestion: null,
              gradingStatus: 'graded',
              createdAt: '2026-12-02T03:02:00Z',
            },
            {
              id: 't1',
              turnIndex: 1,
              promptType: 'main',
              promptText: 'P',
              userAnswer: 'trả lời 1',
              aiFollowUpQuestion: 'Hỏi thêm',
              gradingStatus: 'graded',
              createdAt: '2026-12-02T03:01:00Z',
            },
          ],
        },
      ],
    };
    expect(turnsByQuestion(view).q1.map((t) => t.id)).toEqual(['t1', 't2']);
    expect(turnsByQuestion(null)).toEqual({});
  });
});

describe('V3 report helpers (formatDurationVN, hasGradingQuestions — AC-V3-12)', () => {
  it('formats elapsed session duration cleanly in Vietnamese', () => {
    expect(formatDurationVN('2026-12-06T10:00:00Z', '2026-12-06T10:02:15Z')).toBe('2 phút 15 giây');
    expect(formatDurationVN('2026-12-06T10:00:00Z', '2026-12-06T10:00:45Z')).toBe('45 giây');
    expect(formatDurationVN('2026-12-06T10:00:00Z', '2026-12-06T10:03:00Z')).toBe('3 phút');
    expect(formatDurationVN('2026-12-06T10:00:00Z', null)).toBe('--');
  });

  it('detects whether any question is still in grading state', () => {
    expect(hasGradingQuestions([{ gradingState: 'graded' }, { gradingState: 'grading' }])).toBe(true);
    expect(hasGradingQuestions([{ gradingState: 'graded' }, { gradingState: 'ungraded' }])).toBe(false);
  });
});
