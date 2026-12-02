import { randomUUID } from 'node:crypto';
import { ApiError } from '../../../api/_lib/http';
import type {
  EvidenceQuoteInsert,
  SessionPatch,
  SessionQuestionPatch,
  SessionRepo,
  TurnGradingInsert,
  TurnPatch,
} from '../../../api/_lib/sessionRepo';
import type {
  CitationStatus,
  FinishMode,
  Level,
  QuestionStatus,
  Role,
  SessionStatus,
  TargetQuestionCount,
  TurnGradingStatus,
  TurnPromptType,
} from '../../../shared/types';

export interface MemQuestion {
  id: string;
  role: Role;
  level: Level;
  promptText: string;
  keyPoints: string[];
  isActive: boolean;
}

export interface MemSession {
  id: string;
  user_id: string;
  role: Role;
  level: Level;
  target_question_count: TargetQuestionCount;
  status: SessionStatus;
  answered_count: number;
  manual_regrade_count: 0 | 1;
  finish_mode: FinishMode | null;
  started_at: string;
  total_score: number | null;
  avg_accuracy: number | null;
  avg_structure: number | null;
  avg_examples: number | null;
  valid_citation_ratio: number | null;
  completed_at: string | null;
}

export interface MemSessionQuestion {
  id: string;
  session_id: string;
  question_id: string;
  order_index: number;
  status: QuestionStatus;
  followup_count: 0 | 1 | 2;
  off_topic_warned: boolean;
  low_citation_confidence: boolean;
  final_accuracy: number | null;
  final_structure: number | null;
  final_examples: number | null;
  final_score: number | null;
}

export interface MemTurn {
  id: string;
  session_id: string;
  session_question_id: string;
  turn_index: number;
  prompt_type: TurnPromptType;
  prompt_text: string;
  user_answer: string;
  ai_follow_up_question: string | null;
  grading_status: TurnGradingStatus;
  created_at: string;
}

export class MemoryRepo implements SessionRepo {
  questions: MemQuestion[] = [];
  sessions: MemSession[] = [];
  sessionQuestions: MemSessionQuestion[] = [];
  turns: MemTurn[] = [];
  turnGradings: TurnGradingInsert[] = [];
  evidence: EvidenceQuoteInsert[] = [];
  /** Thứ tự thao tác ghi để kiểm "lưu trước khi gọi Gemini". */
  log: string[] = [];

  addQuestions(role: Role, level: Level, count: number): MemQuestion[] {
    const added = Array.from({ length: count }, (_, i) => ({
      id: randomUUID(),
      role,
      level,
      promptText: `Câu hỏi ${role}-${level} số ${i + 1}: hãy giải thích khái niệm?`,
      keyPoints: [`Ý chính ${i + 1}`],
      isActive: true,
    }));
    this.questions.push(...added);
    return added;
  }

  addSession(partial: Partial<MemSession> & { user_id: string }): MemSession {
    const s: MemSession = {
      id: randomUUID(),
      role: 'backend',
      level: 'intern',
      target_question_count: 3,
      status: 'completed',
      answered_count: 0,
      manual_regrade_count: 0,
      finish_mode: null,
      started_at: new Date().toISOString(),
      total_score: null,
      avg_accuracy: null,
      avg_structure: null,
      avg_examples: null,
      valid_citation_ratio: null,
      completed_at: null,
      ...partial,
    };
    this.sessions.push(s);
    return s;
  }

  async findInProgressSessionId(userId: string) {
    return this.sessions.find((s) => s.user_id === userId && s.status === 'in_progress')?.id ?? null;
  }

  async listSessionsStartedBetween(userId: string, startIso: string, endIso: string) {
    const start = Date.parse(startIso);
    const end = Date.parse(endIso);
    return this.sessions
      .filter((s) => s.user_id === userId)
      .filter((s) => Date.parse(s.started_at) >= start && Date.parse(s.started_at) < end)
      .map((s) => ({ status: s.status, startedAt: s.started_at }));
  }

  async listSeenQuestionIds(userId: string, role: Role, level: Level) {
    const sessionIds = new Set(
      this.sessions
        .filter((s) => s.user_id === userId && s.role === role && s.level === level && s.status !== 'cancelled')
        .map((s) => s.id)
    );
    return this.sessionQuestions.filter((sq) => sessionIds.has(sq.session_id)).map((sq) => sq.question_id);
  }

  async listActiveQuestions(role: Role, level: Level) {
    return this.questions
      .filter((q) => q.role === role && q.level === level && q.isActive)
      .map((q) => ({ id: q.id, promptText: q.promptText }));
  }

  async createSession(input: {
    userId: string;
    role: Role;
    level: Level;
    targetQuestionCount: TargetQuestionCount;
    questionIds: string[];
  }) {
    if (await this.findInProgressSessionId(input.userId)) {
      throw new ApiError('ACTIVE_SESSION_EXISTS', 'dup', 409);
    }
    const s = this.addSession({
      user_id: input.userId,
      role: input.role,
      level: input.level,
      target_question_count: input.targetQuestionCount,
      status: 'in_progress',
    });
    input.questionIds.forEach((questionId, idx) => {
      this.sessionQuestions.push({
        id: randomUUID(),
        session_id: s.id,
        question_id: questionId,
        order_index: idx + 1,
        status: idx === 0 ? 'in_progress' : 'pending',
        followup_count: 0,
        off_topic_warned: false,
        low_citation_confidence: false,
        final_accuracy: null,
        final_structure: null,
        final_examples: null,
        final_score: null,
      });
    });
    return s.id;
  }

  async getSession(sessionId: string) {
    const s = this.sessions.find((x) => x.id === sessionId);
    if (!s) return null;
    return {
      id: s.id,
      userId: s.user_id,
      role: s.role,
      level: s.level,
      targetQuestionCount: s.target_question_count,
      status: s.status,
      answeredCount: s.answered_count,
      manualRegradeCount: s.manual_regrade_count,
      finishMode: s.finish_mode,
      startedAt: s.started_at,
    };
  }

  async listSessionQuestions(sessionId: string) {
    return this.sessionQuestions
      .filter((sq) => sq.session_id === sessionId)
      .sort((a, b) => a.order_index - b.order_index)
      .map((sq) => ({
        id: sq.id,
        sessionId: sq.session_id,
        questionId: sq.question_id,
        orderIndex: sq.order_index,
        status: sq.status,
        followupCount: sq.followup_count,
        offTopicWarned: sq.off_topic_warned,
        lowCitationConfidence: sq.low_citation_confidence,
        promptText: this.questions.find((q) => q.id === sq.question_id)?.promptText ?? '',
      }));
  }

  async listTurns(sessionId: string) {
    return this.turns
      .filter((t) => t.session_id === sessionId)
      .map((t) => ({
        id: t.id,
        sessionId: t.session_id,
        sessionQuestionId: t.session_question_id,
        turnIndex: t.turn_index,
        promptType: t.prompt_type,
        promptText: t.prompt_text,
        userAnswer: t.user_answer,
        aiFollowUpQuestion: t.ai_follow_up_question,
        gradingStatus: t.grading_status,
        createdAt: t.created_at,
      }));
  }

  async getKeyPoints(questionId: string) {
    this.log.push('getKeyPoints');
    return this.questions.find((q) => q.id === questionId)?.keyPoints ?? [];
  }

  async insertTurn(input: {
    sessionId: string;
    sessionQuestionId: string;
    turnIndex: number;
    promptType: TurnPromptType;
    promptText: string;
    userAnswer: string;
  }) {
    if (this.turns.some((t) => t.session_question_id === input.sessionQuestionId && t.turn_index === input.turnIndex)) {
      throw new ApiError('TURN_ALREADY_EXISTS', 'dup', 409);
    }
    this.log.push('insertTurn');
    const t: MemTurn = {
      id: randomUUID(),
      session_id: input.sessionId,
      session_question_id: input.sessionQuestionId,
      turn_index: input.turnIndex,
      prompt_type: input.promptType,
      prompt_text: input.promptText,
      user_answer: input.userAnswer,
      ai_follow_up_question: null,
      grading_status: 'pending',
      created_at: new Date().toISOString(),
    };
    this.turns.push(t);
    return (await this.listTurns(input.sessionId)).find((x) => x.id === t.id)!;
  }

  async updateTurn(turnId: string, patch: TurnPatch) {
    const t = this.turns.find((x) => x.id === turnId)!;
    Object.assign(t, patch);
  }

  async insertTurnGradings(rows: TurnGradingInsert[]) {
    for (const r of rows) {
      if (
        r.isFinalForQuestion &&
        this.turnGradings.some((g) => g.isFinalForQuestion && g.sessionQuestionId === r.sessionQuestionId)
      ) {
        throw new Error('unique violation idx_turn_gradings_sq_final');
      }
    }
    this.turnGradings.push(...rows);
  }

  async insertEvidenceQuotes(rows: EvidenceQuoteInsert[]) {
    this.evidence.push(...rows);
  }

  async listFinalGradings(sessionId: string) {
    const sqIds = new Set(this.sessionQuestions.filter((sq) => sq.session_id === sessionId).map((sq) => sq.id));
    return this.turnGradings
      .filter((g) => g.isFinalForQuestion && sqIds.has(g.sessionQuestionId))
      .map((g) => ({ sessionQuestionId: g.sessionQuestionId, rawScores: g.rawScores }));
  }

  async listEvidenceStatuses(sessionId: string) {
    const sqIds = new Set(this.sessionQuestions.filter((sq) => sq.session_id === sessionId).map((sq) => sq.id));
    return this.evidence
      .filter((e) => sqIds.has(e.sessionQuestionId))
      .map((e) => ({ sessionQuestionId: e.sessionQuestionId, citationStatus: e.citationStatus as CitationStatus }));
  }

  async listGradings(sessionId: string) {
    const sqIds = new Set(this.sessionQuestions.filter((sq) => sq.session_id === sessionId).map((sq) => sq.id));
    return this.turnGradings
      .filter((g) => sqIds.has(g.sessionQuestionId))
      .map((g) => ({
        turnId: g.turnId,
        sessionQuestionId: g.sessionQuestionId,
        attemptNumber: g.attemptNumber,
        isFinalForQuestion: g.isFinalForQuestion,
        rawScores: g.rawScores,
        rawFeedback: g.rawFeedback,
        rawEvidenceQuotes: g.rawEvidenceQuotes,
        aiNextAction: g.aiNextAction,
        isOffTopic: g.isOffTopic,
      }));
  }

  async setFinalGrading(sessionQuestionId: string, turnId: string, attemptNumber: number) {
    for (const g of this.turnGradings) {
      if (g.sessionQuestionId === sessionQuestionId) {
        g.isFinalForQuestion = g.turnId === turnId && g.attemptNumber === attemptNumber;
      }
    }
  }

  async deleteEvidenceForQuestion(sessionQuestionId: string) {
    this.evidence = this.evidence.filter((e) => e.sessionQuestionId !== sessionQuestionId);
  }

  async updateSession(sessionId: string, patch: SessionPatch) {
    const s = this.sessions.find((x) => x.id === sessionId)!;
    Object.assign(s, patch);
  }

  async updateSessionQuestion(id: string, patch: SessionQuestionPatch) {
    const sq = this.sessionQuestions.find((x) => x.id === id)!;
    const hasScore = [patch.final_accuracy, patch.final_structure, patch.final_examples, patch.final_score].some(
      (v) => v !== undefined && v !== null
    );
    if (hasScore) {
      // Mô phỏng trigger enforce_no_scores_while_active.
      const parent = this.sessions.find((s) => s.id === sq.session_id)!;
      if (parent.status !== 'completed' && parent.status !== 'ended_early') {
        throw new Error('Cannot persist final question scores while parent session is active');
      }
    }
    Object.assign(sq, patch);
  }
}
