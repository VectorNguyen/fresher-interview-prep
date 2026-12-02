import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRepo } from './helpers/memoryRepo';

const state = vi.hoisted(() => ({ repo: null as unknown, userId: 'user-a' }));

vi.mock('../../api/_lib/deps', () => ({
  getServiceDeps: () => ({ repo: state.repo }),
}));

vi.mock('../../api/_lib/auth', async () => {
  const { ApiError } = await import('../../api/_lib/http');
  return {
    requireAuth: async (request: Request) => {
      const h = request.headers.get('authorization');
      if (h !== 'Bearer valid-token') {
        throw new ApiError('UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn.', 401);
      }
      return { userId: state.userId, email: 'a@example.test' };
    },
  };
});

const { POST: createPost } = await import('../../api/sessions/index');
const { GET: sessionGet } = await import('../../api/sessions/[id]/index');
const { POST: answerPost } = await import('../../api/sessions/[id]/answer');
const { POST: finishPost } = await import('../../api/sessions/[id]/finish');
const { POST: skipPost } = await import('../../api/sessions/[id]/skip');
const { POST: skipFollowupPost } = await import('../../api/sessions/[id]/skip-followup');
const { POST: cancelPost } = await import('../../api/sessions/[id]/cancel');
const { POST: regradePost } = await import('../../api/sessions/[id]/regrade');

function req(path: string, init: { method?: string; body?: unknown; token?: string | null } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (init.token !== null) headers.authorization = `Bearer ${init.token ?? 'valid-token'}`;
  return new Request(`https://app.test${path}`, {
    method: init.method ?? 'POST',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

interface JsonBody {
  error: { code: string };
  sessionId: string;
  currentQuestion: { orderIndex: number; sessionQuestionId: string };
}

async function json(r: Response): Promise<JsonBody> {
  return (await r.json()) as JsonBody;
}

let repo: MemoryRepo;

beforeEach(() => {
  repo = new MemoryRepo();
  repo.addQuestions('backend', 'intern', 5);
  state.repo = repo;
  state.userId = 'user-a';
});

describe('api/sessions handlers', () => {
  it('thiếu hoặc sai JWT → 401 ở mọi endpoint', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const responses = await Promise.all([
      createPost(req('/api/sessions', { token: null, body: { role: 'backend', level: 'intern', targetQuestionCount: 3 } })),
      sessionGet(req(`/api/sessions/${id}`, { method: 'GET', token: 'bad' })),
      answerPost(req(`/api/sessions/${id}/answer`, { token: null, body: {} })),
      finishPost(req(`/api/sessions/${id}/finish`, { token: null, body: { mode: 'complete' } })),
      skipPost(req(`/api/sessions/${id}/skip`, { token: null, body: {} })),
      skipFollowupPost(req(`/api/sessions/${id}/skip-followup`, { token: null, body: {} })),
      cancelPost(req(`/api/sessions/${id}/cancel`, { token: null, body: {} })),
      regradePost(req(`/api/sessions/${id}/regrade`, { token: 'bad', body: { reason: 'recover_failed' } })),
    ]);
    for (const r of responses) {
      expect(r.status).toBe(401);
      expect((await json(r)).error.code).toBe('UNAUTHORIZED');
    }
  });

  it('POST /api/sessions: body sai → 400 VALIDATION_ERROR; hợp lệ → 201', async () => {
    const bad = await createPost(req('/api/sessions', { body: { role: 'mobile', level: 'intern', targetQuestionCount: 4 } }));
    expect(bad.status).toBe(400);
    expect((await json(bad)).error.code).toBe('VALIDATION_ERROR');

    const ok = await createPost(req('/api/sessions', { body: { role: 'backend', level: 'intern', targetQuestionCount: 3 } }));
    expect(ok.status).toBe(201);
    const body = await json(ok);
    expect(body.currentQuestion.orderIndex).toBe(1);
  });

  it('GET /api/sessions/:id: id không phải UUID → 400; phiên người khác → 404', async () => {
    const r1 = await sessionGet(req('/api/sessions/not-a-uuid', { method: 'GET' }));
    expect(r1.status).toBe(400);
    expect((await json(r1)).error.code).toBe('INVALID_SESSION_ID');

    state.userId = 'user-b';
    const created = await (await createPost(req('/api/sessions', { body: { role: 'backend', level: 'intern', targetQuestionCount: 3 } })).then(json));
    state.userId = 'user-a';
    const r2 = await sessionGet(req(`/api/sessions/${created.sessionId}`, { method: 'GET' }));
    expect(r2.status).toBe(404);
  });

  it('POST answer: câu trả lời < 10 ký tự → 400 ANSWER_TOO_SHORT', async () => {
    const created = await (await createPost(req('/api/sessions', { body: { role: 'backend', level: 'intern', targetQuestionCount: 3 } })).then(json));
    const r = await answerPost(
      req(`/api/sessions/${created.sessionId}/answer`, {
        body: { sessionQuestionId: created.currentQuestion.sessionQuestionId, answerText: 'abc' },
      })
    );
    expect(r.status).toBe(400);
    expect((await json(r)).error.code).toBe('ANSWER_TOO_SHORT');
  });

  it('POST skip / cancel / regrade: đúng hợp đồng HTTP', async () => {
    const created = await (await createPost(req('/api/sessions', { body: { role: 'backend', level: 'intern', targetQuestionCount: 3 } })).then(json));
    const sid = created.sessionId;

    const badRegrade = await regradePost(req(`/api/sessions/${sid}/regrade`, { body: { reason: 'nope' } }));
    expect(badRegrade.status).toBe(400);

    const skip = await skipPost(
      req(`/api/sessions/${sid}/skip`, { body: { sessionQuestionId: created.currentQuestion.sessionQuestionId } })
    );
    expect(skip.status).toBe(200);
    expect(((await skip.json()) as { outcome: string }).outcome).toBe('next_question');

    const cancel = await cancelPost(req(`/api/sessions/${sid}/cancel`, { body: {} }));
    expect(cancel.status).toBe(200);
    expect(await cancel.json()).toEqual({ sessionId: sid, status: 'cancelled' });
  });
});