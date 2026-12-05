import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v2-issue-55');
const EN_ANSWER =
  'First, the core mechanism separates state updates from side effects so rendering stays predictable. ' +
  'Second, I structure error handling and cleanup cleanly to avoid race conditions or memory leaks. ' +
  'For example, in my project I used AbortController inside cleanup to cancel stale fetch requests when dependencies change.';
const VI_ANSWER =
  'Em trình bày theo ba ý chính. Thứ nhất là khái niệm cốt lõi và lý do sử dụng kỹ thuật này trong hệ thống thực tế. ' +
  'Thứ hai là cơ chế hoạt động từng bước kèm đánh đổi về hiệu năng và bộ nhớ. ' +
  'Thứ ba là ví dụ cụ thể trong đồ án quản lý sản phẩm em đã áp dụng để xử lý lỗi và tối ưu phản hồi.';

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

test('Issue #55 (1): Practice mode EN — Hint -> F5 -> Submit -> PracticeFeedbackCard (/100 + referenceAnswer) -> F5 -> 375px & 1440px', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  // Configure Practice + EN + Frontend (3 skills) + 3 câu + Avatar OFF
  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Frontend' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Ôn tập/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('radiogroup', { name: 'Ngôn ngữ phỏng vấn' }).getByRole('radio', { name: 'English' }).click();
  await page.getByRole('switch').click(); // turn Avatar OFF for clean speech mode
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}\?avatar=0$/);

  await expect(page.getByText('Ôn tập', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('EN', { exact: true })).toBeVisible();

  // Click Hint -> verify hint box & badge -> reload F5 -> verify restored
  await page.getByRole('button', { name: 'Xem gợi ý' }).click();
  await expect(page.getByRole('region', { name: 'Gợi ý câu hỏi' })).toBeVisible();
  await expect(page.getByText('Đã dùng gợi ý')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('region', { name: 'Gợi ý câu hỏi' })).toBeVisible();
  await expect(page.getByText('Đã dùng gợi ý')).toBeVisible();

  // Submit answer -> real Gemini grades & PracticeFeedbackCard appears with /100 & referenceAnswer
  await page.locator('#answerInput').fill(EN_ANSWER);
  await page.getByRole('button', { name: 'Gửi câu trả lời' }).click();
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/\/100/).first()).toBeVisible();

  // Capture 1440px & 375px screenshots with 0 overflow
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'practice-375.png'), fullPage: true });

  // F5 restore keeps completed PracticeFeedbackCard visible
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  await expect(page.getByText('Câu đã hoàn thành trong buổi Ôn tập (1)')).toBeVisible();
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt')).toBeVisible();

  expect(consoleErrors).toEqual([]);
});

test('Issue #55 (2): Exam mode VI — no Hint, zero score/referenceAnswer leak in network responses, 375px & 1440px', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const leakedBodies: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('response', async (res) => {
    const url = res.url();
    if (/\/api\/sessions\/[0-9a-f-]{36}(\/answer)?$/.test(url) && res.status() === 200) {
      const text = await res.text().catch(() => '');
      if (/practiceFeedback|referenceAnswer|sampleAnswer|keyPoints|hintText|score100/i.test(text)) {
        leakedBodies.push(`${url}: ${text.slice(0, 200)}`);
      }
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Backend' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Thi thật/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}\?avatar=1$/);

  await expect(page.getByText('Thi thật', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xem gợi ý' })).toHaveCount(0);
  await expect(page.getByTestId('avatar-slot')).toBeVisible();

  // Submit 1 real answer in Exam mode -> verify no feedback/referenceAnswer rendered or leaked
  await page.locator('#answerInput').fill(VI_ANSWER);
  await page.getByRole('button', { name: 'Gửi câu trả lời' }).click();
  await expect(page.getByRole('button', { name: 'Gửi câu trả lời' })).toBeEnabled({ timeout: 45_000 });
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt')).toHaveCount(0);

  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exam-375.png'), fullPage: true });

  expect(leakedBodies).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
