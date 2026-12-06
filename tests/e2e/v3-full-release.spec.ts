import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v3-issue-82');

const VI_ANSWER =
  'Em trình bày theo ba ý chính. Thứ nhất là khái niệm cốt lõi và lý do sử dụng kỹ thuật này trong hệ thống thực tế. ' +
  'Thứ hai là cơ chế hoạt động từng bước kèm đánh đổi về hiệu năng và bộ nhớ. ' +
  'Thứ ba là ví dụ cụ thể trong đồ án quản lý sản phẩm em đã áp dụng để xử lý lỗi và tối ưu phản hồi.';

const EN_ANSWER =
  'First, the core mechanism separates state updates from side effects so rendering remains predictable. ' +
  'Second, I handle errors and cleanup carefully to prevent stale responses or memory leaks. ' +
  'For example, in my web project I used AbortController in effect cleanup to cancel outdated requests.';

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

test('Issue #82 (1): Full Exam VI — Setup -> Intro -> TV + Fake Mic -> Zero Score/Solution Leak -> Outro -> Report /100 (1440px & 375px)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const leakedExamResponses: string[] = [];
  const forbidden3dRequests: string[] = [];

  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  page.on('request', (req) => {
    if (/\.glb|\.onnx|talkinghead|headaudio|piper|three\.module|AvatarPanel/i.test(req.url())) {
      forbidden3dRequests.push(req.url());
    }
  });
  page.on('response', async (res) => {
    const url = res.url();
    if (/\/api\/sessions\/[0-9a-f-]{36}(\/(answer|answer-audio|start-question|skip))?$/.test(url) && res.status() === 200) {
      const body = await res.text().catch(() => '');
      if (/practiceFeedback|referenceAnswer|sampleAnswer|keyPoints|hintText|coveredKeyPoints|missingKeyPoints/i.test(body)) {
        leakedExamResponses.push(`${url}: ${body.slice(0, 180)}`);
      }
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Backend' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Thi thật/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('radiogroup', { name: 'Thời gian trả lời' }).getByRole('radio', { name: '45 giây' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();

  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId('scene-intro')).toBeVisible({ timeout: 15_000 });
  const exitFs = page.getByRole('button', { name: /Thoát toàn màn hình/ });
  if (await exitFs.isVisible()) await exitFs.click();

  await page.getByTestId('skip-intro-btn').click();
  await expect(page.getByTestId('tv-question-screen')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('mic-meter')).toBeVisible({ timeout: 15_000 });

  // Exam strictness: no Hint button, no Pause button
  await expect(page.getByTestId('hint-btn')).toHaveCount(0);
  await expect(page.getByTestId('pause-btn')).toHaveCount(0);
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-vi-room-1440.png'), fullPage: true });

  // Submit Q1 via text fallback for guaranteed graded /100 report content, then Q2 via fake mic audio, skip Q3
  await page.getByRole('button', { name: /Chuyển sang gõ chữ/ }).click();
  await page.getByTestId('text-fallback-input').fill(VI_ANSWER);
  await page.getByTestId('answer-done-btn').click();

  // Exam auto-advances directly to Q2 without showing solution card (AC-V3-08)
  await expect(page.getByText('Câu 2/3')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('practice-solution-card')).toHaveCount(0);

  // Q2: submit fake mic recording -> advances to Q3
  await expect(page.getByTestId('mic-meter')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('answer-done-btn').click();
  await expect(page.getByText('Câu 3/3')).toBeVisible({ timeout: 45_000 });

  // Q3: skip -> Outro -> Report
  await page.getByTestId('skip-btn').click();
  await expect(page.getByTestId('scene-outro')).toBeVisible({ timeout: 15_000 });
  const skipOutro = page.getByTestId('skip-outro-btn');
  await expect(skipOutro).toBeEnabled({ timeout: 45_000 });
  await skipOutro.click();

  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}$/, { timeout: 20_000 });
  await expect(page.getByText('/100').first()).toBeVisible();
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt').first()).toBeVisible();
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-vi-report-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-vi-report-375.png'), fullPage: true });

  expect(leakedExamResponses).toEqual([]);
  expect(forbidden3dRequests).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('Issue #82 (2): Full Practice EN — Setup -> Intro -> TV + Hint + Pause + Solution Card -> Outro -> Report EN (1440px & 375px)', async ({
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
  await page.getByRole('radiogroup', { name: 'Ngôn ngữ phỏng vấn' }).getByRole('radio', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();

  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId('scene-intro')).toBeVisible({ timeout: 15_000 });
  const exitFs = page.getByRole('button', { name: /Thoát toàn màn hình/ });
  if (await exitFs.isVisible()) await exitFs.click();

  await page.getByTestId('skip-intro-btn').click();
  await expect(page.getByTestId('mic-meter')).toBeVisible({ timeout: 15_000 });

  // Hint + Pause in Practice EN
  await page.keyboard.press('h');
  await expect(page.getByTestId('v3-hint-box')).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press('p');
  await expect(page.getByTestId('answer-timer')).toContainText('TẠM DỪNG');
  await page.keyboard.press('p');

  // Switch to text fallback and submit EN answer -> Solution card appears
  await page.getByRole('button', { name: /Chuyển sang gõ chữ/ }).click();
  await page.getByTestId('text-fallback-input').fill(EN_ANSWER);
  await page.getByTestId('answer-done-btn').click();
  await expect(page.getByTestId('practice-solution-card')).toBeVisible({ timeout: 45_000 });
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-en-solution-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-en-solution-375.png'), fullPage: true });

  // Advance Q2 & Q3 (skip -> practice solution card -> next) -> Outro EN -> Report
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId('next-question-btn').click();
  await page.getByTestId('skip-btn').click();
  await expect(page.getByTestId('practice-solution-card')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('next-question-btn').click();
  await expect(page.getByText('Câu 3/3')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('skip-btn').click();
  await expect(page.getByTestId('practice-solution-card')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('next-question-btn').click();

  await expect(page.getByTestId('scene-outro')).toBeVisible({ timeout: 15_000 });
  const skipOutro = page.getByTestId('skip-outro-btn');
  await expect(skipOutro).toBeEnabled({ timeout: 45_000 });
  await skipOutro.click();

  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}$/, { timeout: 20_000 });
  await expect(page.getByText('Đã dùng gợi ý')).toBeVisible();
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt').first()).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
