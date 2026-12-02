import { describe, expect, it } from 'vitest';
import {
  MAX_FOLLOWUPS,
  MIN_ANSWER_LENGTH,
  decideTurnTransition,
  getSessionExitActions,
  resolveEarlyExitQuestionStatuses,
  resolveSkipOutcome,
} from '../../shared/stateMachine';

describe('shared/stateMachine', () => {
  it('enforces MAX_FOLLOWUPS = 2 and MIN_ANSWER_LENGTH = 10', () => {
    expect(MAX_FOLLOWUPS).toBe(2);
    expect(MIN_ANSWER_LENGTH).toBe(10);

    const forcedClose = decideTurnTransition({
      followupCount: 2,
      offTopicWarned: false,
      aiNextAction: 'follow_up',
      aiIsOffTopic: false,
      aiFollowUpQuestion: 'Bạn có thể nói thêm chi tiết về index không?',
    });
    expect(forcedClose.decision).toBe('close_question');
    expect(forcedClose.nextFollowupCount).toBe(2);
  });

  it('allows early close at 0 or 1 follow-ups when AI returns next_question', () => {
    const res = decideTurnTransition({
      followupCount: 0,
      offTopicWarned: false,
      aiNextAction: 'next_question',
      aiIsOffTopic: false,
      aiFollowUpQuestion: null,
    });
    expect(res.decision).toBe('close_question');
    expect(res.nextFollowupCount).toBe(0);
  });

  it('allows follow_up when followupCount < 2 and followUpQuestion is present', () => {
    const res = decideTurnTransition({
      followupCount: 1,
      offTopicWarned: false,
      aiNextAction: 'follow_up',
      aiIsOffTopic: false,
      aiFollowUpQuestion: 'Hãy phân tích thêm nhược điểm của composite index?',
    });
    expect(res).toEqual({
      decision: 'follow_up',
      nextFollowupCount: 2,
      nextOffTopicWarned: false,
      followUpQuestion: 'Hãy phân tích thêm nhược điểm của composite index?',
    });
  });

  it('warns once for off-topic answer and closes question on second off-topic answer (AC-12)', () => {
    const first = decideTurnTransition({
      followupCount: 0,
      offTopicWarned: false,
      aiNextAction: 'follow_up',
      aiIsOffTopic: true,
      aiFollowUpQuestion: 'Câu trả lời đang lạc đề, hãy tập trung vào HTTP methods nhé?',
    });
    expect(first.decision).toBe('follow_up');
    expect(first.nextFollowupCount).toBe(1);
    expect(first.nextOffTopicWarned).toBe(true);

    const second = decideTurnTransition({
      followupCount: 1,
      offTopicWarned: true,
      aiNextAction: 'follow_up',
      aiIsOffTopic: true,
      aiFollowUpQuestion: 'Vẫn lạc đề.',
    });
    expect(second.decision).toBe('close_question');
    expect(second.nextOffTopicWarned).toBe(true);
  });

  it('handles skip outcomes including AC-29 confirm_cancel_required and cancelled on last question when M=0', () => {
    expect(
      resolveSkipOutcome({
        currentOrderIndex: 1,
        targetQuestionCount: 3,
        answeredOrUngradedCount: 0,
        confirmCancelIfEmpty: false,
      })
    ).toEqual({ outcome: 'next_question', nextOrderIndex: 2 });

    expect(
      resolveSkipOutcome({
        currentOrderIndex: 3,
        targetQuestionCount: 3,
        answeredOrUngradedCount: 1,
        confirmCancelIfEmpty: false,
      })
    ).toEqual({ outcome: 'ready_to_finish' });

    expect(
      resolveSkipOutcome({
        currentOrderIndex: 3,
        targetQuestionCount: 3,
        answeredOrUngradedCount: 0,
        confirmCancelIfEmpty: false,
      })
    ).toEqual({ outcome: 'confirm_cancel_required' });

    expect(
      resolveSkipOutcome({
        currentOrderIndex: 3,
        targetQuestionCount: 3,
        answeredOrUngradedCount: 0,
        confirmCancelIfEmpty: true,
      })
    ).toEqual({ outcome: 'cancelled' });
  });

  it('separates cancel (M=0) and end early (M>=1) actions (AC-15, AC-16)', () => {
    expect(getSessionExitActions(0)).toEqual({ canCancel: true, canEndEarly: false });
    expect(getSessionExitActions(1)).toEqual({ canCancel: false, canEndEarly: true });
  });

  it('resolves early exit question statuses preserving active graded questions and marking rest skipped', () => {
    const resolved = resolveEarlyExitQuestionStatuses([
      { id: 'q1', status: 'answered', hasGradedTurn: true, hasFailedTurn: false },
      { id: 'q2', status: 'in_progress', hasGradedTurn: true, hasFailedTurn: false },
      { id: 'q3', status: 'in_progress', hasGradedTurn: false, hasFailedTurn: true },
      { id: 'q4', status: 'in_progress', hasGradedTurn: false, hasFailedTurn: false },
      { id: 'q5', status: 'pending', hasGradedTurn: false, hasFailedTurn: false },
    ]);

    expect(resolved).toEqual([
      { id: 'q1', nextStatus: 'answered' },
      { id: 'q2', nextStatus: 'answered' },
      { id: 'q3', nextStatus: 'ungraded' },
      { id: 'q4', nextStatus: 'skipped' },
      { id: 'q5', nextStatus: 'skipped' },
    ]);
  });
});
