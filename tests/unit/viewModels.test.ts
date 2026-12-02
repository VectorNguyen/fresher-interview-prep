import { describe, expect, it } from 'vitest';
import {
  buildReportView,
  computeSetupState,
  deriveInterviewPosition,
  toNumberOrNull,
  validateAnswerText,
  type SessionListRow,
  type SessionView,
  type TurnView,
} from '../../src/lib/viewModels';
import { AI_DISCLAIMER_TEXT, DEFAULT_QUESTION_COUNT, QUESTION_COUNT_OPTIONS } from '../../src/constants/setup';

function turn(partial: Partial<TurnView> & Pick<TurnView, 'turnIndex'>): TurnView {
  return {
    id: `t${partial.turnIndex}`,
    promptType: partial.turnIndex === 1 ? 'main' : 'follow_up',
    promptText: 'prompt',
    userAnswer: 'câu trả lời đủ dài',
    aiFollowUpQuestion: null,
    gradingStatus: 'graded',
    createdAt: '2026-12-02T03:00:00Z',
    ...partial,
  };
}

function view(overrides: Partial<SessionView['session']> = {}, questions: SessionView['questions'] = []): SessionView {
  return {
    session: {
      id: 's1',
      role: 'backend',
      level: 'intern',
      targetQuestionCount: 3,
      status: 'in_progress',
      answeredCount: 0,
      startedAt: '2026-12-02T03:00:00Z',
      ...overrides,
    },
    questions,
  };
}

describe('constants/setup', () => {
  it('disclaimer nguyên văn spec 4.3 và mặc định 5 câu', () => {
    expect(AI_DISCLAIMER_TEXT).toBe(
      'Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức.'
    );
    expect(QUESTION_COUNT_OPTIONS).toEqual([3, 5, 7]);
    expect(DEFAULT_QUESTION_COUNT).toBe(5);
  });
});

describe('deriveInterviewPosition (AC-13 khôi phục khi F5)', () => {
  it('câu chính chưa có lượt nào → hiện câu chính', () => {
    const pos = deriveInterviewPosition(
      view({}, [
        { id: 'q1', orderIndex: 1, promptText: 'REST là gì?', status: 'in_progress', followupCount: 0, turns: [] },
        { id: 'q2', orderIndex: 2, promptText: null, status: 'pending', followupCount: 0, turns: [] },
      ])
    );
    expect(pos.kind).toBe('answering');
    if (pos.kind !== 'answering') return;
    expect(pos.questionNumber).toBe(1);
    expect(pos.totalQuestions).toBe(3);
    expect(pos.currentPrompt).toBe('REST là gì?');
    expect(pos.currentPromptType).toBe('main');
    expect(pos.pendingTurn).toBeNull();
  });

  it('đang chờ trả lời follow-up → hiện đúng câu follow-up mới nhất và giữ hội thoại', () => {
    const pos = deriveInterviewPosition(
      view({ answeredCount: 1 }, [
        { id: 'q1', orderIndex: 1, promptText: 'A', status: 'answered', followupCount: 0, turns: [turn({ turnIndex: 1 })] },
        {
          id: 'q2',
          orderIndex: 2,
          promptText: 'Index là gì?',
          status: 'in_progress',
          followupCount: 1,
          turns: [turn({ turnIndex: 1, aiFollowUpQuestion: 'Khi nào không nên đánh index?' })],
        },
      ])
    );
    if (pos.kind !== 'answering') throw new Error('expected answering');
    expect(pos.questionNumber).toBe(2);
    expect(pos.currentPrompt).toBe('Khi nào không nên đánh index?');
    expect(pos.currentPromptType).toBe('follow_up');
    expect(pos.completedTurns).toHaveLength(1);
  });

  it('lượt đã lưu nhưng chấm lỗi → pendingTurn để Thử lại, không mất câu trả lời', () => {
    const pos = deriveInterviewPosition(
      view({}, [
        {
          id: 'q1',
          orderIndex: 1,
          promptText: 'A',
          status: 'in_progress',
          followupCount: 0,
          turns: [turn({ turnIndex: 1, gradingStatus: 'failed', userAnswer: 'bài làm đã lưu' })],
        },
      ])
    );
    if (pos.kind !== 'answering') throw new Error('expected answering');
    expect(pos.pendingTurn?.userAnswer).toBe('bài làm đã lưu');
    expect(pos.completedTurns).toHaveLength(0);
  });

  it('mọi câu đã xong nhưng buổi còn in_progress → ready_to_finish', () => {
    const pos = deriveInterviewPosition(
      view({}, [
        { id: 'q1', orderIndex: 1, promptText: 'A', status: 'answered', followupCount: 0, turns: [] },
        { id: 'q2', orderIndex: 2, promptText: 'B', status: 'skipped', followupCount: 0, turns: [] },
        { id: 'q3', orderIndex: 3, promptText: 'C', status: 'ungraded', followupCount: 0, turns: [] },
      ])
    );
    expect(pos.kind).toBe('ready_to_finish');
  });

  it('buổi đã kết thúc → finished', () => {
    expect(deriveInterviewPosition(view({ status: 'completed' })).kind).toBe('finished');
  });
});

describe('validateAnswerText (AC-09 chặn tại UI)', () => {
  it('chặn câu < 10 ký tự sau trim', () => {
    expect(validateAnswerText('   ngắn    ', 10)).toContain('tối thiểu 10 ký tự');
    expect(validateAnswerText('đủ mười ký tự rồi', 10)).toBeNull();
  });
});

describe('computeSetupState (quota UTC+7, buổi đang dở)', () => {
  const base: Omit<SessionListRow, 'id' | 'status' | 'started_at'> = {
    role: 'backend',
    level: 'intern',
    target_question_count: 5,
    answered_count: 0,
    total_score: null,
    completed_at: null,
  };
  it('không tính buổi cancelled và buổi hôm qua (UTC+7)', () => {
    const now = new Date('2026-12-02T05:00:00Z'); // 12:00 VN
    const state = computeSetupState(
      [
        { ...base, id: 'a', status: 'completed', started_at: '2026-12-02T01:00:00Z' },
        { ...base, id: 'b', status: 'cancelled', started_at: '2026-12-02T02:00:00Z' },
        { ...base, id: 'c', status: 'completed', started_at: '2026-12-01T16:59:59Z' }, // 23:59:59 hôm qua VN
        { ...base, id: 'd', status: 'in_progress', started_at: '2026-12-02T04:00:00Z' },
      ],
      now
    );
    expect(state.remaining).toBe(1);
    expect(state.activeSession?.id).toBe('d');
  });
});

describe('buildReportView', () => {
  it('chuẩn hóa numeric chuỗi, sắp câu theo thứ tự và tiêu chí', () => {
    const report = buildReportView(
      {
        id: 's1',
        role: 'backend',
        level: 'intern',
        target_question_count: 3,
        answered_count: 2,
        status: 'completed',
        total_score: '2.4',
        avg_accuracy: '2.7',
        avg_structure: '2.0',
        avg_examples: '1.7',
        valid_citation_ratio: '0.833',
        manual_regrade_count: 0,
        started_at: '2026-12-02T03:00:00Z',
        completed_at: '2026-12-02T03:20:00Z',
      },
      [
        {
          id: 'q2',
          order_index: 2,
          status: 'skipped',
          final_accuracy: 0,
          final_structure: 0,
          final_examples: 0,
          final_score: '0.0',
          low_citation_confidence: false,
          questions: { prompt_text: 'B' },
        },
        {
          id: 'q1',
          order_index: 1,
          status: 'answered',
          final_accuracy: 4,
          final_structure: 3,
          final_examples: 3,
          final_score: '3.5',
          low_citation_confidence: false,
          questions: [{ prompt_text: 'A' }],
        },
      ],
      [
        { session_question_id: 'q1', criterion: 'examples', feedback_text: 'ex', original_quote: null, citation_status: 'missing_content' },
        { session_question_id: 'q1', criterion: 'accuracy', feedback_text: 'acc', original_quote: 'trích', citation_status: 'verified' },
      ]
    );
    expect(report.totalScore).toBe(2.4);
    expect(report.avgAccuracy).toBe(2.7);
    expect(report.questions.map((q) => q.orderIndex)).toEqual([1, 2]);
    expect(report.questions[0].promptText).toBe('A');
    expect(report.questions[0].score).toBe(3.5);
    expect(report.questions[0].evidence.map((e) => e.criterion)).toEqual(['accuracy', 'examples']);
    expect(report.questions[1].evidence).toEqual([]);
  });

  it('toNumberOrNull', () => {
    expect(toNumberOrNull(null)).toBeNull();
    expect(toNumberOrNull('abc')).toBeNull();
    expect(toNumberOrNull('4.0')).toBe(4);
  });
});
