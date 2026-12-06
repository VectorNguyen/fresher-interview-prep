import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v2-issue-56');
const HEAVY_URL_RE =
  /(three|talkinghead|headaudio|headworklet|model-en-mixed|\.glb|\.onnx|piperWorker|AvatarPanel)/i;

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

test('Issue #56 (1): Avatar OFF = 0 heavy network requests; Avatar ON = TalkingHead + HeadAudio + Piper Worker lip-sync + 375px/1440px', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const offRequests: string[] = [];
  let avatarIsOff = true;

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('request', (req) => {
    if (avatarIsOff && HEAVY_URL_RE.test(req.url())) {
      offRequests.push(req.url());
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  // 1. Start session with Avatar OFF
  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Frontend' }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('switch').click(); // Avatar OFF
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}\?avatar=0$/);
  await expect(page.locator('#answerInput')).toBeVisible();
  await expect(page.getByTestId('avatar-slot')).toHaveCount(0);

  // Network audit: ZERO heavy 3D/TTS assets requested while Avatar is OFF (AC-V2-16)
  expect(offRequests).toEqual([]);

  // 2. Toggle Avatar ON mid-session -> lazy-loads AvatarPanel, TalkingHead GLB, HeadAudio worklet
  avatarIsOff = false;
  await page.getByRole('button', { name: 'Avatar 3D: Tắt' }).click();
  await expect(page.getByTestId('avatar-slot')).toBeVisible();
  await expect(page.getByTestId('avatar-canvas-wrap')).toHaveAttribute('data-ready', '1', { timeout: 60_000 });
  await expect(page.getByTestId('avatar-state-badge')).toHaveAttribute('data-avatar-state', 'idle');

  // 3. Trigger Piper TTS in Web Worker + HeadAudio lip-sync
  const speakBtn = page.getByRole('button', { name: 'Nghe Avatar đọc câu hỏi' });
  await expect(speakBtn).toBeEnabled();
  await speakBtn.click();

  // Wait for Piper Worker download/synthesis + HeadAudio viseme updates (> 0)
  await expect
    .poll(
      async () => Number((await page.getByTestId('avatar-canvas-wrap').getAttribute('data-viseme-count')) ?? '0'),
      { timeout: 120_000, intervals: [500, 1000] }
    )
    .toBeGreaterThan(0);

  // Capture 1440px & 375px screenshots with 0 overflow
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'avatar-on-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'avatar-on-375.png'), fullPage: true });

  expect(consoleErrors).toEqual([]);
});

test('Issue #56 (2): WebGL unsupported triggers graceful fallback to 🔊/🎤 without crashing session (AC-V2-19)', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // Simulate browser without WebGL support
  await page.addInitScript(`
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (type === 'webgl' || type === 'webgl2') return null;
      return origGetContext.call(this, type, ...args);
    };
  `);

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Backend' }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();
  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}\?avatar=1$/);

  await expect(page.getByText('Đã chuyển sang giọng đọc nhẹ (🔊/🎤)')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#answerInput')).toBeEnabled();
  await expect(page.getByTestId('avatar-slot')).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
