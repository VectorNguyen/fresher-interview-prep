import type { InterviewLanguage, QuestionSource, VerifiedEvidenceItem } from '../../shared/types.js';
import { ApiError } from './http.js';
import type { GeminiClientLike } from './gemini.js';
import type { QuestionKnowledgeRow, SessionQuestionRow, SessionRepo, SessionRow, TurnRow } from './sessionRepo.js';

export interface ServiceDeps {
  repo: SessionRepo;
  gemini?: GeminiClientLike;
  now?: () => number;
  random?: () => number;
}

export interface QuestionView {
  sessionQuestionId: string;
  orderIndex: number;
  promptText: string;
  followupCount: number;
  skillLabel: string | null;
  source: QuestionSource;
  hintUsed: boolean;
}

export interface PracticeFeedbackPayload {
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

export function resolveQuestionPrompt(sq: SessionQuestionRow, language: InterviewLanguage = 'vi'): string {
  if (language === 'en') {
    return sq.promptEn || sq.promptVi || sq.promptText;
  }
  return sq.promptVi || sq.promptText;
}

export function resolveKnowledgeForLanguage(
  k: QuestionKnowledgeRow | undefined,
  language: InterviewLanguage = 'vi'
): { hintText: string | null; keyPoints: string[]; sampleAnswer: string | null } {
  if (!k) return { hintText: null, keyPoints: [], sampleAnswer: null };
  if (language === 'en') {
    return {
      hintText: k.hintEn || k.hintVi,
      keyPoints: k.keyPointsEn.length > 0 ? k.keyPointsEn : k.keyPointsVi,
      sampleAnswer: k.sampleAnswerEn || k.sampleAnswerVi,
    };
  }
  return {
    hintText: k.hintVi || k.hintEn,
    keyPoints: k.keyPointsVi.length > 0 ? k.keyPointsVi : k.keyPointsEn,
    sampleAnswer: k.sampleAnswerVi || k.sampleAnswerEn,
  };
}

export function nowOf(deps: ServiceDeps): number {
  return (deps.now ?? Date.now)();
}

export async function loadOwnedSession(repo: SessionRepo, userId: string, sessionId: string): Promise<SessionRow> {
  const session = await repo.getSession(sessionId);
  // Không tiết lộ sự tồn tại phiên của người khác.
  if (!session || session.userId !== userId) {
    throw new ApiError('SESSION_NOT_FOUND', 'Không tìm thấy buổi phỏng vấn.', 404);
  }
  return session;
}

export function assertInProgress(session: SessionRow): void {
  if (session.status !== 'in_progress') {
    throw new ApiError('INVALID_SESSION_STATE', 'Buổi phỏng vấn này không còn ở trạng thái đang làm.', 409);
  }
}

export function toQuestionView(sq: SessionQuestionRow, language: InterviewLanguage = 'vi'): QuestionView {
  return {
    sessionQuestionId: sq.id,
    orderIndex: sq.orderIndex,
    promptText: resolveQuestionPrompt(sq, language),
    followupCount: sq.followupCount,
    skillLabel: sq.skillLabel,
    source: sq.source,
    hintUsed: sq.hintUsed,
  };
}

export function turnsOf(turns: ReadonlyArray<TurnRow>, sessionQuestionId: string): TurnRow[] {
  return turns.filter((t) => t.sessionQuestionId === sessionQuestionId).sort((a, b) => a.turnIndex - b.turnIndex);
}
