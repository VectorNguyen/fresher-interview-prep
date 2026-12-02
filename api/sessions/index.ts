import { CreateSessionSchema } from '../../shared/schemas';
import { requireAuth } from '../_lib/auth';
import { getServiceDeps } from '../_lib/deps';
import { handleRouteError, jsonResponse, parseJsonBody } from '../_lib/http';
import { createSession } from '../_lib/sessionService';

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
