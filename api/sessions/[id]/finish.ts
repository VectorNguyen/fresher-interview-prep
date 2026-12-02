import { FinishSessionSchema } from '../../../shared/schemas.js';
import { requireAuth } from '../../_lib/auth.js';
import { getServiceDeps } from '../../_lib/deps.js';
import { extractSessionId, handleRouteError, jsonResponse, parseJsonBody } from '../../_lib/http.js';
import { finishSession } from '../../_lib/sessionService.js';

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const body = await parseJsonBody(request, FinishSessionSchema);
    const result = await finishSession(getServiceDeps(), user.userId, sessionId, body);
    return jsonResponse(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
