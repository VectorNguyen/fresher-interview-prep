import { expect, test } from '@playwright/test';
import { adminClient, createTestUser, deleteTestUser, login, startSession, type TestUser } from './support';

const FLUTTER_ANSWER =
  'Trong Flutter, StatelessWidget dùng cho giao diện bất biến phụ thuộc tham số đầu vào, còn StatefulWidget đi kèm đối tượng State để lưu trạng thái thay đổi và gọi setState khi cần build lại. ' +
  'Ví dụ trong app danh sách công việc, màn hình chi tiết tĩnh dùng StatelessWidget còn ô checkbox đánh dấu hoàn thành dùng StatefulWidget.';

let user: TestUser | undefined;

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
  user = undefined;
});

test('V2 Flow (1): Không giới hạn lượt ngày (AC-V2-02) & Chặn mở buổi thứ 2 khi có buổi in_progress (AC-V2-03)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  const now = new Date().toISOString();
  const rows = Array.from({ length: 5 }, () => ({
    user_id: user!.id,
    role: 'frontend',
    level: 'intern',
    mode: 'exam',
    language: 'vi',
    target_question_count: 3,
    status: 'completed',
    answered_count: 3,
    total_score: 3.5,
    avg_accuracy: 3.5,
    avg_structure: 3.5,
    avg_examples: 3.5,
    finish_mode: 'complete',
    started_at: now,
    completed_at: now,
  }));
  const { error: seedErr } = await adminClient().from('interview_sessions').insert(rows);
  expect(seedErr).toBeNull();

  await login(page, user!);
  // AC-V2-02: Đã có 5 buổi hôm nay vẫn không hiện quota và tạo buổi thứ 6 thành công.
  await expect(page.getByText(/buổi hôm nay/i)).toHaveCount(0);
  const sessionId = await startSession(page, {
    role: 'Frontend',
    level: 'Intern',
    count: '3',
    mode: 'Ôn tập',
  });
  expect(sessionId).toMatch(/^[0-9a-f-]{36}$/);

  // AC-V2-03: Quay lại /setup khi buổi đang in_progress -> hiện banner làm tiếp và khóa nút bắt đầu.
  await page.goto('/setup');
  await expect(page.getByRole('link', { name: 'Làm tiếp buổi đang dở' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu phỏng vấn' })).toBeDisabled();
  expect(consoleErrors).toEqual([]);
});

test('V2 Flow (2): Kỹ năng tự gõ ngoài danh sách (Flutter) sinh câu AI, nhãn "Câu do AI tạo" ở Interview & Report, không tái sử dụng (AC-V2-05)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  await login(page, user!);

  // Chọn Mobile (mặc định 3 kỹ năng), bỏ 1 kỹ năng để còn 2, gõ thêm "Flutter" -> tổng 3 kỹ năng cho buổi 3 câu (1 câu Flutter AI).
  await page.getByRole('radiogroup', { name: 'Chọn vị trí ứng tuyển' }).getByRole('radio', { name: 'Mobile' }).click();
  await page.getByRole('radiogroup', { name: 'Chế độ luyện tập' }).getByRole('radio', { name: /Ôn tập/ }).click();
  await page.getByRole('radiogroup', { name: 'Số câu chính' }).getByRole('radio', { name: '3 câu' }).click();

  // Bỏ bớt kỹ năng chuẩn về còn 1, thêm "Flutter", rồi bỏ nốt kỹ năng chuẩn cuối -> 100% câu là AI-generated (3/3 câu).
  const activeCurated = page.locator('[aria-label="Danh sách 12 kỹ năng chuẩn"] button[aria-pressed="true"]');
  while ((await activeCurated.count()) > 1) {
    await activeCurated.first().click();
  }
  await page.locator('#v2-custom-skill').fill('Flutter');
  await page.getByRole('button', { name: 'Thêm kỹ năng' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ kỹ năng Flutter' })).toBeVisible();
  while ((await activeCurated.count()) > 0) {
    await activeCurated.first().click();
  }

  await page.getByRole('button', { name: 'Bắt đầu phỏng vấn' }).click();
  await expect(page).toHaveURL(/\/sessions\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  const sessionId = new URL(page.url()).pathname.split('/').pop() as string;

  // V3 room: skip intro -> TV question screen displays "Câu do AI tạo"
  await expect(page.getByTestId('scene-intro')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('skip-intro-btn').click();
  await expect(page.getByTestId('tv-question-screen')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Câu do AI tạo').first()).toBeVisible();

  // Kiểm tra DB: source = 'ai_generated', created_by = user.id.
  const { data: sqRows, error: sqErr } = await adminClient()
    .from('session_questions')
    .select('question_id, questions(source, created_by)')
    .eq('session_id', sessionId);
  expect(sqErr).toBeNull();
  expect(sqRows).toHaveLength(3);
  for (const row of sqRows ?? []) {
    const q = row.questions as unknown as { source: string; created_by: string | null } | null;
    expect(q?.source).toBe('ai_generated');
    expect(q?.created_by).toBe(user!.id);
  }

  // Nộp 1 câu trong Ôn tập (gõ chữ dự phòng) -> hiện thẻ Lời giải -> bỏ qua 2 câu còn lại -> Outro -> Report có nhãn "Câu do AI tạo".
  const switchText = page.getByRole('button', { name: /Chuyển sang gõ chữ/ });
  await expect(switchText.or(page.getByTestId('text-fallback-input'))).toBeVisible({ timeout: 15_000 });
  if (await switchText.isVisible()) await switchText.click();
  await page.getByTestId('text-fallback-input').fill(FLUTTER_ANSWER);
  await page.getByTestId('answer-done-btn').click();
  await expect(page.getByTestId('practice-solution-card')).toBeVisible({ timeout: 45_000 });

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
  await expect(skipOutro).toBeEnabled({ timeout: 30_000 });
  await skipOutro.click();

  await expect(page).toHaveURL(new RegExp(`/reports/${sessionId}$`), { timeout: 60_000 });
  await expect(page.getByText('Câu do AI tạo').first()).toBeVisible();
  await expect(page.getByText('Đáp án chuẩn & các ý chính cần đạt').first()).toBeVisible();

  expect(consoleErrors).toEqual([]);
});
