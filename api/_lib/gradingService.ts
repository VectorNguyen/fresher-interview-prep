import type {
  GradingRow,
  SessionQuestionRow,
  SessionRepo,
  SessionScoreWriter,
  TurnRow,
} from './sessionRepo.js';
import { verifyAllCriteriaCitations } from '../../shared/citation.js';
import {
  calculateQuestionScore,
  calculateSessionScores,
  calculateValidCitationRatio,
} from '../../shared/scoring.js';
import {
  decideTurnTransition,
  type TurnTransitionOutput,
} from '../../shared/stateMachine.js';
import type {
  FinishMode,
  GeminiGradingResult,
  InterviewLanguage,
  Level,
  QuestionStatus,
  Role,
  SessionReportSummary,
  TargetQuestionCount,
  TurnPromptType,
  VerifiedEvidenceItem,
} from '../../shared/types.js';
import { resolveKnowledgeForLanguage, resolveQuestionPrompt } from './sessionCommon.js';
import {
  MIN_MEANINGFUL_CALL_MS,
  callGeminiStructured,
  type GeminiClientLike,
} from './gemini.js';
import {
  PROMPT_VERSION,
  buildCitationRepairPrompt,
  buildGradingPrompt,
} from './promptBuilder.js';

export interface TurnForGrading {
  id: string;
  turnIndex: number;
  promptType: TurnPromptType;
  promptText: string;
  userAnswer: string;
}

export interface GradeTurnWithVerificationParams {
  role: Role;
  level: Level;
  language?: InterviewLanguage;
  questionPrompt: string;
  keyPoints: string[];
  followupCount: 0 | 1 | 2;
  offTopicWarned: boolean;
  turns: TurnForGrading[];
  perCallTimeoutMs?: 25_000 | 45_000;
  deadlineMs: number;
  maxCalls?: number;
  forceCloseQuestion?: boolean;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  client?: GeminiClientLike;
}

export interface GradingAttemptRecord {
  attemptNumber: number;
  result: GeminiGradingResult;
  modelVersion: string;
  promptVersion: string;
  latencyMs: number;
  isFinalForQuestion: boolean;
}

export interface GradeTurnWithVerificationOutput {
  gradingResult: GeminiGradingResult;
  transition: TurnTransitionOutput;
  verifiedEvidence: VerifiedEvidenceItem[];
  lowCitationConfidence: boolean;
  modelVersion: string;
  promptVersion: string;
  latencyMs: number;
  callsUsed: number;
  attempts: GradingAttemptRecord[];
}

export async function gradeTurnWithVerification(
  params: GradeTurnWithVerificationParams
): Promise<GradeTurnWithVerificationOutput> {
  const now = params.now ?? (() => Date.now());
  const perCallTimeoutMs = params.perCallTimeoutMs ?? 25_000;
  const maxCalls = params.maxCalls ?? 2;

  const builtPrompt = buildGradingPrompt({
    role: params.role,
    level: params.level,
    language: params.language,
    questionPrompt: params.questionPrompt,
    keyPoints: params.keyPoints,
    followupCount: params.followupCount,
    offTopicWarned: params.offTopicWarned,
    turns: params.turns,
  });

  const firstCall = await callGeminiStructured({
    systemInstruction: builtPrompt.systemInstruction,
    contents: builtPrompt.contents,
    perCallTimeoutMs,
    deadlineMs: params.deadlineMs,
    maxCalls,
    initialCallsUsed: 0,
    now,
    sleep: params.sleep,
    client: params.client,
  });

  let callsUsed = firstCall.callsUsed;
  let latestResult = firstCall.result;
  let latestModel = firstCall.modelVersion;
  let totalLatencyMs = firstCall.latencyMs;

  const transition: TurnTransitionOutput = params.forceCloseQuestion
    ? {
        decision: 'close_question',
        nextFollowupCount: params.followupCount,
        nextOffTopicWarned: params.offTopicWarned,
      }
    : decideTurnTransition({
        followupCount: params.followupCount,
        offTopicWarned: params.offTopicWarned,
        aiNextAction: latestResult.next_action,
        aiIsOffTopic: latestResult.is_off_topic,
        aiFollowUpQuestion: latestResult.follow_up_question,
      });

  const attempts: GradingAttemptRecord[] = [
    {
      attemptNumber: 1,
      result: latestResult,
      modelVersion: latestModel,
      promptVersion: PROMPT_VERSION,
      latencyMs: firstCall.latencyMs,
      isFinalForQuestion: transition.decision === 'close_question',
    },
  ];

  if (transition.decision === 'follow_up') {
    return {
      gradingResult: latestResult,
      transition,
      verifiedEvidence: [],
      lowCitationConfidence: false,
      modelVersion: latestModel,
      promptVersion: PROMPT_VERSION,
      latencyMs: totalLatencyMs,
      callsUsed,
      attempts,
    };
  }

  const turnInputs = params.turns.map((t) => ({ id: t.id, userAnswer: t.userAnswer }));
  let verifiedEvidence = verifyAllCriteriaCitations(latestResult, turnInputs);
  const failedCriteria = verifiedEvidence
    .filter((item) => item.citationStatus === 'unverified')
    .map((item) => item.criterion);

  if (
    failedCriteria.length > 0 &&
    callsUsed < maxCalls &&
    params.deadlineMs - now() >= MIN_MEANINGFUL_CALL_MS
  ) {
    const repairPrompt = buildCitationRepairPrompt({
      originalPrompt: builtPrompt,
      failedCriteria,
    });
    try {
      const repairCall = await callGeminiStructured({
        systemInstruction: repairPrompt.systemInstruction,
        contents: repairPrompt.contents,
        perCallTimeoutMs,
        deadlineMs: params.deadlineMs,
        maxCalls,
        initialCallsUsed: callsUsed,
        now,
        sleep: params.sleep,
        client: params.client,
      });
      callsUsed = repairCall.callsUsed;
      latestResult = repairCall.result;
      latestModel = repairCall.modelVersion;
      totalLatencyMs += repairCall.latencyMs;

      attempts[0].isFinalForQuestion = false;
      attempts.push({
        attemptNumber: 2,
        result: latestResult,
        modelVersion: latestModel,
        promptVersion: PROMPT_VERSION,
        latencyMs: repairCall.latencyMs,
        isFinalForQuestion: true,
      });

      verifiedEvidence = verifyAllCriteriaCitations(latestResult, turnInputs);
    } catch {
      // Repair retry failed or timed out: preserve valid attempt 1 grading & mark failed quotes unverified
    }
  }

  const unverifiedCount = verifiedEvidence.filter(
    (item) => item.citationStatus === 'unverified'
  ).length;

  return {
    gradingResult: latestResult,
    transition,
    verifiedEvidence,
    lowCitationConfidence: unverifiedCount >= 2,
    modelVersion: latestModel,
    promptVersion: PROMPT_VERSION,
    latencyMs: totalLatencyMs,
    callsUsed,
    attempts,
  };
}

export interface FinalizeQuestionInput {
  sessionQuestionId: string;
  status: QuestionStatus;
  accuracy: number;
  structure: number;
  examples: number;
  lowCitationConfidence: boolean;
  coveredKeyPoints?: number[] | null;
  missingKeyPoints?: number[] | null;
}

export async function finalizeAndPersistSessionScores(params: {
  admin: SessionScoreWriter;
  sessionId: string;
  targetQuestionCount: TargetQuestionCount;
  finishMode: FinishMode;
  manualRegradeCount: 0 | 1;
  questions: FinalizeQuestionInput[];
  evidenceStatuses: Array<{ citationStatus: VerifiedEvidenceItem['citationStatus'] }>;
}): Promise<SessionReportSummary> {
  const {
    admin,
    sessionId,
    targetQuestionCount,
    finishMode,
    manualRegradeCount,
    questions,
    evidenceStatuses,
  } = params;

  const targetStatus = finishMode === 'early_exit' ? 'ended_early' : 'completed';
  const agg = calculateSessionScores(questions, targetQuestionCount);
  const validCitationRatio = calculateValidCitationRatio(evidenceStatuses);
  const completedAt = new Date().toISOString();

  // 1. Update interview_sessions first so trigger enforce_no_scores_while_active allows writing final_* scores
  await admin.updateSession(sessionId, {
    status: targetStatus,
    finish_mode: finishMode,
    answered_count: agg.answeredCount,
    total_score: agg.totalScore,
    avg_accuracy: agg.avgAccuracy,
    avg_structure: agg.avgStructure,
    avg_examples: agg.avgExamples,
    valid_citation_ratio: validCitationRatio,
    manual_regrade_count: manualRegradeCount,
    completed_at: completedAt,
  });

  // 2. Persist per-question final scores
  for (const q of questions) {
    const isAnswered = q.status === 'answered';
    const finalAccuracy = isAnswered ? q.accuracy : 0;
    const finalStructure = isAnswered ? q.structure : 0;
    const finalExamples = isAnswered ? q.examples : 0;
    const finalScore = isAnswered
      ? Math.round((calculateQuestionScore(finalAccuracy, finalStructure, finalExamples) + Number.EPSILON) * 10) / 10
      : 0;

    await admin.updateSessionQuestion(q.sessionQuestionId, {
      status: isAnswered ? 'answered' : 'skipped',
      final_accuracy: finalAccuracy,
      final_structure: finalStructure,
      final_examples: finalExamples,
      final_score: finalScore,
      low_citation_confidence: isAnswered ? q.lowCitationConfidence : false,
      ...(isAnswered && q.coveredKeyPoints !== undefined ? { covered_key_points: q.coveredKeyPoints } : {}),
      ...(isAnswered && q.missingKeyPoints !== undefined ? { missing_key_points: q.missingKeyPoints } : {}),
    });
  }

  return {
    sessionId,
    status: targetStatus,
    answeredCount: agg.answeredCount,
    targetQuestionCount,
    totalScore: agg.totalScore,
    avgAccuracy: agg.avgAccuracy,
    avgStructure: agg.avgStructure,
    avgExamples: agg.avgExamples,
    validCitationRatio,
    manualRegradeCount,
  };
}

// ---------------------------------------------------------------------------
// Chấm bù câu `ungraded` & chấm lại câu có tiêu chí `unverified` (finish / regrade)
// ---------------------------------------------------------------------------

/** Ngân sách cho finish/regrade (maxDuration 120s, chừa ≥ 10s ghi DB/trả response). */
export const FINISH_DEADLINE_BUDGET_MS = 110_000;
/** Còn dưới ngưỡng này thì không mở thêm câu mới — giữ câu đã xong, trả grading_failed. */
export const STOP_BEFORE_DEADLINE_MS = 10_000;
export const BACKFILL_CONCURRENCY = 2;

export interface BatchGradingContext {
  repo: SessionRepo;
  role: Role;
  level: Level;
  language?: InterviewLanguage;
  deadlineMs: number;
  now?: () => number;
  client?: GeminiClientLike;
}

async function runWithConcurrency<T>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await worker(item);
    }
  });
  await Promise.all(runners);
}

function turnsOfQuestion(turns: readonly TurnRow[], sessionQuestionId: string): TurnRow[] {
  return turns
    .filter((t) => t.sessionQuestionId === sessionQuestionId)
    .sort((a, b) => a.turnIndex - b.turnIndex);
}

/** Gọi Gemini chốt câu (không sinh follow-up). Trả null khi lỗi hoặc gần cạn deadline. */
async function gradeQuestionForced(
  ctx: BatchGradingContext,
  sq: SessionQuestionRow,
  turns: TurnRow[]
): Promise<GradeTurnWithVerificationOutput | null> {
  const now = ctx.now ?? (() => Date.now());
  if (turns.length === 0 || ctx.deadlineMs - now() < STOP_BEFORE_DEADLINE_MS) return null;
  try {
    const lang: InterviewLanguage = ctx.language ?? 'vi';
    const knowledge = await ctx.repo.getQuestionKnowledge(sq.questionId);
    const { keyPoints } = resolveKnowledgeForLanguage(knowledge, lang);
    return await gradeTurnWithVerification({
      role: ctx.role,
      level: ctx.level,
      language: lang,
      questionPrompt: resolveQuestionPrompt(sq, lang),
      keyPoints,
      followupCount: sq.followupCount,
      offTopicWarned: sq.offTopicWarned,
      turns: turns.map((t) => ({
        id: t.id,
        turnIndex: t.turnIndex,
        promptType: t.promptType,
        promptText: t.promptText,
        userAnswer: t.userAnswer,
      })),
      deadlineMs: ctx.deadlineMs,
      perCallTimeoutMs: 45_000,
      maxCalls: 2,
      forceCloseQuestion: true,
      now: ctx.now,
      client: ctx.client,
    });
  } catch (err) {
    console.error(`[grading] sq=${sq.id} chấm bù/chấm lại lỗi: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

/** Lưu các lần chấm (số attempt nối tiếp lượt đã có) rồi chốt đúng 1 lượt cuối cho câu. */
async function persistForcedGrading(
  repo: SessionRepo,
  sq: SessionQuestionRow,
  targetTurn: TurnRow,
  existing: readonly GradingRow[],
  graded: GradeTurnWithVerificationOutput
): Promise<void> {
  const base = existing
    .filter((g) => g.turnId === targetTurn.id)
    .reduce((max, g) => Math.max(max, g.attemptNumber), 0);
  await repo.insertTurnGradings(
    graded.attempts.map((a) => ({
      turnId: targetTurn.id,
      sessionQuestionId: sq.id,
      attemptNumber: base + a.attemptNumber,
      isFinalForQuestion: false,
      modelVersion: a.modelVersion,
      promptVersion: a.promptVersion,
      rawScores: a.result.scores,
      rawFeedback: a.result.feedback,
      rawEvidenceQuotes: a.result.evidence_quotes,
      aiNextAction: a.result.next_action,
      isOffTopic: a.result.is_off_topic,
      latencyMs: a.latencyMs,
      coveredKeyPoints: a.result.covered_key_points ?? null,
      missingKeyPoints: a.result.missing_key_points ?? null,
    }))
  );
  const finalAttempt = graded.attempts.find((a) => a.isFinalForQuestion) ?? graded.attempts[graded.attempts.length - 1];
  await repo.setFinalGrading(sq.id, targetTurn.id, base + finalAttempt.attemptNumber);
  await repo.deleteEvidenceForQuestion(sq.id);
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
}

/**
 * Chấm bù CHỈ các câu `ungraded` (AC-18). Mỗi câu thành công được lưu ngay (gradings + evidence +
 * status `answered`) để nếu câu sau lỗi/cạn deadline thì lần phục hồi sau không chấm lại câu đã xong.
 * Trả về số câu vẫn còn `ungraded`.
 */
export async function backfillUngradedQuestions(
  ctx: BatchGradingContext,
  questions: readonly SessionQuestionRow[],
  turns: readonly TurnRow[],
  gradings: readonly GradingRow[]
): Promise<{ remainingUngraded: number; geminiQuestions: number }> {
  const targets = questions.filter((q) => q.status === 'ungraded');
  let remaining = targets.length;
  let attempted = 0;
  await runWithConcurrency(targets, BACKFILL_CONCURRENCY, async (sq) => {
    const sqTurns = turnsOfQuestion(turns, sq.id);
    const targetTurn = sqTurns[sqTurns.length - 1];
    if (!targetTurn) return;
    attempted += 1;
    const graded = await gradeQuestionForced(ctx, sq, sqTurns);
    if (!graded) return;
    await persistForcedGrading(ctx.repo, sq, targetTurn, gradings, graded);
    await ctx.repo.updateTurn(targetTurn.id, { grading_status: 'graded', ai_follow_up_question: null });
    await ctx.repo.updateSessionQuestion(sq.id, {
      status: 'answered',
      low_citation_confidence: graded.lowCitationConfidence,
    });
    remaining -= 1;
  });
  return { remainingUngraded: remaining, geminiQuestions: attempted };
}

/**
 * Chấm lại thủ công CHỈ các câu đã trả lời có ≥ 1 tiêu chí `unverified` (AC-24), timeout 45s/lần gọi.
 * Trả về số câu chấm lại thành công.
 */
export async function regradeUnverifiedQuestions(
  ctx: BatchGradingContext,
  questions: readonly SessionQuestionRow[],
  turns: readonly TurnRow[],
  gradings: readonly GradingRow[],
  evidence: ReadonlyArray<{ sessionQuestionId: string; citationStatus: VerifiedEvidenceItem['citationStatus'] }>
): Promise<{ regraded: number; targets: number }> {
  const unverifiedSq = new Set(
    evidence.filter((e) => e.citationStatus === 'unverified').map((e) => e.sessionQuestionId)
  );
  const targets = questions.filter((q) => q.status === 'answered' && unverifiedSq.has(q.id));
  let regraded = 0;
  await runWithConcurrency(targets, BACKFILL_CONCURRENCY, async (sq) => {
    const gradedTurns = turnsOfQuestion(turns, sq.id).filter((t) => t.gradingStatus === 'graded');
    const targetTurn = gradedTurns[gradedTurns.length - 1];
    if (!targetTurn) return;
    const graded = await gradeQuestionForced(ctx, sq, gradedTurns);
    if (!graded) return;
    await persistForcedGrading(ctx.repo, sq, targetTurn, gradings, graded);
    await ctx.repo.updateSessionQuestion(sq.id, { low_citation_confidence: graded.lowCitationConfidence });
    regraded += 1;
  });
  return { regraded, targets: targets.length };
}