import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createTestUser, deleteTestUser, login, type TestUser } from './support';

const AI_DISCLAIMER_TEXT =
  'Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức.';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v2-issue-54');

let user: TestUser | undefined;

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
  user = undefined;
});

test('Issue #54: Auth & Setup V2 (real Supabase skills, RF #3 warning, create session, 375px & 1440px, 0 console errors)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  // 1. Auth guard + desktop 1440px & mobile 375px check
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/setup');
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole('heading', { name: 'Đăng nhập tài khoản' })).toBeVisible();
  const authOverflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(authOverflow1440).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'auth-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  const authOverflow375 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(authOverflow375).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'auth-375.png'), fullPage: true });

  // 2. Real Supabase Auth login -> /setup
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  // 3. Verify 5 roles, 12 curated skills from real Supabase public.skills, no quota UI, verbatim disclaimer
  await expect(page.getByText('Không giới hạn số buổi/ngày')).toBeVisible();
  await expect(page.getByText(/Còn \d\/3 buổi hôm nay/)).toHaveCount(0);
  await expect(page.getByText(AI_DISCLAIMER_TEXT)).toBeVisible();

  const roleGroup = page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' });
  for (const r of ['Frontend', 'Backend', 'Fullstack', 'Mobile', 'DevOps']) {
    await expect(roleGroup.getByRole('radio', { name: r })).toBeVisible();
  }

  const skillButtons = page.getByRole('group', { name: 'Danh sách 12 kỹ năng chuẩn' }).getByRole('button');
  await expect(skillButtons).toHaveCount(12);

  // 4. RF #3: Fullstack defaults to 4 skills -> switching to 3 câu shows inline danger alert and disables submit
  const countGroup = page.getByRole('radiogroup', { name: 'Số câu chính' });
  await countGroup.getByRole('radio', { name: '3 câu' }).click();
  await expect(page.getByText('Vượt quá số kỹ năng cho buổi 3 câu')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu phỏng vấn' })).toBeDisabled();

  // Switch back to 5 câu -> alert clears & submit re-enables
  await countGroup.getByRole('radio', { name: '5 câu' }).click();
  await expect(page.getByText('Vượt quá số kỹ năng cho buổi 3 câu')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Bắt đầu phỏng vấn' })).toBeEnabled();

  // 5. Capture Setup V2 screenshots at 1440px & 375px and verify 0 horizontal overflow
  const setupOverflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(setupOverflow1440).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'setup-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  const setupOverflow375 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(setupOverflow375).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'setup-375.png'), fullPage: true });

  // 6. Real POST /api/sessions -> redirects to /sessions/:id?avatar=1
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}\?avatar=1$/);

  expect(consoleErrors).toEqual([]);
});
