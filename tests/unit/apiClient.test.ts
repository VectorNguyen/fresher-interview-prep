import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, createApiFetch, FRIENDLY_MESSAGES } from '../../src/lib/apiClient';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('apiClient', () => {
  it('gắn Bearer token và gửi JSON body bằng POST', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(201, { sessionId: 's1' }));
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });

    const res = await apiFetch<{ sessionId: string }>('/api/sessions', { body: { role: 'backend' } });

    expect(res.sessionId).toBe('s1');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/sessions');
    expect(init.method).toBe('POST');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer tok');
    expect(headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ role: 'backend' }));
  });

  it('GET khi không có body', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, { ok: true }));
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });
    await apiFetch('/api/sessions/abc');
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
  });

  it('không có token → UNAUTHORIZED, không gọi fetch', async () => {
    const fetchImpl = vi.fn();
    const apiFetch = createApiFetch({ getAccessToken: async () => null, fetchImpl });
    await expect(apiFetch('/api/sessions')).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('map mã lỗi sang thông báo thân thiện, giữ details', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(409, {
        error: {
          code: 'ACTIVE_SESSION_EXISTS',
          message: 'raw',
          retryable: false,
          details: { activeSessionId: 's99' },
        },
      })
    );
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });
    const err = await apiFetch('/api/sessions', { body: {} }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiClientError);
    const e = err as ApiClientError;
    expect(e.code).toBe('ACTIVE_SESSION_EXISTS');
    expect(e.status).toBe(409);
    expect(e.message).toBe(FRIENDLY_MESSAGES.ACTIVE_SESSION_EXISTS);
    expect(e.details).toEqual({ activeSessionId: 's99' });
    expect(e.retryable).toBe(false);
  });

  it('lỗi AI giữ details.turnId và thông báo câu trả lời đã được lưu', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(504, { error: { code: 'AI_TIMEOUT', message: 'x', retryable: true, details: { turnId: 't1' } } })
    );
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });
    const e = (await apiFetch('/api/sessions/s/answer', { body: {} }).catch((x: unknown) => x)) as ApiClientError;
    expect(e.code).toBe('AI_TIMEOUT');
    expect(e.message).toContain('đã được lưu an toàn');
    expect(e.details).toEqual({ turnId: 't1' });
    expect(e.retryable).toBe(true);
  });

  it('500 không có body JSON → INTERNAL_SERVER_ERROR thân thiện', async () => {
    const fetchImpl = vi.fn(async () => new Response('boom', { status: 500 }));
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });
    await expect(apiFetch('/api/x')).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
      message: FRIENDLY_MESSAGES.INTERNAL_SERVER_ERROR,
      retryable: true,
    });
  });

  it('fetch ném lỗi mạng → NETWORK_ERROR', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });
    await expect(apiFetch('/api/x')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 });
  });

  it('mã lỗi lạ dùng message từ server', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(400, { error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu sai' } }));
    const apiFetch = createApiFetch({ getAccessToken: async () => 'tok', fetchImpl });
    await expect(apiFetch('/api/x', { body: {} })).rejects.toMatchObject({ message: 'Dữ liệu sai' });
  });
});
