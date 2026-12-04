# Verification Evidence — Issue #52 (`[V2-06]` Backend Chế độ Ôn tập, Thi thật cô lập & Chấm song ngữ)

- **Branch:** `feat/52-v2-practice-exam-bilingual`
- **Skills applied:** `executing-plans`, `ponytail`, `test-driven-development`, `verification-before-completion`
- **ACs & Review Focus covered:** `AC-V2-06`, `AC-V2-07`, `AC-V2-08`, `AC-V2-09`, `AC-V2-10`, `AC-V2-11`, `AC-V2-14`, `AC-V2-15` (Review Focus #1)

## 1. Thay đổi chính

- **Tạo `api/sessions/[id]/hint.ts` & `requestHint` (`api/_lib/sessionService.ts`):**
  - Kiểm tra đủ 3 điều kiện bảo mật: JWT + chủ sở hữu (`404` người khác), `status = 'in_progress'` + câu đang làm (`409`), và `mode = 'practice'` (`403 HINT_NOT_ALLOWED_IN_EXAM` nếu là Thi thật).
  - Cập nhật `hint_used = true` và trả `hintText` đúng ngôn ngữ `vi`/`en` từ `question_key_points` với **0 lần gọi Gemini**, không lộ `key_points` hay `sample_answer`.
- **Nâng cấp `api/_lib/promptBuilder.ts` (`PROMPT_VERSION = 'spec13-rubric-v2.0'`) & `api/_lib/gradingService.ts`:**
  - Hỗ trợ song ngữ `language: 'vi' | 'en'`: chế độ EN yêu cầu toàn bộ nhận xét + follow-up bằng tiếng Anh nhưng chấm công bằng ứng viên trả lời VI/EN/trộn song ngữ và copy trích dẫn nguyên văn từ bài gốc (`AC-V2-15`).
- **Nâng cấp `submitAnswer`, `getSessionView`, `lifecycleService.ts` & `sessionRepo.ts`:**
  - Chế độ **Ôn tập (`practice`)**: ép `forceCloseQuestion = true` (`followup_count = 0`), lưu `final_*` & `evidence_quotes` ngay khi câu chuyển sang `answered` (khớp trigger V2), trả ngay `practiceFeedback` (`score100`, `criteria100`, `evidence`, `referenceAnswer`, `hintUsed`, không trừ điểm khi dùng gợi ý), khóa không cho nộp lại câu đã trả lời (`409`).
  - `POST /skip` ở Ôn tập: **0 lần gọi Gemini**, không trả `referenceAnswer`, chuyển câu tiếp đúng ngôn ngữ buổi (`AC-V2-08`).
  - Chế độ **Thi thật (`exam`)**: giữ tối đa 2 follow-up, tuyệt đối không lưu điểm sớm và không trả `practiceFeedback`/`scores`/`keyPoints`/`hintText`/`sampleAnswer` trong `POST /answer` hay `GET /sessions/:id`.
  - Khôi phục F5 (`GET /api/sessions/:id`): với `practice` chỉ trả `hintText` khi `hint_used = true` và `practiceFeedback` **CHỈ cho câu `status = 'answered'`** (câu `in_progress`, `pending`, `skipped` luôn `null`).

## 2. Kết quả kiểm thử (TDD RED → GREEN)

- **TDD RED:** Chạy `npx vitest run tests/api/v2PracticeAndSecurity.test.ts tests/unit/promptBuilder.test.ts` → 5 test mới thất bại đúng kỳ vọng trước khi implement.
- **TDD GREEN & Verification:**
  - `npm run lint` → **PASS**
  - `npm test` → **27/27 file, 175/175 test PASS** (gồm `tests/api/v2PracticeAndSecurity.test.ts` 5/5, `tests/unit/promptBuilder.test.ts` 3/3, `tests/unit/esmImports.test.ts` 2/2)
  - `npm run typecheck:api` → **PASS**
  - `npm run build` → **PASS** (`tsc -b && vite build`, 4.02s)
