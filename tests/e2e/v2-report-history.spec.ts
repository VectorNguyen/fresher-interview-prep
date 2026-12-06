import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { adminClient, createTestUser, deleteTestUser, hasHorizontalOverflow, login, type TestUser } from './support';

const SHOT_DIR = path.join(process.cwd(), 'reviews', 'v2-issue-57');
const AI_DISCLAIMER_TEXT =
  'Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức.';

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

test('Issue #57: Report /100 (+ reference answers) & History V2 (mode filter, V1 3.8->76, Exam-only chart, 375px & 1440px)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  const db = adminClient();

  // Seed 2 Exam sessions (3.4 -> 68/100, 3.8 -> 76/100, delta = +8) + 1 Practice session (4.5 -> 90/100)
  const { data: qRows, error: qErr } = await db
    .from('questions')
    .select('id')
    .eq('source', 'curated')
    .not('prompt_en', 'is', null)
    .limit(2);
  if (qErr || !qRows || qRows.length < 2) throw new Error('Missing curated bilingual questions in Supabase');

  const { data: insertedSessions, error: sErr } = await db
    .from('interview_sessions')
    .insert([
      {
        user_id: user!.id,
        role: 'fullstack',
        level: 'fresher',
        mode: 'exam',
        language: 'vi',
        selected_skills: ['React', 'SQL & CSDL'],
        target_question_count: 3,
        answered_count: 3,
        status: 'completed',
        finish_mode: 'complete',
        total_score: 3.4,
        avg_accuracy: 3.4,
        avg_structure: 3.4,
        avg_examples: 3.4,
        valid_citation_ratio: 1,
        started_at: '2026-12-01T02:00:00Z',
        completed_at: '2026-12-01T02:20:00Z',
      },
      {
        user_id: user!.id,
        role: 'fullstack',
        level: 'fresher',
        mode: 'practice',
        language: 'en',
        selected_skills: ['React'],
        target_question_count: 3,
        answered_count: 3,
        status: 'completed',
        finish_mode: 'complete',
        total_score: 4.5,
        avg_accuracy: 4.5,
        avg_structure: 4.5,
        avg_examples: 4.5,
        valid_citation_ratio: 1,
        started_at: '2026-12-02T02:00:00Z',
        completed_at: '2026-12-02T02:15:00Z',
      },
      {
        user_id: user!.id,
        role: 'fullstack',
        level: 'fresher',
        mode: 'exam',
        language: 'vi',
        selected_skills: ['React', 'Node.js/REST API'],
        target_question_count: 3,
        answered_count: 2,
        status: 'completed',
        finish_mode: 'complete',
        total_score: 3.8,
        avg_accuracy: 4.0,
        avg_structure: 3.5,
        avg_examples: 3.5,
        valid_citation_ratio: 1,
        started_at: '2026-12-03T02:00:00Z',
        completed_at: '2026-12-03T02:25:00Z',
      },
    ])
    .select('id, total_score');
  if (sErr || !insertedSessions || insertedSessions.length < 3) {
    throw new Error(`Failed to seed sessions: ${sErr?.message}`);
  }
  const latestExamId = insertedSessions[2].id as string;

  // Attach 2 session_questions (1 answered with hint_used, 1 skipped) so /reports/:id shows reference answers for both
  const { error: sqErr } = await db.from('session_questions').insert([
    {
      session_id: latestExamId,
      question_id: qRows[0].id,
      order_index: 1,
      status: 'answered',
      skill_label: 'React',
      hint_used: true,
      final_accuracy: 4,
      final_structure: 4,
      final_examples: 3,
      final_score: 3.8,
    },
    {
      session_id: latestExamId,
      question_id: qRows[1].id,
      order_index: 2,
      status: 'skipped',
      skill_label: 'Node.js/REST API',
      hint_used: false,
      final_accuracy: 0,
      final_structure: 0,
      final_examples: 0,
      final_score: 0,
    },
  ]);
  if (sqErr) throw new Error(`Failed to seed session_questions: ${sqErr.message}`);

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, user!);

  // 1. ReportPage V2 (/reports/:id)
  await page.goto(`/reports/${latestExamId}`);
  await expect(page.getByText(AI_DISCLAIMER_TEXT)).toBeVisible();
  await expect(page.getByText('76', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Đã dùng gợi ý')).toBeVisible();
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt')).toHaveCount(2);

  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'report-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'report-375.png'), fullPage: true });

  // 2. HistoryPage V2 (/history) — Exam-only chart + Mode filter + V1 3.8->76
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/history');
  await expect(page.getByRole('img', { name: 'Biểu đồ xu hướng điểm thang 100 qua 2 buổi Thi thật' })).toBeVisible();
  await expect(page.getByText('76/100').first()).toBeVisible();
  await expect(page.getByText('90/100').first()).toBeVisible();
  await expect(page.getByText('+8').first()).toBeVisible();

  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'history-1440.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: path.join(SHOT_DIR, 'history-375.png'), fullPage: true });

  // Filter mode = Ôn tập -> hides Exam chart, shows neutral note, keeps 90/100 practice row
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('combobox', { name: 'Lọc chế độ' }).selectOption('practice');
  await expect(page.getByText('Đang lọc chế độ Ôn tập')).toBeVisible();
  await expect(page.getByRole('img', { name: /Biểu đồ xu hướng/ })).toHaveCount(0);
  await expect(page.getByText('90/100').first()).toBeVisible();

  expect(consoleErrors).toEqual([]);
});
