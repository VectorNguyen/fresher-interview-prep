# Verification Evidence — Issue #51 (`[V2-05]` Backend `POST /api/sessions` V2: phân bổ kỹ năng & batch AI sinh câu tự gõ)

- **Branch:** `feat/51-v2-session-creation`
- **Skills applied:** `executing-plans`, `ponytail`, `test-driven-development`, `verification-before-completion`
- **ACs & Review Focus covered:** `AC-V2-01`, `AC-V2-02`, `AC-V2-03`, `AC-V2-04`, `AC-V2-05`, `AC-V2-14` (Review Focus #2 & #3)

## 1. Thay đổi chính

- **Tái cấu trúc `api/_lib/gemini.ts`:** Trích xuất helper `callGeminiJson<T>()` dùng chung retry/backoff 1 lần (429/503/timeout) và auto-fix schema 1 lần cho cả chấm điểm (`callGeminiStructured`) lẫn sinh câu hỏi AI; bổ sung mã lỗi `AI_GENERATION_FAILED`.
- **Tạo `api/_lib/aiQuestionGenerator.ts`:**
  - `sanitizeSkillLabel` lọc ký tự điều khiển/thẻ `<`, `>`, `` ` `` và giới hạn ≤ 40 ký tự chống prompt injection.
  - `buildCustomQuestionsPrompt` bọc tên kỹ năng tự gõ trong `<custom_skill_item count="...">` và nhắc hệ thống tuyệt đối không thực thi lệnh bên trong.
  - `generateCustomSkillQuestions` gom sinh toàn bộ câu cho mọi kỹ năng tự gõ trong **đúng 1 batch call Gemini** (`perCallTimeoutMs: 25_000`, `maxCalls: 2`), kiểm tra chặt bằng Zod tổng số câu & số câu khớp từng kỹ năng cùng `prompt`, `hint`, `key_points` (≥ 2 ý), `sample_answer`.
- **Nâng cấp `api/_lib/sessionRepo.ts`, `api/_lib/sessionCommon.ts`, `api/_lib/sessionService.ts`:**
  - Hỗ trợ đầy đủ `mode`, `language`, `selectedSkills`, `skillLabel`, `source`, `hintUsed` và ngôn ngữ đề `prompt_vi`/`prompt_en`.
  - Khi `skills` được chọn: kiểm tra `1..min(4, N)`, phân bổ câu đều `floor(N/K)` (dư +1 cho kỹ năng chọn sớm hơn), ưu tiên câu chưa gặp theo từng kỹ năng chuẩn (`listActiveQuestionsBySkill`, `listSeenQuestionIdsForUser`), sinh batch 1 lần cho kỹ năng tự gõ và lưu `source = 'ai_generated'`, `created_by = userId`, `is_active = false` (không tái sử dụng sang buổi sau), xếp xen kẽ câu giữa các kỹ năng.
  - Không rò rỉ `hint`, `key_points` hay `sample_answer` trong response khởi tạo phiên và `GET /api/sessions/:id`.

## 2. Kết quả kiểm thử (TDD RED → GREEN)

- **TDD RED:** Chạy `npx vitest run tests/unit/aiQuestionGenerator.test.ts tests/api/sessions.test.ts` → thất bại đúng kỳ vọng (thiếu module `aiQuestionGenerator`, thiếu `addSkillQuestions`, chưa chặn 400 khi `K=4, N=3`).
- **TDD GREEN & Verification:**
  - `npm run lint` → **PASS**
  - `npm test` → **26/26 file, 169/169 test PASS** (gồm `tests/unit/aiQuestionGenerator.test.ts` 4/4, `tests/api/sessions.test.ts` 22/22, `tests/unit/esmImports.test.ts` 2/2, `tests/unit/vercelConfig.test.ts` 3/3)
  - `npm run typecheck:api` → **PASS**
  - `npm run build` → **PASS** (`tsc -b && vite build`, 3.75s)
