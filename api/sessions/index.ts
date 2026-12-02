import { CreateSessionSchema } from '../../shared/schemas.js';
import { requireAuth } from '../_lib/auth.js';
import { getServiceDeps } from '../_lib/deps.js';
import { handleRouteError, jsonResponse, parseJsonBody } from '../_lib/http.js';
import { createSession } from '../_lib/sessionService.js';

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireAuth(request);
    const body = await parseJsonBody(request, CreateSessionSchema);
    const result = await createSession(getServiceDeps(), user.userId, body);
    return jsonResponse(result, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
