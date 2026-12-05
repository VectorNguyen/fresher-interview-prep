import { describe, expect, it } from 'vitest';
import { ApiClientError } from '../../src/lib/apiClient';
import {
  countAnsweredOrActiveGraded,
  countFinishedAnswers,
  deriveExitActions,
  followupLabel,
  getAnsweredPracticeQuestions,
  isSessionMissing,
  shouldAutoFinishOnReady,
  shouldConfirmCancelOnSkip,
} from '../../src/lib/interviewState';
import type { SessionQuestionView, SessionView, TurnView } from '../../src/lib/viewModels';

function turn(partial: Partial<TurnView> = {}): TurnView {
  return {
    id: 't1',
    turnIndex: 1,
    promptType: 'main',
    promptText: 'Câu hỏi',
    userAnswer: 'câu trả lời đủ dài',
    aiFollowUpQuestion: null,
    gradingStatus: 'graded',
    createdAt: '2026-12-02T03:00:00Z',
    ...partial,
  };
}

function q(orderIndex: number, status: SessionQuestionView['status'], turns: TurnView[] = [], followupCount = 0): SessionQuestionView {
  return { id: `q${orderIndex}`, orderIndex, promptText: 'P', status, followupCount, turns };
}

function view(questions: SessionQuestionView[]): SessionView {
  return {
    session: {
      id: 's1',
      role: 'backend',
      level: 'intern',
      targetQuestionCount: 3,
      status: 'in_progress',
      answeredCount: 0,
      startedAt: '2026-12-02T03:00:00Z',
    },
    questions,
  };
}

describe('countAnsweredOrActiveGraded / deriveExitActions (AC-15, AC-16)', () => {
  it('M = 0 → chỉ "Hủy buổi"', () => {
    const v = view([q(1, 'skipped'), q(2, 'in_progress'), q(3, 'pending')]);
    expect(countAnsweredOrActiveGraded(v)).toBe(0);
    expect(deriveExitActions(v)).toEqual({ canCancel: true, canEndEarly: false });
  });

  it('câu đang dở đã có lượt chấm (đang follow-up) tính vào M → chỉ "Kết thúc sớm"', () => {
    const v = view([q(1, 'in_progress', [turn({ aiFollowUpQuestion: 'Hỏi thêm?' })], 1), q(2, 'pending'), q(3, 'pending')]);
    expect(countAnsweredOrActiveGraded(v)).toBe(1);
    expect(deriveExitActions(v)).toEqual({ canCancel: false, canEndEarly: true });
  });

  it('câu ungraded (bỏ qua follow-up sau lỗi AI) cũng tính vào M; lượt lỗi chưa chấm thì không', () => {
    expect(countAnsweredOrActiveGraded(view([q(1, 'ungraded'), q(2, 'in_progress'), q(3, 'pending')]))).toBe(1);
    expect(
      countAnsweredOrActiveGraded(view([q(1, 'in_progress', [turn({ gradingStatus: 'failed' })]), q(2, 'pending')]))
    ).toBe(0);
  });
});

describe('countFinishedAnswers', () => {
  it('đếm answered + ungraded, không đếm câu đang dở hay bỏ qua', () => {
    const v = view([q(1, 'ungraded'), q(2, 'answered'), q(3, 'in_progress', [turn()])]);
    expect(countFinishedAnswers(v)).toBe(2);
    expect(countFinishedAnswers(view([q(1, 'skipped'), q(2, 'in_progress')]))).toBe(0);
  });
});

describe('shouldConfirmCancelOnSkip (AC-29)', () => {
  it('bỏ qua câu thứ N khi M = 0 → phải hỏi xác nhận', () => {
    const v = view([q(1, 'skipped'), q(2, 'skipped'), q(3, 'in_progress')]);
    expect(shouldConfirmCancelOnSkip(v, v.questions[2])).toBe(true);
  });

  it('chưa tới câu N hoặc đã có M ≥ 1 → không hỏi', () => {
    const early = view([q(1, 'in_progress'), q(2, 'pending'), q(3, 'pending')]);
    expect(shouldConfirmCancelOnSkip(early, early.questions[0])).toBe(false);
    const answered = view([q(1, 'answered'), q(2, 'skipped'), q(3, 'in_progress')]);
    expect(shouldConfirmCancelOnSkip(answered, answered.questions[2])).toBe(false);
  });
});

describe('followupLabel', () => {
  it('hiện Follow-up k/2', () => {
    expect(followupLabel(0)).toBe('Follow-up 0/2');
    expect(followupLabel(2)).toBe('Follow-up 2/2');
  });
});

describe('isSessionMissing (Empty state)', () => {
  it('404 hoặc id không hợp lệ → empty state; lỗi khác thì không', () => {
    expect(isSessionMissing(new ApiClientError('SESSION_NOT_FOUND', 'x', 404))).toBe(true);
    expect(isSessionMissing(new ApiClientError('INVALID_SESSION_ID', 'x', 400))).toBe(true);
    expect(isSessionMissing(new ApiClientError('INTERNAL_SERVER_ERROR', 'x', 500))).toBe(false);
    expect(isSessionMissing(new Error('network'))).toBe(false);
  });
});

describe('V2 Practice vs Exam interview helpers (AC-V2-07, AC-V2-09)', () => {
  it('returns answered practice questions with practiceFeedback and blocks auto-finish while reviewing practice feedback', () => {
    const practiceView: SessionView = {
      session: {
        id: 's-p',
        role: 'frontend',
        level: 'fresher',
        mode: 'practice',
        language: 'en',
        targetQuestionCount: 3,
        status: 'in_progress',
        answeredCount: 1,
        startedAt: '2026-12-05T03:00:00Z',
      },
      questions: [
        {
          id: 'q1',
          orderIndex: 1,
          promptText: 'Q1',
          status: 'answered',
          followupCount: 0,
          turns: [],
          practiceFeedback: {
            score100: 80,
            criteria100: { accuracy: 80, structure: 80, examples: 80 },
            evidence: [],
            lowCitationConfidence: false,
            referenceAnswer: { keyPoints: ['KP1'], sampleAnswer: 'Sample' },
            hintUsed: true,
          },
        },
        { id: 'q2', orderIndex: 2, promptText: 'Q2', status: 'in_progress', followupCount: 0, turns: [] },
      ],
    };

    expect(getAnsweredPracticeQuestions(practiceView).map((item) => item.id)).toEqual(['q1']);
    expect(shouldAutoFinishOnReady('practice', true)).toBe(false);
    expect(shouldAutoFinishOnReady('exam', false)).toBe(true);
  });
});
