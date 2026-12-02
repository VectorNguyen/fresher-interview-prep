import { requireAuth } from '../../_lib/auth.js';
import { getServiceDeps } from '../../_lib/deps.js';
import { extractSessionId, handleRouteError, jsonResponse } from '../../_lib/http.js';
import { cancelSession } from '../../_lib/sessionService.js';

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const result = await cancelSession(getServiceDeps(), user.userId, sessionId);
    return jsonResponse(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
