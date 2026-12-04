# Verification Evidence — Issue #50 (`[V2-04]` Shared Domain Core V2 & xóa quota V1)

- **Branch:** `feat/50-v2-shared-core`
- **Skills applied:** `executing-plans`, `ponytail`, `test-driven-development`, `verification-before-completion`
- **ACs & Review Focus covered:** `AC-V2-02`, `AC-V2-03`, `AC-V2-04`, `AC-V2-15`, `AC-V2-20`, `AC-V2-21`, RF #3 (`1..min(4, N)`), RF #4 (trích dẫn tiếng Anh có dấu nháy cong/thẳng & inline code)

## 1. Thay đổi chính

- **Tạo `shared/skills.ts`:**
  - Danh mục 12 kỹ năng chuẩn khớp 100% `public.skills.slug` trên Supabase Cloud.
  - Gợi ý kỹ năng mặc định cho cả 5 vai trò (`frontend`, `backend`, `fullstack`, `mobile`, `devops`).
  - `normalizeCustomSkillName`, `CUSTOM_SKILL_MAX_LENGTH = 40`, `validateSelectedSkills` (kiểm tra biên `1..min(4, N)` — chặn 4 kỹ năng khi `N = 3`, chống trống/vượt 40 ký tự/trùng lặp).
  - `allocateQuestionsBySkills` phân bổ đều `floor(N/K)`, phần dư `+1` cho các kỹ năng chọn sớm hơn.
- **Cập nhật `shared/types.ts` & `shared/schemas.ts`:**
  - Mở rộng `Role` sang 5 vai trò; thêm `SessionMode`, `InterviewLanguage`, `QuestionSource`, `SelectedSkillInput`.
  - Cập nhật `CreateSessionSchema` (`mode` mặc định `'exam'`, `language` mặc định `'vi'`, `skills` xác thực qua `validateSelectedSkills` khi truyền vào); thêm `HintRequestSchema`.
- **Cập nhật `shared/scoring.ts`:**
  - Thêm `toScore100` và `toScore100OrNull` quy đổi 0–5 sang số nguyên 0–100 (`AC-V2-20`).
  - `computeHistoryAnalytics` lọc bỏ buổi `mode === 'practice'` khỏi chuỗi xu hướng và delta Thi thật (`AC-V2-21`).
- **Cập nhật `shared/citation.ts`:**
  - Chuẩn hóa dấu nháy thông minh (`’‘ʼ` → `'`, `“”` → `"`) 1:1 trong `normalizeWithSpanMap` & `normalizeCandidateQuote` và giữ nguyên backtick inline code (loại `\p{S}` khỏi `EDGE_PUNCT_RE`) để khớp chính xác trích dẫn tiếng Anh (`AC-V2-15`, RF #4).
- **Xóa triệt để quota 3 buổi/ngày (`AC-V2-02`):**
  - Xóa `shared/quota.ts` và `tests/unit/quota.test.ts`.
  - Gỡ kiểm tra `DAILY_QUOTA_EXCEEDED` khỏi `api/_lib/sessionService.ts`, `src/lib/viewModels.ts`, `src/lib/setupLogic.ts`, `src/pages/SetupPage.tsx`, `src/lib/apiClient.ts`; bổ sung `mobile`/`devops` vào `ROLE_LABELS` (`src/lib/formatters.ts`).

## 2. Kết quả kiểm thử (TDD RED → GREEN)

- **TDD RED:** Chạy `npx vitest run tests/unit/skills.test.ts tests/unit/scoring.test.ts tests/unit/citation.test.ts tests/unit/schemas.test.ts` → 4/4 file thất bại đúng kỳ vọng trước khi viết code.
- **TDD GREEN & Verification:**
  - `npm run lint` → **PASS** (0 lỗi, 0 cảnh báo).
  - `npm test` → **25/25 file, 161/161 test PASS** (gồm `tests/unit/skills.test.ts`, `tests/unit/esmImports.test.ts`, `tests/unit/vercelConfig.test.ts`, `tests/api/sessions.test.ts` chứng minh tạo ≥ 5 buổi cùng ngày UTC+7 không 429).
  - `npm run typecheck:api` → **PASS**.
  - `npm run build` → **PASS** (`tsc -b && vite build`, 4.35s).
