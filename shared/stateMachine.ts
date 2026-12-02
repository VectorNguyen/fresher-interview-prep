import type { AiNextAction, QuestionStatus, TargetQuestionCount } from './types.js';

export const MAX_FOLLOWUPS = 2;
export const MIN_ANSWER_LENGTH = 10;

export interface TurnTransitionInput {
  followupCount: 0 | 1 | 2;
  offTopicWarned: boolean;
  aiNextAction: AiNextAction;
  aiIsOffTopic: boolean;
  aiFollowUpQuestion: string | null;
}

export type TurnTransitionOutput =
  | {
      decision: 'follow_up';
      nextFollowupCount: 1 | 2;
      nextOffTopicWarned: boolean;
      followUpQuestion: string;
    }
  | {
      decision: 'close_question';
      nextFollowupCount: 0 | 1 | 2;
      nextOffTopicWarned: boolean;
    };

export function decideTurnTransition(input: TurnTransitionInput): TurnTransitionOutput {
  const { followupCount, offTopicWarned, aiNextAction, aiIsOffTopic, aiFollowUpQuestion } = input;
  const trimmedFollowUp = aiFollowUpQuestion?.trim() ?? '';

  if (followupCount >= MAX_FOLLOWUPS) {
    return {
      decision: 'close_question',
      nextFollowupCount: followupCount,
      nextOffTopicWarned: offTopicWarned,
    };
  }

  if (aiIsOffTopic) {
    if (!offTopicWarned && followupCount < MAX_FOLLOWUPS) {
      const prompt =
        trimmedFollowUp.length >= 10
          ? trimmedFollowUp
          : 'Câu trả lời hiện chưa đúng trọng tâm câu hỏi kỹ thuật. Bạn vui lòng trả lời trực tiếp vào nội dung câu hỏi chính nhé?';
      return {
        decision: 'follow_up',
        nextFollowupCount: (followupCount + 1) as 1 | 2,
        nextOffTopicWarned: true,
        followUpQuestion: prompt,
      };
    }
    return {
      decision: 'close_question',
      nextFollowupCount: followupCount,
      nextOffTopicWarned: true,
    };
  }

  if (aiNextAction === 'follow_up' && followupCount < MAX_FOLLOWUPS && trimmedFollowUp.length >= 10) {
    return {
      decision: 'follow_up',
      nextFollowupCount: (followupCount + 1) as 1 | 2,
      nextOffTopicWarned: offTopicWarned,
      followUpQuestion: trimmedFollowUp,
    };
  }

  return {
    decision: 'close_question',
    nextFollowupCount: followupCount,
    nextOffTopicWarned: offTopicWarned,
  };
}

export interface SkipOutcomeInput {
  currentOrderIndex: number;
  targetQuestionCount: TargetQuestionCount;
  answeredOrUngradedCount: number;
  confirmCancelIfEmpty: boolean;
}

export type SkipOutcomeOutput =
  | { outcome: 'next_question'; nextOrderIndex: number }
  | { outcome: 'ready_to_finish' }
  | { outcome: 'confirm_cancel_required' }
  | { outcome: 'cancelled' };

export function resolveSkipOutcome(input: SkipOutcomeInput): SkipOutcomeOutput {
  if (input.currentOrderIndex < input.targetQuestionCount) {
    return {
      outcome: 'next_question',
      nextOrderIndex: input.currentOrderIndex + 1,
    };
  }

  if (input.answeredOrUngradedCount >= 1) {
    return { outcome: 'ready_to_finish' };
  }

  if (input.confirmCancelIfEmpty) {
    return { outcome: 'cancelled' };
  }

  return { outcome: 'confirm_cancel_required' };
}

export function getSessionExitActions(answeredOrActiveGradedCount: number): {
  canCancel: boolean;
  canEndEarly: boolean;
} {
  if (answeredOrActiveGradedCount <= 0) {
    return { canCancel: true, canEndEarly: false };
  }
  return { canCancel: false, canEndEarly: true };
}

export interface EarlyExitQuestionInput {
  id: string;
  status: QuestionStatus;
  hasGradedTurn: boolean;
  hasFailedTurn: boolean;
}

export function resolveEarlyExitQuestionStatuses(
  questions: ReadonlyArray<EarlyExitQuestionInput>
): Array<{ id: string; nextStatus: QuestionStatus }> {
  return questions.map((q) => {
    if (q.status === 'answered' || q.status === 'skipped' || q.status === 'ungraded') {
      return { id: q.id, nextStatus: q.status };
    }
    if (q.status === 'in_progress') {
      if (q.hasGradedTurn) return { id: q.id, nextStatus: 'answered' };
      if (q.hasFailedTurn) return { id: q.id, nextStatus: 'ungraded' };
      return { id: q.id, nextStatus: 'skipped' };
    }
    return { id: q.id, nextStatus: 'skipped' };
  });
}
