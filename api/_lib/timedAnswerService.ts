import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { calculateQuestionScore } from '../../shared/scoring.js';
import { MAX_FOLLOWUPS, MIN_ANSWER_LENGTH } from '../../shared/stateMachine.js';
import {
  DEFAULT_ANSWER_SECONDS,
  SUBMISSION_GRACE_SECONDS,
  isLateSubmission,
  remainingSeconds,
} from '../../shared/timer.js';
import type { AnswerSource } from '../../shared/types.js';
import { transcribeAudioWithGemini } from './audioTranscribe.js';
import { gradeTurnWithVerification } from './gradingService.js';
import { ApiError } from './http.js';
import {
  assertInProgress,
  loadOwnedSession,
  nowOf,
  resolveKnowledgeForLanguage,
  resolveQuestionPrompt,
  toQuestionView,
  turnsOf,
  type QuestionView,
  type ServiceDeps,
} from './sessionCommon.js';
import type { SessionQuestionRow } from './sessionRepo.js';
import { ANSWER_DEADLINE_BUDGET_MS, MAX_ANSWER_LENGTH } from './sessionService.js';

export const StartQuestionSchema = z.object({
  sessionQuestionId: z.string().uuid(),
});

export const TimedAnswerBodySchema = z
  .object({
    sessionQuestionId: z.string().uuid(),
    audioBase64: z.string().min(1).optional(),
    mimeType: z.string().min(1).optional(),
    answerText: z.string().optional(),
    clientAttemptId: z.string().uuid().optional(),
  })
  .refine((d) => Boolean(d.audioBase64) || d.answerText !== undefined, {
    message: 'Cần cung cấp dữ liệu ghi âm hoặc văn bản câu trả lời.',
  });

export type TimedAnswerInput = z.infer<typeof TimedAnswerBodySchema>;

export interface PracticeSolutionPayload {
  keyPoints: string[];
  sampleAnswer: string | null;
  hintUsed: boolean;
}

export interface TimedAnswerResponse {
  turnId: string | null;
  outcome: 'next_question' | 'ready_to_finish' | 'skipped_short';
  transcript: string;
  answerSource: AnswerSource;
  answeredCount: number;
  gradingDeferred?: boolean;
  nextQuestion?: QuestionView;
  practiceSolution?: PracticeSolutionPayload;
}

/**
 * POST /api/sessions/:id/start-question
 * Ghi question_started_at một lần duy nhất (idempotent) và trả remainingSeconds.
 */
export async function startQuestion(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  sessionQuestionId: string
) {
  const session = await loadOwnedSession(deps.repo, userId, sessionId);
  assertInProgress(session);

  const sessionQuestions = await deps.repo.listSessionQuestions(sessionId);
  const sq = sessionQuestions.find((q) => q.id === sessionQuestionId);
  if (!sq) {
    throw new ApiError('QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi trong buổi phỏng vấn.', 404);
  }
  if (sq.status !== 'in_progress') {
    throw new ApiError('INVALID_QUESTION_STATE', 'Câu hỏi này không ở trạng thái đang làm.', 409);
  }

  const nowMs = nowOf(deps);
  const startedAt = sq.questionStartedAt ?? (await deps.repo.markQuestionStarted(sq.id, new Date(nowMs).toISOString()));
  const limitSec = session.answerSeconds ?? DEFAULT_ANSWER_SECONDS;
  const remaining = remainingSeconds(startedAt, limitSec, nowMs);

  return {
    sessionQuestionId: sq.id,
    questionStartedAt: startedAt,
    answerSeconds: limitSec,
    remainingSeconds: remaining,
    expired: remaining <= 0,
  };
}

async function advanceToNextQuestion(
  deps: ServiceDeps,
  sessionQuestions: SessionQuestionRow[],
  currentOrderIndex: number,
  language: 'vi' | 'en'
): Promise<QuestionView | undefined> {
  const next = sessionQuestions.find((q) => q.orderIndex === currentOrderIndex + 1);
  if (!next) return undefined;
  if (next.status === 'pending') {
    await deps.repo.updateSessionQuestion(next.id, { status: 'in_progress' });
  }
  return toQuestionView(next, language);
}

/**
 * POST /api/sessions/:id/answer-audio
 * Nhận audio (hoặc text), kiểm giờ phía server, gọi Gemini chép lời, lưu turn TRƯỚC khi chấm,
 * chấm 1 lượt không follow-up (lỗi chấm -> ungraded để finish chấm bù).
 */
export async function submitTimedAnswer(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  input: TimedAnswerInput
): Promise<TimedAnswerResponse> {
  const { repo } = deps;
  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);

  const [sessionQuestions, allTurns] = await Promise.all([
    repo.listSessionQuestions(sessionId),
    repo.listTurns(sessionId),
  ]);
  const sq = sessionQuestions.find((q) => q.id === input.sessionQuestionId);
  if (!sq) {
    throw new ApiError('QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi trong buổi phỏng vấn.', 404);
  }

  const isPractice = session.mode === 'practice';
  const existingTurns = turnsOf(allTurns, sq.id);

  // 1. Idempotency check via clientAttemptId (turns.id)
  if (input.clientAttemptId) {
    const dup = existingTurns.find((t) => t.id === input.clientAttemptId);
    if (dup) {
      const nextSq = sessionQuestions.find((q) => q.orderIndex === sq.orderIndex + 1);
      let practiceSolution: PracticeSolutionPayload | undefined;
      if (isPractice) {
        const k = resolveKnowledgeForLanguage(await repo.getQuestionKnowledge(sq.questionId), session.language);
        practiceSolution = { keyPoints: k.keyPoints, sampleAnswer: k.sampleAnswer, hintUsed: sq.hintUsed };
      }
      return {
        turnId: dup.id,
        outcome: nextSq ? 'next_question' : 'ready_to_finish',
        transcript: dup.userAnswer,
        answerSource: dup.answerSource,
        answeredCount: session.answeredCount,
        ...(dup.gradingStatus === 'failed' ? { gradingDeferred: true } : {}),
        ...(nextSq ? { nextQuestion: toQuestionView(nextSq, session.language) } : {}),
        ...(practiceSolution ? { practiceSolution } : {}),
      };
    }
  }

  if (sq.status !== 'in_progress') {
    throw new ApiError('INVALID_QUESTION_STATE', 'Câu hỏi này không ở trạng thái đang làm.', 409);
  }

  // 2. Server-side timer check in Exam mode: require start-question first, and reject > answerSeconds + 10s grace
  const nowMs = nowOf(deps);
  const limitSec = session.answerSeconds ?? DEFAULT_ANSWER_SECONDS;
  if (!isPractice && !sq.questionStartedAt) {
    throw new ApiError(
      'QUESTION_NOT_STARTED',
      'Câu hỏi chưa được bắt đầu tính giờ trên máy chủ. Vui lòng tải lại câu hỏi.',
      409
    );
  }
  if (!isPractice && sq.questionStartedAt && isLateSubmission(sq.questionStartedAt, limitSec, nowMs, SUBMISSION_GRACE_SECONDS)) {
    await repo.updateSessionQuestion(sq.id, {
      status: 'skipped',
      final_accuracy: null,
      final_structure: null,
      final_examples: null,
      final_score: null,
    });
    const nextQuestion = await advanceToNextQuestion(deps, sessionQuestions, sq.orderIndex, session.language);
    throw new ApiError(
      'ANSWER_SUBMISSION_LATE',
      'Đã quá thời gian trả lời cho câu hỏi này. Câu hỏi được tính là bỏ qua.',
      409,
      {
        details: {
          outcome: nextQuestion ? 'next_question' : 'ready_to_finish',
          nextQuestion: nextQuestion ?? null,
        },
      }
    );
  }

  // 3. Transcribe audio via Gemini OR accept text fallback
  const deadlineMs = nowMs + ANSWER_DEADLINE_BUDGET_MS;
  let transcript: string;
  let answerSource: AnswerSource;

  if (input.audioBase64) {
    answerSource = 'voice';
    const transcribed = await transcribeAudioWithGemini({
      audioBase64: input.audioBase64,
      mimeType: input.mimeType ?? 'audio/webm',
      language: session.language,
      deadlineMs,
      now: deps.now,
      client: deps.gemini,
    });
    transcript = transcribed.transcript;
  } else {
    answerSource = 'text';
    transcript = (input.answerText ?? '').trim();
  }

  if (transcript.length > MAX_ANSWER_LENGTH) {
    transcript = transcript.slice(0, MAX_ANSWER_LENGTH);
  }

  const knowledge = await repo.getQuestionKnowledge(sq.questionId);
  const resolvedKnowledge = resolveKnowledgeForLanguage(knowledge, session.language);

  // 4. Empty or < 10 chars -> skipped (0 points, 0 grading calls — AC-V3-05)
  if (transcript.trim().length < MIN_ANSWER_LENGTH) {
    await repo.updateSessionQuestion(sq.id, { status: 'skipped' });
    const nextQuestion = await advanceToNextQuestion(deps, sessionQuestions, sq.orderIndex, session.language);
    return {
      turnId: null,
      outcome: 'skipped_short',
      transcript,
      answerSource,
      answeredCount: session.answeredCount,
      ...(nextQuestion ? { nextQuestion } : {}),
      ...(isPractice
        ? {
            practiceSolution: {
              keyPoints: resolvedKnowledge.keyPoints,
              sampleAnswer: resolvedKnowledge.sampleAnswer,
              hintUsed: sq.hintUsed,
            },
          }
        : {}),
    };
  }

  // 5. Save turn BEFORE grading (AC-V3-04)
  const promptText = resolveQuestionPrompt(sq, session.language);
  const turn = await repo.insertTurn({
    id: input.clientAttemptId ?? randomUUID(),
    sessionId,
    sessionQuestionId: sq.id,
    turnIndex: existingTurns.length + 1,
    promptType: 'main',
    promptText,
    userAnswer: transcript,
    answerSource,
  });

  // 6. Grade 1 turn with 0 follow-ups; if grading fails, mark ungraded & advance without losing transcript!
  let gradingDeferred = false;
  try {
    const graded = await gradeTurnWithVerification({
      role: session.role,
      level: session.level,
      language: session.language,
      questionPrompt: promptText,
      keyPoints: resolvedKnowledge.keyPoints,
      followupCount: MAX_FOLLOWUPS,
      offTopicWarned: sq.offTopicWarned,
      turns: [
        {
          id: turn.id,
          turnIndex: turn.turnIndex,
          promptType: turn.promptType,
          promptText: turn.promptText,
          userAnswer: turn.userAnswer,
        },
      ],
      forceCloseQuestion: true,
      deadlineMs,
      now: deps.now,
      client: deps.gemini,
    });

    await repo.insertTurnGradings(
      graded.attempts.map((a) => ({
        turnId: turn.id,
        sessionQuestionId: sq.id,
        attemptNumber: a.attemptNumber,
        isFinalForQuestion: a.isFinalForQuestion,
        modelVersion: a.modelVersion,
        promptVersion: a.promptVersion,
        rawScores: a.result.scores,
        rawFeedback: a.result.feedback,
        rawEvidenceQuotes: a.result.evidence_quotes,
        aiNextAction: 'next_question',
        isOffTopic: a.result.is_off_topic,
        latencyMs: a.latencyMs,
        coveredKeyPoints: a.result.covered_key_points ?? null,
        missingKeyPoints: a.result.missing_key_points ?? null,
      }))
    );

    await repo.updateTurn(turn.id, { grading_status: 'graded', ai_follow_up_question: null });
    await repo.insertEvidenceQuotes(
      graded.verifiedEvidence.map((e) => ({
        sessionQuestionId: sq.id,
        sourceTurnId: e.sourceTurnId,
        criterion: e.criterion,
        feedbackText: e.feedbackText,
        originalQuote: e.originalQuote,
        citationStatus: e.citationStatus,
      }))
    );

    if (isPractice) {
      const { accuracy, structure, examples } = graded.gradingResult.scores;
      const finalScore =
        Math.round((calculateQuestionScore(accuracy, structure, examples) + Number.EPSILON) * 10) / 10;
      await repo.updateSessionQuestion(sq.id, {
        status: 'answered',
        low_citation_confidence: graded.lowCitationConfidence,
        final_accuracy: accuracy,
        final_structure: structure,
        final_examples: examples,
        final_score: finalScore,
        covered_key_points: graded.gradingResult.covered_key_points ?? null,
        missing_key_points: graded.gradingResult.missing_key_points ?? null,
      });
    } else {
      // Exam mode: NEVER persist final_* or covered/missing_key_points while in_progress!
      await repo.updateSessionQuestion(sq.id, {
        status: 'answered',
        low_citation_confidence: graded.lowCitationConfidence,
      });
    }
  } catch (err) {
    console.error('[v3-answer-audio] grading deferred to finish backfill:', err instanceof Error ? err.message : String(err));
    gradingDeferred = true;
    await repo.updateTurn(turn.id, { grading_status: 'failed' });
    await repo.updateSessionQuestion(sq.id, { status: 'ungraded' });
  }

  const answeredCount = session.answeredCount + 1;
  await repo.updateSession(session.id, { answered_count: answeredCount });

  const nextQuestion = await advanceToNextQuestion(deps, sessionQuestions, sq.orderIndex, session.language);

  return {
    turnId: turn.id,
    outcome: nextQuestion ? 'next_question' : 'ready_to_finish',
    transcript,
    answerSource,
    answeredCount,
    ...(gradingDeferred ? { gradingDeferred: true } : {}),
    ...(nextQuestion ? { nextQuestion } : {}),
    ...(isPractice
      ? {
          practiceSolution: {
            keyPoints: resolvedKnowledge.keyPoints,
            sampleAnswer: resolvedKnowledge.sampleAnswer,
            hintUsed: sq.hintUsed,
          },
        }
      : {}),
  };
}

/**
 * GET /api/sessions/:id/solution?sessionQuestionId=<uuid>|order=<n>
 * Trả lời giải (sampleAnswer + keyPoints) CHỈ KHI:
 * 1) Đúng chủ sở hữu (404 nếu sai)
 * 2) Buổi ở chế độ practice (403 nếu exam)
 * 3) Câu đã nộp hoặc bỏ qua (409 nếu pending/in_progress)
 * 0 lần gọi Gemini.
 */
export async function getPracticeSolution(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  selector: { sessionQuestionId?: string; orderIndex?: number }
): Promise<PracticeSolutionPayload & { sessionQuestionId: string; orderIndex: number }> {
  const session = await loadOwnedSession(deps.repo, userId, sessionId);
  if (session.mode !== 'practice') {
    throw new ApiError('FORBIDDEN_IN_EXAM', 'Chế độ Thi thật không cho phép xem lời giải trong buổi phỏng vấn.', 403);
  }

  const questions = await deps.repo.listSessionQuestions(sessionId);
  const sq = selector.sessionQuestionId
    ? questions.find((q) => q.id === selector.sessionQuestionId)
    : selector.orderIndex !== undefined
      ? questions.find((q) => q.orderIndex === selector.orderIndex)
      : undefined;

  if (!sq) {
    throw new ApiError('QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi trong buổi phỏng vấn.', 404);
  }
  if (sq.status === 'pending' || sq.status === 'in_progress') {
    throw new ApiError('QUESTION_NOT_SUBMITTED', 'Chỉ xem được lời giải sau khi đã trả lời hoặc bỏ qua câu hỏi.', 409);
  }

  const knowledge = resolveKnowledgeForLanguage(await deps.repo.getQuestionKnowledge(sq.questionId), session.language);
  return {
    sessionQuestionId: sq.id,
    orderIndex: sq.orderIndex,
    keyPoints: knowledge.keyPoints,
    sampleAnswer: knowledge.sampleAnswer,
    hintUsed: sq.hintUsed,
  };
}
