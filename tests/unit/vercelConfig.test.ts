import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Trên Vercel, rewrites được xét TRƯỚC khi khớp function động (api/sessions/[id]/...).
 * Nếu luật SPA bắt mọi đường dẫn, request /api/sessions/:id bị trả index.html (GET 200 HTML, POST 405).
 * Luật SPA phải loại trừ /api/.
 */
interface VercelConfig {
  rewrites?: { source: string; destination: string }[];
  functions?: Record<string, { maxDuration?: number }>;
}

const config: VercelConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
const rewrites = config.rewrites ?? [];

/** Chuyển source kiểu path-to-regexp chỉ gồm nhóm regex (như "/((?!api/).*)") thành RegExp. */
const toRegExp = (source: string) => new RegExp(`^${source}$`);

const matchingRewrite = (pathname: string) => rewrites.find((r) => toRegExp(r.source).test(pathname));

describe('vercel.json', () => {
  it('route SPA được rewrite về index.html để F5 không 404', () => {
    for (const p of ['/', '/auth', '/setup', '/history', '/sessions/0b7c', '/reports/0b7c']) {
      expect(matchingRewrite(p)?.destination, p).toBe('/index.html');
    }
  });

  it('không rewrite bất kỳ đường dẫn /api/ nào (để function động [id] khớp được)', () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (const p of [
      '/api/health',
      '/api/sessions',
      `/api/sessions/${id}`,
      `/api/sessions/${id}/answer`,
      `/api/sessions/${id}/skip-followup`,
      `/api/sessions/${id}/finish`,
    ]) {
      expect(matchingRewrite(p), p).toBeUndefined();
    }
  });

  it('function đủ maxDuration cho chấm bù cuối buổi (finish/regrade 120s)', () => {
    const max = Math.max(...Object.values(config.functions ?? {}).map((f) => f.maxDuration ?? 0));
    expect(max).toBeGreaterThanOrEqual(120);
  });
});
