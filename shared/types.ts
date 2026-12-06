export type Role = 'frontend' | 'backend' | 'fullstack' | 'mobile' | 'devops';
export type Level = 'intern' | 'fresher';
export type TargetQuestionCount = 3 | 5 | 7;
export type SessionMode = 'exam' | 'practice';
export type InterviewLanguage = 'vi' | 'en';
export type QuestionSource = 'curated' | 'ai_generated';
export type AnswerSeconds = 30 | 45 | 60;
export type FlowVersion = 'v2' | 'v3';
export type AnswerSource = 'text' | 'voice';

export type SelectedSkillInput =
  | { type: 'curated'; slug: string; label: string }
  | { type: 'custom'; label: string };

export type SessionStatus =
  | 'in_progress'
  | 'completed'
  | 'ended_early'
  | 'grading_failed'
  | 'cancelled';

export type FinishMode = 'complete' | 'early_exit';

export type QuestionStatus =
  | 'pending'
  | 'in_progress'
  | 'answered'
  | 'skipped'
  | 'ungraded';

export type Criterion = 'accuracy' | 'structure' | 'examples';

export type CitationStatus =
  | 'verified'
  | 'unverified'
  | 'missing_content'
  | 'skipped';

export type TurnPromptType = 'main' | 'follow_up';
export type TurnGradingStatus = 'pending' | 'graded' | 'failed';
export type AiNextAction = 'follow_up' | 'next_question';

export interface RubricScores {
  accuracy: number;
  structure: number;
  examples: number;
}

export interface RubricFeedback {
  accuracy: string;
  structure: string;
  examples: string;
}

export interface RawEvidenceQuote {
  criterion: Criterion;
  quote: string;
  comment: string;
  missing_content: boolean;
}

export interface GeminiGradingResult {
  scores: RubricScores;
  feedback: RubricFeedback;
  evidence_quotes: RawEvidenceQuote[];
  is_off_topic: boolean;
  next_action: AiNextAction;
  follow_up_question: string | null;
  covered_key_points?: number[];
  missing_key_points?: number[];
}

export interface VerifiedEvidenceItem {
  criterion: Criterion;
  feedbackText: string;
  originalQuote: string | null;
  sourceTurnId: string | null;
  citationStatus: CitationStatus;
}

export interface SessionReportSummary {
  sessionId: string;
  status: Extract<SessionStatus, 'completed' | 'ended_early' | 'grading_failed'>;
  answeredCount: number;
  targetQuestionCount: TargetQuestionCount;
  totalScore: number | null;
  avgAccuracy: number | null;
  avgStructure: number | null;
  avgExamples: number | null;
  validCitationRatio: number | null;
  manualRegradeCount: 0 | 1;
}

export interface HistorySessionRecord {
  id: string;
  role: Role;
  level: Level;
  mode?: SessionMode;
  language?: InterviewLanguage;
  selectedSkills?: SelectedSkillInput[];
  targetQuestionCount: TargetQuestionCount;
  answeredCount: number;
  status: SessionStatus;
  totalScore: number | null;
  avgAccuracy: number | null;
  avgStructure: number | null;
  avgExamples: number | null;
  startedAt: string;
  completedAt: string | null;
}

export interface HistoryFilter {
  role?: Role | 'all';
  level?: Level | 'all';
  mode?: SessionMode | 'all';
}

export interface HistoryMetrics {
  finishedCount: number;
  latestSessionId: string | null;
  latestScore: number | null;
  latestDeltaSameRoleLevel: number | null;
  avgAccuracy: number | null;
  avgStructure: number | null;
  avgExamples: number | null;
  weakestCriterion: Criterion | null;
  avgCompletionRatio: number | null;
  avgAnsweredCount: number | null;
  avgTargetCount: number | null;
  trendPoints: Array<{
    sessionId: string;
    dateIso: string;
    role: Role;
    level: Level;
    targetQuestionCount: TargetQuestionCount;
    answeredCount: number;
    totalScore: number;
    avgAccuracy: number;
    avgStructure: number;
    avgExamples: number;
  }>;
  deltaBySessionId: Record<string, number | null>;
}
