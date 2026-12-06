import { z } from 'zod';
import { CreateSessionSchema, HintRequestSchema } from '../../shared/schemas.js';
import { calculateQuestionScore, toScore100 } from '../../shared/scoring.js';
import { allocateQuestionsBySkills, validateSelectedSkills } from '../../shared/skills.js';
import { MAX_FOLLOWUPS, MIN_ANSWER_LENGTH } from '../../shared/stateMachine.js';
import { DEFAULT_ANSWER_SECONDS, remainingSeconds } from '../../shared/timer.js';
import { generateCustomSkillQuestions } from './aiQuestionGenerator.js';
import { AiServiceError } from './gemini.js';
import { gradeTurnWithVerification } from './gradingService.js';
import { ApiError } from './http.js';
import {
  assertInProgress,
  loadOwnedSession,
  nowOf,
  resolveKnowledgeForLanguage,
  resolveQuestionPrompt,
  toQuestionView,
  type PracticeFeedbackPayload,
  type QuestionView,
  type ServiceDeps,
} from './sessionCommon.js';
import type { SessionQuestionRow, SessionRepo, SessionRow, TurnRow } from './sessionRepo.js';

export type { PracticeFeedbackPayload, QuestionView, ServiceDeps } from './sessionCommon.js';
export {
  cancelSession,
  finishSession,
  getSessionReport,
  regradeSession,
  skipFollowup,
  skipQuestion,
  FINISH_DEADLINE_BUDGET_MS,
  type SessionReportPayload,
  type SessionReportQuestionPayload,
} from './lifecycleService.js';

/** Ngân sách thời gian cho 1 request `answer` (maxDuration 60s, chừa ≥ 8s ghi DB/trả lỗi). */
export const ANSWER_DEADLINE_BUDGET_MS = 52_000;
/** Giới hạn độ dài để chặn prompt quá lớn gửi lên Gemini. */
export const MAX_ANSWER_LENGTH = 10_000;

export const AnswerBodySchema = z.object({
  sessionQuestionId: z.string().uuid(),
  answerText: z.string(),
  retryTurnId: z.string().uuid().optional(),
});

export type CreateSessionInput = z.input<typeof CreateSessionSchema>;
export type AnswerBody = z.infer<typeof AnswerBodySchema>;
export type HintBody = z.infer<typeof HintRequestSchema>;

function shuffle<T>(items: T[], random: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Chọn N câu: ưu tiên câu chưa từng gặp (AC-08), chỉ bổ sung câu đã gặp khi thiếu. */
export function pickQuestionIds(
  available: ReadonlyArray<{ id: string }>,
  seenIds: ReadonlySet<string>,
  count: number,
  random: () => number = Math.random
): string[] {
  const unseen = shuffle(available.filter((q) => !seenIds.has(q.id)).map((q) => q.id), random);
  const seen = shuffle(available.filter((q) => seenIds.has(q.id)).map((q) => q.id), random);
  return [...unseen, ...seen].slice(0, count);
}

// ---------------------------------------------------------------------------
// POST /api/sessions
// ---------------------------------------------------------------------------

export async function createSession(deps: ServiceDeps, userId: string, input: CreateSessionInput) {
  const { repo } = deps;
  const targetQuestionCount = input.targetQuestionCount ?? 5;
  const mode = input.mode ?? 'exam';
  const language = input.language ?? 'vi';
  const answerSeconds = input.answerSeconds ?? DEFAULT_ANSWER_SECONDS;
  const flowVersion = input.flowVersion ?? (input.answerSeconds !== undefined ? 'v3' : 'v2');

  let normalizedSkills = undefined;
  if (input.skills !== undefined) {
    const check = validateSelectedSkills(input.skills, targetQuestionCount);
    if (!check.ok) {
      throw new ApiError('VALIDATION_ERROR', check.message, 400);
    }
    normalizedSkills = check.normalized;
  }

  const activeSessionId = await repo.findInProgressSessionId(userId);
  if (activeSessionId) {
    throw new ApiError(
      'ACTIVE_SESSION_EXISTS',
      'Bạn đang có một buổi phỏng vấn chưa hoàn tất. Hãy tiếp tục buổi đang dở trước khi tạo buổi mới.',
      409,
      { details: { activeSessionId } }
    );
  }

  const random = deps.random ?? Math.random;
  let pickedQuestions: Array<{ questionId: string; skillLabel: string | null }>;
  let selectedSkills: string[] = [];

  if (normalizedSkills && normalizedSkills.length > 0) {
    selectedSkills = normalizedSkills.map((s) => s.label);
    const allocations = allocateQuestionsBySkills(normalizedSkills, targetQuestionCount);
    const curatedAllocs = allocations.filter(
      (a): a is { skill: { type: 'curated'; slug: string; label: string }; count: number } =>
        a.skill.type === 'curated'
    );
    const customAllocs = allocations.filter(
      (a): a is { skill: { type: 'custom'; label: string }; count: number } => a.skill.type === 'custom'
    );

    const [seenIds, curatedPools, generatedItems] = await Promise.all([
      curatedAllocs.length > 0 ? repo.listSeenQuestionIdsForUser(userId, input.level) : Promise.resolve([]),
      Promise.all(
        curatedAllocs.map((a) => repo.listActiveQuestionsBySkill(a.skill.slug, input.level, language))
      ),
      customAllocs.length > 0
        ? generateCustomSkillQuestions({
            role: input.role,
            level: input.level,
            language,
            requests: customAllocs.map((a) => ({ skillLabel: a.skill.label, count: a.count })),
            deadlineMs: nowOf(deps) + 45_000,
            now: deps.now,
            client: deps.gemini,
          })
        : Promise.resolve([]),
    ]);

    const seenSet = new Set(seenIds);
    const chosenIds = new Set<string>();
    const perSkillQueues: Array<Array<{ questionId: string; skillLabel: string }>> = [];

    curatedAllocs.forEach((alloc, idx) => {
      const pool = curatedPools[idx].filter((q) => !chosenIds.has(q.id));
      const picked = pickQuestionIds(pool, seenSet, alloc.count, random);
      if (picked.length < alloc.count) {
        throw new ApiError(
          'NOT_ENOUGH_QUESTIONS',
          `Ngân hàng câu hỏi hiện chưa đủ câu cho kỹ năng ${alloc.skill.label} (${input.level}).`,
          409
        );
      }
      picked.forEach((id) => chosenIds.add(id));
      perSkillQueues.push(picked.map((questionId) => ({ questionId, skillLabel: alloc.skill.label })));
    });

    if (generatedItems.length > 0) {
      const inserted = await repo.insertAiGeneratedQuestions({
        userId,
        role: input.role,
        level: input.level,
        language,
        items: generatedItems,
      });
      const bySkill = new Map<string, Array<{ questionId: string; skillLabel: string }>>();
      for (const q of inserted) {
        const list = bySkill.get(q.skillLabel) ?? [];
        list.push({ questionId: q.id, skillLabel: q.skillLabel });
        bySkill.set(q.skillLabel, list);
      }
      for (const alloc of customAllocs) {
        perSkillQueues.push(bySkill.get(alloc.skill.label) ?? []);
      }
    }

    pickedQuestions = [];
    const maxLen = Math.max(0, ...perSkillQueues.map((q) => q.length));
    for (let i = 0; i < maxLen; i += 1) {
      for (const queue of perSkillQueues) {
        if (queue[i]) pickedQuestions.push(queue[i]);
      }
    }
  } else {
    const [available, seenIds] = await Promise.all([
      repo.listActiveQuestions(input.role, input.level),
      repo.listSeenQuestionIds(userId, input.role, input.level),
    ]);
    const questionIds = pickQuestionIds(available, new Set(seenIds), targetQuestionCount, random);
    if (questionIds.length < targetQuestionCount) {
      throw new ApiError(
        'NOT_ENOUGH_QUESTIONS',
        'Ngân hàng câu hỏi hiện chưa đủ câu cho vị trí và mức độ này.',
        409
      );
    }
    pickedQuestions = questionIds.map((questionId) => ({ questionId, skillLabel: null }));
  }

  const sessionId = await repo.createSession({
    userId,
    role: input.role,
    level: input.level,
    mode,
    language,
    selectedSkills,
    targetQuestionCount,
    answerSeconds,
    flowVersion,
    questions: pickedQuestions,
  });
  const sessionQuestions = await repo.listSessionQuestions(sessionId);
  const first = sessionQuestions.find((sq) => sq.orderIndex === 1);
  if (!first) {
    throw new ApiError('INTERNAL_SERVER_ERROR', 'Không khởi tạo được câu hỏi đầu tiên.', 500);
  }

  return {
    sessionId,
    role: input.role,
    level: input.level,
    mode,
    language,
    selectedSkills,
    targetQuestionCount,
    answerSeconds,
    flowVersion,
    status: 'in_progress' as const,
    currentQuestion: toQuestionView(first, language),
  };
}

// ---------------------------------------------------------------------------
// GET /api/sessions/:id  — không bao giờ trả điểm hay key_points
// ---------------------------------------------------------------------------

export interface SessionViewQuestionItem {
  id: string;
  orderIndex: number;
  promptText: string | null;
  status: SessionQuestionRow['status'];
  followupCount: SessionQuestionRow['followupCount'];
  skillLabel: string | null;
  source: SessionQuestionRow['source'];
  hintUsed: boolean;
  questionStartedAt: string | null;
  remainingSeconds: number | null;
  hintText?: string | null;
  practiceFeedback?: PracticeFeedbackPayload | null;
  turns: Array<{
    id: string;
    turnIndex: number;
    promptType: TurnRow['promptType'];
    promptText: string;
    userAnswer: string;
    answerSource: TurnRow['answerSource'];
    aiFollowUpQuestion: string | null;
    gradingStatus: TurnRow['gradingStatus'];
    createdAt: string;
  }>;
}

export async function getSessionView(deps: ServiceDeps, userId: string, sessionId: string) {
  const session = await loadOwnedSession(deps.repo, userId, sessionId);
  const [sessionQuestions, turns] = await Promise.all([
    deps.repo.listSessionQuestions(sessionId),
    deps.repo.listTurns(sessionId),
  ]);

  const isPractice = session.mode === 'practice';
  const [evidenceRows, knowledgeMap] = isPractice
    ? await Promise.all([
        deps.repo.listEvidenceQuotes(sessionId),
        deps.repo.listQuestionKnowledge(
          sessionQuestions
            .filter((sq) => (sq.hintUsed && sq.status !== 'pending') || sq.status === 'answered')
            .map((sq) => sq.questionId)
        ),
      ])
    : [[], new Map()];

  const limitSec = session.answerSeconds ?? DEFAULT_ANSWER_SECONDS;
  const nowMs = nowOf(deps);

  const questions: SessionViewQuestionItem[] = sessionQuestions.map((sq) => {
    const base: SessionViewQuestionItem = {
      id: sq.id,
      orderIndex: sq.orderIndex,
      // Câu chưa tới lượt không lộ nội dung trước.
      promptText: sq.status === 'pending' ? null : resolveQuestionPrompt(sq, session.language),
      status: sq.status,
      followupCount: sq.followupCount,
      skillLabel: sq.skillLabel,
      source: sq.source,
      hintUsed: sq.hintUsed,
      questionStartedAt: sq.questionStartedAt,
      remainingSeconds:
        sq.status === 'in_progress' && sq.questionStartedAt
          ? remainingSeconds(sq.questionStartedAt, limitSec, nowMs)
          : null,
      turns: turns
        .filter((t) => t.sessionQuestionId === sq.id)
        .sort((a, b) => a.turnIndex - b.turnIndex)
        .map((t) => ({
          id: t.id,
          turnIndex: t.turnIndex,
          promptType: t.promptType,
          promptText: t.promptText,
          userAnswer: t.userAnswer,
          answerSource: t.answerSource,
          aiFollowUpQuestion: t.aiFollowUpQuestion,
          gradingStatus: t.gradingStatus,
          createdAt: t.createdAt,
        })),
    };

    if (!isPractice) {
      return base;
    }

    const knowledge = resolveKnowledgeForLanguage(knowledgeMap.get(sq.questionId), session.language);
    const hintText = sq.hintUsed && sq.status !== 'pending' ? knowledge.hintText : null;
    let practiceFeedback: PracticeFeedbackPayload | null = null;
    if (sq.status === 'answered' && sq.finalScore !== null) {
      const sqEvidence = evidenceRows
        .filter((e) => e.sessionQuestionId === sq.id)
        .map((e) => ({
          criterion: e.criterion,
          feedbackText: e.feedbackText,
          originalQuote: e.originalQuote,
          sourceTurnId: e.sourceTurnId,
          citationStatus: e.citationStatus,
        }));
      practiceFeedback = {
        score100: toScore100(sq.finalScore),
        criteria100: {
          accuracy: toScore100(sq.finalAccuracy ?? 0),
          structure: toScore100(sq.finalStructure ?? 0),
          examples: toScore100(sq.finalExamples ?? 0),
        },
        evidence: sqEvidence,
        lowCitationConfidence: sq.lowCitationConfidence,
        referenceAnswer: {
          keyPoints: knowledge.keyPoints,
          sampleAnswer: knowledge.sampleAnswer,
        },
        hintUsed: sq.hintUsed,
      };
    }

    return {
      ...base,
      hintText,
      practiceFeedback,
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
      status: session.status,
      answeredCount: session.answeredCount,
      startedAt: session.startedAt,
    },
    questions,
  };
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/hint — chỉ chế độ Ôn tập (0 lần gọi Gemini, AC-V2-06)
// ---------------------------------------------------------------------------

export async function requestHint(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  body: HintBody
): Promise<{ sessionQuestionId: string; hintText: string; hintUsed: true }> {
  const { repo } = deps;
  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);

  if (session.mode !== 'practice') {
    throw new ApiError('HINT_NOT_ALLOWED_IN_EXAM', 'Gợi ý chỉ khả dụng trong chế độ Ôn tập.', 403);
  }

  const questions = await repo.listSessionQuestions(sessionId);
  const sq = questions.find((q) => q.id === body.sessionQuestionId);
  if (!sq) {
    throw new ApiError('QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi trong buổi phỏng vấn.', 404);
  }
  if (sq.status !== 'in_progress') {
    throw new ApiError('INVALID_SESSION_STATE', 'Chỉ có thể xem gợi ý cho câu hỏi đang trả lời.', 409);
  }

  const knowledge = await repo.getQuestionKnowledge(sq.questionId);
  const { hintText } = resolveKnowledgeForLanguage(knowledge, session.language);

  if (!sq.hintUsed) {
    await repo.updateSessionQuestion(sq.id, { hint_used: true });
  }

  return {
    sessionQuestionId: sq.id,
    hintText:
      hintText ??
      (session.language === 'en'
        ? 'Focus on the core mechanism, explain why it works, and include one concrete example.'
        : 'Tập trung vào cơ chế cốt lõi, giải thích lý do hoạt động và nêu ít nhất một ví dụ thực tế.'),
    hintUsed: true,
  };
}

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/answer — lưu lượt trước khi gọi Gemini
// ---------------------------------------------------------------------------

export type AnswerOutcome =
  | {
      turnId: string;
      outcome: 'follow_up';
      followUpQuestion: string;
      followupCount: number;
      answeredCount: number;
    }
  | {
      turnId: string;
      outcome: 'next_question';
      followupCount: number;
      answeredCount: number;
      nextQuestion: QuestionView;
      practiceFeedback?: PracticeFeedbackPayload;
    }
  | {
      turnId: string;
      outcome: 'ready_to_finish';
      followupCount: number;
      answeredCount: number;
      practiceFeedback?: PracticeFeedbackPayload;
    };

async function resolveTurnToGrade(
  repo: SessionRepo,
  session: SessionRow,
  sq: SessionQuestionRow,
  sqTurns: TurnRow[],
  body: AnswerBody
): Promise<TurnRow> {
  const latest = sqTurns[sqTurns.length - 1];

  if (body.retryTurnId) {
    const target = sqTurns.find((t) => t.id === body.retryTurnId);
    if (!target) {
      throw new ApiError('TURN_NOT_FOUND', 'Không tìm thấy lượt trả lời cần thử lại.', 404);
    }
    if (target.gradingStatus === 'graded') {
      throw new ApiError('TURN_ALREADY_GRADED', 'Lượt trả lời này đã được chấm.', 409);
    }
    if (latest && latest.id !== target.id) {
      throw new ApiError('INVALID_SESSION_STATE', 'Chỉ có thể thử lại lượt trả lời gần nhất.', 409);
    }
    return target;
  }

  const answer = body.answerText.trim();
  if (answer.length < MIN_ANSWER_LENGTH) {
    throw new ApiError(
      'ANSWER_TOO_SHORT',
      "Câu trả lời cần tối thiểu 10 ký tự. Hãy nhập chi tiết hơn hoặc bấm 'Bỏ qua câu'.",
      400
    );
  }
  if (answer.length > MAX_ANSWER_LENGTH) {
    throw new ApiError('ANSWER_TOO_LONG', 'Câu trả lời quá dài (tối đa 10.000 ký tự).', 400);
  }
  if (latest && latest.gradingStatus !== 'graded') {
    throw new ApiError(
      'PENDING_TURN_EXISTS',
      'Lượt trả lời trước chưa được chấm. Hãy bấm "Thử lại" hoặc bỏ qua follow-up.',
      409,
      { details: { turnId: latest.id } }
    );
  }

  const turnIndex = sqTurns.length + 1;
  if (turnIndex > MAX_FOLLOWUPS + 1) {
    throw new ApiError('INVALID_SESSION_STATE', 'Câu hỏi này đã hết lượt trả lời.', 409);
  }
  const isMain = turnIndex === 1;
  const promptText = isMain ? resolveQuestionPrompt(sq, session.language) : latest?.aiFollowUpQuestion;
  if (!promptText) {
    throw new ApiError('INVALID_SESSION_STATE', 'Câu hỏi này không còn câu hỏi tiếp nối để trả lời.', 409);
  }

  return repo.insertTurn({
    sessionId: session.id,
    sessionQuestionId: sq.id,
    turnIndex,
    promptType: isMain ? 'main' : 'follow_up',
    promptText,
    userAnswer: body.answerText,
  });
}

export async function submitAnswer(
  deps: ServiceDeps,
  userId: string,
  sessionId: string,
  body: AnswerBody
): Promise<AnswerOutcome> {
  const { repo } = deps;
  const startedAt = nowOf(deps);
  const deadlineMs = startedAt + ANSWER_DEADLINE_BUDGET_MS;

  const session = await loadOwnedSession(repo, userId, sessionId);
  assertInProgress(session);
  if (session.flowVersion === 'v3' && session.mode === 'exam') {
    throw new ApiError(
      'USE_TIMED_ANSWER_ENDPOINT',
      'Phiên Thi thật V3 yêu cầu nộp câu trả lời qua /answer-audio để kiểm soát thời gian.',
      409
    );
  }

  const [sessionQuestions, allTurns] = await Promise.all([
    repo.listSessionQuestions(sessionId),
    repo.listTurns(sessionId),
  ]);
  const sq = sessionQuestions.find((q) => q.id === body.sessionQuestionId);
  if (!sq) {
    throw new ApiError('QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi trong buổi phỏng vấn.', 404);
  }
  if (sq.status !== 'in_progress') {
    throw new ApiError('INVALID_SESSION_STATE', 'Câu hỏi này không còn ở trạng thái đang trả lời.', 409);
  }

  const sqTurns = allTurns
    .filter((t) => t.sessionQuestionId === sq.id)
    .sort((a, b) => a.turnIndex - b.turnIndex);

  // Lưu câu trả lời TRƯỚC khi gọi Gemini (AC-17).
  const turn = await resolveTurnToGrade(repo, session, sq, sqTurns, body);
  const turnsForGrading = [...sqTurns.filter((t) => t.id !== turn.id), turn];

  const isPractice = session.mode === 'practice';
  const questionPrompt = resolveQuestionPrompt(sq, session.language);
  let resolvedKnowledge: { hintText: string | null; keyPoints: string[]; sampleAnswer: string | null };

  let graded;
  try {
    const knowledge = await repo.getQuestionKnowledge(sq.questionId);
    resolvedKnowledge = resolveKnowledgeForLanguage(knowledge, session.language);
    graded = await gradeTurnWithVerification({
      role: session.role,
      level: session.level,
      language: session.language,
      questionPrompt,
      keyPoints: resolvedKnowledge.keyPoints,
      followupCount: sq.followupCount,
      offTopicWarned: sq.offTopicWarned,
      forceCloseQuestion: isPractice,
      turns: turnsForGrading.map((t) => ({
        id: t.id,
        turnIndex: t.turnIndex,
        promptType: t.promptType,
        promptText: t.promptText,
        userAnswer: t.userAnswer,
      })),
      deadlineMs,
      perCallTimeoutMs: 25_000,
      maxCalls: 2,
      now: deps.now,
      client: deps.gemini,
    });
  } catch (err) {
    await repo.updateTurn(turn.id, { grading_status: 'failed' });
    if (err instanceof AiServiceError) {
      throw new ApiError(err.code, err.message, err.status, {
        retryable: true,
        details: { turnId: turn.id },
      });
    }
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      'AI_GRADING_FAILED',
      'AI đang bận hoặc phản hồi chậm. Câu trả lời của bạn đã được lưu an toàn.',
      502,
      { retryable: true, details: { turnId: turn.id } }
    );
  }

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
      aiNextAction: a.result.next_action,
      isOffTopic: a.result.is_off_topic,
      latencyMs: a.latencyMs,
    }))
  );

  const { transition } = graded;

  if (transition.decision === 'follow_up' && session.flowVersion !== 'v3') {
    await repo.updateTurn(turn.id, {
      grading_status: 'graded',
      ai_follow_up_question: transition.followUpQuestion,
    });
    await repo.updateSessionQuestion(sq.id, {
      followup_count: transition.nextFollowupCount,
      off_topic_warned: transition.nextOffTopicWarned,
    });
    return {
      turnId: turn.id,
      outcome: 'follow_up',
      followUpQuestion: transition.followUpQuestion,
      followupCount: transition.nextFollowupCount,
      answeredCount: session.answeredCount,
    };
  }

  // Chốt câu: lưu nhận xét + trích dẫn đã xác thực.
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

  let practiceFeedback: PracticeFeedbackPayload | undefined;
  if (isPractice) {
    const { accuracy, structure, examples } = graded.gradingResult.scores;
    const finalScore =
      Math.round((calculateQuestionScore(accuracy, structure, examples) + Number.EPSILON) * 10) / 10;
    await repo.updateSessionQuestion(sq.id, {
      status: 'answered',
      off_topic_warned: transition.nextOffTopicWarned,
      low_citation_confidence: graded.lowCitationConfidence,
      final_accuracy: accuracy,
      final_structure: structure,
      final_examples: examples,
      final_score: finalScore,
    });
    practiceFeedback = {
      score100: toScore100(finalScore),
      criteria100: {
        accuracy: toScore100(accuracy),
        structure: toScore100(structure),
        examples: toScore100(examples),
      },
      evidence: graded.verifiedEvidence,
      lowCitationConfidence: graded.lowCitationConfidence,
      referenceAnswer: {
        keyPoints: resolvedKnowledge.keyPoints,
        sampleAnswer: resolvedKnowledge.sampleAnswer,
      },
      hintUsed: sq.hintUsed,
    };
  } else {
    // Thi thật: tuyệt đối không lưu final_* điểm khi buổi đang in_progress.
    await repo.updateSessionQuestion(sq.id, {
      status: 'answered',
      off_topic_warned: transition.nextOffTopicWarned,
      low_citation_confidence: graded.lowCitationConfidence,
    });
  }

  const answeredCount = session.answeredCount + 1;
  await repo.updateSession(session.id, { answered_count: answeredCount });

  const next = sessionQuestions.find((q) => q.orderIndex === sq.orderIndex + 1);
  if (next) {
    await repo.updateSessionQuestion(next.id, { status: 'in_progress' });
    const baseNext = {
      turnId: turn.id,
      outcome: 'next_question' as const,
      followupCount: transition.nextFollowupCount,
      answeredCount,
      nextQuestion: toQuestionView({ ...next, status: 'in_progress' }, session.language),
    };
    return practiceFeedback ? { ...baseNext, practiceFeedback } : baseNext;
  }

  const baseFinish = {
    turnId: turn.id,
    outcome: 'ready_to_finish' as const,
    followupCount: transition.nextFollowupCount,
    answeredCount,
  };
  return practiceFeedback ? { ...baseFinish, practiceFeedback } : baseFinish;
}
