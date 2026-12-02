import { ApiError } from './http.js';
import type { GeminiClientLike } from './gemini.js';
import type { SessionQuestionRow, SessionRepo, SessionRow, TurnRow } from './sessionRepo.js';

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

export function toQuestionView(sq: SessionQuestionRow): QuestionView {
  return {
    sessionQuestionId: sq.id,
    orderIndex: sq.orderIndex,
    promptText: sq.promptText,
    followupCount: sq.followupCount,
  };
}

export function turnsOf(turns: ReadonlyArray<TurnRow>, sessionQuestionId: string): TurnRow[] {
  return turns.filter((t) => t.sessionQuestionId === sessionQuestionId).sort((a, b) => a.turnIndex - b.turnIndex);
}
