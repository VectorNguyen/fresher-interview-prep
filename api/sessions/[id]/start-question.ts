import { requireAuth } from '../../_lib/auth.js';
import { extractSessionId, handleRouteError, jsonResponse, parseJsonBody } from '../../_lib/http.js';
import { createSupabaseSessionRepo } from '../../_lib/sessionRepo.js';
import { StartQuestionSchema, startQuestion } from '../../_lib/timedAnswerService.js';

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const body = await parseJsonBody(request, StartQuestionSchema);
    const result = await startQuestion(
      { repo: createSupabaseSessionRepo() },
      user.userId,
      sessionId,
      body.sessionQuestionId
    );
    return jsonResponse(result, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
