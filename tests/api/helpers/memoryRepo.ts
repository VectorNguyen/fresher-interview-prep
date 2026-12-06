import { randomUUID } from 'node:crypto';
import type { GeneratedQuestionItem } from '../../../api/_lib/aiQuestionGenerator';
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
  AnswerSeconds,
  AnswerSource,
  CitationStatus,
  FinishMode,
  FlowVersion,
  InterviewLanguage,
  Level,
  QuestionSource,
  QuestionStatus,
  Role,
  SessionMode,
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
  promptVi: string | null;
  promptEn: string | null;
  keyPoints: string[];
  keyPointsVi: string[] | null;
  keyPointsEn: string[] | null;
  hintVi: string | null;
  hintEn: string | null;
  sampleAnswerVi: string | null;
  sampleAnswerEn: string | null;
  source: QuestionSource;
  skillSlugs: string[];
  customSkillName: string | null;
  createdBy: string | null;
  isActive: boolean;
}

export interface MemSession {
  id: string;
  user_id: string;
  role: Role;
  level: Level;
  mode: SessionMode;
  language: InterviewLanguage;
  selected_skills: string[];
  target_question_count: TargetQuestionCount;
  answer_seconds: AnswerSeconds | null;
  flow_version: FlowVersion;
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
  skill_label: string | null;
  hint_used: boolean;
  question_started_at: string | null;
  covered_key_points: number[] | null;
  missing_key_points: number[] | null;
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
  answer_source: AnswerSource;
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
    const added: MemQuestion[] = Array.from({ length: count }, (_, i) => {
      const promptVi = `Câu hỏi ${role}-${level} số ${i + 1}: hãy giải thích khái niệm?`;
      return {
        id: randomUUID(),
        role,
        level,
        promptText: promptVi,
        promptVi,
        promptEn: `[EN] Question ${role}-${level} #${i + 1}: explain the core concept?`,
        keyPoints: [`Ý chính ${i + 1}`],
        keyPointsVi: [`Ý chính ${i + 1}`],
        keyPointsEn: [`Key point ${i + 1}`],
        hintVi: `Gợi ý ngắn cho câu ${i + 1}.`,
        hintEn: `Short hint for question ${i + 1}.`,
        sampleAnswerVi: `Đáp án tham khảo chuẩn cho câu ${i + 1}.`,
        sampleAnswerEn: `Reference sample answer for question ${i + 1}.`,
        source: 'curated',
        skillSlugs: [],
        customSkillName: null,
        createdBy: null,
        isActive: true,
      };
    });
    this.questions.push(...added);
    return added;
  }

  addSkillQuestions(skillSlug: string, level: Level, count: number, role: Role = 'fullstack'): MemQuestion[] {
    const added: MemQuestion[] = Array.from({ length: count }, (_, i) => {
      const promptVi = `[VI] Câu hỏi ${skillSlug}-${level} #${i + 1}: trình bày cơ chế và ví dụ?`;
      const promptEn = `[EN] Question ${skillSlug}-${level} #${i + 1}: explain the mechanism and example?`;
      return {
        id: randomUUID(),
        role,
        level,
        promptText: promptVi,
        promptVi,
        promptEn,
        keyPoints: [`Ý chính ${skillSlug} #${i + 1}`],
        keyPointsVi: [`Ý chính ${skillSlug} #${i + 1}`, `Ví dụ thực tế ${skillSlug}`],
        keyPointsEn: [`Key point ${skillSlug} #${i + 1}`, `Practical ${skillSlug} example`],
        hintVi: `Gợi ý hướng tư duy cho ${skillSlug} câu ${i + 1}.`,
        hintEn: `Directional hint for ${skillSlug} question ${i + 1}.`,
        sampleAnswerVi: `Đáp án chuẩn chi tiết cho ${skillSlug} câu ${i + 1}.`,
        sampleAnswerEn: `Concise reference answer for ${skillSlug} question ${i + 1}.`,
        source: 'curated',
        skillSlugs: [skillSlug],
        customSkillName: null,
        createdBy: null,
        isActive: true,
      };
    });
    this.questions.push(...added);
    return added;
  }

  addSession(partial: Partial<MemSession> & { user_id: string }): MemSession {
    const s: MemSession = {
      id: randomUUID(),
      role: 'backend',
      level: 'intern',
      mode: 'exam',
      language: 'vi',
      selected_skills: [],
      target_question_count: 3,
      answer_seconds: null,
      flow_version: 'v2',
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

  async listSeenQuestionIds(userId: string, role: Role, level: Level) {
    const sessionIds = new Set(
      this.sessions
        .filter((s) => s.user_id === userId && s.role === role && s.level === level && s.status !== 'cancelled')
        .map((s) => s.id)
    );
    return this.sessionQuestions.filter((sq) => sessionIds.has(sq.session_id)).map((sq) => sq.question_id);
  }

  async listSeenQuestionIdsForUser(userId: string, level: Level) {
    const sessionIds = new Set(
      this.sessions
        .filter((s) => s.user_id === userId && s.level === level && s.status !== 'cancelled')
        .map((s) => s.id)
    );
    return this.sessionQuestions.filter((sq) => sessionIds.has(sq.session_id)).map((sq) => sq.question_id);
  }

  async listActiveQuestions(role: Role, level: Level) {
    return this.questions
      .filter((q) => q.role === role && q.level === level && q.isActive)
      .map((q) => ({ id: q.id, promptText: q.promptText }));
  }

  async listActiveQuestionsBySkill(skillSlug: string, level: Level, language: InterviewLanguage) {
    return this.questions
      .filter(
        (q) =>
          q.isActive &&
          q.source === 'curated' &&
          q.level === level &&
          q.skillSlugs.includes(skillSlug) &&
          (language === 'vi' || q.promptEn !== null)
      )
      .map((q) => ({
        id: q.id,
        promptText: language === 'en' ? q.promptEn ?? q.promptText : q.promptVi ?? q.promptText,
      }));
  }

  async insertAiGeneratedQuestions(input: {
    userId: string;
    role: Role;
    level: Level;
    language: InterviewLanguage;
    items: ReadonlyArray<GeneratedQuestionItem>;
  }) {
    const created = input.items.map((item) => {
      const q: MemQuestion = {
        id: randomUUID(),
        role: input.role,
        level: input.level,
        promptText: item.prompt,
        promptVi: input.language === 'vi' ? item.prompt : null,
        promptEn: input.language === 'en' ? item.prompt : null,
        keyPoints: item.keyPoints,
        keyPointsVi: input.language === 'vi' ? item.keyPoints : null,
        keyPointsEn: input.language === 'en' ? item.keyPoints : null,
        hintVi: input.language === 'vi' ? item.hint : null,
        hintEn: input.language === 'en' ? item.hint : null,
        sampleAnswerVi: input.language === 'vi' ? item.sampleAnswer : null,
        sampleAnswerEn: input.language === 'en' ? item.sampleAnswer : null,
        source: 'ai_generated',
        skillSlugs: [],
        customSkillName: item.skillLabel,
        createdBy: input.userId,
        isActive: false,
      };
      this.questions.push(q);
      return { id: q.id, skillLabel: item.skillLabel, promptText: item.prompt };
    });
    return created;
  }

  async createSession(input: {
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
  }) {
    if (await this.findInProgressSessionId(input.userId)) {
      throw new ApiError('ACTIVE_SESSION_EXISTS', 'dup', 409);
    }
    const s = this.addSession({
      user_id: input.userId,
      role: input.role,
      level: input.level,
      mode: input.mode,
      language: input.language,
      selected_skills: [...input.selectedSkills],
      target_question_count: input.targetQuestionCount,
      answer_seconds: input.answerSeconds ?? null,
      flow_version: input.flowVersion ?? 'v2',
      status: 'in_progress',
    });
    input.questions.forEach((item, idx) => {
      this.sessionQuestions.push({
        id: randomUUID(),
        session_id: s.id,
        question_id: item.questionId,
        order_index: idx + 1,
        status: idx === 0 ? 'in_progress' : 'pending',
        followup_count: 0,
        off_topic_warned: false,
        low_citation_confidence: false,
        skill_label: item.skillLabel,
        hint_used: false,
        question_started_at: null,
        covered_key_points: null,
        missing_key_points: null,
        final_accuracy: null,
        final_structure: null,
        final_examples: null,
        final_score: null,
      });
    });
    return s.id;
  }

  async markQuestionStarted(sessionQuestionId: string, startedAtIso: string) {
    const sq = this.sessionQuestions.find((x) => x.id === sessionQuestionId);
    if (!sq) throw new Error('sq not found');
    if (!sq.question_started_at) {
      sq.question_started_at = startedAtIso;
    }
    return sq.question_started_at;
  }

  async getSession(sessionId: string) {
    const s = this.sessions.find((x) => x.id === sessionId);
    if (!s) return null;
    return {
      id: s.id,
      userId: s.user_id,
      role: s.role,
      level: s.level,
      mode: s.mode,
      language: s.language,
      selectedSkills: s.selected_skills,
      targetQuestionCount: s.target_question_count,
      answerSeconds: s.answer_seconds,
      flowVersion: s.flow_version,
      status: s.status,
      answeredCount: s.answered_count,
      manualRegradeCount: s.manual_regrade_count,
      finishMode: s.finish_mode,
      startedAt: s.started_at,
      completedAt: s.completed_at,
      totalScore: s.total_score,
      avgAccuracy: s.avg_accuracy,
      avgStructure: s.avg_structure,
      avgExamples: s.avg_examples,
      validCitationRatio: s.valid_citation_ratio,
    };
  }

  async listSessionQuestions(sessionId: string) {
    return this.sessionQuestions
      .filter((sq) => sq.session_id === sessionId)
      .sort((a, b) => a.order_index - b.order_index)
      .map((sq) => {
        const q = this.questions.find((x) => x.id === sq.question_id);
        return {
          id: sq.id,
          sessionId: sq.session_id,
          questionId: sq.question_id,
          orderIndex: sq.order_index,
          status: sq.status,
          followupCount: sq.followup_count,
          offTopicWarned: sq.off_topic_warned,
          lowCitationConfidence: sq.low_citation_confidence,
          promptText: q?.promptText ?? '',
          promptVi: q?.promptVi ?? q?.promptText ?? null,
          promptEn: q?.promptEn ?? null,
          source: q?.source ?? 'curated',
          skillLabel: sq.skill_label,
          hintUsed: sq.hint_used,
          questionStartedAt: sq.question_started_at,
          coveredKeyPoints: sq.covered_key_points,
          missingKeyPoints: sq.missing_key_points,
          finalAccuracy: sq.final_accuracy,
          finalStructure: sq.final_structure,
          finalExamples: sq.final_examples,
          finalScore: sq.final_score,
        };
      });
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
        answerSource: t.answer_source,
        aiFollowUpQuestion: t.ai_follow_up_question,
        gradingStatus: t.grading_status,
        createdAt: t.created_at,
      }));
  }

  async getKeyPoints(questionId: string) {
    this.log.push('getKeyPoints');
    return this.questions.find((q) => q.id === questionId)?.keyPoints ?? [];
  }

  async getQuestionKnowledge(questionId: string) {
    this.log.push('getKeyPoints');
    const q = this.questions.find((x) => x.id === questionId);
    return {
      questionId,
      keyPointsVi: q?.keyPointsVi ?? q?.keyPoints ?? [],
      keyPointsEn: q?.keyPointsEn ?? [],
      hintVi: q?.hintVi ?? null,
      hintEn: q?.hintEn ?? null,
      sampleAnswerVi: q?.sampleAnswerVi ?? null,
      sampleAnswerEn: q?.sampleAnswerEn ?? null,
    };
  }

  async listQuestionKnowledge(questionIds: ReadonlyArray<string>) {
    const map = new Map<
      string,
      {
        questionId: string;
        keyPointsVi: string[];
        keyPointsEn: string[];
        hintVi: string | null;
        hintEn: string | null;
        sampleAnswerVi: string | null;
        sampleAnswerEn: string | null;
      }
    >();
    for (const qid of new Set(questionIds)) {
      const q = this.questions.find((x) => x.id === qid);
      if (q) {
        map.set(qid, {
          questionId: qid,
          keyPointsVi: q.keyPointsVi ?? q.keyPoints,
          keyPointsEn: q.keyPointsEn ?? [],
          hintVi: q.hintVi,
          hintEn: q.hintEn,
          sampleAnswerVi: q.sampleAnswerVi,
          sampleAnswerEn: q.sampleAnswerEn,
        });
      }
    }
    return map;
  }

  async listEvidenceQuotes(sessionId: string) {
    const sqIds = new Set(this.sessionQuestions.filter((sq) => sq.session_id === sessionId).map((sq) => sq.id));
    return this.evidence
      .filter((e) => sqIds.has(e.sessionQuestionId))
      .map((e) => ({
        sessionQuestionId: e.sessionQuestionId,
        sourceTurnId: e.sourceTurnId,
        criterion: e.criterion,
        feedbackText: e.feedbackText,
        originalQuote: e.originalQuote,
        citationStatus: e.citationStatus,
      }));
  }

  async insertTurn(input: {
    id?: string;
    sessionId: string;
    sessionQuestionId: string;
    turnIndex: number;
    promptType: TurnPromptType;
    promptText: string;
    userAnswer: string;
    answerSource?: AnswerSource;
  }) {
    if (
      (input.id && this.turns.some((t) => t.id === input.id)) ||
      this.turns.some((t) => t.session_question_id === input.sessionQuestionId && t.turn_index === input.turnIndex)
    ) {
      throw new ApiError('TURN_ALREADY_EXISTS', 'dup', 409);
    }
    this.log.push('insertTurn');
    const t: MemTurn = {
      id: input.id ?? randomUUID(),
      session_id: input.sessionId,
      session_question_id: input.sessionQuestionId,
      turn_index: input.turnIndex,
      prompt_type: input.promptType,
      prompt_text: input.promptText,
      user_answer: input.userAnswer,
      answer_source: input.answerSource ?? 'text',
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
      .map((g) => ({
        sessionQuestionId: g.sessionQuestionId,
        rawScores: g.rawScores,
        coveredKeyPoints: g.coveredKeyPoints ?? null,
        missingKeyPoints: g.missingKeyPoints ?? null,
      }));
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
      // Mô phỏng trigger V2 enforce_no_scores_while_active.
      const parent = this.sessions.find((s) => s.id === sq.session_id)!;
      const nextStatus = patch.status ?? sq.status;
      const allowedPractice =
        parent.status === 'in_progress' && parent.mode === 'practice' && nextStatus === 'answered';
      if (parent.status !== 'completed' && parent.status !== 'ended_early' && !allowedPractice) {
        throw new Error('Cannot persist final question scores while parent session is active');
      }
    }
    Object.assign(sq, patch);
  }
}
