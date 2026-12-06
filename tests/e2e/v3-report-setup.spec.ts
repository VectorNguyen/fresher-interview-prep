import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { adminClient, createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v3-issue-80');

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

test('Issue #80 (V3-07): Setup timer (30/45/60s, no Avatar switch) + Report V3 (Làm được/Chưa được/Transcript/Voice badge) + History (1440px & 375px)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  // Seed a completed V3 session with covered/missing key points & voice turn
  const admin = adminClient();
  const { data: qRows } = await admin
    .from('questions')
    .select('id')
    .eq('source', 'curated')
    .eq('is_active', true)
    .not('prompt_vi', 'is', null)
    .limit(2);
  expect(qRows && qRows.length >= 2).toBe(true);

  const startedAt = '2026-12-06T09:00:00.000Z';
  const completedAt = '2026-12-06T09:02:15.000Z';
  const { data: sess, error: sErr } = await admin
    .from('interview_sessions')
    .insert({
      user_id: user!.id,
      role: 'frontend',
      level: 'fresher',
      mode: 'exam',
      language: 'vi',
      selected_skills: ['React', 'JavaScript/TypeScript'],
      target_question_count: 3,
      answer_seconds: 45,
      flow_version: 'v3',
      status: 'completed',
      answered_count: 1,
      total_score: 3.8,
      avg_accuracy: 4.0,
      avg_structure: 3.5,
      avg_examples: 3.5,
      valid_citation_ratio: 1.0,
      finish_mode: 'complete',
      started_at: startedAt,
      completed_at: completedAt,
    })
    .select('id')
    .single();
  expect(sErr).toBeNull();

  const { data: sq1, error: sqErr } = await admin
    .from('session_questions')
    .insert({
      session_id: sess!.id,
      question_id: qRows![0]!.id,
      order_index: 1,
      status: 'answered',
      skill_label: 'React',
      hint_used: true,
      final_accuracy: 4,
      final_structure: 4,
      final_examples: 3,
      final_score: 3.8,
      covered_key_points: [0, 2],
      missing_key_points: [1],
    })
    .select('id')
    .single();
  expect(sqErr).toBeNull();

  await admin.from('turns').insert({
    session_id: sess!.id,
    session_question_id: sq1!.id,
    turn_index: 1,
    prompt_type: 'main',
    prompt_text: 'Câu hỏi V3 kiểm chứng báo cáo',
    user_answer: 'Bản chép lời giọng nói từ buổi phỏng vấn V3 có ví dụ rõ ràng về React hooks.',
    answer_source: 'voice',
    grading_status: 'graded',
  });

  // 1. Verify Setup V3: 30/45/60s selector (default 60s), NO Avatar switch, mic notice
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);
  await expect(page.getByRole('switch')).toHaveCount(0);
  const timerGroup = page.getByRole('radiogroup', { name: 'Thời gian trả lời' });
  await expect(timerGroup.getByRole('radio', { name: '30 giây' })).toBeVisible();
  await expect(timerGroup.getByRole('radio', { name: '45 giây' })).toBeVisible();
  await expect(timerGroup.getByRole('radio', { name: '60 giây' })).toHaveAttribute('aria-checked', 'true');
  await timerGroup.getByRole('radio', { name: '45 giây' }).click();
  await expect(timerGroup.getByRole('radio', { name: '45 giây' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText(/ghi âm bằng micro/i)).toBeVisible();

  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'setup-1440.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'setup-375.png'), fullPage: true });

  // 2. Verify Report V3: /100, duration, Làm được / Chưa được, transcript, voice badge, reference answer
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/reports/${sess!.id}`);
  await expect(page.getByText('76', { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/2 phút 15 giây/)).toBeVisible();
  await expect(page.getByText('Trả lời bằng giọng')).toBeVisible();
  await expect(page.getByText('Đã dùng gợi ý')).toBeVisible();
  await expect(page.getByTestId('v3-keypoint-breakdown')).toBeVisible();
  await expect(page.getByText(/✔ Làm được/)).toBeVisible();
  await expect(page.getByText(/✘ Chưa được/)).toBeVisible();
  await expect(page.getByTestId('v3-transcript')).toContainText('Bản chép lời giọng nói từ buổi phỏng vấn V3');
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt')).toBeVisible();

  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'report-1440.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'report-375.png'), fullPage: true });

  // 3. Verify History displays V3 session properly
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/history');
  await expect(page.getByText('76/100').first()).toBeVisible({ timeout: 15_000 });

  expect(consoleErrors).toEqual([]);
});
