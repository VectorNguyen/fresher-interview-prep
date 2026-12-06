import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AnswerSeconds,
  AnswerSource,
  CitationStatus,
  Criterion,
  FinishMode,
  FlowVersion,
  InterviewLanguage,
  Level,
  QuestionSource,
  QuestionStatus,
  RubricScores,
  Role,
  SessionMode,
  SessionStatus,
  TargetQuestionCount,
  TurnGradingStatus,
  TurnPromptType,
} from '../../shared/types.js';
import type { GeneratedQuestionItem } from './aiQuestionGenerator.js';
import { ApiError } from './http.js';
import { getSupabaseAdmin } from './supabaseAdmin.js';

export interface SessionRow {
  id: string;
  userId: string;
  role: Role;
  level: Level;
  mode: SessionMode;
  language: InterviewLanguage;
  selectedSkills: string[];
  targetQuestionCount: TargetQuestionCount;
  answerSeconds: AnswerSeconds | null;
  flowVersion: FlowVersion;
  status: SessionStatus;
  answeredCount: number;
  manualRegradeCount: 0 | 1;
  finishMode: FinishMode | null;
  startedAt: string;
  completedAt: string | null;
  totalScore: number | null;
  avgAccuracy: number | null;
  avgStructure: number | null;
  avgExamples: number | null;
  validCitationRatio: number | null;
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
  promptVi: string | null;
  promptEn: string | null;
  source: QuestionSource;
  skillLabel: string | null;
  hintUsed: boolean;
  questionStartedAt: string | null;
  coveredKeyPoints: number[] | null;
  missingKeyPoints: number[] | null;
  finalAccuracy: number | null;
  finalStructure: number | null;
  finalExamples: number | null;
  finalScore: number | null;
}

export interface QuestionKnowledgeRow {
  questionId: string;
  keyPointsVi: string[];
  keyPointsEn: string[];
  hintVi: string | null;
  hintEn: string | null;
  sampleAnswerVi: string | null;
  sampleAnswerEn: string | null;
}

export interface EvidenceQuoteRow {
  sessionQuestionId: string;
  sourceTurnId: string | null;
  criterion: Criterion;
  feedbackText: string;
  originalQuote: string | null;
  citationStatus: CitationStatus;
}

export interface TurnRow {
  id: string;
  sessionId: string;
  sessionQuestionId: string;
  turnIndex: number;
  promptType: TurnPromptType;
  promptText: string;
  userAnswer: string;
  answerSource: AnswerSource;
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
  coveredKeyPoints?: number[] | null;
  missingKeyPoints?: number[] | null;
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
  hint_used?: boolean;
  question_started_at?: string | null;
  covered_key_points?: number[] | null;
  missing_key_points?: number[] | null;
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
  listSeenQuestionIds(userId: string, role: Role, level: Level): Promise<string[]>;
  listSeenQuestionIdsForUser(userId: string, level: Level): Promise<string[]>;
  listActiveQuestions(role: Role, level: Level): Promise<Array<{ id: string; promptText: string }>>;
  listActiveQuestionsBySkill(
    skillSlug: string,
    level: Level,
    language: InterviewLanguage
  ): Promise<Array<{ id: string; promptText: string }>>;
  insertAiGeneratedQuestions(input: {
    userId: string;
    role: Role;
    level: Level;
    language: InterviewLanguage;
    items: ReadonlyArray<GeneratedQuestionItem>;
  }): Promise<Array<{ id: string; skillLabel: string; promptText: string }>>;
  /** Tạo phiên + N câu (câu 1 `in_progress`). Ném ApiError 409 khi vi phạm unique 1 phiên `in_progress`. */
  createSession(input: {
    userId: string;
    role: Role;
    level: Level;
    mode: SessionMode;
    language: InterviewLanguage;
    selectedSkills: string[];
    targetQuestionCount: TargetQuestionCount;
    answerSeconds?: AnswerSeconds | null;
    flowVersion?: FlowVersion;
    questions: ReadonlyArray<{ questionId: string; skillLabel: string | null }>;
  }): Promise<string>;
  /** Ghi question_started_at một lần duy nhất (idempotent), trả về timestamp đã lưu. */
  markQuestionStarted(sessionQuestionId: string, startedAtIso: string): Promise<string>;
  getSession(sessionId: string): Promise<SessionRow | null>;
  listSessionQuestions(sessionId: string): Promise<SessionQuestionRow[]>;
  listTurns(sessionId: string): Promise<TurnRow[]>;
  getKeyPoints(questionId: string): Promise<string[]>;
  getQuestionKnowledge(questionId: string): Promise<QuestionKnowledgeRow>;
  listQuestionKnowledge(questionIds: ReadonlyArray<string>): Promise<Map<string, QuestionKnowledgeRow>>;
  listEvidenceQuotes(sessionId: string): Promise<EvidenceQuoteRow[]>;
  insertTurn(input: {
    id?: string;
    sessionId: string;
    sessionQuestionId: string;
    turnIndex: number;
    promptType: TurnPromptType;
    promptText: string;
    userAnswer: string;
    answerSource?: AnswerSource;
  }): Promise<TurnRow>;
  updateTurn(turnId: string, patch: TurnPatch): Promise<void>;
  insertTurnGradings(rows: TurnGradingInsert[]): Promise<void>;
  insertEvidenceQuotes(rows: EvidenceQuoteInsert[]): Promise<void>;
  listFinalGradings(
    sessionId: string
  ): Promise<
    Array<{
      sessionQuestionId: string;
      rawScores: RubricScores;
      coveredKeyPoints: number[] | null;
      missingKeyPoints: number[] | null;
    }>
  >;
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
  mode: SessionMode | null;
  language: InterviewLanguage | null;
  selected_skills: string[] | null;
  target_question_count: TargetQuestionCount;
  answer_seconds: AnswerSeconds | null;
  flow_version: FlowVersion | null;
  status: SessionStatus;
  answered_count: number;
  manual_regrade_count: 0 | 1;
  finish_mode: FinishMode | null;
  started_at: string;
  completed_at: string | null;
  total_score: number | string | null;
  avg_accuracy: number | string | null;
  avg_structure: number | string | null;
  avg_examples: number | string | null;
  valid_citation_ratio: number | string | null;
}

function toNumOrNull(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

interface DbQuestionJoin {
  prompt_text: string;
  prompt_vi?: string | null;
  prompt_en?: string | null;
  source?: QuestionSource | null;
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
  skill_label: string | null;
  hint_used: boolean | null;
  question_started_at: string | null;
  covered_key_points: number[] | null;
  missing_key_points: number[] | null;
  final_accuracy: number | null;
  final_structure: number | null;
  final_examples: number | null;
  final_score: number | string | null;
  questions: DbQuestionJoin | DbQuestionJoin[] | null;
}

interface DbTurn {
  id: string;
  session_id: string;
  session_question_id: string;
  turn_index: number;
  prompt_type: TurnPromptType;
  prompt_text: string;
  user_answer: string;
  answer_source?: AnswerSource | null;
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
    answerSource: t.answer_source ?? 'text',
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

    async listSeenQuestionIdsForUser(userId, level) {
      const { data, error } = await db
        .from('session_questions')
        .select('question_id, interview_sessions!inner(user_id, level, status)')
        .eq('interview_sessions.user_id', userId)
        .eq('interview_sessions.level', level)
        .neq('interview_sessions.status', 'cancelled');
      if (error) throw dbError('listSeenQuestionIdsForUser', error.message);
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

    async listActiveQuestionsBySkill(skillSlug, level, language) {
      let query = db
        .from('question_skills')
        .select(
          'question_id, skills!inner(slug), questions!inner(id, prompt_text, prompt_vi, prompt_en, level, is_active, source)'
        )
        .eq('skills.slug', skillSlug)
        .eq('questions.level', level)
        .eq('questions.is_active', true)
        .eq('questions.source', 'curated');
      if (language === 'en') {
        query = query.not('questions.prompt_en', 'is', null);
      }
      const { data, error } = await query;
      if (error) throw dbError('listActiveQuestionsBySkill', error.message);
      return (data ?? []).map((row) => {
        const qRaw = (row as { questions: DbQuestionJoin | DbQuestionJoin[] }).questions;
        const q = Array.isArray(qRaw) ? qRaw[0] : qRaw;
        const text = language === 'en' ? q?.prompt_en || q?.prompt_text || '' : q?.prompt_vi || q?.prompt_text || '';
        return { id: row.question_id as string, promptText: text };
      });
    },

    async insertAiGeneratedQuestions({ userId, role, level, language, items }) {
      if (items.length === 0) return [];
      const qRows = items.map((item) => ({
        slug: `ai-${randomUUID()}`,
        role,
        level,
        topic: item.skillLabel,
        prompt_text: item.prompt,
        prompt_vi: language === 'vi' ? item.prompt : null,
        prompt_en: language === 'en' ? item.prompt : null,
        source: 'ai_generated' as const,
        custom_skill_name: item.skillLabel,
        created_by: userId,
        is_active: false,
      }));
      const { data: insertedQuestions, error: qError } = await db
        .from('questions')
        .insert(qRows)
        .select('id, custom_skill_name, prompt_text');
      if (qError || !insertedQuestions || insertedQuestions.length !== items.length) {
        throw dbError('insertAiGeneratedQuestions.questions', qError?.message ?? 'inserted count mismatch');
      }

      const kpRows = insertedQuestions.map((row, idx) => {
        const item = items[idx];
        return {
          question_id: row.id as string,
          key_points: item.keyPoints,
          key_points_vi: language === 'vi' ? item.keyPoints : null,
          key_points_en: language === 'en' ? item.keyPoints : null,
          hint_vi: language === 'vi' ? item.hint : null,
          hint_en: language === 'en' ? item.hint : null,
          sample_answer_vi: language === 'vi' ? item.sampleAnswer : null,
          sample_answer_en: language === 'en' ? item.sampleAnswer : null,
        };
      });
      const { error: kpError } = await db.from('question_key_points').insert(kpRows);
      if (kpError) {
        await db
          .from('questions')
          .delete()
          .in(
            'id',
            insertedQuestions.map((r) => r.id as string)
          );
        throw dbError('insertAiGeneratedQuestions.key_points', kpError.message);
      }

      return insertedQuestions.map((row, idx) => ({
        id: row.id as string,
        skillLabel: items[idx].skillLabel,
        promptText: items[idx].prompt,
      }));
    },

    async createSession({
      userId,
      role,
      level,
      mode,
      language,
      selectedSkills,
      targetQuestionCount,
      answerSeconds,
      flowVersion,
      questions,
    }) {
      const { data: session, error } = await db
        .from('interview_sessions')
        .insert({
          user_id: userId,
          role,
          level,
          mode,
          language,
          selected_skills: selectedSkills,
          target_question_count: targetQuestionCount,
          answer_seconds: answerSeconds ?? 60,
          flow_version: flowVersion ?? 'v3',
        })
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
      const rows = questions.map((item, idx) => ({
        session_id: session.id,
        question_id: item.questionId,
        order_index: idx + 1,
        status: idx === 0 ? 'in_progress' : 'pending',
        skill_label: item.skillLabel,
      }));
      const { error: sqError } = await db.from('session_questions').insert(rows);
      if (sqError) {
        await db.from('interview_sessions').delete().eq('id', session.id);
        throw dbError('createSession.session_questions', sqError.message);
      }
      return session.id as string;
    },

    async markQuestionStarted(sessionQuestionId, startedAtIso) {
      await db
        .from('session_questions')
        .update({ question_started_at: startedAtIso })
        .eq('id', sessionQuestionId)
        .is('question_started_at', null);
      const { data, error } = await db
        .from('session_questions')
        .select('question_started_at')
        .eq('id', sessionQuestionId)
        .single();
      if (error || !data?.question_started_at) {
        throw dbError('markQuestionStarted', error?.message ?? 'missing question_started_at');
      }
      return data.question_started_at as string;
    },

    async getSession(sessionId) {
      const { data, error } = await db
        .from('interview_sessions')
        .select(
          'id, user_id, role, level, mode, language, selected_skills, target_question_count, answer_seconds, flow_version, status, answered_count, manual_regrade_count, finish_mode, started_at, completed_at, total_score, avg_accuracy, avg_structure, avg_examples, valid_citation_ratio'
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
        mode: s.mode ?? 'exam',
        language: s.language ?? 'vi',
        selectedSkills: s.selected_skills ?? [],
        targetQuestionCount: s.target_question_count,
        answerSeconds: s.answer_seconds ?? null,
        flowVersion: s.flow_version ?? 'v2',
        status: s.status,
        answeredCount: s.answered_count,
        manualRegradeCount: s.manual_regrade_count,
        finishMode: s.finish_mode,
        startedAt: s.started_at,
        completedAt: s.completed_at ?? null,
        totalScore: toNumOrNull(s.total_score),
        avgAccuracy: toNumOrNull(s.avg_accuracy),
        avgStructure: toNumOrNull(s.avg_structure),
        avgExamples: toNumOrNull(s.avg_examples),
        validCitationRatio: toNumOrNull(s.valid_citation_ratio),
      };
    },

    async listSessionQuestions(sessionId) {
      const { data, error } = await db
        .from('session_questions')
        .select(
          'id, session_id, question_id, order_index, status, followup_count, off_topic_warned, low_citation_confidence, skill_label, hint_used, question_started_at, covered_key_points, missing_key_points, final_accuracy, final_structure, final_examples, final_score, questions(prompt_text, prompt_vi, prompt_en, source)'
        )
        .eq('session_id', sessionId)
        .order('order_index', { ascending: true });
      if (error) throw dbError('listSessionQuestions', error.message);
      return ((data ?? []) as unknown as DbSessionQuestion[]).map((r) => {
        const q = Array.isArray(r.questions) ? r.questions[0] : r.questions;
        const parsedScore =
          r.final_score === null || r.final_score === undefined ? null : Number(r.final_score);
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
          promptVi: q?.prompt_vi ?? q?.prompt_text ?? null,
          promptEn: q?.prompt_en ?? null,
          source: q?.source ?? 'curated',
          skillLabel: r.skill_label ?? null,
          hintUsed: Boolean(r.hint_used),
          questionStartedAt: r.question_started_at ?? null,
          coveredKeyPoints: r.covered_key_points ?? null,
          missingKeyPoints: r.missing_key_points ?? null,
          finalAccuracy: r.final_accuracy ?? null,
          finalStructure: r.final_structure ?? null,
          finalExamples: r.final_examples ?? null,
          finalScore: parsedScore !== null && Number.isFinite(parsedScore) ? parsedScore : null,
        };
      });
    },

    async listTurns(sessionId) {
      const { data, error } = await db
        .from('turns')
        .select(
          'id, session_id, session_question_id, turn_index, prompt_type, prompt_text, user_answer, answer_source, ai_follow_up_question, grading_status, created_at'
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

    async getQuestionKnowledge(questionId) {
      const { data, error } = await db
        .from('question_key_points')
        .select('question_id, key_points, key_points_vi, key_points_en, hint_vi, hint_en, sample_answer_vi, sample_answer_en')
        .eq('question_id', questionId)
        .maybeSingle();
      if (error) throw dbError('getQuestionKnowledge', error.message);
      const legacy = (data?.key_points as string[] | undefined) ?? [];
      return {
        questionId,
        keyPointsVi: (data?.key_points_vi as string[] | null | undefined) ?? legacy,
        keyPointsEn: (data?.key_points_en as string[] | null | undefined) ?? [],
        hintVi: (data?.hint_vi as string | null | undefined) ?? null,
        hintEn: (data?.hint_en as string | null | undefined) ?? null,
        sampleAnswerVi: (data?.sample_answer_vi as string | null | undefined) ?? null,
        sampleAnswerEn: (data?.sample_answer_en as string | null | undefined) ?? null,
      };
    },

    async listQuestionKnowledge(questionIds) {
      const unique = Array.from(new Set(questionIds));
      const map = new Map<string, QuestionKnowledgeRow>();
      if (unique.length === 0) return map;
      const { data, error } = await db
        .from('question_key_points')
        .select('question_id, key_points, key_points_vi, key_points_en, hint_vi, hint_en, sample_answer_vi, sample_answer_en')
        .in('question_id', unique);
      if (error) throw dbError('listQuestionKnowledge', error.message);
      for (const row of data ?? []) {
        const legacy = (row.key_points as string[] | undefined) ?? [];
        const qid = row.question_id as string;
        map.set(qid, {
          questionId: qid,
          keyPointsVi: (row.key_points_vi as string[] | null | undefined) ?? legacy,
          keyPointsEn: (row.key_points_en as string[] | null | undefined) ?? [],
          hintVi: (row.hint_vi as string | null | undefined) ?? null,
          hintEn: (row.hint_en as string | null | undefined) ?? null,
          sampleAnswerVi: (row.sample_answer_vi as string | null | undefined) ?? null,
          sampleAnswerEn: (row.sample_answer_en as string | null | undefined) ?? null,
        });
      }
      return map;
    },

    async listEvidenceQuotes(sessionId) {
      const { data, error } = await db
        .from('evidence_quotes')
        .select(
          'session_question_id, source_turn_id, criterion, feedback_text, original_quote, citation_status, session_questions!inner(session_id)'
        )
        .eq('session_questions.session_id', sessionId);
      if (error) throw dbError('listEvidenceQuotes', error.message);
      return (data ?? []).map((r) => ({
        sessionQuestionId: r.session_question_id as string,
        sourceTurnId: (r.source_turn_id as string | null) ?? null,
        criterion: r.criterion as Criterion,
        feedbackText: r.feedback_text as string,
        originalQuote: (r.original_quote as string | null) ?? null,
        citationStatus: r.citation_status as CitationStatus,
      }));
    },

    async insertTurn(input) {
      const { data, error } = await db
        .from('turns')
        .insert({
          ...(input.id ? { id: input.id } : {}),
          session_id: input.sessionId,
          session_question_id: input.sessionQuestionId,
          turn_index: input.turnIndex,
          prompt_type: input.promptType,
          prompt_text: input.promptText,
          user_answer: input.userAnswer,
          answer_source: input.answerSource ?? 'text',
        })
        .select(
          'id, session_id, session_question_id, turn_index, prompt_type, prompt_text, user_answer, answer_source, ai_follow_up_question, grading_status, created_at'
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
          covered_key_points: r.coveredKeyPoints ?? null,
          missing_key_points: r.missingKeyPoints ?? null,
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
        .select('session_question_id, raw_scores, covered_key_points, missing_key_points, session_questions!inner(session_id)')
        .eq('session_questions.session_id', sessionId)
        .eq('is_final_for_question', true);
      if (error) throw dbError('listFinalGradings', error.message);
      return (data ?? []).map((r) => ({
        sessionQuestionId: r.session_question_id as string,
        rawScores: r.raw_scores as RubricScores,
        coveredKeyPoints: (r.covered_key_points as number[] | null | undefined) ?? null,
        missingKeyPoints: (r.missing_key_points as number[] | null | undefined) ?? null,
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
