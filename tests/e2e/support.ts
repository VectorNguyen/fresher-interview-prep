import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { expect, type Page } from '@playwright/test';

/** Nạp .env / .env.local cho tiến trình test (không ghi đè biến đã có). */
export function loadLocalEnv(): void {
  const preset = new Set(Object.keys(process.env).filter((k) => Boolean(process.env[k])));
  for (const filename of ['.env', '.env.local']) {
    const filePath = path.join(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
      if (!preset.has(key) && value !== '') process.env[key] = value;
    }
  }
}

loadLocalEnv();

export function adminClient(): SupabaseClient {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('E2E cần VITE_SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY (đặt trong .env.local).');
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface TestUser {
  id: string;
  email: string;
  password: string;
}

/**
 * Mỗi kịch bản dùng 1 tài khoản tạm (quota 3 buổi/ngày và 1 buổi dở/user nên không dùng chung),
 * xóa ở cuối — bảng dữ liệu có ON DELETE CASCADE theo auth.users.
 */
export async function createTestUser(): Promise<TestUser> {
  const runId = crypto.randomBytes(6).toString('hex');
  const email = `e2e-${runId}@example.com`;
  const password = `E2e-${crypto.randomBytes(12).toString('hex')}`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Không tạo được user E2E: ${error?.message}`);
  return { id: data.user.id, email, password };
}

export async function deleteTestUser(user: TestUser | undefined): Promise<void> {
  if (user) await adminClient().auth.admin.deleteUser(user.id);
}

export async function login(page: Page, user: TestUser): Promise<void> {
  await page.goto('/auth');
  await page.locator('#emailInput').fill(user.email);
  await page.locator('#passwordInput').fill(user.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/\/setup$/);
}

/**
 * Nút radio ở màn Setup có tên truy cập dạng "<icon> <Nhãn> <mô tả>" (vd "web Frontend HTML/CSS...")
 * nên khớp theo nguyên từ của nhãn.
 */
export function optionRadio(page: Page, group: string, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return page
    .getByRole('radiogroup', { name: group })
    .getByRole('radio', { name: new RegExp('(^|\\s)' + escaped + '(\\s|$)') });
}

/** Chọn cấu hình ở màn Setup V2 rồi bắt đầu buổi, trả về sessionId. */
export async function startSession(
  page: Page,
  opts: {
    role: string;
    level: string;
    count: '3' | '5' | '7';
    mode?: 'Ôn tập' | 'Thi thật';
    language?: 'Tiếng Việt' | 'English';
    avatarOff?: boolean;
  }
): Promise<string> {
  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: opts.role }).click();
  if (opts.mode) {
    await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: new RegExp(opts.mode) }).click();
  }
  await page.getByRole('radiogroup', { name: 'Mức độ' }).getByRole('radio', { name: opts.level }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: `${opts.count} câu` }).click();
  if (opts.language) {
    await page.getByRole('radiogroup', { name: 'Ngôn ngữ phỏng vấn' }).getByRole('radio', { name: opts.language }).click();
  }
  if (opts.avatarOff !== false) {
    const sw = page.getByRole('switch');
    if ((await sw.getAttribute('aria-checked')) === 'true') {
      await sw.click();
    }
  }
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}(\?avatar=[01])?$/);
  await expect(page.locator('#answerInput')).toBeVisible();
  const pathname = new URL(page.url()).pathname;
  return pathname.split('/').pop() as string;
}

/** Chuẩn hóa giống tinh thần shared/citation: gộp khoảng trắng, chữ thường, bỏ ngoặc kép bao ngoài. */
export function normalizeForQuote(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate<boolean>('document.documentElement.scrollWidth > window.innerWidth');
}
