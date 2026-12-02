import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CitationStatus,
  Criterion,
  FinishMode,
  Level,
  QuestionStatus,
  RubricScores,
  Role,
  SessionStatus,
  TargetQuestionCount,
  TurnGradingStatus,
  TurnPromptType,
} from '../../shared/types.js';
import { ApiError } from './http.js';
import { getSupabaseAdmin } from './supabaseAdmin.js';

export interface SessionRow {
  id: string;
  userId: string;
  role: Role;
  level: Level;
  targetQuestionCount: TargetQuestionCount;
  status: SessionStatus;
  answeredCount: number;
  manualRegradeCount: 0 | 1;
  finishMode: FinishMode | null;
  startedAt: string;
}

export interface SessionQuestionRow {
  id: string;
  sessionId: string;
  questionId: string;
  orderIndex: number;
  status: QuestionStatus;
  followupCount: 0 | 1 | 2;
  offTopicWarned: boolean;
  lowCitationConfidence: boolean;
  promptText: string;
}

export interface TurnRow {
  id: string;
  sessionId: string;
  sessionQuestionId: string;
  turnIndex: number;
  promptType: TurnPromptType;
  promptText: string;
  userAnswer: string;
  aiFollowUpQuestion: string | null;
  gradingStatus: TurnGradingStatus;
  createdAt: string;
}

export interface TurnGradingInsert {
  turnId: string;
  sessionQuestionId: string;
  attemptNumber: number;
  isFinalForQuestion: boolean;
  modelVersion: string;
  promptVersion: string;
  rawScores: RubricScores;
  rawFeedback: Record<Criterion, string>;
  rawEvidenceQuotes: unknown;
  aiNextAction: 'follow_up' | 'next_question';
  isOffTopic: boolean;
  latencyMs: number;
}

export interface EvidenceQuoteInsert {
  sessionQuestionId: string;
  sourceTurnId: string | null;
  criterion: Criterion;
  feedbackText: string;
  originalQuote: string | null;
  citationStatus: CitationStatus;
}

export interface SessionPatch {
  status?: SessionStatus;
  answered_count?: number;
  finish_mode?: FinishMode;
  total_score?: number | null;
  avg_accuracy?: number | null;
  avg_structure?: number | null;
  avg_examples?: number | null;
  valid_citation_ratio?: number | null;
  manual_regrade_count?: 0 | 1;
  completed_at?: string | null;
}

export interface SessionQuestionPatch {
  status?: QuestionStatus;
  followup_count?: number;
  off_topic_warned?: boolean;
  final_accuracy?: number | null;
  final_structure?: number | null;
  final_examples?: number | null;
  final_score?: number | null;
  low_citation_confidence?: boolean;
}

export interface TurnPatch {
  grading_status?: TurnGradingStatus;
  ai_follow_up_question?: string | null;
}

/** Ghi điểm cuối buổi — dùng chung cho finalizeAndPersistSessionScores. */
export interface SessionScoreWriter {
  updateSession(sessionId: string, patch: SessionPatch): Promise<void>;
  updateSessionQuestion(id: string, patch: SessionQuestionPatch): Promise<void>;
}

export interface SessionRepo extends SessionScoreWriter {
  findInProgressSessionId(userId: string): Promise<string | null>;
  listSessionsStartedBetween(
    userId: string,
    startIso: string,
    endIso: string
  ): Promise<Array<{ status: SessionStatus; startedAt: string }>>;
  listSeenQuestionIds(userId: string, role: Role, level: Level): Promise<string[]>;
  listActiveQuestions(role: Role, level: Level): Promise<Array<{ id: string; promptText: string }>>;
  /** Tạo phiên + N câu (câu 1 `in_progress`). Ném ApiError 409 khi vi phạm unique 1 phiên `in_progress`. */
  createSession(input: {
    userId: string;
    role: Role;
    level: Level;
    targetQuestionCount: TargetQuestionCount;
    questionIds: string[];
  }): Promise<string>;
  getSession(sessionId: string): Promise<SessionRow | null>;
  listSessionQuestions(sessionId: string): Promise<SessionQuestionRow[]>;
  listTurns(sessionId: string): Promise<TurnRow[]>;
  getKeyPoints(questionId: string): Promise<string[]>;
  insertTurn(input: {
    sessionId: string;
    sessionQuestionId: string;
    turnIndex: number;
    promptType: TurnPromptType;
    promptText: string;
    userAnswer: string;
  }): Promise<TurnRow>;
  updateTurn(turnId: string, patch: TurnPatch): Promise<void>;
  insertTurnGradings(rows: TurnGradingInsert[]): Promise<void>;
  insertEvidenceQuotes(rows: EvidenceQuoteInsert[]): Promise<void>;
  listFinalGradings(
    sessionId: string
  ): Promise<Array<{ sessionQuestionId: string; rawScores: RubricScores }>>;
  listEvidenceStatuses(
    sessionId: string
  ): Promise<Array<{ sessionQuestionId: string; citationStatus: CitationStatus }>>;
  /** Mọi lượt chấm (gồm lượt không chốt) của phiên — dùng cho kết thúc sớm / chấm lại. */
  listGradings(sessionId: string): Promise<GradingRow[]>;
  /** Bỏ cờ chốt các lượt chấm khác của câu rồi chốt đúng 1 lượt (giữ unique idx_turn_gradings_sq_final). */
  setFinalGrading(sessionQuestionId: string, turnId: string, attemptNumber: number): Promise<void>;
  deleteEvidenceForQuestion(sessionQuestionId: string): Promise<void>;
}

export interface GradingRow {
  turnId: string;
  sessionQuestionId: string;
  attemptNumber: number;
  isFinalForQuestion: boolean;
  rawScores: RubricScores;
  rawFeedback: Record<Criterion, string>;
  rawEvidenceQuotes: unknown;
  aiNextAction: 'follow_up' | 'next_question';
  isOffTopic: boolean;
}

// ---------------------------------------------------------------------------
// Supabase implementation (service_role, chỉ chạy ở server)
// ---------------------------------------------------------------------------

function dbError(context: string, message: string): ApiError {
  console.error(`[db] ${context}: ${message}`);
  return new ApiError('INTERNAL_SERVER_ERROR', 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.', 500, {
    retryable: true,
  });
}

interface DbSession {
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
}

interface DbSessionQuestion {
  id: string;
  session_id: string;
  question_id: string;
  order_index: number;
  status: QuestionStatus;
  followup_count: 0 | 1 | 2;
  off_topic_warned: boolean;
  low_citation_confidence: boolean;
  questions: { prompt_text: string } | { prompt_text: string }[] | null;
}

interface DbTurn {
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

function mapTurn(t: DbTurn): TurnRow {
  return {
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
  };
}

export function createSupabaseSessionRepo(db: SupabaseClient = getSupabaseAdmin()): SessionRepo {
  return {
    async findInProgressSessionId(userId) {
      const { data, error } = await db
        .from('interview_sessions')
        .select('id')
        .eq('user_id', userId)
        .eq('status', 'in_progress')
        .maybeSingle();
      if (error) throw dbError('findInProgressSessionId', error.message);
      return data?.id ?? null;
    },

    async listSessionsStartedBetween(userId, startIso, endIso) {
      const { data, error } = await db
        .from('interview_sessions')
        .select('status, started_at')
        .eq('user_id', userId)
        .gte('started_at', startIso)
        .lt('started_at', endIso);
      if (error) throw dbError('listSessionsStartedBetween', error.message);
      return (data ?? []).map((r) => ({ status: r.status as SessionStatus, startedAt: r.started_at as string }));
    },

    async listSeenQuestionIds(userId, role, level) {
      const { data, error } = await db
        .from('session_questions')
        .select('question_id, interview_sessions!inner(user_id, role, level, status)')
        .eq('interview_sessions.user_id', userId)
        .eq('interview_sessions.role', role)
        .eq('interview_sessions.level', level)
        .neq('interview_sessions.status', 'cancelled');
      if (error) throw dbError('listSeenQuestionIds', error.message);
      return Array.from(new Set((data ?? []).map((r) => r.question_id as string)));
    },

    async listActiveQuestions(role, level) {
      const { data, error } = await db
        .from('questions')
        .select('id, prompt_text')
        .eq('role', role)
        .eq('level', level)
        .eq('is_active', true);
      if (error) throw dbError('listActiveQuestions', error.message);
      return (data ?? []).map((r) => ({ id: r.id as string, promptText: r.prompt_text as string }));
    },

    async createSession({ userId, role, level, targetQuestionCount, questionIds }) {
      const { data: session, error } = await db
        .from('interview_sessions')
        .insert({ user_id: userId, role, level, target_question_count: targetQuestionCount })
        .select('id')
        .single();
      if (error) {
        if (error.code === '23505') {
          throw new ApiError(
            'ACTIVE_SESSION_EXISTS',
            'Bạn đang có một buổi phỏng vấn chưa hoàn tất. Hãy tiếp tục buổi đang dở trước khi tạo buổi mới.',
            409
          );
        }
        throw dbError('createSession', error.message);
      }
      const rows = questionIds.map((questionId, idx) => ({
        session_id: session.id,
        question_id: questionId,
        order_index: idx + 1,
        status: idx === 0 ? 'in_progress' : 'pending',
      }));
      const { error: sqError } = await db.from('session_questions').insert(rows);
      if (sqError) {
        // Dọn phiên rỗng để không chiếm quota / khóa unique in_progress.
        await db.from('interview_sessions').delete().eq('id', session.id);
        throw dbError('createSession.session_questions', sqError.message);
      }
      return session.id as string;
    },

    async getSession(sessionId) {
      const { data, error } = await db
        .from('interview_sessions')
        .select(
          'id, user_id, role, level, target_question_count, status, answered_count, manual_regrade_count, finish_mode, started_at'
        )
        .eq('id', sessionId)
        .maybeSingle();
      if (error) throw dbError('getSession', error.message);
      if (!data) return null;
      const s = data as DbSession;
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
    },

    async listSessionQuestions(sessionId) {
      const { data, error } = await db
        .from('session_questions')
        .select('id, session_id, question_id, order_index, status, followup_count, off_topic_warned, low_citation_confidence, questions(prompt_text)')
        .eq('session_id', sessionId)
        .order('order_index', { ascending: true });
      if (error) throw dbError('listSessionQuestions', error.message);
      return ((data ?? []) as unknown as DbSessionQuestion[]).map((r) => {
        const q = Array.isArray(r.questions) ? r.questions[0] : r.questions;
        return {
          id: r.id,
          sessionId: r.session_id,
          questionId: r.question_id,
          orderIndex: r.order_index,
          status: r.status,
          followupCount: r.followup_count,
          offTopicWarned: r.off_topic_warned,
          lowCitationConfidence: r.low_citation_confidence,
          promptText: q?.prompt_text ?? '',
        };
      });
    },

    async listTurns(sessionId) {
      const { data, error } = await db
        .from('turns')
        .select(
          'id, session_id, session_question_id, turn_index, prompt_type, prompt_text, user_answer, ai_follow_up_question, grading_status, created_at'
        )
        .eq('session_id', sessionId)
        .order('turn_index', { ascending: true });
      if (error) throw dbError('listTurns', error.message);
      return ((data ?? []) as DbTurn[]).map(mapTurn);
    },

    async getKeyPoints(questionId) {
      const { data, error } = await db
        .from('question_key_points')
        .select('key_points')
        .eq('question_id', questionId)
        .maybeSingle();
      if (error) throw dbError('getKeyPoints', error.message);
      return (data?.key_points as string[] | undefined) ?? [];
    },

    async insertTurn(input) {
      const { data, error } = await db
        .from('turns')
        .insert({
          session_id: input.sessionId,
          session_question_id: input.sessionQuestionId,
          turn_index: input.turnIndex,
          prompt_type: input.promptType,
          prompt_text: input.promptText,
          user_answer: input.userAnswer,
        })
        .select(
          'id, session_id, session_question_id, turn_index, prompt_type, prompt_text, user_answer, ai_follow_up_question, grading_status, created_at'
        )
        .single();
      if (error) {
        if (error.code === '23505') {
          throw new ApiError('TURN_ALREADY_EXISTS', 'Lượt trả lời này đã được gửi trước đó.', 409);
        }
        throw dbError('insertTurn', error.message);
      }
      return mapTurn(data as DbTurn);
    },

    async updateTurn(turnId, patch) {
      const { error } = await db.from('turns').update(patch).eq('id', turnId);
      if (error) throw dbError('updateTurn', error.message);
    },

    async insertTurnGradings(rows) {
      if (rows.length === 0) return;
      const { error } = await db.from('turn_gradings').insert(
        rows.map((r) => ({
          turn_id: r.turnId,
          session_question_id: r.sessionQuestionId,
          attempt_number: r.attemptNumber,
          is_final_for_question: r.isFinalForQuestion,
          model_version: r.modelVersion,
          prompt_version: r.promptVersion,
          raw_scores: r.rawScores,
          raw_feedback: r.rawFeedback,
          raw_evidence_quotes: r.rawEvidenceQuotes,
          ai_next_action: r.aiNextAction,
          is_off_topic: r.isOffTopic,
          latency_ms: r.latencyMs,
        }))
      );
      if (error) throw dbError('insertTurnGradings', error.message);
    },

    async insertEvidenceQuotes(rows) {
      if (rows.length === 0) return;
      const { error } = await db.from('evidence_quotes').insert(
        rows.map((r) => ({
          session_question_id: r.sessionQuestionId,
          source_turn_id: r.sourceTurnId,
          criterion: r.criterion,
          feedback_text: r.feedbackText,
          original_quote: r.originalQuote,
          citation_status: r.citationStatus,
        }))
      );
      if (error) throw dbError('insertEvidenceQuotes', error.message);
    },

    async listFinalGradings(sessionId) {
      const { data, error } = await db
        .from('turn_gradings')
        .select('session_question_id, raw_scores, session_questions!inner(session_id)')
        .eq('session_questions.session_id', sessionId)
        .eq('is_final_for_question', true);
      if (error) throw dbError('listFinalGradings', error.message);
      return (data ?? []).map((r) => ({
        sessionQuestionId: r.session_question_id as string,
        rawScores: r.raw_scores as RubricScores,
      }));
    },

    async listEvidenceStatuses(sessionId) {
      const { data, error } = await db
        .from('evidence_quotes')
        .select('session_question_id, citation_status, session_questions!inner(session_id)')
        .eq('session_questions.session_id', sessionId);
      if (error) throw dbError('listEvidenceStatuses', error.message);
      return (data ?? []).map((r) => ({
        sessionQuestionId: r.session_question_id as string,
        citationStatus: r.citation_status as CitationStatus,
      }));
    },

    async listGradings(sessionId) {
      const { data, error } = await db
        .from('turn_gradings')
        .select(
          'turn_id, session_question_id, attempt_number, is_final_for_question, raw_scores, raw_feedback, raw_evidence_quotes, ai_next_action, is_off_topic, session_questions!inner(session_id)'
        )
        .eq('session_questions.session_id', sessionId);
      if (error) throw dbError('listGradings', error.message);
      return (data ?? []).map((r) => ({
        turnId: r.turn_id as string,
        sessionQuestionId: r.session_question_id as string,
        attemptNumber: r.attempt_number as number,
        isFinalForQuestion: r.is_final_for_question as boolean,
        rawScores: r.raw_scores as RubricScores,
        rawFeedback: r.raw_feedback as Record<Criterion, string>,
        rawEvidenceQuotes: r.raw_evidence_quotes as unknown,
        aiNextAction: r.ai_next_action as 'follow_up' | 'next_question',
        isOffTopic: r.is_off_topic as boolean,
      }));
    },

    async setFinalGrading(sessionQuestionId, turnId, attemptNumber) {
      const { error: clearError } = await db
        .from('turn_gradings')
        .update({ is_final_for_question: false })
        .eq('session_question_id', sessionQuestionId)
        .eq('is_final_for_question', true);
      if (clearError) throw dbError('setFinalGrading.clear', clearError.message);
      const { error } = await db
        .from('turn_gradings')
        .update({ is_final_for_question: true })
        .eq('turn_id', turnId)
        .eq('attempt_number', attemptNumber);
      if (error) throw dbError('setFinalGrading', error.message);
    },

    async deleteEvidenceForQuestion(sessionQuestionId) {
      const { error } = await db.from('evidence_quotes').delete().eq('session_question_id', sessionQuestionId);
      if (error) throw dbError('deleteEvidenceForQuestion', error.message);
    },

    async updateSession(sessionId, patch) {
      const { error } = await db.from('interview_sessions').update(patch).eq('id', sessionId);
      if (error) throw dbError('updateSession', error.message);
    },

    async updateSessionQuestion(id, patch) {
      const { error } = await db.from('session_questions').update(patch).eq('id', id);
      if (error) throw dbError('updateSessionQuestion', error.message);
    },
  };
}
