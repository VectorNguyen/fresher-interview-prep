import type { z } from 'zod';
import { verifyAllCriteriaCitations } from '../../shared/citation.js';
import type {
  FinishSessionSchema,
  RegradeSessionSchema,
  SkipFollowupSchema,
  SkipQuestionSchema,
} from '../../shared/schemas.js';
import { calculateValidCitationRatio, toScore100, toScore100OrNull } from '../../shared/scoring.js';
import { resolveEarlyExitQuestionStatuses, resolveSkipOutcome } from '../../shared/stateMachine.js';
import type {
  AnswerSeconds,
  AnswerSource,
  FinishMode,
  FlowVersion,
  GeminiGradingResult,
  InterviewLanguage,
  Level,
  QuestionSource,
  QuestionStatus,
  RawEvidenceQuote,
  Role,
  SessionMode,
  SessionReportSummary,
  SessionStatus,
  TargetQuestionCount,
  VerifiedEvidenceItem,
} from '../../shared/types.js';
import {
  FINISH_DEADLINE_BUDGET_MS,
  backfillUngradedQuestions,
  finalizeAndPersistSessionScores,
  regradeUnverifiedQuestions,
  type BatchGradingContext,
} from './gradingService.js';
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
import type { GradingRow, SessionQuestionRow, SessionRepo, SessionRow, TurnRow } from './sessionRepo.js';

export { FINISH_DEADLINE_BUDGET_MS };
/** Ngưỡng tỷ lệ trích dẫn hợp lệ để cho phép "Chấm lại báo cáo" (AC-23/24). */
export const LOW_CITATION_RATIO_THRESHOLD = 0.7;

export type SkipBody = z.infer<typeof SkipQuestionSchema>;
export type SkipFollowupBody = z.infer<typeof SkipFollowupSchema>;
export type FinishBody = z.infer<typeof FinishSessionSchema>;
export type RegradeBody = z.infer<typeof RegradeSessionSchema>;

export type MoveOnOutcome =
  | { outcome: 'next_question'; answeredCount: number; nextQuestion: QuestionView }
  | { outcome: 'ready_to_finish'; answeredCount: number };

export type SkipOutcome =
  | MoveOnOutcome
  | { outcome: 'confirm_cancel_required'; answeredCount: number }
  | { outcome: 'cancelled'; answeredCount: number };

function batchContext(deps: ServiceDeps, session: SessionRow, deadlineMs: number): BatchGradingContext {
  return {
    repo: deps.repo,
    role: session.role,
    level: session.level,
    language: session.language,
    deadlineMs,
    now: deps.now,
    client: deps.gemini,
  };
}

async function loadInProgressQuestion(
  repo: SessionRepo,
  sessionId: string,
  sessionQuestionId: string
): Promise<{ questions: SessionQuestionRow[]; sq: SessionQuestionRow }> {
  const questions = await repo.listSessionQuestions(sessionId);
  const sq = questions.find((q) => q.id === sessionQuestionId);
  if (!sq) {
    throw new ApiError('QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi trong buổi phỏng vấn.', 404);
  }
  if (sq.status !== 'in_progress') {
    throw new ApiError('INVALID_SESSION_STATE', 'Câu hỏi này không còn ở trạng thái đang trả lời.', 409);
  }
  return { questions, sq };
}

/** Mở câu chính kế tiếp, hoặc báo sẵn sàng tổng hợp nếu đây là câu thứ N. */
async function moveToNextQuestion(
  repo: SessionRepo,
  questions: readonly SessionQuestionRow[],
  current: SessionQuestionRow,
  answeredCount: number,
  language: SessionRow['language']
): Promise<MoveOnOutcome> {
  const next = questions.find((q) => q.orderIndex === current.orderIndex + 1);
  if (!next) return { outcome: 'ready_to_finish', answeredCount };
  await repo.updateSessionQuestion(next.id, { status: 'in_progress' });
  return {
    outcome: 'next_question',
    answeredCount,
    nextQuestion: toQuestionView({ ...next, status: 'in_progress' }, language),
  };
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/skip — 0 lần gọi Gemini (AC-14, AC-29)
// ---------------------------------------------------------------------------

export async function skipQuestion(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  body: SkipBody
): Promise<SkipOutcome> {
  const { repo } = deps;
  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);
  const { questions, sq } = await loadInProgressQuestion(repo, sessionId, body.sessionQuestionId);

  const answeredOrUngraded = questions.filter(
    (q) => q.id !== sq.id && (q.status === 'answered' || q.status === 'ungraded')
  ).length;
  const decision = resolveSkipOutcome({
    currentOrderIndex: sq.orderIndex,
    targetQuestionCount: session.targetQuestionCount,
    answeredOrUngradedCount: answeredOrUngraded,
    confirmCancelIfEmpty: body.confirmCancelIfEmpty ?? false,
  });

  if (decision.outcome === 'confirm_cancel_required') {
    // Chưa đổi gì: UI phải hỏi "Bạn chưa trả lời câu nào — buổi sẽ bị hủy".
    return { outcome: 'confirm_cancel_required', answeredCount: session.answeredCount };
  }

  await repo.updateSessionQuestion(sq.id, { status: 'skipped' });

  if (decision.outcome === 'cancelled') {
    await repo.updateSession(session.id, { status: 'cancelled' });
    return { outcome: 'cancelled', answeredCount: 0 };
  }

  return moveToNextQuestion(repo, questions, sq, session.answeredCount, session.language);
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/skip-followup — câu thành `ungraded`, chấm bù cuối buổi (AC-17, AC-18)
// ---------------------------------------------------------------------------

export async function skipFollowup(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  body: SkipFollowupBody
): Promise<MoveOnOutcome> {
  const { repo } = deps;
  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);
  const { questions, sq } = await loadInProgressQuestion(repo, sessionId, body.sessionQuestionId);

  const sqTurns = turnsOf(await repo.listTurns(sessionId), sq.id);
  const latest = sqTurns[sqTurns.length - 1];
  if (!latest || latest.gradingStatus !== 'failed') {
    throw new ApiError(
      'NO_FAILED_TURN',
      'Chỉ có thể bỏ qua follow-up khi lượt trả lời gần nhất bị lỗi chấm.',
      409
    );
  }

  await repo.updateSessionQuestion(sq.id, { status: 'ungraded' });
  return moveToNextQuestion(repo, questions, sq, session.answeredCount, session.language);
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/cancel — chỉ khi M = 0, không trừ quota (AC-15)
// ---------------------------------------------------------------------------

function countAnsweredOrActiveGraded(questions: readonly SessionQuestionRow[], turns: readonly TurnRow[]): number {
  return questions.filter((q) => {
    if (q.status === 'answered' || q.status === 'ungraded') return true;
    if (q.status !== 'in_progress') return false;
    return turnsOf(turns, q.id).some((t) => t.gradingStatus === 'graded');
  }).length;
}

export async function cancelSession(deps: ServiceDeps, userId: string, sessionId: string) {
  const { repo } = deps;
  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);
  const [questions, turns] = await Promise.all([repo.listSessionQuestions(sessionId), repo.listTurns(sessionId)]);
  if (countAnsweredOrActiveGraded(questions, turns) >= 1) {
    throw new ApiError(
      'CANNOT_CANCEL_AFTER_ANSWER',
      'Bạn đã trả lời ít nhất 1 câu. Hãy dùng "Kết thúc sớm" để nhận báo cáo.',
      409
    );
  }
  await repo.updateSession(session.id, { status: 'cancelled' });
  return { sessionId: session.id, status: 'cancelled' as const };
}

// ---------------------------------------------------------------------------
// Tổng hợp điểm hoặc chuyển grading_failed (dùng chung cho finish & regrade)
// ---------------------------------------------------------------------------

async function finalizeOrMarkFailed(
  repo: SessionRepo,
  session: SessionRow,
  finishMode: FinishMode,
  manualRegradeCount: 0 | 1
): Promise<SessionReportSummary> {
  const questions = await repo.listSessionQuestions(session.id);
  const ungraded = questions.filter((q) => q.status === 'ungraded').length;
  const answered = questions.filter((q) => q.status === 'answered').length;

  if (ungraded > 0) {
    // Giữ nguyên bài làm + các câu đã chấm xong; lần "Tạo lại báo cáo" sau chỉ chấm câu còn thiếu (AC-19).
    await repo.updateSession(session.id, {
      status: 'grading_failed',
      finish_mode: finishMode,
      answered_count: answered + ungraded,
    });
    return {
      sessionId: session.id,
      status: 'grading_failed',
      answeredCount: answered + ungraded,
      targetQuestionCount: session.targetQuestionCount,
      totalScore: null,
      avgAccuracy: null,
      avgStructure: null,
      avgExamples: null,
      validCitationRatio: null,
      manualRegradeCount: session.manualRegradeCount,
    };
  }

  const [finalGradings, evidenceStatuses] = await Promise.all([
    repo.listFinalGradings(session.id),
    repo.listEvidenceStatuses(session.id),
  ]);
  const gradingBySq = new Map(finalGradings.map((g) => [g.sessionQuestionId, g]));

  // Không gọi lại Gemini: điểm câu = lượt chấm chốt cuối (AC-20).
  return finalizeAndPersistSessionScores({
    admin: repo,
    sessionId: session.id,
    targetQuestionCount: session.targetQuestionCount,
    finishMode,
    manualRegradeCount,
    evidenceStatuses,
    questions: questions.map((q) => {
      const fg = gradingBySq.get(q.id);
      const scores = fg?.rawScores;
      const isAnswered = q.status === 'answered' && scores !== undefined;
      return {
        sessionQuestionId: q.id,
        status: isAnswered ? 'answered' : 'skipped',
        accuracy: scores?.accuracy ?? 0,
        structure: scores?.structure ?? 0,
        examples: scores?.examples ?? 0,
        lowCitationConfidence: q.lowCitationConfidence,
        coveredKeyPoints: fg?.coveredKeyPoints ?? q.coveredKeyPoints ?? null,
        missingKeyPoints: fg?.missingKeyPoints ?? q.missingKeyPoints ?? null,
      };
    }),
  });
}

/**
 * Kết thúc sớm: câu đang dở có ≥ 1 lượt chấm được chốt theo lượt chấm gần nhất,
 * xác thực trích dẫn lại từ dữ liệu đã lưu (không gọi Gemini) — AC-16.
 * Trả false nếu không tìm thấy lượt chấm (khi đó câu được chấm bù như `ungraded`).
 */
async function closeWithLatestGrading(
  repo: SessionRepo,
  sq: SessionQuestionRow,
  turns: readonly TurnRow[],
  gradings: readonly GradingRow[]
): Promise<boolean> {
  const gradedTurns = turnsOf(turns, sq.id).filter((t) => t.gradingStatus === 'graded');
  const lastTurn = gradedTurns[gradedTurns.length - 1];
  const latest = lastTurn
    ? gradings
        .filter((g) => g.turnId === lastTurn.id)
        .sort((a, b) => b.attemptNumber - a.attemptNumber)[0]
    : undefined;
  if (!lastTurn || !latest) return false;

  const result: GeminiGradingResult = {
    scores: latest.rawScores,
    feedback: latest.rawFeedback,
    evidence_quotes: (Array.isArray(latest.rawEvidenceQuotes) ? latest.rawEvidenceQuotes : []) as RawEvidenceQuote[],
    is_off_topic: latest.isOffTopic,
    next_action: latest.aiNextAction,
    follow_up_question: null,
  };
  const verified = verifyAllCriteriaCitations(
    result,
    gradedTurns.map((t) => ({ id: t.id, userAnswer: t.userAnswer }))
  );

  await repo.setFinalGrading(sq.id, latest.turnId, latest.attemptNumber);
  await repo.deleteEvidenceForQuestion(sq.id);
  await repo.insertEvidenceQuotes(
    verified.map((e) => ({
      sessionQuestionId: sq.id,
      sourceTurnId: e.sourceTurnId,
      criterion: e.criterion,
      feedbackText: e.feedbackText,
      originalQuote: e.originalQuote,
      citationStatus: e.citationStatus,
    }))
  );
  await repo.updateSessionQuestion(sq.id, {
    status: 'answered',
    low_citation_confidence: verified.filter((e) => e.citationStatus === 'unverified').length >= 2,
  });
  return true;
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/finish — complete | early_exit + chấm bù `ungraded`
// ---------------------------------------------------------------------------

const CLOSED_STATUSES: ReadonlySet<QuestionStatus> = new Set(['answered', 'skipped', 'ungraded']);

export async function finishSession(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  body: FinishBody
): Promise<SessionReportSummary> {
  const { repo } = deps;
  const deadlineMs = nowOf(deps) + FINISH_DEADLINE_BUDGET_MS;
  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);

  const [questions, turns, gradings] = await Promise.all([
    repo.listSessionQuestions(sessionId),
    repo.listTurns(sessionId),
    repo.listGradings(sessionId),
  ]);

  let plan: Array<{ id: string; nextStatus: QuestionStatus }>;
  if (body.mode === 'complete') {
    if (questions.some((q) => !CLOSED_STATUSES.has(q.status))) {
      throw new ApiError('INVALID_SESSION_STATE', 'Buổi phỏng vấn còn câu hỏi chưa hoàn tất.', 409);
    }
    plan = questions.map((q) => ({ id: q.id, nextStatus: q.status }));
  } else {
    plan = resolveEarlyExitQuestionStatuses(
      questions.map((q) => {
        const sqTurns = turnsOf(turns, q.id);
        return {
          id: q.id,
          status: q.status,
          hasGradedTurn: sqTurns.some((t) => t.gradingStatus === 'graded'),
          // Lượt kẹt `pending` (bị ngắt giữa chừng) cũng cần chấm bù như lượt `failed`.
          hasFailedTurn: sqTurns.some((t) => t.gradingStatus !== 'graded'),
        };
      })
    );
  }

  const answeredOrUngraded = plan.filter((p) => p.nextStatus === 'answered' || p.nextStatus === 'ungraded').length;
  if (answeredOrUngraded === 0) {
    throw new ApiError('CANNOT_FINISH_EMPTY', 'Bạn chưa trả lời câu nào nên không thể tạo báo cáo.', 409);
  }

  for (const item of plan) {
    const sq = questions.find((q) => q.id === item.id);
    if (!sq || sq.status === item.nextStatus) continue;
    if (sq.status === 'in_progress' && item.nextStatus === 'answered') {
      const closed = await closeWithLatestGrading(repo, sq, turns, gradings);
      if (!closed) await repo.updateSessionQuestion(sq.id, { status: 'ungraded' });
      continue;
    }
    await repo.updateSessionQuestion(sq.id, { status: item.nextStatus });
  }

  // Lưu cách kết thúc TRƯỚC khi chấm bù để phục hồi sau grading_failed về đúng trạng thái đích.
  await repo.updateSession(session.id, { finish_mode: body.mode });

  const latestQuestions = await repo.listSessionQuestions(sessionId);
  await backfillUngradedQuestions(batchContext(deps, session, deadlineMs), latestQuestions, turns, gradings);

  return finalizeOrMarkFailed(repo, session, body.mode, session.manualRegradeCount);
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/regrade — recover_failed | low_citation_manual
// ---------------------------------------------------------------------------

export async function regradeSession(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  body: RegradeBody
): Promise<SessionReportSummary> {
  const { repo } = deps;
  const deadlineMs = nowOf(deps) + FINISH_DEADLINE_BUDGET_MS;
  const session = await loadOwnedSession(repo, userId, sessionId);

  if (body.reason === 'recover_failed') {
    if (session.status !== 'grading_failed') {
      throw new ApiError('INVALID_SESSION_STATE', 'Buổi phỏng vấn này không ở trạng thái chờ chấm.', 409);
    }
    const [questions, turns, gradings] = await Promise.all([
      repo.listSessionQuestions(sessionId),
      repo.listTurns(sessionId),
      repo.listGradings(sessionId),
    ]);
    // Chỉ chấm các câu còn `ungraded`; câu đã chấm ở lần trước giữ nguyên (Review Focus #5).
    await backfillUngradedQuestions(batchContext(deps, session, deadlineMs), questions, turns, gradings);
    return finalizeOrMarkFailed(repo, session, session.finishMode ?? 'complete', session.manualRegradeCount);
  }

  if (session.status !== 'completed' && session.status !== 'ended_early') {
    throw new ApiError('INVALID_SESSION_STATE', 'Chỉ có thể chấm lại báo cáo của buổi đã kết thúc.', 409);
  }
  if (session.manualRegradeCount >= 1) {
    throw new ApiError(
      'REGRADE_LIMIT_REACHED',
      'Báo cáo này đã sử dụng lượt chấm lại thủ công tối đa (1 lần).',
      409
    );
  }

  const [questions, turns, gradings, evidence] = await Promise.all([
    repo.listSessionQuestions(sessionId),
    repo.listTurns(sessionId),
    repo.listGradings(sessionId),
    repo.listEvidenceStatuses(sessionId),
  ]);
  if (calculateValidCitationRatio(evidence) >= LOW_CITATION_RATIO_THRESHOLD) {
    throw new ApiError(
      'CITATION_RATIO_ABOVE_THRESHOLD',
      'Tỷ lệ trích dẫn hợp lệ đã đạt từ 70% trở lên nên không cần chấm lại.',
      409
    );
  }

  const { regraded } = await regradeUnverifiedQuestions(
    batchContext(deps, session, deadlineMs),
    questions,
    turns,
    gradings,
    evidence
  );
  if (regraded === 0) {
    // Lỗi toàn bộ: không tiêu tốn lượt chấm lại thủ công.
    throw new ApiError(
      'AI_GRADING_FAILED',
      'AI đang bận nên chưa chấm lại được. Báo cáo hiện tại được giữ nguyên, bạn có thể thử lại sau.',
      502,
      { retryable: true }
    );
  }

  const finishMode: FinishMode = session.finishMode ?? (session.status === 'ended_early' ? 'early_exit' : 'complete');
  return finalizeOrMarkFailed(repo, session, finishMode, 1);
}

// ---------------------------------------------------------------------------
// GET /api/sessions/:id/report — Báo cáo V2 thang 100 + đáp án chuẩn song ngữ
// ---------------------------------------------------------------------------

export type ReportGradingState = 'graded' | 'grading' | 'ungraded';

export interface SessionReportQuestionPayload {
  id: string;
  orderIndex: number;
  status: QuestionStatus;
  promptText: string;
  skillLabel: string | null;
  source: QuestionSource;
  hintUsed: boolean;
  lowCitationConfidence: boolean;
  finalScore: number | null;
  finalScore100: number | null;
  criteria: { accuracy: number; structure: number; examples: number } | null;
  criteria100: { accuracy: number; structure: number; examples: number } | null;
  coveredKeyPoints: string[];
  missingKeyPoints: string[];
  transcript: string | null;
  answerSource: AnswerSource | null;
  gradingState: ReportGradingState;
  evidence: VerifiedEvidenceItem[];
  referenceAnswer: { keyPoints: string[]; sampleAnswer: string | null } | null;
  turns: Array<{
    id: string;
    turnIndex: number;
    promptType: TurnRow['promptType'];
    promptText: string;
    userAnswer: string;
    answerSource: AnswerSource;
    aiFollowUpQuestion: string | null;
    gradingStatus: TurnRow['gradingStatus'];
    createdAt: string;
  }>;
}

function resolveKeyPointBreakdown(
  keyPoints: readonly string[],
  coveredIdx: readonly number[] | null | undefined,
  missingIdx: readonly number[] | null | undefined,
  status: QuestionStatus
): { coveredKeyPoints: string[]; missingKeyPoints: string[] } {
  if (keyPoints.length === 0) return { coveredKeyPoints: [], missingKeyPoints: [] };
  if (status === 'skipped') {
    return { coveredKeyPoints: [], missingKeyPoints: [...keyPoints] };
  }
  if (!coveredIdx && !missingIdx) {
    // Legacy V1/V2 sessions without key-point breakdown stay safely empty
    return { coveredKeyPoints: [], missingKeyPoints: [] };
  }
  const coveredSet = new Set(
    (coveredIdx ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < keyPoints.length)
  );
  const missingSet = new Set(
    (missingIdx ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < keyPoints.length && !coveredSet.has(i))
  );
  const coveredKeyPoints = Array.from(coveredSet)
    .sort((a, b) => a - b)
    .map((i) => keyPoints[i]!);
  const missingKeyPoints = Array.from(missingSet)
    .sort((a, b) => a - b)
    .map((i) => keyPoints[i]!);
  return { coveredKeyPoints, missingKeyPoints };
}

export interface SessionReportPayload {
  session: {
    id: string;
    role: Role;
    level: Level;
    mode: SessionMode;
    language: InterviewLanguage;
    selectedSkills: string[];
    targetQuestionCount: TargetQuestionCount;
    answerSeconds: AnswerSeconds | null;
    flowVersion: FlowVersion;
    answeredCount: number;
    status: Extract<SessionStatus, 'completed' | 'ended_early' | 'grading_failed'>;
    finishMode: FinishMode | null;
    manualRegradeCount: 0 | 1;
    startedAt: string;
    completedAt: string | null;
    totalScore: number | null;
    avgAccuracy: number | null;
    avgStructure: number | null;
    avgExamples: number | null;
    validCitationRatio: number | null;
    totalScore100: number | null;
    avgAccuracy100: number | null;
    avgStructure100: number | null;
    avgExamples100: number | null;
  };
  questions: SessionReportQuestionPayload[];
}

export async function getSessionReport(
  deps: ServiceDeps,
  userId: string,
  sessionId: string
): Promise<SessionReportPayload> {
  const { repo } = deps;
  const session = await loadOwnedSession(repo, userId, sessionId);

  if (session.status === 'in_progress') {
    throw new ApiError('SESSION_IN_PROGRESS', 'Buổi phỏng vấn chưa kết thúc nên chưa có báo cáo.', 409);
  }
  if (session.status === 'cancelled') {
    throw new ApiError('SESSION_CANCELLED', 'Buổi phỏng vấn đã bị hủy nên không có báo cáo.', 409);
  }

  const isFinished = session.status === 'completed' || session.status === 'ended_early';
  const [questions, turns] = await Promise.all([
    repo.listSessionQuestions(sessionId),
    repo.listTurns(sessionId),
  ]);

  const [evidenceRows, knowledgeMap] = isFinished
    ? await Promise.all([
        repo.listEvidenceQuotes(sessionId),
        repo.listQuestionKnowledge(questions.map((q) => q.questionId)),
      ])
    : [[], new Map()];

  const mappedQuestions: SessionReportQuestionPayload[] = questions.map((sq) => {
    const rawSqTurns = turnsOf(turns, sq.id);
    const sqTurns = rawSqTurns.map((t) => ({
      id: t.id,
      turnIndex: t.turnIndex,
      promptType: t.promptType,
      promptText: t.promptText,
      userAnswer: t.userAnswer,
      answerSource: t.answerSource,
      aiFollowUpQuestion: t.aiFollowUpQuestion,
      gradingStatus: t.gradingStatus,
      createdAt: t.createdAt,
    }));
    const transcript =
      rawSqTurns.length > 0 ? rawSqTurns.map((t) => t.userAnswer.trim()).filter(Boolean).join('\n\n') || null : null;
    const answerSource: AnswerSource | null = rawSqTurns[0]?.answerSource ?? null;
    const gradingState: ReportGradingState =
      sq.status === 'ungraded'
        ? 'ungraded'
        : rawSqTurns.some((t) => t.gradingStatus === 'pending')
          ? 'grading'
          : !isFinished
            ? 'ungraded'
            : 'graded';

    if (!isFinished) {
      return {
        id: sq.id,
        orderIndex: sq.orderIndex,
        status: sq.status,
        promptText: resolveQuestionPrompt(sq, session.language),
        skillLabel: sq.skillLabel,
        source: sq.source,
        hintUsed: sq.hintUsed,
        lowCitationConfidence: sq.lowCitationConfidence,
        finalScore: null,
        finalScore100: null,
        criteria: null,
        criteria100: null,
        coveredKeyPoints: [],
        missingKeyPoints: [],
        transcript,
        answerSource,
        gradingState,
        evidence: [],
        referenceAnswer: null,
        turns: sqTurns,
      };
    }

    const knowledge = resolveKnowledgeForLanguage(knowledgeMap.get(sq.questionId), session.language);
    const { coveredKeyPoints, missingKeyPoints } = resolveKeyPointBreakdown(
      knowledge.keyPoints,
      sq.coveredKeyPoints,
      sq.missingKeyPoints,
      sq.status
    );
    const sqEvidence: VerifiedEvidenceItem[] = evidenceRows
      .filter((e) => e.sessionQuestionId === sq.id)
      .map((e) => ({
        criterion: e.criterion,
        feedbackText: e.feedbackText,
        originalQuote: e.originalQuote,
        sourceTurnId: e.sourceTurnId,
        citationStatus: e.citationStatus,
      }));
    const hasScores = sq.finalScore !== null;
    const accuracy = sq.finalAccuracy ?? 0;
    const structure = sq.finalStructure ?? 0;
    const examples = sq.finalExamples ?? 0;

    return {
      id: sq.id,
      orderIndex: sq.orderIndex,
      status: sq.status,
      promptText: resolveQuestionPrompt(sq, session.language),
      skillLabel: sq.skillLabel,
      source: sq.source,
      hintUsed: sq.hintUsed,
      lowCitationConfidence: sq.lowCitationConfidence,
      finalScore: sq.finalScore,
      finalScore100: toScore100OrNull(sq.finalScore),
      criteria: hasScores ? { accuracy, structure, examples } : null,
      criteria100: hasScores
        ? {
            accuracy: toScore100(accuracy),
            structure: toScore100(structure),
            examples: toScore100(examples),
          }
        : null,
      coveredKeyPoints,
      missingKeyPoints,
      transcript,
      answerSource,
      gradingState,
      evidence: sqEvidence,
      referenceAnswer: {
        keyPoints: knowledge.keyPoints,
        sampleAnswer: knowledge.sampleAnswer,
      },
      turns: sqTurns,
    };
  });

  return {
    session: {
      id: session.id,
      role: session.role,
      level: session.level,
      mode: session.mode,
      language: session.language,
      selectedSkills: session.selectedSkills,
      targetQuestionCount: session.targetQuestionCount,
      answerSeconds: session.answerSeconds,
      flowVersion: session.flowVersion,
      answeredCount: session.answeredCount,
      status: session.status,
      finishMode: session.finishMode,
      manualRegradeCount: session.manualRegradeCount,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      totalScore: isFinished ? session.totalScore : null,
      avgAccuracy: isFinished ? session.avgAccuracy : null,
      avgStructure: isFinished ? session.avgStructure : null,
      avgExamples: isFinished ? session.avgExamples : null,
      validCitationRatio: isFinished ? session.validCitationRatio : null,
      totalScore100: isFinished ? toScore100OrNull(session.totalScore) : null,
      avgAccuracy100: isFinished ? toScore100OrNull(session.avgAccuracy) : null,
      avgStructure100: isFinished ? toScore100OrNull(session.avgStructure) : null,
      avgExamples100: isFinished ? toScore100OrNull(session.avgExamples) : null,
    },
    questions: mappedQuestions,
  };
}
