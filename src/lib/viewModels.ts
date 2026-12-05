import type {
  CitationStatus,
  Criterion,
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
  VerifiedEvidenceItem,
} from '../../shared/types';

// ---------------------------------------------------------------------------
// Kiểu dữ liệu trả về từ API của chính ứng dụng
// ---------------------------------------------------------------------------

export interface TurnView {
  id: string;
  turnIndex: number;
  promptType: TurnPromptType;
  promptText: string;
  userAnswer: string;
  aiFollowUpQuestion: string | null;
  gradingStatus: TurnGradingStatus;
  createdAt: string;
}

export interface PracticeFeedbackView {
  score100: number;
  criteria100: {
    accuracy: number;
    structure: number;
    examples: number;
  };
  evidence: VerifiedEvidenceItem[];
  lowCitationConfidence: boolean;
  referenceAnswer: {
    keyPoints: string[];
    sampleAnswer: string | null;
  };
  hintUsed: boolean;
}

export interface SessionQuestionView {
  id: string;
  orderIndex: number;
  promptText: string | null;
  status: QuestionStatus;
  followupCount: number;
  skillLabel?: string | null;
  source?: QuestionSource;
  hintUsed?: boolean;
  hintText?: string | null;
  practiceFeedback?: PracticeFeedbackView | null;
  turns: TurnView[];
}

export interface SessionView {
  session: {
    id: string;
    role: Role;
    level: Level;
    mode?: SessionMode;
    language?: InterviewLanguage;
    selectedSkills?: string[];
    targetQuestionCount: TargetQuestionCount;
    status: SessionStatus;
    answeredCount: number;
    startedAt: string;
  };
  questions: SessionQuestionView[];
}

export interface CreateSessionResponse {
  sessionId: string;
}

export type AnswerResponse =
  | { turnId: string; outcome: 'follow_up'; followUpQuestion: string }
  | { turnId: string; outcome: 'next_question'; practiceFeedback?: PracticeFeedbackView }
  | { turnId: string; outcome: 'ready_to_finish'; practiceFeedback?: PracticeFeedbackView };

// ---------------------------------------------------------------------------
// Màn Phỏng vấn: xác định đúng vị trí đang dở từ dữ liệu Postgres (AC-13)
// ---------------------------------------------------------------------------

export type InterviewPosition =
  | { kind: 'finished' }
  | { kind: 'ready_to_finish' }
  | {
      kind: 'answering';
      question: SessionQuestionView;
      questionNumber: number;
      totalQuestions: number;
      /** Câu đang cần trả lời: câu chính hoặc follow-up mới nhất. */
      currentPrompt: string;
      currentPromptType: TurnPromptType;
      /** Các lượt đã chấm xong của câu hiện tại (để hiện lại hội thoại). */
      completedTurns: TurnView[];
      /** Lượt đã lưu nhưng chưa chấm được — chỉ cho phép "Thử lại". */
      pendingTurn: TurnView | null;
    };

export function deriveInterviewPosition(view: SessionView): InterviewPosition {
  if (view.session.status !== 'in_progress') return { kind: 'finished' };

  const ordered = [...view.questions].sort((a, b) => a.orderIndex - b.orderIndex);
  const current = ordered.find((q) => q.status === 'in_progress');

  if (!current) {
    const allDone = ordered.length > 0 && ordered.every(
        (q) => q.status === 'answered' || q.status === 'skipped' || q.status === 'ungraded'
      );
    return allDone ? { kind: 'ready_to_finish' } : { kind: 'finished' };
  }

  const turns = [...current.turns].sort((a, b) => a.turnIndex - b.turnIndex);
  const latest = turns[turns.length - 1];
  const pendingTurn = latest && latest.gradingStatus !== 'graded' ? latest : null;
  const completedTurns = pendingTurn ? turns.slice(0, -1) : turns;

  let currentPrompt = current.promptText ?? '';
  let currentPromptType: TurnPromptType = 'main';
  if (pendingTurn) {
    currentPrompt = pendingTurn.promptText;
    currentPromptType = pendingTurn.promptType;
  } else if (latest?.aiFollowUpQuestion) {
    currentPrompt = latest.aiFollowUpQuestion;
    currentPromptType = 'follow_up';
  }

  return {
    kind: 'answering',
    question: current,
    questionNumber: current.orderIndex,
    totalQuestions: view.session.targetQuestionCount,
    currentPrompt,
    currentPromptType,
    completedTurns,
    pendingTurn,
  };
}

export function validateAnswerText(text: string, minLength: number): string | null {
  if (text.trim().length < minLength) {
    return `Câu trả lời cần tối thiểu ${minLength} ký tự. Hãy nhập chi tiết hơn hoặc bấm 'Bỏ qua câu'.`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Màn Setup: kiểm tra buổi đang làm dở (không giới hạn số buổi/ngày theo V2)
// ---------------------------------------------------------------------------

export interface SessionListRow {
  id: string;
  role: Role;
  level: Level;
  mode?: SessionMode;
  language?: InterviewLanguage;
  selected_skills?: string[];
  target_question_count: TargetQuestionCount;
  answered_count: number;
  status: SessionStatus;
  total_score: number | string | null;
  started_at: string;
  completed_at: string | null;
}

export interface SetupState {
  activeSession: SessionListRow | null;
}

export function computeSetupState(rows: ReadonlyArray<SessionListRow>): SetupState {
  return {
    activeSession: rows.find((r) => r.status === 'in_progress') ?? null,
  };
}

// ---------------------------------------------------------------------------
// Màn Báo cáo: dữ liệu đọc thẳng từ Supabase qua RLS
// ---------------------------------------------------------------------------

/** Postgres numeric trả về dạng chuỗi qua PostgREST — chuẩn hóa về number. */
export function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export interface ReportSessionRow extends SessionListRow {
  avg_accuracy: number | string | null;
  avg_structure: number | string | null;
  avg_examples: number | string | null;
  valid_citation_ratio: number | string | null;
  manual_regrade_count: number;
}

export interface ReportQuestionRow {
  id: string;
  order_index: number;
  status: QuestionStatus;
  final_accuracy: number | null;
  final_structure: number | null;
  final_examples: number | null;
  final_score: number | string | null;
  low_citation_confidence: boolean;
  questions: { prompt_text: string } | { prompt_text: string }[] | null;
}

export interface ReportEvidenceRow {
  session_question_id: string;
  criterion: Criterion;
  feedback_text: string;
  original_quote: string | null;
  citation_status: CitationStatus;
}

export interface ReportEvidence {
  criterion: Criterion;
  feedbackText: string;
  originalQuote: string | null;
  citationStatus: CitationStatus;
}

export interface ReportQuestion {
  id: string;
  orderIndex: number;
  promptText: string;
  status: QuestionStatus;
  accuracy: number;
  structure: number;
  examples: number;
  score: number;
  lowCitationConfidence: boolean;
  evidence: ReportEvidence[];
}

export interface ReportView {
  sessionId: string;
  role: Role;
  level: Level;
  status: SessionStatus;
  answeredCount: number;
  targetQuestionCount: TargetQuestionCount;
  totalScore: number | null;
  avgAccuracy: number | null;
  avgStructure: number | null;
  avgExamples: number | null;
  validCitationRatio: number | null;
  manualRegradeCount: number;
  startedAt: string;
  completedAt: string | null;
  questions: ReportQuestion[];
}

const CRITERION_ORDER: Criterion[] = ['accuracy', 'structure', 'examples'];

function promptOf(row: ReportQuestionRow): string {
  const q = Array.isArray(row.questions) ? row.questions[0] : row.questions;
  return q?.prompt_text ?? '';
}

export function buildReportView(
  session: ReportSessionRow,
  questions: ReadonlyArray<ReportQuestionRow>,
  evidence: ReadonlyArray<ReportEvidenceRow>
): ReportView {
  return {
    sessionId: session.id,
    role: session.role,
    level: session.level,
    status: session.status,
    answeredCount: session.answered_count,
    targetQuestionCount: session.target_question_count,
    totalScore: toNumberOrNull(session.total_score),
    avgAccuracy: toNumberOrNull(session.avg_accuracy),
    avgStructure: toNumberOrNull(session.avg_structure),
    avgExamples: toNumberOrNull(session.avg_examples),
    validCitationRatio: toNumberOrNull(session.valid_citation_ratio),
    manualRegradeCount: session.manual_regrade_count ?? 0,
    startedAt: session.started_at,
    completedAt: session.completed_at,
    questions: [...questions]
      .sort((a, b) => a.order_index - b.order_index)
      .map((q) => ({
        id: q.id,
        orderIndex: q.order_index,
        promptText: promptOf(q),
        status: q.status,
        accuracy: q.final_accuracy ?? 0,
        structure: q.final_structure ?? 0,
        examples: q.final_examples ?? 0,
        score: toNumberOrNull(q.final_score) ?? 0,
        lowCitationConfidence: q.low_citation_confidence,
        evidence: evidence
          .filter((e) => e.session_question_id === q.id)
          .sort((a, b) => CRITERION_ORDER.indexOf(a.criterion) - CRITERION_ORDER.indexOf(b.criterion))
          .map((e) => ({
            criterion: e.criterion,
            feedbackText: e.feedback_text,
            originalQuote: e.original_quote,
            citationStatus: e.citation_status,
          })),
      })),
  };
}
