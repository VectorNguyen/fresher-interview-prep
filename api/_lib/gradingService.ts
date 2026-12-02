import type { SupabaseClient } from '@supabase/supabase-js';
import { verifyAllCriteriaCitations } from '../../shared/citation';
import {
  calculateQuestionScore,
  calculateSessionScores,
  calculateValidCitationRatio,
} from '../../shared/scoring';
import {
  decideTurnTransition,
  type TurnTransitionOutput,
} from '../../shared/stateMachine';
import type {
  FinishMode,
  GeminiGradingResult,
  Level,
  QuestionStatus,
  Role,
  SessionReportSummary,
  TargetQuestionCount,
  TurnPromptType,
  VerifiedEvidenceItem,
} from '../../shared/types';
import {
  MIN_MEANINGFUL_CALL_MS,
  callGeminiStructured,
  type GeminiClientLike,
} from './gemini';
import {
  PROMPT_VERSION,
  buildCitationRepairPrompt,
  buildGradingPrompt,
} from './promptBuilder';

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
}

export async function finalizeAndPersistSessionScores(params: {
  admin: SupabaseClient;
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
  const { error: sessionUpdateError } = await admin
    .from('interview_sessions')
    .update({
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
    })
    .eq('id', sessionId);

  if (sessionUpdateError) {
    throw new Error(`Failed finalizing interview_sessions: ${sessionUpdateError.message}`);
  }

  // 2. Persist per-question final scores
  for (const q of questions) {
    const isAnswered = q.status === 'answered';
    const finalAccuracy = isAnswered ? q.accuracy : 0;
    const finalStructure = isAnswered ? q.structure : 0;
    const finalExamples = isAnswered ? q.examples : 0;
    const finalScore = isAnswered
      ? Math.round((calculateQuestionScore(finalAccuracy, finalStructure, finalExamples) + Number.EPSILON) * 10) / 10
      : 0;

    const { error: sqErr } = await admin
      .from('session_questions')
      .update({
        status: isAnswered ? 'answered' : 'skipped',
        final_accuracy: finalAccuracy,
        final_structure: finalStructure,
        final_examples: finalExamples,
        final_score: finalScore,
        low_citation_confidence: isAnswered ? q.lowCitationConfidence : false,
      })
      .eq('id', q.sessionQuestionId);

    if (sqErr) {
      throw new Error(`Failed persisting session_questions scores: ${sqErr.message}`);
    }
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
