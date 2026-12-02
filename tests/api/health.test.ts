import { describe, expect, it } from 'vitest';
import { GET } from '../../api/health';

describe('GET /api/health', () => {
  it('test_health_returns_200_ok', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; timestamp: string };
    expect(body.ok).toBe(true);
    expect(typeof body.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});
