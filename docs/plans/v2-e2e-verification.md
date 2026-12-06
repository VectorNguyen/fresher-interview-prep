# Báo cáo Kiểm thử E2E & Đối chiếu 24 `AC-V2` (Issue #58)

- **Ngày kiểm chứng:** 2026-12-06
- **Môi trường:** Frontend Vite + Vercel Serverless Functions cục bộ (`api/`) + **Supabase Cloud thật** (`ndckfoivyjancapomjig`) + **Gemini API thật** + trình duyệt Chromium (Playwright)
- **Kết quả tổng quan:**
  - `npm run test:e2e`: **12/12 PASS** (6 spec files, `2.4m`, 0 console errors, 0 horizontal overflow tại `1440px` & `375px`)
  - `npm run test:rls`: **10/10 PASS** trên Supabase Cloud thật
  - `npm test`: **28/28 files, 190/190 unit & API tests PASS**
  - `npm run lint`, `npm run typecheck:api`, `npm run build`: **PASS**

---

## 1. Bảng đối chiếu 24 tiêu chí nghiệm thu V2 (`AC-V2-01`…`AC-V2-24`)

| Mã AC | Trạng thái | Bằng chứng kiểm thử tự động & tài liệu |
| --- | --- | --- |
| **AC-V2-01** | PASS | `tests/e2e/v2-auth-setup.spec.ts`, `tests/e2e/main-flow.spec.ts` (#1), `tests/unit/setupLogic.test.ts`, `reviews/v2-issue-54/setup-*.png` (5 vị trí gợi ý không khóa, 1–`min(4, N)` kỹ năng, chặn `4 > 3`, 2 chế độ, 2 ngôn ngữ, công tắc Avatar, AI Disclaimer nguyên văn). |
| **AC-V2-02** | PASS | `tests/e2e/v2-flows.spec.ts` (#1 — seed 5 buổi hoàn thành hôm nay, mở buổi thứ 6 thành công, 0 văn bản quota), `tests/e2e/main-flow.spec.ts` (#1), `tests/api/sessions.test.ts` (đã gỡ bỏ `shared/quota.ts` & `429 DAILY_QUOTA_EXCEEDED`). |
| **AC-V2-03** | PASS | `tests/e2e/v2-flows.spec.ts` (#1 — quay lại `/setup` khi có buổi `in_progress` hiện banner *"Làm tiếp buổi đang dở"* và khóa nút bắt đầu), `tests/api/sessions.test.ts` (`409` khi có buổi `in_progress`, `grading_failed` không chặn). |
| **AC-V2-04** | PASS | `tests/unit/seedV2.test.ts` (240 câu chuẩn = 12 kỹ năng × 2 mức × 10 câu song ngữ VI+EN), `tests/unit/skills.test.ts` (`allocateQuestionCounts`), `tests/api/sessions.test.ts` (chia đều `floor(N/K)` + dư ưu tiên kỹ năng chọn trước, không trả `key_points`/`hint` khi khởi tạo). |
| **AC-V2-05** | PASS | `tests/e2e/v2-flows.spec.ts` (#2 — gõ kỹ năng `Flutter` ngoài danh sách, Gemini sinh 3/3 câu thật, DB xác nhận `source = 'ai_generated'` & `created_by = user.id`, nhãn *"Câu do AI tạo"* hiện ở cả Phỏng vấn & Báo cáo), `tests/unit/aiQuestionGenerator.test.ts`, `tests/api/rls.test.ts` (`test_v2_ai_generated_questions_isolated_by_created_by`). |
| **AC-V2-06** | PASS | `tests/e2e/v2-interview-room.spec.ts` (#1 — bấm *"Xem gợi ý"* → hiện hộp gợi ý + nhãn *"Đã dùng gợi ý"* → F5 giữ nguyên), `tests/api/v2PracticeAndSecurity.test.ts` (`POST /api/sessions/:id/hint` trả gợi ý đúng ngôn ngữ, 0 lần gọi Gemini, không lộ `key_points`, lưu `hint_used = true`). |
| **AC-V2-07** | PASS | `tests/api/rls.test.ts` (`REVOKE ALL` trên `question_key_points` trả `42501`), `tests/api/v2PracticeAndSecurity.test.ts` (chặn đáp án trước khi nộp, nộp `≥ 10` ký tự trả ngay điểm `/100`, nhận xét + trích dẫn & `referenceAnswer`), `tests/e2e/v2-interview-room.spec.ts` (#1 — `PracticeFeedbackCard` + nút *"Câu tiếp theo"* + F5). |
| **AC-V2-08** | PASS | `tests/api/v2PracticeAndSecurity.test.ts` & `tests/api/lifecycle.test.ts` (bỏ qua câu trong Ôn tập: 0 lần gọi Gemini, `skipped` `0/100`, không hiện đáp án ngay, xem được đáp án chuẩn ở Báo cáo cuối buổi), `tests/e2e/v2-report-history.spec.ts` (xác nhận câu bỏ qua có khối *"Đáp án chuẩn & các ý chính cần đạt"* trên `/reports/:id`). |
| **AC-V2-09** | PASS | `tests/api/v2PracticeAndSecurity.test.ts` (Ôn tập luôn chốt câu sau lượt nộp đầu tiên, `followup_count = 0`), `tests/e2e/v2-interview-room.spec.ts` (#1). |
| **AC-V2-10** | PASS | `tests/e2e/v2-interview-room.spec.ts` (#2 — không có nút Gợi ý, kiểm tra 100% network response `GET /sessions/:id` & `POST /answer` không lộ `practiceFeedback|referenceAnswer|keyPoints|hintText|score100`), `tests/e2e/main-flow.spec.ts` (#2), `tests/api/rls.test.ts` (`test_v2_trigger_blocks_exam_scores_while_active_but_allows_practice_answered`). |
| **AC-V2-11** | PASS | `tests/e2e/main-flow.spec.ts` (#2 — Thi thật + follow-up + F5 `AC-13`, #4 — lỗi 504 khôi phục 2 nút `AC-17`), `tests/api/sessions.test.ts` & `tests/api/lifecycle.test.ts` (tối đa 2 follow-up, lạc đề nhắc 1 lần `AC-12`, `AC-17`/`AC-18`). |
| **AC-V2-12** | PASS | `tests/e2e/v2-report-history.spec.ts` (AI Disclaimer nguyên văn, điểm `/100`, 3 tiêu chí `/100`, badge *"Đã dùng gợi ý"*, khối *"Đáp án chuẩn & các ý chính cần đạt"* cho cả câu đã trả lời & bỏ qua), `tests/e2e/v2-flows.spec.ts` (#2 — nhãn *"Câu do AI tạo"*), `tests/api/rls.test.ts` & `tests/api/v2PracticeAndSecurity.test.ts` (chặn user khác). |
| **AC-V2-13** | PASS | `tests/api/v2PracticeAndSecurity.test.ts` (`grading_failed` trả view an toàn với điểm `null`, giữ bài làm gốc), `tests/api/lifecycle.test.ts` (`recover_failed` & `low_citation_manual` tối đa 1 lần), `tests/unit/reportView.test.ts`. |
| **AC-V2-14** | PASS | `tests/e2e/v2-interview-room.spec.ts` (#1 — buổi `English` Ôn tập: UI vẫn tiếng Việt, câu hỏi/gợi ý/nhận xét/đáp án chuẩn bằng tiếng Anh), `tests/unit/promptBuilder.test.ts`, `tests/unit/useSpeechSynthesis.test.ts`, `tests/unit/useSpeechRecognition.test.ts` (`vi-VN`/`en-US`). |
| **AC-V2-15** | PASS | `tests/unit/citation.test.ts` (chuẩn hóa NFC/whitespace/lowercase/edge-punctuation, hỗ trợ dấu nháy cong & inline code backticks cho cả VI và EN, loại bỏ trích dẫn bịa → `unverified`), `tests/e2e/main-flow.spec.ts` (#2 — xác thực 100% `blockquote` khớp nguyên văn). |
| **AC-V2-16** | PASS | `tests/e2e/v2-avatar-3d.spec.ts` (#1 — kiểm tra toàn bộ network requests khi Avatar TẮT: **0 request** tới `three`, `talkinghead`, `headaudio`, `.glb`, `piper`, `onnx`, `wasm`), `tests/unit/avatarLazyLoad.test.ts` (static import guard). |
| **AC-V2-17** | PASS | `tests/e2e/v2-avatar-3d.spec.ts` (#1 — Avatar BẬT lazy-load TalkingHead + HeadAudio + Piper TTS Web Worker với thanh tiến trình tải & OPFS cache, 0 audio gửi lên server), `reviews/v2-issue-56/avatar-on-1440.png`. |
| **AC-V2-18** | PASS | `tests/e2e/v2-avatar-3d.spec.ts` (#1 — xác nhận trạng thái `idle`/`speaking`/`listening`/`thinking` và đầu ra viseme thật từ HeadAudio khi Piper phát âm thanh), `src/components/avatar/AvatarPanel.tsx`. |
| **AC-V2-19** | PASS | `tests/e2e/v2-avatar-3d.spec.ts` (#2 — vô hiệu hóa WebGL context → hiển thị thông báo tiếng Việt nhẹ và tự chuyển mượt sang giao diện không Avatar với 🔊/🎤 hoạt động bình thường, 0 lỗi console). |
| **AC-V2-20** | PASS | `tests/e2e/v2-report-history.spec.ts` (buổi V1 gốc `total_score = 3.8` hiển thị `76/100` trên cả Báo cáo & Lịch sử mà không sửa bản ghi DB), `tests/unit/scoring.test.ts`, `tests/unit/formatters.test.ts`. |
| **AC-V2-21** | PASS | `tests/e2e/v2-report-history.spec.ts` (3 bộ lọc Chế độ/Vị trí/Mức độ; bảng hiện cả Ôn tập `90/100` & Thi thật `76/100`, `68/100`; KPI & biểu đồ trục `0–100` chỉ tính 2 buổi Thi thật, loại trừ buổi Ôn tập), `tests/unit/historyView.test.ts`. |
| **AC-V2-22** | PASS | `tests/e2e/v2-report-history.spec.ts` (Delta `+8` giữa 2 buổi Thi thật cùng Vị trí–Mức độ `76 - 68`), `tests/e2e/main-flow.spec.ts` (#2 — hover điểm biểu đồ hiện tooltip `/100`), `tests/unit/historyView.test.ts`. |
| **AC-V2-23** | PASS | `tests/e2e/v2-report-history.spec.ts` (lọc `Chế độ = Ôn tập` ẩn KPI & biểu đồ, hiện thông báo trung tính; lọc không đủ 2 buổi Thi thật hiện ghi chú hướng dẫn thay vì biểu đồ rỗng), `tests/unit/historyView.test.ts`. |
| **AC-V2-24** | PASS | Kiểm chứng đầy đủ 5 tuyến (`/auth`, `/setup`, `/sessions/:id`, `/reports/:id`, `/history`) trên `1440px` và `375px` với **0 overflow**, **0 console errors**, thiết kế Swiss Editorial Slate (0 gradient tím/hồng): `reviews/v2-issue-54/`, `reviews/v2-issue-55/`, `reviews/v2-issue-56/`, `reviews/v2-issue-57/`. |

---

## 2. Hồi quy Spec gốc V1 (`AC-01`…`AC-33`)
- `AC-01`, `AC-02` (Auth & Route Guard): PASS (`tests/e2e/main-flow.spec.ts` #1, `tests/e2e/v2-auth-setup.spec.ts`).
- `AC-03` (RLS & Security): PASS (`tests/api/rls.test.ts` 10/10 trên Supabase thật).
- `AC-09` (Validation `< 10` ký tự): PASS (`tests/e2e/main-flow.spec.ts` #2, `tests/unit/schemas.test.ts`).
- `AC-13` (F5 restore): PASS (`tests/e2e/main-flow.spec.ts` #2, `tests/e2e/v2-interview-room.spec.ts` #1).
- `AC-14`, `AC-15`, `AC-16`, `AC-29` (Skip / Cancel / Early Exit): PASS (`tests/e2e/main-flow.spec.ts` #3, `tests/e2e/v2-flows.spec.ts` #2, `tests/api/lifecycle.test.ts`).
- `AC-17`, `AC-18`, `AC-19` (AI 504 timeout / retryTurnId / grading_failed): PASS (`tests/e2e/main-flow.spec.ts` #4, `tests/api/sessions.test.ts`, `tests/api/lifecycle.test.ts`).
- `AC-30`…`AC-33` (Web Speech API 🔊/🎤 khi tắt Avatar): PASS (`tests/unit/useSpeechSynthesis.test.ts`, `tests/unit/useSpeechRecognition.test.ts`, `tests/e2e/v2-avatar-3d.spec.ts`).
