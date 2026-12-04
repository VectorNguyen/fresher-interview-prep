import { requireAuth } from '../../_lib/auth.js';
import { getServiceDeps } from '../../_lib/deps.js';
import { extractSessionId, handleRouteError, jsonResponse } from '../../_lib/http.js';
import { getSessionReport } from '../../_lib/lifecycleService.js';

export async function GET(request: Request): Promise<Response> {
  try {
    const user = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const result = await getSessionReport(getServiceDeps(), user.userId, sessionId);
    return jsonResponse(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
