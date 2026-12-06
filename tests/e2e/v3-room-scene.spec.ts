import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v3-issue-78');
const ANSWER_TEXT =
  'Em trình bày theo ba ý chính: khái niệm cốt lõi, cơ chế hoạt động trong thực tế và ví dụ áp dụng trong dự án web của em.';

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

test('Issue #78 (V3-05): Fullscreen Room Scene — Intro placeholder -> Skip -> TV screen -> Outro -> Report (375px & 1440px)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const forbiddenRequests: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  page.on('request', (req) => {
    const url = req.url();
    if (/\.glb|\.onnx|talkinghead|headaudio|piper|three\.module|AvatarPanel/i.test(url)) {
      forbiddenRequests.push(url);
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Backend' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Thi thật/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();

  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId('scene-intro')).toBeVisible({ timeout: 15_000 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'intro-1440.png'), fullPage: true });

  // Exit fullscreen before resizing viewport to 375px (also verifies fullscreen exit keeps session running)
  const exitFsBtn = page.getByRole('button', { name: 'Thoát toàn màn hình' });
  if (await exitFsBtn.isVisible()) {
    await exitFsBtn.click();
    await expect(page.getByRole('button', { name: 'Toàn màn hình' })).toBeVisible();
  }
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'intro-375.png'), fullPage: true });

  // Skip intro -> TV screen (Q1/3)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId('skip-intro-btn').click();
  await expect(page.getByTestId('tv-question-screen')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Câu 1/3')).toBeVisible();
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'tv-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'tv-375.png'), fullPage: true });

  // Answer Q1 (via text fallback), skip Q2 & Q3 -> Outro -> Report
  await page.setViewportSize({ width: 1440, height: 900 });
  const switchText = page.getByRole('button', { name: 'Chuyển sang gõ chữ' });
  await expect(switchText.or(page.getByTestId('text-fallback-input'))).toBeVisible({ timeout: 15_000 });
  if (await switchText.isVisible()) await switchText.click();
  await page.getByTestId('text-fallback-input').fill(ANSWER_TEXT);
  await page.getByTestId('answer-done-btn').click();
  await expect(page.getByText('Câu 2/3')).toBeVisible({ timeout: 45_000 });

  await page.getByTestId('skip-btn').click();
  await expect(page.getByText('Câu 3/3')).toBeVisible({ timeout: 15_000 });

  await page.getByTestId('skip-btn').click();
  await expect(page.getByTestId('scene-outro')).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: path.join(SHOT_DIR, 'outro-1440.png'), fullPage: true });

  const skipOutro = page.getByTestId('skip-outro-btn');
  await expect(skipOutro).toBeEnabled({ timeout: 30_000 });
  await skipOutro.click();

  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}$/, { timeout: 20_000 });
  expect(forbiddenRequests).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
