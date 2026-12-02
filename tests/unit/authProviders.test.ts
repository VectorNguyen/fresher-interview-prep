import { describe, expect, it, vi } from 'vitest';
import { isGoogleProviderEnabled } from '../../src/lib/authProviders';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('isGoogleProviderEnabled', () => {
  it('true khi Supabase bật Google, gọi đúng endpoint kèm anon key', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse({ external: { google: true, email: true } }));
    await expect(isGoogleProviderEnabled('https://x.supabase.co/', 'anon', fetchFn)).resolves.toBe(true);
    expect(fetchFn).toHaveBeenCalledWith('https://x.supabase.co/auth/v1/settings', { headers: { apikey: 'anon' } });
  });

  it('false khi provider Google chưa bật (tránh lỗi "provider is not enabled")', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse({ external: { google: false, email: true } }));
    await expect(isGoogleProviderEnabled('https://x.supabase.co', 'anon', fetchFn)).resolves.toBe(false);
  });

  it('false khi lỗi HTTP, lỗi mạng hoặc body sai định dạng', async () => {
    await expect(isGoogleProviderEnabled('u', 'k', vi.fn().mockResolvedValue(jsonResponse({}, 500)))).resolves.toBe(false);
    await expect(isGoogleProviderEnabled('u', 'k', vi.fn().mockRejectedValue(new Error('offline')))).resolves.toBe(false);
    await expect(isGoogleProviderEnabled('u', 'k', vi.fn().mockResolvedValue(new Response('not json')))).resolves.toBe(false);
  });
});
