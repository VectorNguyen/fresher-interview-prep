import { expect, test, type Page } from '@playwright/test';
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  login,
  normalizeForQuote,
  optionRadio,
  startSession,
  type TestUser,
} from './support';

const AI_DISCLAIMER_TEXT =
  'Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức.';
const SKIP_CANCEL_CONFIRM_TEXT = 'Bạn chưa trả lời câu nào — buổi sẽ bị hủy';

// Câu trả lời dùng chung cho mọi câu hỏi Backend Intern: đủ dài, có ý kỹ thuật và ví dụ để AI trích dẫn.
const ANSWER =
  'Em trình bày theo ba ý. Thứ nhất là khái niệm: em giải thích định nghĩa và mục đích của kỹ thuật này trong backend. ' +
  'Thứ hai là cơ chế: server nhận request, kiểm tra dữ liệu, xử lý trong database rồi trả về status code phù hợp như 200, 201 hoặc 400. ' +
  'Thứ ba là ví dụ: trong đồ án quản lý thư viện, em làm API POST /books để tạo sách và GET /books/:id để đọc thông tin sách.';

let user: TestUser | undefined;

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
  user = undefined;
});

async function quotaText(page: Page): Promise<string> {
  const quota = page.getByText(/^Còn \d\/3 buổi hôm nay$/);
  await expect(quota).toBeVisible();
  return (await quota.textContent()) ?? '';
}

test('1. Auth Guard + đăng nhập Email/Mật khẩu → Setup đúng cấu hình (AC-01, AC-02, AC-04)', async ({ page }) => {
  await page.goto('/setup');
  await expect(page).toHaveURL(/\/auth$/);

  await login(page, user!);

  for (const role of ['Frontend', 'Backend', 'Fullstack']) {
    await expect(optionRadio(page, 'Vị trí', role)).toBeVisible();
  }
  for (const level of ['Intern', 'Fresher']) {
    await expect(optionRadio(page, 'Mức độ', level)).toBeVisible();
  }
  await expect(optionRadio(page, 'Số câu hỏi', '5 câu')).toHaveAttribute('aria-checked', 'true');
  expect(await quotaText(page)).toBe('Còn 3/3 buổi hôm nay');
  await expect(page.getByText('Lượt mới mở lại lúc 00:00 (giờ Việt Nam, UTC+7)')).toBeVisible();
  await expect(page.getByText(AI_DISCLAIMER_TEXT)).toBeVisible();
});

test('2. Luồng chính: validation, ẩn điểm, F5, báo cáo trích dẫn nguyên văn, lịch sử & biểu đồ (AC-09/10/13/20/21/25/27/28)', async ({ page }) => {
  // Buổi "hôm qua" đã hoàn thành (seed bằng service role) để Lịch sử có >= 2 điểm vẽ biểu đồ,
  // không tính vào quota hôm nay.
  const yesterday = new Date(Date.now() - 26 * 3600_000).toISOString();
  const { error: seedErr } = await adminClient().from('interview_sessions').insert({
    user_id: user!.id,
    role: 'frontend',
    level: 'fresher',
    target_question_count: 3,
    status: 'completed',
    answered_count: 3,
    total_score: 2.5,
    avg_accuracy: 2.0,
    avg_structure: 3.0,
    avg_examples: 3.0,
    finish_mode: 'complete',
    started_at: yesterday,
    completed_at: yesterday,
  });
  expect(seedErr).toBeNull();

  await login(page, user!);
  await startSession(page, { role: 'Backend', level: 'Intern', count: '3' });

  // AC-09: < 10 ký tự bị chặn tại chỗ, không gọi API.
  let answerCalls = 0;
  page.on('request', (r) => {
    if (r.url().includes('/answer') && r.method() === 'POST') answerCalls += 1;
  });
  await page.locator('#answerInput').fill('ngắn quá');
  await page.getByRole('button', { name: 'Gửi câu trả lời' }).click();
  await expect(page.locator('#answerError')).toBeVisible();
  expect(answerCalls).toBe(0);

  let reloaded = false;
  for (let i = 0; i < 12 && !/\/reports\//.test(page.url()); i++) {
    const input = page.locator('#answerInput');
    await expect(input).toBeEnabled({ timeout: 60_000 });
    await input.fill(ANSWER);
    const responsePromise = page.waitForResponse(
      (r) => r.url().includes('/answer') && r.request().method() === 'POST',
      { timeout: 90_000 }
    );
    await page.getByRole('button', { name: 'Gửi câu trả lời' }).click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
    // AC-10: phản hồi trong buổi không chứa điểm / key_points.
    const body = await res.text();
    expect(body).not.toMatch(/scores|accuracy|key_points/);

    await page.waitForURL(/\/reports\//, { timeout: 5_000 }).catch(() => undefined);
    if (/\/reports\//.test(page.url())) break;
    await expect(page.locator('#answerInput')).toBeEnabled({ timeout: 60_000 });
    await expect(page.getByText(/\/ 5\.0/)).toHaveCount(0);

    if (!reloaded) {
      // AC-13: F5 khôi phục đúng câu, đúng lượt follow-up và số câu đã trả lời.
      const heading = await page.getByRole('heading', { level: 1 }).textContent();
      const progress = await page.getByText(/^Đã trả lời \d\/3 câu$/).textContent();
      const badge = await page.getByLabel(/trên 2 câu follow-up/).getAttribute('aria-label');
      await page.reload();
      await expect(page.locator('#answerInput')).toBeVisible({ timeout: 30_000 });
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading ?? '');
      await expect(page.getByText(/^Đã trả lời \d\/3 câu$/)).toHaveText(progress ?? '');
      await expect(page.getByLabel(/trên 2 câu follow-up/)).toHaveAttribute('aria-label', badge ?? '');
      reloaded = true;
    }
  }

  // Báo cáo (AC-20, AC-21).
  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}$/, { timeout: 180_000 });
  await expect(page.getByText('Điểm tổng')).toBeVisible({ timeout: 120_000 });
  const total = await page.locator('text=/ 5.0').first().locator('..').textContent();
  const score = Number((total ?? '').match(/(\d\.\d)/)?.[1]);
  expect(score).toBeGreaterThanOrEqual(0);
  expect(score).toBeLessThanOrEqual(5);
  await expect(page.getByText(/^Hoàn thành 3\/3 câu$/)).toBeVisible();
  await expect(page.getByText(AI_DISCLAIMER_TEXT)).toBeVisible();

  const quotes = await page.locator('blockquote').allTextContents();
  expect(quotes.length).toBeGreaterThan(0);
  const source = normalizeForQuote(ANSWER);
  for (const q of quotes) {
    expect(source, `Trích dẫn không khớp nguyên văn: ${q}`).toContain(normalizeForQuote(q));
  }

  // Lịch sử (AC-25, AC-27, AC-28).
  await page.goto('/history');
  await expect(page.getByRole('heading', { name: 'Lịch sử & Tiến bộ' })).toBeVisible();
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: 'Hoàn thành' })).toHaveCount(2);

  const chart = page.getByRole('img', { name: /Biểu đồ xu hướng điểm qua 2 buổi/ });
  await expect(chart).toBeVisible();
  const point = page.locator('[role="button"][aria-label*="3 câu"]').first();
  await point.hover();
  await expect(page.getByRole('tooltip')).toBeVisible();

  await page.getByLabel('Vị trí').selectOption('backend');
  await expect(rows).toHaveCount(1);
  await page.getByLabel('Mức độ').selectOption('fresher');
  await expect(page.getByText('Không có buổi nào khớp bộ lọc')).toBeVisible();
});

test('3. Bỏ qua cả N câu khi M = 0 → modal AC-29 → buổi bị hủy, không trừ quota, không vào Lịch sử', async ({ page }) => {
  await login(page, user!);
  const before = await quotaText(page);
  const sessionId = await startSession(page, { role: 'Frontend', level: 'Intern', count: '3' });

  for (const n of [1, 2]) {
    await expect(page.getByRole('heading', { name: `Câu ${n}/3` })).toBeVisible();
    await page.getByRole('button', { name: 'Bỏ qua câu' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Câu 3/3' })).toBeVisible();
  await page.getByRole('button', { name: 'Bỏ qua câu' }).click();

  const dialog = page.getByRole('dialog', { name: SKIP_CANCEL_CONFIRM_TEXT });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Xác nhận hủy buổi' }).click();

  await expect(page).toHaveURL(/\/setup$/);
  expect(await quotaText(page)).toBe(before);

  const { data } = await adminClient().from('interview_sessions').select('status').eq('id', sessionId).single();
  expect(data?.status).toBe('cancelled');

  await page.goto('/history');
  await expect(page.getByText('Bạn chưa có buổi phỏng vấn nào')).toBeVisible();
});

test('4. Lỗi AI 504 khi gửi trả lời → không mất câu trả lời, hiện "Thử lại" và "Bỏ qua follow-up & sang câu tiếp" (AC-17)', async ({ page }) => {
  await login(page, user!);
  const sessionId = await startSession(page, { role: 'Fullstack', level: 'Intern', count: '3' });
  const answer = 'Câu trả lời thử nghiệm cho tình huống AI quá tải, cần được giữ nguyên sau lỗi 504.';

  // Mô phỏng đúng hành vi server khi Gemini timeout: lượt trả lời đã được lưu (grading_status = failed)
  // TRƯỚC khi trả 504. Dữ liệu thật trong Postgres, chỉ thay phần gọi Gemini bằng phản hồi lỗi.
  await page.route('**/api/sessions/*/answer', async (route) => {
    const admin = adminClient();
    const { data: sq } = await admin
      .from('session_questions')
      .select('id, questions(prompt_text)')
      .eq('session_id', sessionId)
      .eq('status', 'in_progress')
      .single();
    const promptText = (sq?.questions as unknown as { prompt_text: string } | null)?.prompt_text ?? '';
    const { data: turn, error } = await admin
      .from('turns')
      .insert({
        session_id: sessionId,
        session_question_id: sq!.id,
        turn_index: 1,
        prompt_type: 'main',
        prompt_text: promptText,
        user_answer: answer,
        grading_status: 'failed',
      })
      .select('id')
      .single();
    expect(error).toBeNull();
    await route.fulfill({
      status: 504,
      contentType: 'application/json',
      body: JSON.stringify({
        error: {
          code: 'AI_TIMEOUT',
          message: 'AI đang phản hồi chậm. Câu trả lời của bạn đã được lưu an toàn.',
          retryable: true,
          details: { turnId: turn!.id, actions: ['retry', 'skip_followup'] },
        },
      }),
    });
  });

  await page.locator('#answerInput').fill(answer);
  await page.getByRole('button', { name: 'Gửi câu trả lời' }).click();

  const alert = page.getByRole('alert').filter({ hasText: 'Câu trả lời của bạn đã được lưu an toàn' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Bỏ qua follow-up & sang câu tiếp' })).toBeVisible();
  await expect(page.getByText(answer)).toBeVisible();

  // F5 vẫn giữ lượt đã lưu và 2 nút khôi phục.
  await page.unroute('**/api/sessions/*/answer');
  await page.reload();
  await expect(page.getByText(answer)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Bỏ qua follow-up & sang câu tiếp' })).toBeVisible();
});
