import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v3-issue-79');

// Enable Chromium fake microphone for voice recording test
test.use({
  launchOptions: {
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
});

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

test('Issue #79 (1): Practice mode — Fake Mic + 3-2-1 + Timer + Shortcuts (H, P) + Retry 2x + Practice Solution Card (1440px & 375px)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Frontend' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Ôn tập/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();

  await expect(page.getByTestId('scene-intro')).toBeVisible({ timeout: 15_000 });
  const exitFs = page.getByRole('button', { name: /Thoát toàn màn hình/ });
  if (await exitFs.isVisible()) await exitFs.click();

  await page.getByTestId('skip-intro-btn').click();
  // Wait for 3-2-1 prep to finish and mic recording to begin
  await expect(page.getByTestId('mic-meter')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('answer-timer')).toBeVisible();

  // Shortcut H -> Hint appears + badge (AC-V3-07, AC-V3-13)
  await page.keyboard.press('h');
  await expect(page.getByTestId('v3-hint-box')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Đã dùng gợi ý')).toBeVisible();

  // Shortcut P -> Pause & Resume in Practice mode
  await page.keyboard.press('p');
  await expect(page.getByTestId('answer-timer')).toContainText('TẠM DỪNG');
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-recording-1440.png'), fullPage: true });
  await page.keyboard.press('p');
  await expect(page.getByTestId('answer-timer')).not.toContainText('TẠM DỪNG');

  // Simulate network failure for initial + 2 auto retries -> verify "Thử gửi lại" preserves audio (AC-V3-10)
  let failedCalls = 0;
  await page.route('**/api/sessions/*/answer-audio', async (route) => {
    failedCalls += 1;
    if (failedCalls <= 3) {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'AI_GRADING_FAILED', message: 'Mạng tạm gián đoạn', retryable: true } }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByTestId('answer-done-btn').click();
  await expect(page.getByTestId('retry-upload-btn')).toBeVisible({ timeout: 15_000 });
  expect(failedCalls).toBe(3);

  // Now allow retry -> real server processes audio -> Practice Solution Card appears (AC-V3-08)
  await page.getByTestId('retry-upload-btn').click();
  await expect(page.getByTestId('practice-solution-card')).toBeVisible({ timeout: 45_000 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-solution-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-solution-375.png'), fullPage: true });

  // Advance to Q2 via "Câu tiếp"
  await page.getByTestId('next-question-btn').click();
  await expect(page.getByText('Câu 2/3')).toBeVisible({ timeout: 10_000 });

  expect(consoleErrors.filter((e) => !e.includes('503'))).toEqual([]);
});

test('Issue #79 (2): Exam mode — No-mic text fallback + F5 restore without extra time + Zero network leak (AC-V3-06, 08, 09)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const leakedBodies: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  page.on('response', async (res) => {
    const url = res.url();
    if (/\/api\/sessions\/[0-9a-f-]{36}(\/answer-audio)?$/.test(url) && res.status() === 200) {
      const txt = await res.text().catch(() => '');
      if (/practiceSolution|practiceFeedback|sampleAnswer|keyPoints|hintText|scores/i.test(txt)) {
        leakedBodies.push(`${url}: ${txt.slice(0, 160)}`);
      }
    }
  });

  // Simulate denied microphone before page loads
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
      },
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Backend' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Thi thật/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();

  await expect(page.getByTestId('scene-intro')).toBeVisible({ timeout: 15_000 });
  const exitFs = page.getByRole('button', { name: /Thoát toàn màn hình/ });
  if (await exitFs.isVisible()) await exitFs.click();

  await page.getByTestId('skip-intro-btn').click();
  await expect(page.getByTestId('text-fallback-input')).toBeVisible({ timeout: 15_000 });

  // Exam mode MUST NOT render Hint or Pause buttons
  await expect(page.getByTestId('hint-btn')).toHaveCount(0);
  await expect(page.getByTestId('pause-btn')).toHaveCount(0);

  // Capture 1440px & 375px fallback views
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-fallback-1440.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-fallback-375.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  // Wait 2.5s, read remaining seconds, then F5 reload -> remaining MUST be <= beforeReload (AC-V3-09)
  await page.waitForTimeout(2500);
  const beforeReload = Number(await page.getByTestId('answer-timer').getAttribute('data-remaining-sec'));
  await page.reload();
  await expect(page.getByTestId('text-fallback-input')).toBeVisible({ timeout: 15_000 });
  const afterReload = Number(await page.getByTestId('answer-timer').getAttribute('data-remaining-sec'));
  expect(afterReload).toBeLessThanOrEqual(beforeReload);

  // Submit text answer -> auto-advances to Q2 with NO solution card & ZERO network leaks
  await page
    .getByTestId('text-fallback-input')
    .fill('Em giải thích cơ chế REST API dùng status code 200, 201, 400, 404 và ví dụ endpoint quản lý sách.');
  await page.getByTestId('answer-done-btn').click();
  await expect(page.getByText('Câu 2/3')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('practice-solution-card')).toHaveCount(0);
  expect(leakedBodies).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
