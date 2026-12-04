# SPEC-13 V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` + `ponytail` + `test-driven-development` to implement this plan task-by-task (one GitHub issue per task in Phase 4–6). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp ứng dụng web luyện phỏng vấn kỹ thuật DevMock từ V1 lên V2 với 5 vị trí gợi ý kỹ năng (12 kỹ năng chuẩn ~240 câu song ngữ VI/EN + kỹ năng tự gõ do AI sinh có nhãn), 2 chế độ Ôn tập / Thi thật, ngôn ngữ phỏng vấn VI/EN, chấm điểm hiển thị thang 100 tương thích ngược V1, lọc Lịch sử tách biểu đồ Thi thật, giao diện Swiss Editorial Slate và Avatar 3D Phương án B (`TalkingHead` + `HeadAudio` + `Piper TTS Web Worker`) lazy-load.

**Architecture:** Mở rộng có kiểm soát kiến trúc V1 (`React + Vite + TypeScript + Tailwind` → `Vercel Serverless api/` → `Supabase Postgres + Auth + RLS` + `Gemini API` server-only). Mọi nội dung nhạy cảm (`key_points_vi/en`, `hint_vi/en`, `sample_answer_vi/en`) nằm gọn trong bảng server-only `public.question_key_points` (`REVOKE ALL` với client) và chỉ giải phóng qua `api/` sau khi kiểm tra JWT + sở hữu + trạng thái buổi/câu. Điểm gốc `0–5` giữ nguyên trong DB để không sửa bản ghi V1 cũ và chỉ quy đổi sang `0–100` (`Math.round(x * 20)`) ở tầng hiển thị. Toàn bộ ngăn xếp Avatar 3D được cô lập trong chunk `React.lazy` + Web Worker riêng để đảm bảo `0` request mạng khi tắt Avatar.

**Tech Stack:** React 19, Vite 6, TypeScript 5.7, Tailwind CSS 3.4 (3-layer tokens `src/styles/tokens.css`), Supabase Postgres + Auth + RLS, Vercel Serverless Functions (`api/`), `@google/genai`, `zod`, `vitest`, `@playwright/test`, và (lazy-only cho Avatar) `@met4citizen/talkinghead@1.8.2`, `@met4citizen/headaudio@1.1.0`, `@mintplex-labs/piper-tts-web@1.0.5`, `three@^0.186`, `onnxruntime-web@1.31.1`.

**Spec & Inputs:**
- Đặc tả chính thức V2: [`docs/specs/spec-13-v2.md`](../specs/spec-13-v2.md) (`AC-V2-01`…`AC-V2-24`)
- Thiết kế định hướng V2: [`docs/specs/2026-12-04-v2-upgrade-design.md`](../specs/2026-12-04-v2-upgrade-design.md)
- Báo cáo Spike Avatar: [`docs/spikes/v2-avatar.md`](../spikes/v2-avatar.md)
- Tài liệu Design System & Khung UI: [`docs/design/v2/README.md`](../design/v2/README.md)

---

## Global Constraints

- Gemini API **chỉ** gọi từ `api/` (server-only); không bao giờ lộ secret ở frontend hay commit `.env`/`.env.local`.
- Mọi relative import trong `api/` và `shared/` **bắt buộc** kết thúc bằng `.js` (kiểm bởi `tests/unit/esmImports.test.ts`).
- `vercel.json` giữ SPA rewrite `/((?!api/).*)` loại trừ `/api/` (kiểm bởi `tests/unit/vercelConfig.test.ts`).
- Không dùng mock data hoặc `localStorage` thay cho Supabase Postgres (ngoại lệ duy nhất: mock Gemini trong test tự động; cho phép OPFS/Cache Storage của trình duyệt để cache file tĩnh mô hình Piper/GLB).
- Không giới hạn số buổi/ngày (`AC-V2-02` `[Chốt]`); giữ tối đa `1` buổi `in_progress`/user (`grading_failed` không chặn).
- Không xóa bất kỳ câu hỏi V1 hay sửa điểm `0–5` của các buổi V1 cũ trong Supabase Postgres.
- AI Disclaimer nguyên văn hiển thị ở Setup và đầu Báo cáo: *"Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức."*
- Cổng nghiệm thu mỗi PR: `npm run lint`, `npm test`, `npm run typecheck:api`, `npm run build` PASS + **Vercel Preview = Ready** (+ `npm run test:rls` trên Supabase thật nếu PR có migration).

---

## Review Focus (5 Failure Modes cần ghim chặt bằng Test)

1. **Rò rỉ `hint` hoặc `key_points` qua Supabase client hoặc API trước khi mở khóa (`AC-V2-06`, `AC-V2-07`, `AC-V2-10`):** Người dùng truy vấn trực tiếp `supabase.from('question_key_points')`, gọi `POST /api/sessions/:id/hint` cho buổi `exam` hoặc buổi của người khác, hoặc gọi `GET /api/sessions/:id/report` khi buổi `exam` còn `in_progress` → DB phải trả `42501`, API phải trả `403`/`404`/`409` với 0 đáp án/gợi ý/điểm lộ ra. *(Pinned in T02, T06, T07)*
2. **Rò rỉ hoặc tái sử dụng câu `ai_generated` giữa các buổi/người dùng (`AC-V2-05`):** User A tạo buổi kỹ năng tự gõ `"Flutter"` rồi mở buổi thứ 2 cùng `"Flutter"` hoặc User B truy vấn `public.questions` → User B không thấy câu AI của User A (RLS `created_by = auth.uid()`), và buổi thứ 2 của User A sinh bộ câu mới hoàn toàn (vì câu AI lưu `is_active = false`). *(Pinned in T02, T05)*
3. **Đổi số câu `N = 5 → 3` khi đang chọn `4` kỹ năng (và boundary `1..min(4, N)`):** UI giữ nguyên 4 kỹ năng, hiển thị cảnh báo tại chỗ và khóa nút bắt đầu; nếu client cố gửi 4 kỹ năng với `N = 3` lên `POST /api/sessions`, API trả `400 INVALID_INPUT` (0 lần gọi Gemini). *(Pinned in T04, T05, T08)*
4. **Trích dẫn song ngữ EN/VI chứa dấu câu, code inline, ký tự NFD và ngoặc kép (`AC-V2-15`):** Ứng viên trả lời tiếng Anh (ví dụ `"useEffect's cleanup runs before re-render;"`) hoặc tiếng Việt NFD → bộ `verifyAllCriteriaCitations` phải khớp chính xác span gốc thay vì đánh dấu nhầm `unverified`. *(Pinned in T04)*
5. **Rò rỉ network request Avatar khi công tắc TẮT & treo UI khi đổi ngôn ngữ/lỗi WebGL (`AC-V2-16`..`AC-V2-19`):** Khi Avatar TẮT → `0` request tới `three`, `talkinghead`, `headaudio`, `.glb`, `.onnx`, `.wasm`; khi Avatar BẬT nhưng WebGL fail hoặc mạng chặn HuggingFace → tự fallback gọn sang Web Speech API không làm mất câu trả lời hay gián đoạn phiên; khi đổi `vi ↔ en` → reset `TtsSession._instance = null` trong Worker. *(Pinned in T10)*

---

## 1. Báo cáo `ponytail-audit` trên codebase V1 hiện tại (`src/`, `api/`, `shared/`, `supabase/`)

**What this repo does:** Ứng dụng web luyện phỏng vấn kỹ thuật bằng văn bản cho sinh viên Intern/Fresher (React/Vite + Vercel Serverless `api/` + Supabase Postgres/Auth/RLS + Gemini API), cho phép tạo phiên 3/5/7 câu, hỏi follow-up, chấm điểm theo rubric 3 tiêu chí kèm xác thực trích dẫn nguyên văn và theo dõi lịch sử tiến bộ. **Assumed load:** Cá nhân và nhóm nhỏ thử nghiệm (vài người dùng đồng thời, vài chục phiên/ngày), chạy trên Vercel Serverless + Supabase Cloud free/pro tier.

### Must fix (bắt buộc xử lý khi nâng cấp V2)

1. **`public.questions` RLS mở đọc toàn bộ hàng `is_active = true` không phân biệt nguồn/chủ sở hữu** (`supabase/migrations/0002_rls_policies.sql:L39-41`)
   - **What this is:** Policy `questions_select_authenticated` cho phép mọi user đã đăng nhập `SELECT` toàn bộ cột của mọi dòng `is_active = true` trong `public.questions`.
   - **Problem:** Khi V2 thêm gợi ý `hint` và câu `ai_generated` theo `created_by`, đặt `hint` trên `public.questions` sẽ cho phép client tự đọc trước gợi ý mà không bấm nút (vi phạm `AC-V2-06`), đồng thời làm lộ câu AI sinh của user khác.
   - **Fix:** Đặt `hint_vi`, `hint_en`, `sample_answer_vi`, `sample_answer_en`, `key_points_vi`, `key_points_en` trong bảng server-only `public.question_key_points` (`REVOKE ALL`); lưu câu AI với `is_active = false` và siết policy `questions_select_authenticated` thành `(is_active = true AND source = 'curated') OR created_by = auth.uid()`.
   - **If we skip it:** Client có thể đọc trộm đáp án/gợi ý bằng DevTools hoặc đọc nhầm câu AI của người khác.

2. **Trigger `enforce_no_scores_while_active()` chặn lưu điểm câu cho chế độ Ôn tập** (`supabase/migrations/0001_initial_schema.sql:L98-127`)
   - **What this is:** Trigger DB chặn mọi `INSERT/UPDATE` ghi `final_*` trên `session_questions` khi buổi cha đang `in_progress`.
   - **Problem:** Ở chế độ **Ôn tập**, mỗi câu cần chấm và lưu điểm/trích dẫn ngay sau khi nộp để F5 khôi phục được thẻ đáp án (`AC-13`, `AC-V2-07`), trong khi chế độ **Thi thật** vẫn phải bị chặn tuyệt đối.
   - **Fix:** Sửa trigger đọc thêm `s.mode`: chỉ cho phép ghi `final_*` lúc `in_progress` khi `s.mode = 'practice' AND NEW.status = 'answered'`; giữ nguyên `RAISE EXCEPTION` cho mọi trường hợp `mode = 'exam'`.
   - **If we skip it:** Nộp câu ở chế độ Ôn tập sẽ lỗi Postgres `P0001` hoặc mất kết quả sau F5.

3. **`loadReport()` đọc trực tiếp Supabase nên không thể trả đáp án chuẩn V2** (`src/lib/sessionData.ts:L45-84`)
   - **What this is:** Màn Báo cáo V1 query trực tiếp `interview_sessions`, `session_questions`, `evidence_quotes` từ frontend bằng Supabase client.
   - **Problem:** V2 yêu cầu Báo cáo hiển thị **đáp án chuẩn (`key_points` / câu trả lời mẫu)** cho từng câu (`AC-V2-12`), nhưng bảng `question_key_points` bị `REVOKE ALL` với client.
   - **Fix:** Thêm `GET /api/sessions/:id/report` (xác thực JWT + sở hữu + kiểm tra trạng thái kết thúc) trả gộp báo cáo + đáp án chuẩn song ngữ, và chuyển `loadReport()` gọi endpoint này.
   - **If we skip it:** Hoặc không hiển thị được đáp án chuẩn trên Báo cáo, hoặc buộc phải mở quyền `SELECT` bảng đáp án (vi phạm bảo mật cốt lõi).

### Should fix (dọn dẹp, tách trách nhiệm, tối ưu cho V2)

4. **Logic giới hạn quota ngày V1 trở thành dead code theo Spec V2** (`shared/quota.ts:L1-55`, `api/_lib/sessionService.ts:L80-94`, `src/lib/setupLogic.ts`)
   - **What this is:** Bộ đếm `DAILY_SESSION_LIMIT = 3` theo múi giờ UTC+7 trả `429 DAILY_QUOTA_EXCEEDED`.
   - **Problem:** Spec V2 (`AC-V2-02` `[Chốt]`) gỡ bỏ hoàn toàn giới hạn lượt ngày; giữ lại code thừa vừa dễ gây nhầm lẫn vừa tạo nhánh chết.
   - **Fix:** Xóa `shared/quota.ts`, `tests/unit/quota.test.ts` và nhánh kiểm tra quota trong `createSession()` / `SetupPage.tsx`, thay bằng test hồi quy chứng minh tạo `≥ 5` buổi/ngày thành công.
   - **If we skip it:** Người dùng vẫn bị chặn ở buổi thứ 4 hoặc tồn tại code chết không dùng tới.

5. **`InterviewPage.tsx` (585 dòng) đang ôm quá nhiều vai trò trước khi thêm Avatar & Ôn tập** (`src/pages/InterviewPage.tsx:L1-585`)
   - **What this is:** Một component duy nhất quản lý khôi phục phiên, state máy trả lời/follow-up, nút giọng nói 🔊/🎤, hộp thoại xác nhận và lỗi AI.
   - **Problem:** Nhồi thêm Avatar 3D + Web Worker Piper + hộp Gợi ý + Thẻ đáp án Ôn tập vào đây sẽ đẩy file vượt >900 dòng và phá vỡ ranh giới lazy-loading của bundle Avatar.
   - **Fix:** Tách `src/components/avatar/AvatarPanel.tsx` (chỉ import qua `React.lazy`), `src/lib/avatar/piperWorker.ts`, và tái sử dụng `src/components/v2/PracticeFeedbackCard.tsx` đã dựng ở Phase 2b.
   - **If we skip it:** Khó bảo trì và rủi ro `three.js`/Piper lọt vào main bundle ngay cả khi Avatar TẮT.

6. **Tái sử dụng / Mở rộng vs Gộp / Xóa toàn bộ codebase**

| Nhóm file hiện có | Hành động trong V2 | Lý do cụ thể |
| --- | --- | --- |
| `api/_lib/auth.ts`, `http.ts`, `supabaseAdmin.ts`, `gemini.ts` | **Tái sử dụng nguyên trạng** | Đã sạch, đủ timeout/retry/JWT/structured JSON; chỉ thêm 1 helper gọi Gemini sinh câu AI dùng chung client trong `gemini.ts`. |
| `api/_lib/sessionRepo.ts`, `sessionService.ts`, `lifecycleService.ts`, `gradingService.ts`, `promptBuilder.ts` | **Mở rộng tại chỗ** | Kiến trúc repo + service + DI test rất tốt (155 tests PASS); mở rộng tham số `mode`, `language`, `skills`, `hint`, `report` mà không viết lại. |
| `shared/scoring.ts`, `citation.ts`, `stateMachine.ts`, `schemas.ts`, `types.ts` | **Mở rộng tại chỗ** | Thêm `toScore100()`, `language`, `mode`, `skills`; giữ toàn bộ công thức 0–5 & state machine V1. |
| `shared/quota.ts`, `tests/unit/quota.test.ts` | **Xóa** | Bỏ giới hạn quota ngày theo `AC-V2-02` `[Chốt]`. |
| `src/components/AppHeader.tsx`, `AppLayout.tsx`, `ConfirmDialog.tsx`, `RubricCard.tsx`, `HistoryTrendChart.tsx` | **Tái sử dụng + nâng cấp nhẹ** | Đã thừa hưởng token Swiss Editorial Slate từ Phase 2b; cập nhật `HistoryTrendChart` sang trục Y `0–100` + tooltip kỹ năng/chế độ. |
| `src/components/v2/*` (Phase 2b) | **Tái sử dụng làm khung đích** | Chuyển dần các trang `AuthPage`, `SetupPage`, `InterviewPage`, `ReportPage`, `HistoryPage` dùng trực tiếp style & component V2 (`V2Badge`, `V2ScorePill`, `PracticeFeedbackCard`...); xóa `DesignPreviewPage.tsx` ở bước dọn dẹp cuối (T11) hoặc giữ DEV-only. |
| `src/lib/speech.ts`, `useSpeechRecognition.ts`, `useSpeechSynthesis.ts` | **Mở rộng ngôn ngữ (`vi-VN` / `en-US`)** | Tiếp tục phục vụ chế độ tắt Avatar (`AC-V2-16`) và nút 🎤 nhập giọng nói cho cả khi bật/tắt Avatar (`AC-V2-18`). |

**Verdict:** Codebase V1 khỏe, ranh giới server/client và test sạch; xử lý 3 mục Must fix (RLS `question_key_points`/`questions`, trigger `mode`, API `/report`) và xóa dead code quota trước khi nối tính năng V2.
**Lean:** `-103` dòng (xóa `shared/quota.ts` + `tests/unit/quota.test.ts` + quota UI), `0` dependency thừa phía backend.
**Not checked:** Chưa chạy kiểm tra tải đồng thời >50 user (vượt phạm vi tải giả định cá nhân/nhóm nhỏ).

---

## 2. Chốt các quyết định kỹ thuật để lại từ Design V2 §6 & Spec V2 §10.2 `[Agent tự quyết]`

| Hạng mục để lại (§6 / §10.2) | Phương án cân nhắc | Quyết định chốt `[Agent tự quyết]` | Lý do |
| --- | --- | --- | --- |
| **1. Schema `skills`, `question_skills`, song ngữ VI/EN, `hint`, `source`, `created_by`** | (A) Tách bảng `question_translations` riêng; (B) Thêm cột `prompt_vi`, `prompt_en` trên `questions` (giữ `prompt_text` tương thích V1) và đặt toàn bộ `hint_vi/en`, `key_points_vi/en`, `sample_answer_vi/en` trong bảng server-only `question_key_points`, kèm 2 bảng mới `skills` + `question_skills`. | **Chọn (B)** | Chỉ có 2 ngôn ngữ cố định (`vi`/`en`); ít JOIN hơn ở mọi query, **tận dụng ngay** `REVOKE ALL` của `question_key_points` để chặn tuyệt đối rò rỉ gợi ý và đáp án ở tầng Postgres. |
| **2. Nới CHECK `role` không phá buổi V1 cũ** | (A) Tạo bảng `roles` riêng; (B) `ALTER TABLE ... DROP CONSTRAINT` CHECK cũ và thêm CHECK mới `IN ('frontend','backend','fullstack','mobile','devops')` trên cả `questions` và `interview_sessions`, cộng thêm `mode DEFAULT 'exam'`, `language DEFAULT 'vi'`, `selected_skills text[] NOT NULL DEFAULT '{}'`. | **Chọn (B)** | 100% tương thích ngược với mọi bản ghi V1 (mọi dòng V1 tự nhận `mode='exam'`, `language='vi'`, `role` hợp lệ); zero data rewrite. |
| **3. Lưu điểm `/100` hay quy đổi ở tầng hiển thị** | (A) Thêm 4 cột `*_100` vào `interview_sessions` & `session_questions`; (B) Giữ nguyên cột `0–5` trong DB, dùng hàm thuần `toScore100(x) = Math.round(x * 20)` tại view-model & API response. | **Chọn (B)** | Ít migration nhất, không phải backfill hay đụng vào bản ghi V1 cũ, tránh lệch đồng bộ giữa 2 cột điểm (`AC-V2-20`). |
| **4. API Gợi ý Ôn tập, Đáp án & Sinh câu AI** | (A) Gọi Gemini từng câu 1 cho kỹ năng tự gõ + mở RLS `question_key_points`; (B) Giữ `question_key_points` 100% server-only; thêm 2 route `POST /api/sessions/:id/hint` & `GET /api/sessions/:id/report`; mở rộng `POST /api/sessions/:id/answer` trả ngay kết quả + đáp án khi `mode='practice'`; gom sinh tối đa `N ≤ 7` câu AI trong **1 batch call Gemini** (`perCallTimeoutMs = 25s`, retry tối đa 1 lần, deadline 45s). | **Chọn (B)** | Kiểm soát chặt timeout Vercel Serverless, bảo mật đáp án 3 lớp, không phát sinh cuộc gọi thừa khi bấm Gợi ý (gợi ý lấy từ DB). |
| **5. Đóng gói & cache Piper + Avatar + Ngân sách bundle** | (A) Commit 120MB file `.onnx` vào `public/` Git; (B) Copy chỉ 2 file nhỏ của HeadAudio (`headworklet.min.mjs` 13 KB + `model-en-mixed.bin` 14 KB) vào `public/avatar/`; nạp `brunette.glb` (4.5 MB), `onnxruntime-web@1.31.1` WASM (3.1 MB), `piper-wasm@1.0.0` (6.8 MB) và Piper ONNX (`vi_VN-vais1000-medium` / `en_US-hfc_female-medium`, ~60.3 MB/ngôn ngữ) từ CDN mở khi BẬT Avatar + cache OPFS/HTTP; chạy `TtsSession` trong **Web Worker** (`piperWorker.ts`) và áp dụng 3 bản vá từ spike (`wasmPaths`, bỏ `piper.download()`, reset `_instance = null`). | **Chọn (B)** | Repo Git gọn nhẹ, Vercel deploy nhanh; main initial JS tăng **≤ +15 KB gzip**; khi Avatar TẮT tải **0 byte** tài nguyên 3D/ONNX (`AC-V2-16`); chạy Worker giữ **60 FPS** xuyên suốt. |

---

## 3. Bản đồ File Structure V2 (Create / Modify / Delete)

- **Database & Seed (`supabase/`):**
  - Create: `supabase/migrations/0004_v2_schema_skills_modes.sql`
  - Create: `supabase/migrations/0005_v2_rls_and_grants.sql`
  - Create: `supabase/seed_v2_skills.sql` *(12 skills + ánh xạ 120 câu V1 + ngân hàng ~240 câu chuẩn song ngữ VI/EN kèm hint & key_points)*
- **Shared Core (`shared/`):**
  - Create: `shared/skills.ts` *(danh mục 12 kỹ năng, 5 vị trí gợi ý, validator kỹ năng tự gõ `1..40` ký tự, thuật toán phân bổ `allocateQuestionsBySkills(skills, N)`)*
  - Modify: `shared/types.ts`, `shared/schemas.ts`, `shared/scoring.ts` (`toScore100`), `shared/citation.ts` (hỗ trợ EN punctuation/apostrophe + VI NFD)
  - Delete: `shared/quota.ts`
- **Backend API (`api/`):**
  - Create: `api/sessions/[id]/hint.ts` (`POST /api/sessions/:id/hint`)
  - Create: `api/sessions/[id]/report.ts` (`GET /api/sessions/:id/report`)
  - Create: `api/_lib/aiQuestionGenerator.ts` *(batch Gemini sinh 1..7 câu AI song ngữ/đúng ngôn ngữ buổi + Zod validate)*
  - Modify: `api/_lib/gemini.ts`, `api/_lib/promptBuilder.ts`, `api/_lib/gradingService.ts`, `api/_lib/sessionRepo.ts`, `api/_lib/sessionCommon.ts`, `api/_lib/sessionService.ts`, `api/_lib/lifecycleService.ts`
- **Frontend (`src/` & `public/`):**
  - Create: `public/avatar/headworklet.min.mjs`, `public/avatar/model-en-mixed.bin`
  - Create: `src/lib/avatar/piperWorker.ts`, `src/lib/avatar/avatarController.ts`, `src/components/avatar/AvatarPanel.tsx`
  - Modify: `src/constants/setup.ts`, `src/lib/apiClient.ts`, `src/lib/sessionData.ts`, `src/lib/setupLogic.ts`, `src/lib/viewModels.ts`, `src/lib/historyLogic.ts`, `src/lib/speech.ts`, `src/hooks/useSpeechRecognition.ts`, `src/hooks/useSpeechSynthesis.ts`
  - Modify: `src/components/HistoryTrendChart.tsx`, `src/components/AppHeader.tsx`, `src/pages/AuthPage.tsx`, `src/pages/SetupPage.tsx`, `src/pages/InterviewPage.tsx`, `src/pages/ReportPage.tsx`, `src/pages/HistoryPage.tsx`
- **Tests (`tests/`):**
  - Create: `tests/unit/skills.test.ts`, `tests/unit/seedV2.test.ts`, `tests/unit/aiQuestionGenerator.test.ts`, `tests/unit/avatarLazyLoad.test.ts`, `tests/api/v2PracticeAndSecurity.test.ts`
  - Modify: `tests/api/rls.test.ts`, `tests/api/sessions.test.ts`, `tests/api/lifecycle.test.ts`, `tests/unit/scoring.test.ts`, `tests/unit/citation.test.ts`, `tests/unit/promptBuilder.test.ts`, `tests/unit/viewModels.test.ts`, `tests/unit/historyView.test.ts`, `tests/unit/setupLogic.test.ts`
  - Delete: `tests/unit/quota.test.ts`

---

## 4. Danh sách Task triển khai chi tiết (TDD — T01 → T11)

> Mỗi task dưới đây tương ứng **1 GitHub Issue độc lập** ở Phase 4, đi qua chu trình Phase 5 (TDD + PR + Vercel Preview Ready) và Phase 6 (E2E/kiểm chứng thực tế) rồi mới merge.

---

### Task T01: Migration V2 Schema, Bảo toàn V1 & Siết RLS/Grants

- **Mục tiêu:** Mở rộng schema Supabase Postgres hỗ trợ 5 vị trí, 12 kỹ năng (`skills`, `question_skills`), song ngữ VI/EN, gợi ý & đáp án chuẩn server-only (`question_key_points`), câu AI sinh (`source`, `created_by`, `is_active = false`), chế độ `practice`/`exam`, ngôn ngữ `vi`/`en`, `selected_skills`, `hint_used`, và cập nhật trigger + RLS mà không làm hỏng dữ liệu V1.
- **AC-V2 liên quan:** `AC-V2-01`, `AC-V2-04`, `AC-V2-05`, `AC-V2-06`, `AC-V2-07`, `AC-V2-10`, `AC-V2-12`, `AC-V2-20`.
- **Phụ thuộc:** Không (nền tảng cho toàn bộ V2).
- **Input / Output:** Input: schema V1 (`0001`–`0003`). Output: 2 file migration idempotent áp dụng thành công lên Supabase Cloud.
- **Files:**
  - Create: `supabase/migrations/0004_v2_schema_skills_modes.sql`
  - Create: `supabase/migrations/0005_v2_rls_and_grants.sql`
- **Interfaces:**
  - Produces: bảng `public.skills(id, slug, name, default_roles, display_order, is_active)`, `public.question_skills(question_id, skill_id)`; cột mới trên `questions` (`prompt_vi`, `prompt_en`, `source`, `custom_skill_name`, `created_by`), `question_key_points` (`key_points_vi`, `key_points_en`, `hint_vi`, `hint_en`, `sample_answer_vi`, `sample_answer_en`), `interview_sessions` (`mode`, `language`, `selected_skills`, `role` 5 giá trị), `session_questions` (`skill_label`, `hint_used`).
- **TDD Steps:**
  - [ ] **Step 1:** Viết migration `0004_v2_schema_skills_modes.sql` (idempotent `IF NOT EXISTS` / `DO $$`):
    - Nới CHECK `role` trên `questions` và `interview_sessions` thành `IN ('frontend','backend','fullstack','mobile','devops')`.
    - Backfill `questions.prompt_vi = prompt_text` và `question_key_points.key_points_vi = key_points` cho 120 câu V1 hiện có.
    - Cập nhật `public.enforce_no_scores_while_active()` (`SET search_path = ''`): cho phép ghi `final_*` khi `parent_status = 'in_progress'` **chỉ khi** `parent_mode = 'practice' AND NEW.status = 'answered'`; giữ nguyên `RAISE EXCEPTION` cho `exam`.
  - [ ] **Step 2:** Viết migration `0005_v2_rls_and_grants.sql`:
    - Bật RLS trên `skills`, `question_skills`; `REVOKE INSERT/UPDATE/DELETE/TRUNCATE` cho `anon, authenticated`; `GRANT SELECT` cho `authenticated` trên `skills`, `question_skills`.
    - Xác nhận lại `REVOKE ALL ON TABLE public.question_key_points, public.turn_gradings FROM anon, authenticated`.
    - Thay policy `questions_select_authenticated` thành `USING ((is_active = true AND source = 'curated') OR created_by = auth.uid())`.
    - `GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role`.
  - [ ] **Step 3:** Áp dụng `0004` và `0005` lên Supabase thật (`ndckfoivyjancapomjig`).
  - [ ] **Step 4:** Chạy `npm run test:rls` hiện có để xác nhận 0 hồi quy V1.
- **Cách kiểm tra & Evidence:** Output áp dụng migration thành công trên Supabase + output `npm run test:rls` PASS + `npm run lint && npm test && npm run build`.

---

### Task T02: Bộ Test RLS & Bảo mật Đáp án V2 trên Supabase thật

- **Mục tiêu:** Chứng minh bằng test chạy thật trên Supabase Cloud rằng mọi lớp bảo mật V2 hoạt động chính xác (chống rò rỉ gợi ý/đáp án, cô lập câu AI giữa 2 user, bảo vệ trigger điểm `exam` vs `practice`, tương thích buổi V1 cũ).
- **AC-V2 liên quan:** `AC-V2-05`, `AC-V2-06`, `AC-V2-07`, `AC-V2-10`, `AC-V2-12` (Review Focus #1 & #2).
- **Phụ thuộc:** `T01`.
- **Input / Output:** Input: 2 tài khoản test Supabase thật (User A & User B) + `service_role`. Output: bộ `tests/api/rls.test.ts` mở rộng PASS 100% trên Supabase thật.
- **Files:**
  - Modify: `tests/api/rls.test.ts`
- **Interfaces:**
  - Consumes: bảng/policy/trigger từ `T01`.
- **TDD Steps:**
  - [ ] **Step 1:** Thêm các test case V2 vào `tests/api/rls.test.ts`:
    - `User A` đọc `public.question_key_points` (`hint_vi`, `key_points_vi`, `sample_answer_vi`) bị từ chối mã Postgres `42501`.
    - `User A` đọc `public.skills` và `public.question_skills` thành công; thử `INSERT/UPDATE/DELETE` trên `skills` bị từ chối `42501`.
    - `service_role` chèn 1 câu `source = 'ai_generated', is_active = false, created_by = userA.id`: `User A` đọc được dòng đó, `User B` nhận `0` bản ghi.
    - Trigger `enforce_no_scores_while_active`: ghi `final_score` trên buổi `exam` `in_progress` bị `RAISE EXCEPTION`; ghi `final_score` trên buổi `practice` `in_progress` khi `status = 'answered'` thành công; đọc `session_questions` trực tiếp từ client khi buổi còn `in_progress` vẫn trả `0` dòng (cả `exam` lẫn `practice`).
    - Chèn buổi `role = 'mobile'` và `role = 'devops'` thành công; buổi V1 cũ vẫn đọc nguyên vẹn.
  - [ ] **Step 2:** Chạy `npm run test:rls` trên Supabase thật, đảm bảo mọi test case PASS và dọn sạch bản ghi test trong `finally`.
- **Cách kiểm tra & Evidence:** Output `npm run test:rls` (≥ 10/10 test PASS) kèm số lượng dòng dọn sạch.

---

### Task T03: Soạn NHÁP & Kiểm duyệt Ngân hàng ~240 Câu Song ngữ VI+EN (12 Kỹ năng × 2 Mức × ≥10)

- **Mục tiêu:** Soạn bộ ngân hàng chuẩn **240 câu hỏi** (`12 kỹ năng × 2 mức Intern/Fresher × 10 câu`), mỗi câu có đầy đủ `prompt_vi`, `prompt_en`, `hint_vi`, `hint_en` (không lộ trọn đáp án), `key_points_vi` (3–5 ý chuẩn xác), `key_points_en`, `sample_answer_vi`, `sample_answer_en`; ánh xạ 120 câu V1 hiện có sang 12 kỹ năng (không xóa bất kỳ câu V1 nào); tự rà chéo đúng/sai chuyên môn từng `key_point` và ghi nguồn tham khảo kỹ thuật (MDN, React Docs, PostgreSQL Docs, Java/C#/Python/C++ Official Docs, Git Pro Book, Docker Docs) trước khi seed lên Supabase thật.
- **AC-V2 liên quan:** `AC-V2-04`, `AC-V2-06`, `AC-V2-12`, `AC-V2-14`.
- **Phụ thuộc:** `T01`.
- **Input / Output:** Input: danh sách 12 kỹ năng chuẩn + 120 câu V1 (`supabase/seed.sql`). Output: `docs/plans/v2-question-bank-review.md` (bản kiểm duyệt nguồn & chất lượng), `supabase/seed_v2_skills.sql` (idempotent `ON CONFLICT DO UPDATE`), và test tự động `tests/unit/seedV2.test.ts`.
- **Files:**
  - Create: `scripts/generate-seed-v2.mjs` *(hoặc bộ JSON nguồn sạch trong `supabase/data/v2-questions/` dễ rà soát & sinh `supabase/seed_v2_skills.sql`)*
  - Create: `supabase/seed_v2_skills.sql`
  - Create: `docs/plans/v2-question-bank-review.md`
  - Test: `tests/unit/seedV2.test.ts`
- **Interfaces:**
  - Produces: 12 hàng trong `public.skills`, ≥ 240 câu `source = 'curated'` song ngữ có `question_skills` + `question_key_points` trên Supabase thật.
- **TDD Steps:**
  - [ ] **Step 1:** Viết test failing `tests/unit/seedV2.test.ts` kiểm tra:
    - Đủ đúng 12 kỹ năng chuẩn (`slug` khớp `shared/skills.ts`).
    - Mỗi cặp `(skill_slug, level)` có `≥ 10` câu (tổng `≥ 240` câu chuẩn V2).
    - Không trùng `slug`; mọi câu đều có `prompt_vi` (≥ 20 ký tự), `prompt_en` (≥ 20 ký tự), `hint_vi` (≥ 15 ký tự), `hint_en` (≥ 15 ký tự), `key_points_vi.length >= 3`, `key_points_en.length >= 3`, `sample_answer_vi` (≥ 30 ký tự), `sample_answer_en` (≥ 30 ký tự).
    - `hint_vi`/`hint_en` không copy nguyên văn toàn bộ `sample_answer` (đảm bảo gợi ý ngắn không lộ trọn đáp án).
  - [ ] **Step 2:** Soạn đủ 240 câu chuẩn cho 12 kỹ năng (tự rà chéo từng `key_point` đối chiếu tài liệu chuẩn, ghi bảng rà soát & nguồn tham khảo vào `docs/plans/v2-question-bank-review.md`), kèm câu SQL ánh xạ 120 câu V1 sang `question_skills` (không `DELETE` câu V1).
  - [ ] **Step 3:** Chạy `npx vitest run tests/unit/seedV2.test.ts` → PASS.
  - [ ] **Step 4:** Chạy `supabase/seed_v2_skills.sql` lên Supabase thật và truy vấn đếm `SELECT s.slug, q.level, count(*) ... GROUP BY 1, 2` xác nhận tất cả 24 cặp đều `≥ 10`.
- **Cách kiểm tra & Evidence:** Output `tests/unit/seedV2.test.ts` PASS + bảng đếm 24 cặp `(skill, level)` từ Supabase thật.

---

### Task T04: Shared Domain Core V2 & Dọn Dead Code Quota

- **Mục tiêu:** Mở rộng tầng `shared/` cho V2 (5 roles, 12 skills, phân bổ câu `floor(N/K)`, Zod schema mới, hàm `toScore100`, xác thực trích dẫn song ngữ EN/VI) và xóa hoàn toàn logic daily quota V1.
- **AC-V2 liên quan:** `AC-V2-01`, `AC-V2-02`, `AC-V2-04`, `AC-V2-05`, `AC-V2-15`, `AC-V2-20` (Review Focus #3 & #4).
- **Phụ thuộc:** Không (chạy song song được với T01–T03, tốt nhất merge sau T01).
- **Files:**
  - Create: `shared/skills.ts`
  - Modify: `shared/types.ts`, `shared/schemas.ts`, `shared/scoring.ts`, `shared/citation.ts`
  - Delete: `shared/quota.ts`, `tests/unit/quota.test.ts`
  - Test: `tests/unit/skills.test.ts`, `tests/unit/scoring.test.ts`, `tests/unit/citation.test.ts`, `tests/unit/schemas.test.ts`
- **Interfaces:**
  - Produces (`shared/skills.ts`):
    - `CURATED_SKILLS: readonly CuratedSkillDef[]` (12 phần tử với `slug`, `name`, `defaultRoles`)
    - `getSuggestedSkillSlugs(role: Role): string[]`
    - `normalizeCustomSkillName(raw: string): string`
    - `validateSelectedSkills(skills: SelectedSkillInput[], targetCount: TargetQuestionCount): { ok: true; normalized: SelectedSkillInput[] } | { ok: false; message: string }`
    - `allocateQuestionsBySkills(skills: SelectedSkillInput[], targetCount: TargetQuestionCount): Array<SelectedSkillInput & { count: number }>`
  - Produces (`shared/scoring.ts`):
    - `toScore100(score5: number): number` (`Math.round(score5 * 20)`, kẹp `[0, 100]`)
    - `toScore100OrNull(score5: number | null): number | null`
  - Produces (`shared/types.ts`): `Role = 'frontend' | 'backend' | 'fullstack' | 'mobile' | 'devops'`, `SessionMode = 'practice' | 'exam'`, `InterviewLanguage = 'vi' | 'en'`, `QuestionSource = 'curated' | 'ai_generated'`, `SelectedSkillInput = { type: 'curated'; slug: string; label: string } | { type: 'custom'; label: string }`.
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing tests:
    - `tests/unit/skills.test.ts`: test phân bổ `(N=5, K=3) -> [2,2,1]`, `(N=7, K=4) -> [2,2,2,1]`, `(N=3, K=3) -> [1,1,1]`; test chặn `K=4` khi `N=3`, `K=0`, `K=5`, tên kỹ năng rỗng / `> 40` ký tự / trùng lặp case-insensitive.
    - `tests/unit/scoring.test.ts`: test `toScore100(3.8) === 76`, `toScore100(3.25) === 65`, `toScore100(0) === 0`, `toScore100(5) === 100`.
    - `tests/unit/citation.test.ts`: test trích dẫn tiếng Anh có dấu nháy đơn (`useEffect's cleanup`), dấu chấm phẩy/code inline, và tiếng Việt NFD + xuống dòng (Review Focus #4).
    - `tests/unit/schemas.test.ts`: test `CreateSessionSchema` chấp nhận 5 role, `mode`, `language`, `skills` `1..min(4,N)` và từ chối `K > min(4,N)`.
  - [ ] **Step 2:** Implement `shared/skills.ts` và cập nhật `shared/types.ts`, `shared/schemas.ts`, `shared/scoring.ts`, `shared/citation.ts`; xóa `shared/quota.ts` & `tests/unit/quota.test.ts` (giữ tạm import nếu `sessionService.ts` còn dùng? KHÔNG — cập nhật luôn `sessionService.ts` bỏ nhánh quota ở bước này hoặc ở T05 — để giữ build xanh ở mọi PR, **xóa `shared/quota.ts` cùng lúc gỡ lời gọi trong `sessionService.ts` và `SetupPage.tsx` ngay tại T04**!).
  - [ ] **Step 3:** Chạy `npm test && npm run typecheck:api && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output `vitest` PASS (gồm `tests/unit/skills.test.ts`, `citation.test.ts`, `scoring.test.ts`, `esmImports.test.ts`) + Vercel Preview Ready.

---

### Task T05: Backend Session Creation V2 & Batch AI Question Generator

- **Mục tiêu:** Nâng cấp `POST /api/sessions` hỗ trợ chọn `1..min(4, N)` kỹ năng (chuẩn + tự gõ), chia câu đều theo `allocateQuestionsBySkills`, ưu tiên câu chưa gặp trong từng kỹ năng chuẩn, và gọi Gemini **1 batch duy nhất** sinh tối đa `N ≤ 7` câu cho kỹ năng tự gõ (lưu `source = 'ai_generated'`, `created_by = userId`, `is_active = false` để không tái sử dụng sang buổi sau), đồng thời xác nhận không còn giới hạn quota ngày.
- **AC-V2 liên quan:** `AC-V2-01`, `AC-V2-02`, `AC-V2-03`, `AC-V2-04`, `AC-V2-05`, `AC-V2-14` (Review Focus #2 & #3).
- **Phụ thuộc:** `T01`, `T03`, `T04`.
- **Files:**
  - Create: `api/_lib/aiQuestionGenerator.ts`
  - Modify: `api/_lib/gemini.ts` *(thêm helper `callGeminiJson<T>()` tái sử dụng retry/timeout cho cả chấm điểm & sinh câu AI)*
  - Modify: `api/_lib/sessionRepo.ts`, `api/_lib/sessionCommon.ts`, `api/_lib/sessionService.ts`, `api/sessions/index.ts`
  - Test: `tests/unit/aiQuestionGenerator.test.ts`, `tests/api/sessions.test.ts`
- **Interfaces:**
  - Consumes: `allocateQuestionsBySkills`, `CreateSessionSchema` từ `T04`.
  - Produces:
    - `generateCustomSkillQuestions(params: { role: Role; level: Level; language: InterviewLanguage; requests: Array<{ skillLabel: string; count: number }>; deadlineMs: number; client?: GeminiClientLike }): Promise<GeneratedQuestionItem[]>`
    - `POST /api/sessions` response: `{ sessionId, role, level, mode, language, selectedSkills, targetQuestionCount, status: 'in_progress', currentQuestion: QuestionView }` (`QuestionView` gồm thêm `skillLabel`, `source: 'curated' | 'ai_generated'`, `hintUsed: boolean`, **không có `keyPoints` hay `hint`**).
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing tests:
    - `tests/unit/aiQuestionGenerator.test.ts`: validate batch prompt chống injection (dữ liệu `skillLabel` nằm trong boundary/sanitized), Zod schema yêu cầu đúng tổng `count` câu, đủ `prompt`, `hint`, `keyPoints` (≥ 2 ý), `sampleAnswer`; test retry 1 lần khi 503.
    - `tests/api/sessions.test.ts`:
      - Tạo 6 buổi liên tiếp trong cùng ngày UTC+7 thành công (không `429 DAILY_QUOTA_EXCEEDED`).
      - Chọn `N = 5` với 3 kỹ năng chuẩn `[React, SQL, Git]` → nhận đúng phân bổ `2 + 2 + 1`, ưu tiên câu chưa gặp, 0 `hint`/0 `keyPoints` trong response.
      - Chọn `N = 3` với `4` kỹ năng → `400`.
      - Chọn kỹ năng tự gõ `"Flutter"` (cả trộn lẫn lẫn 100% tự gõ `N = 7`) → gọi Gemini đúng 1 batch, lưu `source = 'ai_generated', created_by = userId, is_active = false`; tạo buổi mới cùng `"Flutter"` gọi Gemini sinh câu mới thay vì tái sử dụng.
      - Đang có buổi `in_progress` (dù `practice` hay `exam`) → `409 ACTIVE_SESSION_EXISTS`.
  - [ ] **Step 2:** Implement `api/_lib/aiQuestionGenerator.ts`, cập nhật `sessionRepo.ts` (`listActiveQuestionsBySkill`, `listSeenQuestionIdsBySkill`, `insertAiGeneratedQuestions`, `createSession`) và `sessionService.ts`.
  - [ ] **Step 3:** Chạy `npm test && npm run typecheck:api && npm run lint && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output `vitest` PASS + kiểm tra `esmImports.test.ts` + Vercel Preview Ready.

---

### Task T06: Backend Practice Mode (Gợi ý & Đáp án sau nộp), Exam Isolation & Bilingual Grading

- **Mục tiêu:** Triển khai đầy đủ luật 2 chế độ và song ngữ ở backend:
  - `POST /api/sessions/:id/hint`: xác thực JWT + chủ sở hữu + `in_progress` + `mode = 'practice'` → ghi `hint_used = true` và trả `hint` đúng ngôn ngữ buổi (`0` lần gọi Gemini).
  - `POST /api/sessions/:id/answer`: truyền `language` (`vi`/`en`) vào prompt chấm điểm Gemini; ở chế độ **`practice`** ép `forceCloseQuestion = true` (`followup_count = 0`), chấm + xác thực trích dẫn + lưu `final_*` & `evidence_quotes` ngay và trả kèm `practiceFeedback` (điểm `/100`, 3 tiêu chí `/100`, nhận xét + trích dẫn, **đáp án chuẩn `keyPoints` & `sampleAnswer`**); ở chế độ **`exam`** giữ nguyên tối đa 2 follow-up và **tuyệt đối không trả** điểm/nhận xét/đáp án.
  - `GET /api/sessions/:id`: khôi phục F5 đầy đủ cho cả `practice` (gồm `hintText` nếu `hintUsed = true`, và `practiceFeedback` chỉ cho các câu `status = 'answered'`) và `exam` (0 điểm/đáp án).
- **AC-V2 liên quan:** `AC-V2-06`, `AC-V2-07`, `AC-V2-08`, `AC-V2-09`, `AC-V2-10`, `AC-V2-11`, `AC-V2-14`, `AC-V2-15` (Review Focus #1).
- **Phụ thuộc:** `T01`, `T05`.
- **Files:**
  - Create: `api/sessions/[id]/hint.ts`
  - Modify: `api/_lib/promptBuilder.ts`, `api/_lib/gradingService.ts`, `api/_lib/sessionRepo.ts`, `api/_lib/sessionCommon.ts`, `api/_lib/sessionService.ts`
  - Test: `tests/api/v2PracticeAndSecurity.test.ts`, `tests/unit/promptBuilder.test.ts`
- **Interfaces:**
  - Produces:
    - `requestHint(deps, userId, sessionId, { sessionQuestionId }) => Promise<{ sessionQuestionId, hintText, hintUsed: true }>`
    - `PracticeFeedbackPayload = { score100: number; criteria100: { accuracy: number; structure: number; examples: number }; evidence: VerifiedEvidenceItem[]; lowCitationConfidence: boolean; referenceAnswer: { keyPoints: string[]; sampleAnswer: string | null }; hintUsed: boolean }`
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing tests trong `tests/api/v2PracticeAndSecurity.test.ts` và `tests/unit/promptBuilder.test.ts`:
    - `POST /hint` trên buổi `practice` của chủ sở hữu → `200`, trả đúng ngôn ngữ `vi`/`en`, lưu `hint_used = true`, `0` lần gọi Gemini, không lộ `keyPoints`.
    - `POST /hint` trên buổi `exam` → `403/409`; trên buổi user khác → `404`; trên câu đã nộp → `409`.
    - `POST /answer` trên buổi `practice` → không bao giờ sinh follow-up (`followup_count = 0`), trả ngay `practiceFeedback` kèm `score100` + `referenceAnswer`, khóa câu (nộp lần 2 cho cùng `sessionQuestionId` bị `409`); dùng gợi ý không trừ điểm.
    - `POST /answer` trên buổi `exam` → không có `practiceFeedback`, không có `scores`/`keyPoints`/`referenceAnswer` trong payload JSON.
    - `POST /skip` trên buổi `practice` → `0` lần gọi Gemini, không trả `referenceAnswer`, chuyển thẳng câu tiếp theo (`AC-V2-08`).
    - `GET /api/sessions/:id` (F5): với `practice` trả `practiceFeedback` CHỈ cho câu đã `answered`, KHÔNG trả cho câu `in_progress`/`pending`/`skipped`; với `exam` không trả bất kỳ điểm/đáp án nào.
    - `buildGradingPrompt` với `language: 'en'` yêu cầu nhận xét & follow-up bằng tiếng Anh nhưng chấp nhận ứng viên trả lời VI/EN/hỗn hợp.
  - [ ] **Step 2:** Implement `api/sessions/[id]/hint.ts`, cập nhật `promptBuilder.ts`, `gradingService.ts`, `sessionService.ts`, `sessionRepo.ts`.
  - [ ] **Step 3:** Chạy `npm test && npm run typecheck:api && npm run lint && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output `vitest` PASS + Vercel Preview Ready.

---

### Task T07: Backend Report Endpoint (`GET /api/sessions/:id/report`) & Bilingual Lifecycle

- **Mục tiêu:** Thêm endpoint `GET /api/sessions/:id/report` trả đầy đủ báo cáo thang 100 (quy đổi từ `0–5` gốc không sửa DB) kèm **đáp án chuẩn song ngữ** (`keyPoints`, `sampleAnswer`) và danh sách `turns` gốc cho chủ sở hữu khi buổi đã `completed`/`ended_early` (và trạng thái `grading_failed` không có điểm/đáp án), đồng thời truyền đúng `language` vào `finishSession` (chấm bù) và `regradeSession`.
- **AC-V2 liên quan:** `AC-V2-10`, `AC-V2-12`, `AC-V2-13`, `AC-V2-14`, `AC-V2-20` (Review Focus #1).
- **Phụ thuộc:** `T06`.
- **Files:**
  - Create: `api/sessions/[id]/report.ts`
  - Modify: `api/_lib/lifecycleService.ts`, `api/_lib/sessionRepo.ts`
  - Test: `tests/api/lifecycle.test.ts`, `tests/api/v2PracticeAndSecurity.test.ts`
- **Interfaces:**
  - Produces: `GET /api/sessions/:id/report` → `{ session: { ..., mode, language, selectedSkills, totalScore100, avgAccuracy100, avgStructure100, avgExamples100 }, questions: Array<{ ..., skillLabel, source, hintUsed, finalScore100, criteria100, evidence, referenceAnswer: { keyPoints, sampleAnswer } | null, turns }> }`.
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing tests:
    - Chủ sở hữu gọi `GET /report` cho buổi `completed` / `ended_early` (cả `exam` lẫn `practice`, kể cả câu `skipped`!) → `200`, có điểm `/100`, `source`, `hintUsed`, `evidence`, và `referenceAnswer` đúng ngôn ngữ `vi`/`en` (kể cả buổi V1 cũ quy đổi `3.8 → 76`).
    - Chủ sở hữu gọi `GET /report` cho buổi `in_progress` → `409 SESSION_IN_PROGRESS` (0 đáp án lộ ra).
    - Chủ sở hữu gọi `GET /report` cho buổi `grading_failed` → `200` với `status: 'grading_failed'`, giữ nguyên `turns`, `referenceAnswer = null`, điểm `null`.
    - User khác gọi `GET /report` → `404`.
    - `finishSession` & `regradeSession` trên buổi `language = 'en'` truyền `language: 'en'` vào `gradeTurnWithVerification`.
  - [ ] **Step 2:** Implement `getSessionReport()` trong `lifecycleService.ts` + handler `api/sessions/[id]/report.ts`.
  - [ ] **Step 3:** Chạy `npm test && npm run typecheck:api && npm run lint && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output `vitest` PASS + Vercel Preview Ready.

---

### Task T08: Frontend Auth & Setup V2 (Swiss Editorial Slate + Kết nối API thật)

- **Mục tiêu:** Nâng cấp `AuthPage.tsx` và `SetupPage.tsx` theo khung UI Swiss Editorial Slate (Phase 2b) kết nối dữ liệu thật: đọc 12 kỹ năng từ Supabase `public.skills`, 5 vị trí gợi ý không khóa, chọn `1..min(4, N)` kỹ năng + ô tự gõ kỹ năng AI (`1..40` ký tự), cảnh báo ngay khi chuyển `N = 3` lúc đang chọn 4 kỹ năng, chọn Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`VI`/`EN`), công tắc Avatar 3D (mặc định BẬT, truyền lựa chọn qua query/state tới phiên mà **không** dùng `localStorage` thay persistence dữ liệu), gỡ bỏ hoàn toàn UI quota ngày, giữ banner buổi `in_progress` và AI Disclaimer nguyên văn.
- **AC-V2 liên quan:** `AC-01`, `AC-02`, `AC-V2-01`, `AC-V2-02`, `AC-V2-03`, `AC-V2-05`, `AC-V2-16`, `AC-V2-24` (Review Focus #3).
- **Phụ thuộc:** `T05`.
- **Files:**
  - Modify: `src/constants/setup.ts`, `src/lib/setupLogic.ts`, `src/lib/apiClient.ts`, `src/lib/sessionData.ts`, `src/pages/AuthPage.tsx`, `src/pages/SetupPage.tsx`, `src/components/AppHeader.tsx`
  - Test: `tests/unit/setupLogic.test.ts`, `tests/unit/apiClient.test.ts`
- **Interfaces:**
  - Consumes: `POST /api/sessions`, `shared/skills.ts`, `src/components/v2/primitives.tsx`.
  - Produces: `SetupPage` điều hướng `/sessions/:id?avatar=1|0` kèm trạng thái tạo phiên thật.
- **TDD Steps:**
  - [ ] **Step 1:** Cập nhật `tests/unit/setupLogic.test.ts` & `tests/unit/apiClient.test.ts`: test logic gợi ý kỹ năng theo 5 vị trí, thêm/xóa kỹ năng tự gõ, chặn `K = 0` và `K = 4` khi `N = 3`, xác nhận không còn hàm quota; test `apiClient.createSession`, `apiClient.requestHint`, `apiClient.getSessionReport`.
  - [ ] **Step 2:** Nối `AuthPage.tsx` & `SetupPage.tsx` theo phong cách Phase 2b (đủ 5 trạng thái Default/Loading/Empty/Error/Focus, WCAG AA, 375px & 1440px).
  - [ ] **Step 3:** Chạy `npm run lint && npm test && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output test/build PASS + Playwright E2E (Phase 6) chụp `/auth` & `/setup` trên app thật + Vercel Preview Ready.

---

### Task T09: Frontend Interview Room V2 (Ôn tập + Thi thật + Song ngữ + F5 Restore)

- **Mục tiêu:** Nâng cấp `InterviewPage.tsx` hỗ trợ hoàn chỉnh 2 chế độ và 2 ngôn ngữ (kèm nút 🔊/🎤 Web Speech API đúng `vi-VN`/`en-US` khi tắt Avatar):
  - Hiển thị badge Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`VI`/`EN`), Kỹ năng của câu, nhãn **"Câu do AI tạo"** (`source === 'ai_generated'`).
  - Ở chế độ **Ôn tập**: nút **"Gợi ý"** gọi `POST /api/sessions/:id/hint`, hiện hộp gợi ý + nhãn **"Đã dùng gợi ý"**; sau khi nộp câu hiện ngay `PracticeFeedbackCard` (điểm `/100`, 3 tiêu chí `/100`, trích dẫn nguyên văn, đáp án chuẩn) + nút **"Câu tiếp theo"** / **"Xem báo cáo"**; bấm **"Bỏ qua câu"** chuyển thẳng câu kế tiếp không hiện đáp án; F5 khôi phục nguyên vẹn cả `hint` và thẻ đáp án của câu đã nộp.
  - Ở chế độ **Thi thật**: không có nút Gợi ý, giữ nguyên luồng tối đa 2 follow-up, ẩn tuyệt đối điểm/đáp án, giữ 2 nút khôi phục lỗi AI (`retryTurnId`, `skip-followup`), nút Hủy (`M = 0`) / Kết thúc sớm (`M ≥ 1`), modal xác nhận `AC-29`.
  - Chừa slot `AvatarSlot` (render có điều kiện chỉ khi `avatarEnabled === true` để T10 cắm lazy module vào).
- **AC-V2 liên quan:** `AC-09`, `AC-13`, `AC-15`–`AC-18`, `AC-29`–`AC-33`, `AC-V2-05`–`AC-V2-11`, `AC-V2-14`, `AC-V2-16`, `AC-V2-24`.
- **Phụ thuộc:** `T06`, `T08`.
- **Files:**
  - Modify: `src/pages/InterviewPage.tsx`, `src/lib/interviewState.ts`, `src/lib/speech.ts`, `src/hooks/useSpeechSynthesis.ts`, `src/hooks/useSpeechRecognition.ts`, `src/components/v2/PracticeFeedbackCard.tsx` (nhận props thật)
  - Test: `tests/unit/interviewState.test.ts`, `tests/unit/useSpeechSynthesis.test.ts`, `tests/unit/useSpeechRecognition.test.ts`
- **Interfaces:**
  - Consumes: `GET /api/sessions/:id`, `POST /hint`, `POST /answer`, `POST /skip`, `POST /skip-followup`, `POST /finish`, `POST /cancel`.
  - Produces: prop interface `AvatarPanelProps = { language: InterviewLanguage; state: AvatarStageState; textToSpeak: string | null; speakTrigger: number; onSpeakingChange: (speaking: boolean) => void; onFatalFallback: (reason: string) => void }`.
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing tests trong `tests/unit/interviewState.test.ts` và `tests/unit/useSpeech*.test.ts` cho: chuyển ngôn ngữ `vi-VN`/`en-US`, state Ôn tập (mở gợi ý → nộp → khóa câu → hiện đáp án → sang câu tiếp; bỏ qua không hiện đáp án), F5 restore cả 2 chế độ.
  - [ ] **Step 2:** Cập nhật `speech.ts`, hooks, `PracticeFeedbackCard.tsx` (prop-driven dữ liệu thật) và `InterviewPage.tsx`.
  - [ ] **Step 3:** Chạy `npm run lint && npm test && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output test/build PASS + Playwright E2E luồng Ôn tập & Thi thật + Vercel Preview Ready.

---

### Task T10: Frontend Avatar 3D Lazy-load (`TalkingHead` + `HeadAudio` + `Piper TTS Web Worker`)

- **Mục tiêu:** Triển khai chính thức ngăn xếp Avatar Phương án B đã chứng minh ở Spike Phase 2a (`docs/spikes/v2-avatar.md`), áp dụng đủ 4 giải pháp kỹ thuật từ spike:
  1. Cài 4 gói npm (`@met4citizen/talkinghead@1.8.2`, `@met4citizen/headaudio@1.1.0`, `@mintplex-labs/piper-tts-web@1.0.5`, `three@^0.186`) và copy 2 file nhỏ (27 KB) `headworklet.min.mjs` + `model-en-mixed.bin` vào `public/avatar/`.
  2. Chạy `TtsSession` trong **Web Worker** (`src/lib/avatar/piperWorker.ts`) với `wasmPaths.onnxWasm` khớp phiên bản `onnxruntime-web`, truyền `progress` trực tiếp vào `TtsSession.create()` (không gọi `piper.download()`), và reset `TtsSession._instance = null` mỗi khi đổi `vi ↔ en`.
  3. Lazy-load 100% `AvatarPanel.tsx` bằng `React.lazy(() => import('../components/avatar/AvatarPanel'))` chỉ khi `avatarEnabled === true` → **0 request** tới `three`/`talkinghead`/`headaudio`/`.glb`/`.onnx` khi Avatar TẮT (`AC-V2-16`).
  4. Hỗ trợ đủ 4 trạng thái (`idle / speaking / listening / thinking`), thanh tiến trình tải mô hình lần đầu, nút bật/tắt Avatar giữa buổi, và tự fallback mượt sang Web Speech API (🔊/🎤) kèm thông báo tiếng Việt nếu WebGL không hỗ trợ hoặc lỗi tải mạng (`AC-V2-19`).
- **AC-V2 liên quan:** `AC-V2-16`, `AC-V2-17`, `AC-V2-18`, `AC-V2-19` (Review Focus #5).
- **Phụ thuộc:** `T09`.
- **Files:**
  - Create: `public/avatar/headworklet.min.mjs`, `public/avatar/model-en-mixed.bin`
  - Create: `src/lib/avatar/piperWorker.ts`, `src/lib/avatar/avatarConfig.ts`, `src/components/avatar/AvatarPanel.tsx`
  - Modify: `package.json`, `vite.config.ts` *(nếu cần cấu hình worker ESM)*, `src/pages/InterviewPage.tsx`
  - Test: `tests/unit/avatarLazyLoad.test.ts` *(kiểm tra `avatarConfig`, WebGL guard, state mapping, và static import graph đảm bảo `InterviewPage` không static-import `three`/`talkinghead`/`headaudio`/`piper-tts-web`!)*
- **Interfaces:**
  - Consumes: `AvatarPanelProps` từ `T09`.
  - Produces: lazy chunk riêng `AvatarPanel-*.js` + `piperWorker-*.js`.
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing unit test `tests/unit/avatarLazyLoad.test.ts`: kiểm tra `getVoiceIdForLanguage('vi') === 'vi_VN-vais1000-medium'`, `getVoiceIdForLanguage('en') === 'en_US-hfc_female-medium'`, `detectWebGLSupport()`, và static AST/regex test đảm bảo không file nào ngoài `src/components/avatar/` và `src/lib/avatar/` static-import 4 thư viện nặng.
  - [ ] **Step 2:** Implement `avatarConfig.ts`, `piperWorker.ts`, `AvatarPanel.tsx` (nối `TalkingHead` + `HeadAudio` + `DelayNode(0.1)` + 4 trạng thái + cleanup `dispose()` khi unmount/tắt Avatar), gắn vào `InterviewPage.tsx` qua `React.lazy`.
  - [ ] **Step 3:** Chạy `npm run build` và kiểm tra kích thước main bundle (tăng ≤ +15 KB gzip; `AvatarPanel` tách thành chunk riêng).
  - [ ] **Step 4:** Chạy Playwright E2E xác minh: (a) Avatar TẮT → 0 network request tới `three`/`.glb`/`.onnx`/`headaudio`; (b) Avatar BẬT → tải và phát âm VI/EN + nhép môi; (c) giả lập lỗi WebGL/mạng → tự fallback không treo phiên.
- **Cách kiểm tra & Evidence:** Output `vite build` (chunk size table) + unit test PASS + Playwright network trace (0 request khi OFF, speaking viseme khi ON) + Vercel Preview Ready.

---

### Task T11: Frontend Report `/100`, History Mode Filter & Exam-Only Trend Chart

- **Mục tiêu:** Nâng cấp `ReportPage.tsx` và `HistoryPage.tsx` theo khung Swiss Editorial Slate + thang điểm nguyên `0–100` (quy đổi từ `0–5` gốc không sửa DB V1):
  - `ReportPage.tsx`: gọi `GET /api/sessions/:id/report`, hiển thị AI Disclaimer nguyên văn, điểm tổng & 3 tiêu chí `/100`, tỷ lệ `M/N`, nhãn **"Câu do AI tạo"** & **"Đã dùng gợi ý"**, trích dẫn nguyên văn, khối **Đáp án chuẩn (`key_points` + câu trả lời mẫu)** cho cả câu trả lời lẫn câu bỏ qua, giữ nguyên cảnh báo `≥ 2/3 unverified`, banner `< 70%` + nút *"Chấm lại báo cáo"* và trạng thái `Chờ chấm` + *"Tạo lại báo cáo"*.
  - `HistoryPage.tsx`: bộ lọc **Chế độ (`Tất cả / Thi thật / Ôn tập`)**, **Vị trí (5 vị trí + Tất cả)**, **Mức độ (`Tất cả / Intern / Fresher`)**; tách hoàn toàn **Thẻ tổng quan, Delta cùng Vị trí–Mức độ và Biểu đồ đường trục Y `0–100`** chỉ tính trên buổi **Thi thật** đã kết thúc (`completed`/`ended_early`); khi lọc `Ôn tập` ẩn khối biểu đồ & hiện dòng ghi chú trung tính; khi `< 2` buổi Thi thật ẩn biểu đồ & hiện nhắc cần tối thiểu 2 buổi Thi thật; bảng lịch sử hiển thị cả Ôn tập và Thi thật (loại `cancelled`) kèm badge Chế độ, Ngôn ngữ, Kỹ năng và điểm `/100`.
  - Dọn dẹp: gỡ `src/pages/DesignPreviewPage.tsx` khỏi `src/App.tsx` (hoặc giữ sạch chỉ phục vụ dev nếu không ảnh hưởng bundle) và kiểm tra không còn code thừa V1.
- **AC-V2 liên quan:** `AC-V2-12`, `AC-V2-13`, `AC-V2-20`, `AC-V2-21`, `AC-V2-22`, `AC-V2-23`, `AC-V2-24`.
- **Phụ thuộc:** `T07`, `T08`.
- **Files:**
  - Modify: `src/lib/sessionData.ts`, `src/lib/viewModels.ts`, `src/lib/historyLogic.ts`, `src/lib/reportLogic.ts`, `src/lib/formatters.ts`, `src/components/HistoryTrendChart.tsx`, `src/pages/ReportPage.tsx`, `src/pages/HistoryPage.tsx`
  - Test: `tests/unit/viewModels.test.ts`, `tests/unit/historyView.test.ts`, `tests/unit/reportView.test.ts`, `tests/unit/formatters.test.ts`
- **Interfaces:**
  - Consumes: `GET /api/sessions/:id/report`, `listHistorySessions()` (đọc thêm `mode`, `language`, `selected_skills`), `toScore100()`.
- **TDD Steps:**
  - [ ] **Step 1:** Viết failing tests trong `tests/unit/historyView.test.ts`, `tests/unit/viewModels.test.ts`, `tests/unit/reportView.test.ts`:
    - Buổi V1 cũ (`total_score = 3.8`, `mode = 'exam'`) hiển thị `76/100` mà không sửa dữ liệu gốc.
    - Trộn buổi Ôn tập (`90/100`) và Thi thật (`68/100`, `76/100`) cùng `Fullstack-Fresher` → biểu đồ & KPI chỉ chứa 2 buổi Thi thật, Delta = `+8` (không bị nhiễu bởi buổi Ôn tập).
    - Lọc `mode = 'practice'` → cờ `showExamAnalytics = false` kèm dòng ghi chú trung tính, danh sách vẫn hiển thị đủ các buổi Ôn tập.
    - Lọc `mode ∈ {'all', 'exam'}` với `0` hoặc `1` buổi Thi thật → không vẽ biểu đồ rỗng.
  - [ ] **Step 2:** Cập nhật `historyLogic.ts`, `viewModels.ts`, `HistoryTrendChart.tsx` (trục Y `0–100`, tooltip đầy đủ ngày, độ dài, `M/N`, kỹ năng, 4 điểm `/100`), `ReportPage.tsx`, `HistoryPage.tsx`.
  - [ ] **Step 3:** Chạy `npm run lint && npm test && npm run typecheck:api && npm run build` → PASS.
- **Cách kiểm tra & Evidence:** Output test/build PASS + Playwright E2E `/reports/:id` & `/history` (cả 375px & 1440px) + Vercel Preview Ready.

---

## 5. Biến môi trường mới, Cấu hình Supabase/Vercel & Điểm cần lưu ý

### 5.1 Biến môi trường mới
- **Không cần thêm bất kỳ biến môi trường hay API key mới nào!** Toàn bộ V2 tiếp tục dùng đúng 4 biến hiện có:
  - Frontend (public): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  - Server-only (`api/` & RLS test): `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`
  - Piper TTS + HeadAudio + TalkingHead chạy 100% phía trình duyệt, **0 API key**.

### 5.2 Thao tác Supabase / Vercel cần thực hiện trong quá trình triển khai
- **Supabase Cloud (`ndckfoivyjancapomjig`):**
  1. Ở **T01**: chạy `supabase/migrations/0004_v2_schema_skills_modes.sql` và `0005_v2_rls_and_grants.sql` lên Supabase thật (qua Supabase CLI / SQL Editor) trước khi chạy `npm run test:rls`.
  2. Ở **T03**: chạy `supabase/seed_v2_skills.sql` (~240 câu chuẩn VI/EN + ánh xạ 120 câu V1) lên Supabase thật.
  3. *(Lưu ý nếu không có `SUPABASE_DB_URL` / CLI token trong máy, agent sẽ dừng hỏi người dùng đúng 1 lần để chạy SQL hoặc cung cấp quyền áp dụng migration theo luật dừng của phiên tự chạy.)*
- **Vercel:** Không cần đổi cấu hình Dashboard — `vercel.json` đã cấu hình sẵn `api/**/*.ts` (`maxDuration: 120`) và SPA rewrite `/((?!api/).*)`.

### 5.3 Quyết định còn thiếu
- **Không còn quyết định mở nào chặn Phase 4.** Toàn bộ 5 điểm §6 / §10.2 đã được chốt rõ ở Mục 2 và đối chiếu không mâu thuẫn với bất kỳ mục `[Chốt]` nào của `docs/specs/spec-13-v2.md`.

---

## 6. Self-Review Checklist (`writing-plans`)

- [x] **Spec coverage:** Đã đối chiếu toàn bộ `AC-V2-01`…`AC-V2-24` và bảng kế thừa `AC-01`…`AC-33` — 100% có task sở hữu rõ ràng từ `T01` đến `T11`.
- [x] **Step scan:** Mọi task đều chỉ rõ file tạo/sửa/xóa, chữ ký hàm/API, test case cụ thể với giá trị từ spec và tiêu chí PASS đo được; không có task chung chung kiểu "làm backend".
- [x] **Type consistency:** Tên bảng (`skills`, `question_skills`, `question_key_points`), cột (`mode`, `language`, `selected_skills`, `skill_label`, `hint_used`, `source`, `created_by`), endpoint (`POST /api/sessions/:id/hint`, `GET /api/sessions/:id/report`), hàm (`allocateQuestionsBySkills`, `toScore100`, `generateCustomSkillQuestions`) đồng nhất xuyên suốt `T01`–`T11`.
- [x] **Review Focus:** Cả 5 failure modes rủi ro cao nhất đều được gắn vào test TDD của task tương ứng (`T02`, `T04`, `T05`, `T06`, `T07`, `T08`, `T10`).
- [x] **Execution method `[Agent tự quyết]`:** Thực thi theo quy trình **Native (`executing-plans` + `ponytail` + `test-driven-development`)** từng GitHub issue độc lập ở Phase 5–6 để giữ ngữ cảnh mạch lạc giữa DB, API và UI, kèm cổng kiểm chứng `lint + test + typecheck:api + build + Vercel Preview Ready + E2E` cho từng PR.
