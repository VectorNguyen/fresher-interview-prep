# Bản nháp danh sách GitHub Issues — SPEC-13 (MVP)

- **Repository đích:** `VectorNguyen/fresher-interview-prep`
- **Tài liệu nguồn:** `docs/plans/spec-13-implementation-plan.md`, `docs/specs/spec-13-interview-mvp.md`, `docs/stitch-gap-report.md`
- **Trạng thái:** Bản nháp chờ duyệt — **chưa** tạo label, milestone hay issue trên GitHub. Chỉ thực thi bằng `gh` CLI sau khi khách hàng xác nhận `"OK"`.
- **Ghi chú tham chiếu phụ thuộc:** Trong bản nháp dùng mã thứ tự `[NN]` (`[01]`…`[12]`). Khi tạo thật trên GitHub theo đúng thứ tự từ `[01]` đến `[12]`, từng `[NN]` trong dòng `Phụ thuộc:` sẽ được thay bằng số issue GitHub thực tế (`#số`).

---

## 1. Milestones & Labels dự kiến tạo

### Milestones (3)

| Milestone | Phạm vi | Các issue thuộc milestone |
| --- | --- | --- |
| **M1 Walking skeleton** | Nền tảng kiểm chứng, DB/RLS (AC-03), domain thuần, lớp Gemini có kiểm tra trích dẫn, 4 API lõi, Supabase Auth, nối luồng mỏng Setup → Phỏng vấn → Báo cáo và deploy kiểm chứng lên Vercel (Plan Task 1–6). | `[01]` – `[07]` |
| **M2 Hoàn thiện MVP** | Hoàn thiện toàn bộ vòng đời API phiên, ngân hàng 60 câu hỏi seed + `key_points`, và làm dày đủ 4 màn Setup / Phỏng vấn / Báo cáo / Lịch sử theo spec & `docs/stitch-gap-report.md` (Plan Task 7–12). | `[08]` – `[10]` |
| **M3 Nghiệm thu** | Kiểm thử E2E Playwright, bộ Eval 15 mẫu (kèm chống prompt injection) và đóng gói bàn giao dự án (README, hướng dẫn chạy/deploy, rà soát `docs/ai-log.md`, kịch bản demo) (Plan Task 13 + Đóng gói bàn giao). | `[11]` – `[12]` |

### Labels (5 — mỗi issue dùng đúng 1 label)

| Label | Ý nghĩa | Màu gợi ý |
| --- | --- | --- |
| `infra` | Hạ tầng công cụ kiểm tra chất lượng, cấu hình deploy Vercel, smoke endpoint. | `#5319e7` |
| `skeleton` | Các lát cắt walking skeleton đầu-cuối (M1). | `#0e8a16` |
| `feature` | Tính năng hoàn thiện MVP (M2). | `#1d76db` |
| `test` | Kiểm thử E2E Playwright và bộ Eval chấm điểm (M3). | `#fbca04` |
| `docs` | Đóng gói bàn giao, README, hướng dẫn vận hành và demo (M3). | `#0075ca` |

---

## 2. Bảng tổng hợp 12 Issues

| Số | Tiêu đề | Label | Milestone | Phụ thuộc | AC phủ | Task plan tương ứng |
| --- | --- | --- | --- | --- | --- | --- |
| `[01]` | `[01] Thiết lập công cụ kiểm tra chất lượng, cấu hình Vercel và endpoint /api/health` | `infra` | M1 Walking skeleton | Không có | Hạ tầng kiểm chứng chung (AC-01…AC-29) | Task 1 |
| `[02]` | `[02] Tạo schema Postgres 7 bảng, trigger bảo vệ điểm, RLS và test AC-03` | `skeleton` | M1 Walking skeleton | `[01]` | AC-03, AC-06 | Task 2 |
| `[03]` | `[03] Xây dựng thư viện domain thuần cho state machine, trích dẫn, tính điểm và quota` | `skeleton` | M1 Walking skeleton | `[01]` | AC-05, AC-09, AC-11, AC-12, AC-14, AC-15, AC-16, AC-20, AC-21, AC-22, AC-23, AC-26, AC-27, AC-29 | Task 3 |
| `[04]` | `[04] Tạo hạ tầng backend xác thực JWT, prompt chống injection và dịch vụ chấm Gemini` | `skeleton` | M1 Walking skeleton | `[01]`, `[03]` | AC-03, AC-10, AC-17, AC-21, AC-22 | Task 4 |
| `[05]` | `[05] Triển khai 4 API lõi cho luồng phỏng vấn walking skeleton` | `skeleton` | M1 Walking skeleton | `[02]`, `[03]`, `[04]` | AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-17, AC-20, AC-21, AC-22 | Task 5 |
| `[06]` | `[06] Tích hợp Supabase Auth, bảo vệ route và hoàn thiện màn Đăng nhập` | `skeleton` | M1 Walking skeleton | `[01]`, `[02]` | AC-01, AC-02, AC-03 | Task 6 (phần 1) |
| `[07]` | `[07] Nối luồng mỏng Setup–Phỏng vấn–Báo cáo và deploy kiểm chứng Vercel` | `skeleton` | M1 Walking skeleton | `[05]`, `[06]` | AC-04, AC-10, AC-13, AC-20 | Task 6 (phần 2) |
| `[08]` | `[08] Hoàn thiện API vòng đời phiên và ngân hàng 60 câu hỏi seed` | `feature` | M2 Hoàn thiện MVP | `[02]`, `[05]` | AC-08, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-23, AC-24, AC-29 | Task 7, Task 8 |
| `[09]` | `[09] Hoàn thiện màn Setup và màn Phỏng vấn theo spec và gap report` | `feature` | M2 Hoàn thiện MVP | `[07]`, `[08]` | AC-04, AC-05, AC-06, AC-07, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-29 | Task 9, Task 10 |
| `[10]` | `[10] Hoàn thiện màn Báo cáo và màn Lịch sử kèm biểu đồ SVG thuần` | `feature` | M2 Hoàn thiện MVP | `[03]`, `[07]`, `[08]` | AC-19, AC-20, AC-21, AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-28 | Task 11, Task 12 |
| `[11]` | `[11] Viết bộ kiểm thử E2E Playwright và bộ Eval 15 mẫu chống prompt injection` | `test` | M3 Nghiệm thu | `[08]`, `[09]`, `[10]` | AC-01, AC-02, AC-03, AC-09, AC-10, AC-11, AC-12, AC-13, AC-17, AC-20, AC-21, AC-22, AC-23, AC-25, AC-27, AC-28, AC-29 | Task 13 |
| `[12]` | `[12] Đóng gói tài liệu bàn giao, hướng dẫn vận hành và kịch bản demo` | `docs` | M3 Nghiệm thu | `[11]` | Nghiệm thu & bàn giao toàn bộ AC-01…AC-29 | Đóng gói bàn giao (Prompt 7) |

---

## 3. Nội dung đầy đủ từng Issue

---

### Issue [01]

- **Tiêu đề:** `[01] Thiết lập công cụ kiểm tra chất lượng, cấu hình Vercel và endpoint /api/health`
- **Label:** `infra`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 1

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Bổ sung hạ tầng kiểm tra chất lượng (`lint`, `test`, `test:rls`, `typecheck:api`), cài đúng bộ thư viện tối thiểu đã chốt trong plan, cấu hình `vercel.json` (Fluid Compute, `maxDuration`, SPA rewrite) và triển khai smoke endpoint `GET /api/health` kèm unit/API test đầu tiên.

## Các AC liên quan
- Hạ tầng kiểm chứng nền tảng cho toàn bộ `AC-01`…`AC-29`.

## Phạm vi

### Làm (In scope)
- Cài đặt đúng danh sách thư viện tối thiểu theo plan: `@supabase/supabase-js`, `@google/genai`, `zod` (dependencies) và `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `@types/node` (devDependencies).
- Thêm các script `lint`, `test`, `test:rls`, `typecheck:api` vào `package.json`.
- Bổ sung tên biến tùy chọn `GEMINI_MODEL=` (không gán giá trị) vào `.env.example`.
- Cấu hình `eslint.config.js`, `vitest.config.ts`, `tsconfig.api.json`.
- Cấu hình `vercel.json`: bật `"fluid": true`, đặt `maxDuration` (`60s` cho `api/sessions/[id]/answer.ts`, `120s` cho `finish.ts` & `regrade.ts`, `30s` cho các route `api/**/*.ts` còn lại) và `rewrites` giữ `/api/(.*)` trước catch-all SPA `/(.*) -> /index.html`.
- Triển khai `GET /api/health` trả `200 { ok: true, timestamp }` và viết test `tests/api/health.test.ts` theo quy trình TDD.

### Không làm (Out of scope)
- Không cài thư viện biểu đồ, thư viện UI hay thư viện ngoài danh sách đã chốt trong plan.
- Không sửa giao diện `src/` hay tạo migration DB/logic nghiệp vụ phỏng vấn ở issue này.
- Không cấu hình Playwright (thuộc `[11]`).

## Danh sách file dự kiến tạo/sửa
- Sửa: `package.json`, `.env.example`
- Tạo mới: `eslint.config.js`, `vitest.config.ts`, `tsconfig.api.json`, `vercel.json`, `api/health.ts`, `tests/api/health.test.ts`

## Definition of Done
- [ ] Code hoàn thành đúng hợp đồng Task 1 trong `docs/plans/spec-13-implementation-plan.md`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api` đều xanh (0 error)
- [ ] Tự kiểm tra trên trình duyệt (N/A — issue hạ tầng & API health)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: Không có
```

---

### Issue [02]

- **Tiêu đề:** `[02] Tạo schema Postgres 7 bảng, trigger bảo vệ điểm, RLS và test AC-03`
- **Label:** `skeleton`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 2

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Khởi tạo đầy đủ lược đồ cơ sở dữ liệu Supabase Postgres 7 bảng, index tối ưu (gồm unique index giới hạn 1 buổi `in_progress`/user), trigger ngăn ghi điểm khi phiên chưa kết thúc, chính sách RLS + `REVOKE SELECT` cho bảng server-only (`question_key_points`, `turn_gradings`), bản seed mỏng 10 câu cho walking skeleton và bộ test RLS chạy bằng JWT thật chứng minh `AC-03`.

## Các AC liên quan
- `AC-03`: Cô lập dữ liệu giữa User A và User B; thu hồi hoàn toàn quyền `SELECT` đối với `question_key_points` & `turn_gradings`; không đọc được `session_questions` và `evidence_quotes` khi phiên đang `in_progress`.
- `AC-06`: Đảm bảo ở tầng DB mỗi người dùng chỉ có tối đa 1 phiên `in_progress` (`idx_one_in_progress_session_per_user`).

## Phạm vi

### Làm (In scope)
- Tạo `supabase/migrations/0001_initial_schema.sql`: đủ 7 bảng (`questions`, `question_key_points`, `interview_sessions`, `session_questions`, `turns`, `turn_gradings`, `evidence_quotes`), CHECK constraints (bao gồm ràng buộc chống lộ điểm trên `interview_sessions`), unique constraints, các index truy vấn quota/delta/1 `in_progress`, và trigger `enforce_no_scores_while_active` trên `session_questions`.
- Tạo `supabase/migrations/0002_rls_policies.sql`: bật RLS 100% trên 7 bảng; `REVOKE INSERT, UPDATE, DELETE, TRUNCATE` trên schema `public` cho `anon, authenticated`; `REVOKE ALL` trên `question_key_points` và `turn_gradings` cho `anon, authenticated`; `REVOKE SELECT` trên các bảng dữ liệu cho `anon`; tạo đúng 5 policy `SELECT` cho `authenticated` (trong đó `session_questions` và `evidence_quotes` chỉ cho đọc khi `interview_sessions.status IN ('completed', 'ended_early')`).
- Tạo `supabase/seed.sql` bản walking skeleton gồm 10 câu `backend` + `intern` kèm `key_points` idempotent (`ON CONFLICT (slug) DO UPDATE`).
- Tạo `tests/api/rls.test.ts` gồm 5 test dùng Supabase JWT thật (User A & User B) chứng minh `AC-03` và chạy xác nhận xanh trên Supabase Cloud.

### Không làm (Out of scope)
- Chưa biên soạn đủ 60 câu hỏi cho cả 6 cặp Vị trí–Mức độ (thuộc `[08]`).
- Chưa viết endpoint API hay giao diện frontend.

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `supabase/migrations/0001_initial_schema.sql`, `supabase/migrations/0002_rls_policies.sql`, `supabase/seed.sql`, `tests/api/rls.test.ts`

## Definition of Done
- [ ] Migration & seed mỏng áp dụng thành công lên Supabase Cloud khớp Mục 2 của `docs/plans/spec-13-implementation-plan.md`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build` và `npm run test:rls` (5/5 test JWT thật chứng minh `AC-03`) đều xanh
- [ ] Tự kiểm tra trên trình duyệt (N/A — issue DB & RLS)
- [ ] Không commit secret / `.env` / thông tin tài khoản test; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [01]
```

---

### Issue [03]

- **Tiêu đề:** `[03] Xây dựng thư viện domain thuần cho state machine, trích dẫn, tính điểm và quota`
- **Label:** `skeleton`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 3

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Triển khai toàn bộ logic nghiệp vụ thuần (không phụ thuộc I/O) trong `shared/` dùng chung cho backend, frontend và unit test: định nghĩa kiểu domain, Zod schemas (gồm `GeminiGradingSchema`), tính ranh giới ngày `Asia/Ho_Chi_Minh` (UTC+7), state machine điều phối lượt & phiên, thuật toán chuẩn hóa + ánh xạ trích dẫn nguyên văn và công thức tính điểm `50/25/25` chia `N` cùng chỉ số Lịch sử.

## Các AC liên quan
- `AC-05`, `AC-09`, `AC-11`, `AC-12`, `AC-14`, `AC-15`, `AC-16`, `AC-20`, `AC-21`, `AC-22`, `AC-23`, `AC-26`, `AC-27`, `AC-29`.

## Phạm vi

### Làm (In scope)
- `shared/types.ts`: kiểu domain dùng chung (`Role`, `Level`, `TargetQuestionCount`, `SessionStatus`, `QuestionStatus`, `Criterion`, `CitationStatus`, `GeminiGradingResult`, `VerifiedEvidenceItem`, `SessionReportSummary`, `HistoryMetrics`).
- `shared/schemas.ts`: Zod schemas cho request API (`CreateSessionSchema`, `SubmitAnswerSchema`, `SkipQuestionSchema`, `FinishSessionSchema`, `RegradeSessionSchema`) và `GeminiGradingSchema` (`.superRefine` khóa chặt: đủ 3 tiêu chí, cấm `missing_content: true` khi điểm `>= 2`, bắt buộc `follow_up_question >= 10` ký tự khi `next_action === 'follow_up'`).
- `shared/quota.ts`: `DAILY_SESSION_LIMIT = 3`, `getVietnamDayBoundsUtc(now)` và `computeRemainingQuota(usedCount)` — ghim Review Focus #4 (ranh giới `16:59:59Z` vs `17:00:00Z`).
- `shared/stateMachine.ts`: `MAX_FOLLOWUPS = 2`, `MIN_ANSWER_LENGTH = 10`, `decideTurnTransition`, `resolveSkipOutcome` (gồm nhánh AC-29), `getSessionExitActions`, `resolveEarlyExitQuestionStatuses`.
- `shared/citation.ts`: `normalizeWithSpanMap`, `normalizeCandidateQuote`, `verifyQuoteAgainstTurns`, `verifyAllCriteriaCitations` — chuẩn hóa Unicode NFC, gộp `\s+`, lowercase, bỏ dấu câu đầu/cuối trích dẫn, ánh xạ chính xác vị trí về chuỗi gốc không lệch ký tự (ghim Review Focus #3: NFD tiếng Việt, xuống dòng, dấu câu).
- `shared/scoring.ts`: `calculateQuestionScore` (`50/25/25`), `calculateSessionScores` (chia `N`, làm tròn 1 chữ số thập phân), `calculateValidCitationRatio` (loại trừ `skipped` & `missing_content` mức `0–1`, ngưỡng `< 0.70`), `computeHistoryAnalytics` (loại trừ `in_progress`/`grading_failed`/`cancelled`, delta cùng vị trí–mức độ, tìm tiêu chí yếu nhất).
- Viết đầy đủ unit test Vitest bao phủ 100% nhánh nghiệp vụ trong `tests/unit/`.

### Không làm (Out of scope)
- Không gọi Supabase, mạng hay Gemini API trong `shared/`.
- Chưa tạo endpoint `api/` hay sửa màn hình `src/`.

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `shared/types.ts`, `shared/schemas.ts`, `shared/quota.ts`, `shared/stateMachine.ts`, `shared/citation.ts`, `shared/scoring.ts`
- Tạo mới (test): `tests/unit/quota.test.ts`, `tests/unit/stateMachine.test.ts`, `tests/unit/citation.test.ts`, `tests/unit/scoring.test.ts`

## Definition of Done
- [ ] Toàn bộ 6 module `shared/` thuần túy không phụ thuộc I/O, chữ ký khớp Mục 4–6 & 8 trong `docs/plans/spec-13-implementation-plan.md`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api` xanh 100% (bao gồm test Review Focus #3 và #4)
- [ ] Tự kiểm tra trên trình duyệt (N/A — thư viện domain thuần)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [01]
```

---

### Issue [04]

- **Tiêu đề:** `[04] Tạo hạ tầng backend xác thực JWT, prompt chống injection và dịch vụ chấm Gemini`
- **Label:** `skeleton`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 4

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Xây dựng lớp dùng chung ở server `api/_lib/`: xác thực Supabase Bearer JWT, client `service_role`, helper chuẩn hóa HTTP/lỗi, bộ dựng prompt chứa đủ rubric 18 mốc + cơ chế chống prompt injection 3 lớp, wrapper `@google/genai` (Structured Output + Zod + ngân sách deadline + ưu tiên retry trong trần `<= 2` lần gọi) và dịch vụ chấm điểm kèm xác thực trích dẫn nguyên văn + retry trích dẫn tối đa 1 lần.

## Các AC liên quan
- `AC-03` (xác thực JWT và không tin `user_id` từ client), `AC-10`, `AC-17`, `AC-21`, `AC-22`.

## Phạm vi

### Làm (In scope)
- `api/_lib/http.ts`: chuẩn hóa response JSON, mã lỗi thống nhất `{ error: { code, message, retryable?, details? } }`, parse/validate UUID `sessionId`.
- `api/_lib/supabaseAdmin.ts`: khởi tạo Supabase `service_role` client chỉ chạy phía server.
- `api/_lib/auth.ts`: `requireAuth(request)` đọc header `Authorization: Bearer <token>` và xác thực qua `supabaseAdmin.auth.getUser(token)`, trả `401 UNAUTHORIZED` khi thiếu/hết hạn/sai.
- `api/_lib/promptBuilder.ts`: khai báo `PROMPT_VERSION`, nhúng đủ rubric 18 mốc (Spec 5.1) + `key_points` + lịch sử lượt của câu vào `systemInstruction` có chỉ thị miễn nhiễm injection; cô lập bài làm ứng viên bằng boundary ngẫu nhiên `<<<CANDIDATE_DATA_${nonce}_START>>>`…`END>>>` và chỉ vô hiệu hóa tiền tố delimiter giả mà **giữ nguyên vẹn thẻ HTML/SQL hợp lệ** của ứng viên (ghim Review Focus #2); thêm `buildCitationRepairPrompt`.
- `api/_lib/gemini.ts`: wrapper `@google/genai` (`GEMINI_MODEL || 'gemini-2.5-flash'`, `temperature: 0.1`, `responseMimeType: 'application/json'`, `responseSchema`), tính timeout từng lần gọi `min(perCallTimeoutMs, deadlineMs - now())`, thực thi thứ tự ưu tiên retry (`429`/`503`/timeout > sai `GeminiGradingSchema`) trong trần `maxCalls = 2`, dừng sớm trả `AI_TIMEOUT` khi thời gian còn lại `< 6000ms`.
- `api/_lib/gradingService.ts`: điều phối chấm lượt (`gradeTurnWithVerification`) dùng chung `callsUsed` và `deadlineMs`, lưu `turn_gradings` (kèm `model_version`, `prompt_version`, `latency_ms`), chạy `decideTurnTransition`, chạy xác thực trích dẫn ở lượt chốt câu và chỉ retry trích dẫn 1 lần khi `callsUsed < 2` và còn đủ `>= 6000ms` (nếu vẫn sai hoặc hết ngân sách thì đặt `original_quote = null`, `citation_status = 'unverified'`); hàm `finalizeAndPersistSessionScores`.
- Viết unit test `tests/unit/promptBuilder.test.ts` (Review Focus #2) và `tests/unit/geminiAndGrading.test.ts` (mock `@google/genai`).

### Không làm (Out of scope)
- Chưa viết các route handler `api/sessions/**` (thuộc `[05]` và `[08]`).
- Chưa viết hàm chấm bù/chấm lại nhiều câu (`backfillUngradedQuestions`, `regradeUnverifiedQuestions` — thuộc `[08]`).

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `api/_lib/http.ts`, `api/_lib/supabaseAdmin.ts`, `api/_lib/auth.ts`, `api/_lib/promptBuilder.ts`, `api/_lib/gemini.ts`, `api/_lib/gradingService.ts`
- Tạo mới (test): `tests/unit/promptBuilder.test.ts`, `tests/unit/geminiAndGrading.test.ts`

## Definition of Done
- [ ] Mọi lời gọi Gemini đều đi qua `api/_lib/gemini.ts` có `responseSchema`, `zod`, ngân sách deadline, trần `<= 2` lần gọi và lưu đủ `model_version`/`prompt_version`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api` xanh 100% (bao gồm test Review Focus #2 và ngân sách deadline/retry)
- [ ] Tự kiểm tra trên trình duyệt (N/A — lớp hạ tầng backend)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [01], [03]
```

---

### Issue [05]

- **Tiêu đề:** `[05] Triển khai 4 API lõi cho luồng phỏng vấn walking skeleton`
- **Label:** `skeleton`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 5

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Triển khai 4 Vercel Serverless Function cốt lõi cho luồng phỏng vấn mỏng đầu-cuối (`POST /api/sessions`, `GET /api/sessions/:id`, `POST /api/sessions/:id/answer`, `POST /api/sessions/:id/finish` bản chuẩn hoàn tất câu `N`) kèm bộ integration test Vitest (mock Gemini) bảo đảm tính bất biến idempotency khi bấm *"Thử lại"* và không lộ điểm/đáp án giữa buổi.

## Các AC liên quan
- `AC-05`, `AC-06`, `AC-07`, `AC-08` (chọn `N` câu không trùng ưu tiên câu chưa gặp), `AC-09`, `AC-10`, `AC-11`, `AC-12`, `AC-13`, `AC-17` (lưu `turns` trước khi gọi Gemini & `retryTurnId`), `AC-20`, `AC-21`, `AC-22`.

## Phạm vi

### Làm (In scope)
- `api/sessions/index.ts` (`POST /api/sessions`): xác thực JWT; chặn `409 ACTIVE_SESSION_EXISTS` khi đang có buổi `in_progress` (cho phép tạo mới khi chỉ có `grading_failed` — `AC-07`); chặn `429 DAILY_QUOTA_EXCEEDED` khi đủ 3 buổi/ngày UTC+7 (loại trừ `cancelled` — `AC-05`); chọn `N` câu không trùng đúng `(role, level)` ưu tiên câu user chưa từng gặp (`AC-08`); tạo `interview_sessions` và `N` `session_questions`; trả câu đầu tiên không kèm `key_points`.
- `api/sessions/[id]/index.ts` (`GET /api/sessions/:id`): xác thực JWT + kiểm tra sở hữu (`404` nếu thuộc user khác), trả thông tin phiên, câu hỏi và danh sách `turns` đã lưu để khôi phục khi F5 (`AC-13`) — tuyệt đối không trả trường điểm hay `key_points`.
- `api/sessions/[id]/answer.ts` (`POST /api/sessions/:id/answer`): xác thực JWT + sở hữu + `trim(answerText) >= 10` (`400 ANSWER_TOO_SHORT`, 0 lần gọi Gemini); lưu `turns` (`grading_status = 'pending'`) **trước** khi gọi Gemini hoặc tái sử dụng bản ghi khi có `retryTurnId` (trả `409 TURN_ALREADY_GRADED` nếu lượt đã chấm — ghim Review Focus #1); đặt `deadlineMs = Date.now() + 52_000` (`perCallTimeoutMs = 25_000`, `maxCalls = 2`); nếu lỗi/cạn deadline cập nhật `turns.grading_status = 'failed'` và trả `502`/`504` kèm `turnId`; nếu thành công áp dụng `decideTurnTransition`, chạy xác thực trích dẫn ở lượt chốt câu và trả payload điều hướng **ẩn hoàn toàn điểm/nhận xét**.
- `api/sessions/[id]/finish.ts` (`POST /api/sessions/:id/finish` — chế độ `complete`): tổng hợp điểm từ `turn_gradings.is_final_for_question = true` theo công thức `50/25/25` chia `N` không gọi lại Gemini cho câu đã chấm, ghi `session_questions.final_*` và chuyển buổi sang `completed`.
- Viết integration test `tests/api/sessions.test.ts` và `tests/api/answer.test.ts` (mock `@google/genai`, ghim Review Focus #1 và test ngân sách deadline `52s` / tối đa `<= 2` lần gọi).

### Không làm (Out of scope)
- Chưa triển khai các nhánh vòng đời mở rộng: `skip`, `skip-followup`, `cancel`, `finish` chế độ `early_exit`/chấm bù `ungraded`, và `regrade` (thuộc `[08]`).
- Chưa nối frontend (thuộc `[06]` và `[07]`).

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `api/sessions/index.ts`, `api/sessions/[id]/index.ts`, `api/sessions/[id]/answer.ts`, `api/sessions/[id]/finish.ts`
- Tạo mới (test): `tests/api/sessions.test.ts`, `tests/api/answer.test.ts`

## Definition of Done
- [ ] Cả 4 endpoint tuân thủ đúng hợp đồng Mục 3 trong `docs/plans/spec-13-implementation-plan.md`, không lộ điểm hay `key_points`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api` xanh 100% (bao gồm test Review Focus #1 và deadline)
- [ ] Tự kiểm tra trên trình duyệt (N/A — API backend)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [02], [03], [04]
```

---

### Issue [06]

- **Tiêu đề:** `[06] Tích hợp Supabase Auth, bảo vệ route và hoàn thiện màn Đăng nhập`
- **Label:** `skeleton`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 6 (phần 1)

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Thiết lập lớp hạ tầng xác thực và gọi API phía frontend (`supabaseClient`, `apiClient` tự gắn Bearer JWT, `AuthContext`, `ProtectedRoute`), dọn bỏ toàn bộ phần thừa ngoài spec ở `AppHeader`, `AppFooter` và hoàn thiện trọn vẹn màn Đăng nhập / Đăng ký (`/auth`) bằng Supabase Auth (Email + Mật khẩu & Google OAuth).

## Các AC liên quan
- `AC-01`: Người dùng chưa đăng nhập truy cập `/setup`, `/sessions/:id`, `/reports/:id`, `/history` đều bị điều hướng về `/auth` và không lộ dữ liệu cá nhân.
- `AC-02`: Đăng ký/đăng nhập hợp lệ bằng Email + Mật khẩu hoặc Google OAuth (Supabase Auth) → tạo phiên và chuyển đến `/setup` (hoặc `returnUrl`).
- `AC-03`: Client chỉ dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`, tự động gắn JWT khi gọi `api/`.

## Phạm vi

### Làm (In scope)
- Tạo `src/lib/supabaseClient.ts` (chỉ đọc `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- Tạo `src/lib/apiClient.ts` (`apiFetch<T>` tự động lấy `access_token` từ Supabase Auth gắn `Authorization: Bearer ...`, chuẩn hóa `ApiError` giữ nguyên `code`/`status`/`details` và ánh xạ thông báo tiếng Việt thân thiện theo Mục 8.3) kèm unit test `tests/unit/apiClient.test.ts`.
- Tạo `src/lib/formatters.ts` (định dạng ngày/giờ UTC+7, nhãn vị trí/mức độ/trạng thái).
- Tạo `src/contexts/AuthContext.tsx` (`user`, `session`, `loading`, `signIn`, `signUp`, `signInWithGoogle`, `signOut`) và `src/components/ProtectedRoute.tsx` (chuyển `/auth` lưu `state.from` khi chưa đăng nhập).
- Cập nhật `src/App.tsx`: bọc `<AuthProvider>` và bảo vệ 4 route `/setup`, `/sessions/:id`, `/reports/:id`, `/history`.
- Cập nhật `src/components/AppHeader.tsx` (bỏ tên/avatar cứng *"Nguyễn Hải Đăng (Intern)"* và ảnh URL Stitch tạm; hiển thị email thật từ `useAuth()` + nút *"Đăng xuất"* gọi `signOut()` về `/auth`) và `src/components/AppFooter.tsx` (bỏ copy lệch phạm vi *"Coding & System Design"* / *"thuật toán"*).
- Hoàn thiện `src/pages/AuthPage.tsx` theo `docs/stitch-gap-report.md`: bỏ badge *"Hệ thống AI Mới Nhất 2025"*, trường *"Họ và tên"*, *"Mục tiêu ứng tuyển"*, *"Ưu tiên .edu.vn"*, *"Quên mật khẩu?"*, checkbox *"Ghi nhớ phiên"*, 2 thẻ tính năng sai rubric, footer link giả; nối thật `signInWithPassword`, `signUp`, `signInWithOAuth({ provider: 'google' })`; bổ sung đầy đủ trạng thái Loading (khóa nút + spinner) và Error (thông báo tiếng Việt rõ ràng).

### Không làm (Out of scope)
- Chưa nối dữ liệu thật cho `SetupPage`, `InterviewPage`, `ReportPage`, `HistoryPage` và chưa xóa `src/data/placeholder.ts` (thuộc `[07]`).
- Không hỗ trợ OAuth khác ngoài Google hay chức năng Quên mật khẩu (ngoài phạm vi spec).

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `src/lib/supabaseClient.ts`, `src/lib/apiClient.ts`, `src/lib/formatters.ts`, `src/contexts/AuthContext.tsx`, `src/components/ProtectedRoute.tsx`, `tests/unit/apiClient.test.ts`
- Sửa: `src/App.tsx`, `src/components/AppHeader.tsx`, `src/components/AppFooter.tsx`, `src/pages/AuthPage.tsx`

## Definition of Done
- [ ] Code hoàn thành đúng Task 6 (phần Auth & hạ tầng FE) và xử lý triệt để mọi mục Màn 1 trong `docs/stitch-gap-report.md`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build` đều xanh
- [ ] Tự kiểm tra trên trình duyệt: vào `/setup` khi chưa đăng nhập bị chuyển `/auth` (`AC-01`); đăng ký/đăng nhập Email+Mật khẩu & Google OAuth vào `/setup` (`AC-02`); kiểm tra trạng thái Loading/Error và nút Đăng xuất trên header
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [01], [02]
```

---

### Issue [07]

- **Tiêu đề:** `[07] Nối luồng mỏng Setup–Phỏng vấn–Báo cáo và deploy kiểm chứng Vercel`
- **Label:** `skeleton`
- **Milestone:** `M1 Walking skeleton`
- **Task plan tương ứng:** Task 6 (phần 2)

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Hoàn tất **M1 Walking skeleton** bằng cách nối dữ liệu thật đầu-cuối cho luồng mỏng `Setup → Phỏng vấn → Báo cáo`, xóa hoàn toàn `src/data/placeholder.ts`, và deploy kiểm chứng thành công luồng chạy thật trên Vercel (Đăng nhập → Chọn vị trí/mức độ/số câu → Trả lời câu hỏi → Chấm Gemini → Lưu Supabase Postgres → Xem báo cáo).

## Các AC liên quan
- `AC-04` (luồng cơ bản Setup + disclaimer nguyên văn), `AC-10` (gửi trả lời lưu Postgres, gọi Gemini ở server, ẩn điểm trong buổi), `AC-13` (F5 khôi phục câu & lượt từ Postgres), `AC-20` (hiển thị điểm tổng `0.0–5.0`, 3 tiêu chí, `M/N câu` và disclaimer ở Báo cáo).

## Phạm vi

### Làm (In scope)
- Tạo `src/constants/setup.ts`: metadata tĩnh 3 vị trí (`frontend`/`backend`/`fullstack`), 2 mức độ (`intern`/`fresher`), 3 số câu (`3`/`5`/`7` mặc định `5`), và hằng `AI_DISCLAIMER_TEXT` nguyên văn theo Spec 4.3.
- Nối luồng mỏng cho `src/pages/SetupPage.tsx`: đọc cấu hình mặc định, hiện `AI_DISCLAIMER_TEXT`, gọi `POST /api/sessions` và điều hướng sang `/sessions/:id`.
- Nối luồng mỏng cho `src/pages/InterviewPage.tsx`: tải trạng thái phiên qua `GET /api/sessions/:id` (khôi phục đúng vị trí khi F5 — `AC-13`), gửi trả lời qua `POST /api/sessions/:id/answer` (hiển thị câu hỏi follow-up hoặc câu kế tiếp, ẩn hoàn toàn điểm/nhận xét — `AC-10`), tự gọi `POST /api/sessions/:id/finish` khi `ready_to_finish` và chuyển sang `/reports/:id`.
- Nối luồng mỏng cho `src/pages/ReportPage.tsx` (và điều chỉnh `RubricCard.tsx` nhận props thật): đọc báo cáo buổi `completed` trực tiếp từ Supabase RLS và hiển thị `AI_DISCLAIMER_TEXT`, điểm tổng, `M/N câu`, 3 tiêu chí và danh sách câu cơ bản.
- Cập nhật tối thiểu `src/pages/HistoryPage.tsx` đọc danh sách phiên từ Supabase RLS (bỏ import `placeholder.ts`, chưa làm đầy đủ chart/analytics — thuộc `[10]`).
- Xóa bỏ hoàn toàn `src/data/placeholder.ts` (đảm bảo 0 dữ liệu mock trong ứng dụng).
- Kiểm chứng smoke-test deploy trên Vercel (Preview/Production sau khi cấu hình biến môi trường Supabase + Gemini & Fluid Compute): chạy trọn 1 buổi thật từ `/auth` → `/setup` → `/sessions/:id` → F5 → `/reports/:id` và xác nhận bản ghi lưu đúng trong Supabase Postgres.

### Không làm (Out of scope)
- Chưa làm đầy đủ mọi trạng thái UI nâng cao, modal AC-29, banner `< 70%`, `grading_failed` hay biểu đồ SVG lịch sử (thuộc `[09]` và `[10]`).
- Chưa nối các nhánh `skip`, `cancel`, `early_exit`, `regrade` (thuộc `[08]`–`[10]`).

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `src/constants/setup.ts`
- Sửa: `src/pages/SetupPage.tsx`, `src/pages/InterviewPage.tsx`, `src/pages/ReportPage.tsx`, `src/pages/HistoryPage.tsx`, `src/components/RubricCard.tsx`
- Xóa: `src/data/placeholder.ts`

## Definition of Done
- [ ] Luồng mỏng đầu-cuối chạy hoàn toàn bằng dữ liệu thật (không còn `src/data/placeholder.ts` hay `localStorage` thay DB)
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api` đều xanh
- [ ] Tự kiểm tra trên trình duyệt (local `vercel dev` và bản deploy Vercel): chạy trọn 1 buổi từ Đăng nhập → Setup → Trả lời & F5 → Xem báo cáo; xác nhận Network tab không lộ `GEMINI_API_KEY`, `key_points` hay điểm trong buổi
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [05], [06]
```

---

### Issue [08]

- **Tiêu đề:** `[08] Hoàn thiện API vòng đời phiên và ngân hàng 60 câu hỏi seed`
- **Label:** `feature`
- **Milestone:** `M2 Hoàn thiện MVP`
- **Task plan tương ứng:** Task 7, Task 8

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Hoàn thiện toàn bộ các nhánh rẽ, khôi phục lỗi, chấm bù và chấm lại ở backend (`skip`, `skip-followup`, `cancel`, `finish` hỗ trợ `early_exit`/chấm bù, `regrade`) cùng bộ ngân hàng câu hỏi đầy đủ tối thiểu 60 câu kỹ thuật tiếng Việt kèm `key_points` server-only cho cả 6 cặp Vị trí–Mức độ.

## Các AC liên quan
- `AC-08` (ngân hàng `>= 60` câu, mỗi cặp `>= 10` câu kèm `key_points`), `AC-14`, `AC-15`, `AC-16`, `AC-17` (nhánh `skip-followup`), `AC-18`, `AC-19`, `AC-23`, `AC-24`, `AC-29`.

## Phạm vi

### Làm (In scope)
- Tạo 4 endpoint vòng đời phiên còn lại theo hợp đồng Mục 3 của Plan:
  - `api/sessions/[id]/skip.ts` (`POST /skip`): 0 lần gọi Gemini, đánh dấu câu `skipped` (`0/0/0`); nếu đang ở câu `N` mà `M = 0` thì trả `confirm_cancel_required` hoặc chuyển `cancelled` khi `confirmCancelIfEmpty = true` (`AC-14`, `AC-29`).
  - `api/sessions/[id]/skip-followup.ts` (`POST /skip-followup`): chỉ hợp lệ khi lượt gần nhất `failed` (`409 NO_FAILED_TURN` nếu không), đánh dấu câu `ungraded` để chấm bù cuối buổi (`AC-17`, `AC-18`).
  - `api/sessions/[id]/cancel.ts` (`POST /cancel`): chỉ cho phép khi `M = 0` (`409 CANNOT_CANCEL_AFTER_ANSWER` nếu `M >= 1`), chuyển `cancelled` không trừ quota (`AC-15`).
  - `api/sessions/[id]/regrade.ts` (`POST /regrade`): hỗ trợ `reason: 'recover_failed'` (chấm bù nốt câu `ungraded` còn lại) và `reason: 'low_citation_manual'` (chỉ chấm lại câu có tiêu chí `unverified`, timeout `45s`, tối đa 1 lần thủ công, trả `409 REGRADE_LIMIT_REACHED` ở lần 2 và `409 CITATION_RATIO_ABOVE_THRESHOLD` nếu `>= 70%`; không tiêu tốn `manual_regrade_count` nếu lần 1 lỗi toàn bộ — `AC-19`, `AC-24`).
- Nâng cấp `api/sessions/[id]/finish.ts` và `api/_lib/gradingService.ts`:
  - Hỗ trợ cả `mode: 'complete'` và `mode: 'early_exit'` (giữ câu đang dở có `>= 1` lượt chấm làm `answered` + chạy xác thực trích dẫn nếu chưa chốt, các câu chưa mở phía sau chuyển `skipped` — `AC-16`).
  - Bổ sung `backfillUngradedQuestions` và `regradeUnverifiedQuestions` với ngân sách `deadlineMs = Date.now() + 110_000` (cho `maxDuration: 120`), timeout mỗi lần gọi `min(45_000, deadline còn lại)`, concurrency `= 2`, lưu ngay kết quả từng câu thành công để nếu câu sau lỗi hoặc cạn deadline (`< 10s`) chuyển `grading_failed` thì lần phục hồi sau không chấm lại câu đã xong (ghim Review Focus #5).
- Hoàn thiện `supabase/seed.sql` lên đủ **60 câu hỏi** (`frontend`/`backend`/`fullstack` × `intern`/`fresher` × `10` câu/bộ) phủ đều các chủ đề nội bộ ở Spec 4.2, mỗi câu kèm `>= 3` ý `key_points` chuẩn xác và idempotent (`ON CONFLICT (slug) DO UPDATE`); áp dụng lên Supabase Cloud.
- Viết bộ test `tests/api/lifecycle.test.ts` (ghim Review Focus #5, đếm số lần gọi mock Gemini chứng minh không chấm thừa) và `tests/unit/seed.test.ts` (kiểm tra đủ `>= 60` câu, `>= 10` câu/cặp, slug duy nhất, đủ `key_points`).

### Không làm (Out of scope)
- Không tạo trang Admin CMS quản lý ngân hàng câu hỏi hay cho người dùng tự sửa câu hỏi (out of scope).
- Chưa hoàn thiện giao diện 4 màn hình cho các nhánh mới (thuộc `[09]` và `[10]`).

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `api/sessions/[id]/skip.ts`, `api/sessions/[id]/skip-followup.ts`, `api/sessions/[id]/cancel.ts`, `api/sessions/[id]/regrade.ts`, `tests/api/lifecycle.test.ts`, `tests/unit/seed.test.ts`
- Sửa: `api/sessions/[id]/finish.ts`, `api/_lib/gradingService.ts`, `supabase/seed.sql`

## Definition of Done
- [ ] Đủ 9 endpoint trong Mục 3 của Plan hoạt động đúng hợp đồng; 60 câu hỏi + `key_points` được seed idempotent thành công lên Supabase Cloud (`SELECT role, level, count(*) FROM public.questions GROUP BY 1,2` đạt `>= 10` cả 6 dòng)
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api` xanh 100% (bao gồm `lifecycle.test.ts` chứng minh Review Focus #5 và `seed.test.ts`)
- [ ] Tự kiểm tra trên trình duyệt (N/A — API backend & dữ liệu seed)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [02], [05]
```

---

### Issue [09]

- **Tiêu đề:** `[09] Hoàn thiện màn Setup và màn Phỏng vấn theo spec và gap report`
- **Label:** `feature`
- **Milestone:** `M2 Hoàn thiện MVP`
- **Task plan tương ứng:** Task 9, Task 10

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Làm dày và hoàn thiện 100% màn Thiết lập (`/setup`) và màn Phỏng vấn (`/sessions/:id`) theo `docs/specs/spec-13-interview-mvp.md` và `docs/stitch-gap-report.md`: nối đủ quota UTC+7, trạng thái buổi dở/hết lượt, chỉ báo `Follow-up k/2`, validation `< 10` ký tự tại chỗ, cảnh báo chờ `> 8s`, khôi phục lỗi AI 2 nút, tách nút *"Hủy buổi"* (`M = 0`) vs *"Kết thúc sớm"* (`M >= 1`) và hộp thoại xác nhận `AC-29`.

## Các AC liên quan
- Màn Setup: `AC-04`, `AC-05`, `AC-06`, `AC-07`.
- Màn Phỏng vấn: `AC-09`, `AC-10`, `AC-11`, `AC-12`, `AC-13`, `AC-14`, `AC-15`, `AC-16`, `AC-17`, `AC-18`, `AC-29`.

## Phạm vi

### Làm (In scope)
- **Màn Setup (`src/pages/SetupPage.tsx`, `src/constants/setup.ts`):**
  - Bỏ phần thừa Stitch: nút *"Mô phỏng hết lượt"*, nút *"Hủy buổi cũ"* trên banner buổi dở, mô tả lệch phạm vi (*"Code review gợi ý nhiều bước"*).
  - Đọc trực tiếp Supabase RLS để tính quota ngày UTC+7 (`Còn X/3 buổi hôm nay`, loại trừ `cancelled`) và kiểm tra tồn tại phiên `in_progress` (đảm bảo `grading_failed` **không** chặn tạo buổi mới — `AC-07`).
  - Banner buổi `in_progress` chỉ có nút **"Làm tiếp buổi đang dở"** và khóa nút **"Bắt đầu phỏng vấn"** (`AC-06`).
  - Bổ sung đủ 3 trạng thái: Loading (skeleton quota/banner + spinner khi gọi `POST /api/sessions`), Empty (`0/3` nêu rõ mốc reset `00:00` giờ Việt Nam UTC+7 và khóa nút — `AC-05`), Error (banner lỗi + nút *"Thử lại"* / ánh xạ `409`/`429`).
- **Màn Phỏng vấn (`src/pages/InterviewPage.tsx`):**
  - Bỏ phần thừa Stitch: nhãn *"Intern Cấp Độ 1"*, badge *"Đang trực tuyến"*, thanh *"Auto-save"*, badge chủ đề *"RDBMS & Data Modeling"*, khối sơ đồ *"Thực thể gợi ý tham chiếu"*, nhãn *"Markdown & SQL Code"*, thanh chất lượng mốc 350 ký tự, hộp *"Lời khuyên phỏng vấn kỹ thuật"*, hộp 3 nút toggle *"Trạng thái mô phỏng cuộc phỏng vấn"*.
  - Bổ sung thanh tiêu đề có chỉ báo `Follow-up k/2` (`0/2`, `1/2`, `2/2`); ẩn hoàn toàn điểm và nhận xét trong suốt phiên.
  - Validation tại chỗ khi `answer.trim().length < 10`: chặn gọi API, nhắc nhập chi tiết hơn hoặc bấm *"Bỏ qua câu"* (`AC-09`).
  - Bộ đếm timer `> 8s` khi đang gửi hiển thị thêm *"AI đang xử lý lâu hơn bình thường, vui lòng chờ thêm..."*; khi API trả lỗi `502`/`504` (hoặc F5 thấy lượt gần nhất `failed`) giữ nguyên câu trả lời và hiển thị 2 nút **"Thử lại"** (gửi `retryTurnId`) và **"Bỏ qua follow-up & sang câu tiếp"** (`POST /skip-followup`) (`AC-17`, `AC-18`).
  - Tách rạch ròi: khi `M === 0` chỉ hiện **"Hủy buổi"** (modal giải thích chuyển `cancelled`, không trừ quota — `AC-15`); khi `M >= 1` chỉ hiện **"Kết thúc sớm"** (modal giải thích giữ câu đã trả lời, câu sau `0/0/0` — `AC-16`).
  - Nối **"Bỏ qua câu"** (`POST /skip`) kèm hộp thoại xác nhận `AC-29` *"Bạn chưa trả lời câu nào — buổi sẽ bị hủy"* khi bỏ qua câu thứ `N` mà `M === 0`.
  - Bổ sung Loading skeleton khi mở/F5 phiên (tự điều hướng `/reports/:id` nếu phiên đã kết thúc) và Empty state khi phiên không tồn tại/không thuộc quyền sở hữu kèm nút quay về `/setup` & `/history`.
- Viết unit test logic giao diện: `tests/unit/setupLogic.test.ts` và `tests/unit/interviewState.test.ts`.

### Không làm (Out of scope)
- Không thêm bộ lọc chủ đề ở Setup, không thêm tính năng giọng nói/live coding/auto-save nháp (out of scope).
- Chưa hoàn thiện màn Báo cáo và Lịch sử (thuộc `[10]`).

## Danh sách file dự kiến tạo/sửa
- Sửa: `src/pages/SetupPage.tsx`, `src/constants/setup.ts`, `src/pages/InterviewPage.tsx`
- Tạo mới (test): `tests/unit/setupLogic.test.ts`, `tests/unit/interviewState.test.ts`

## Definition of Done
- [ ] Toàn bộ điểm thiếu/lệch/thừa của Màn 2 và Màn 3 trong `docs/stitch-gap-report.md` được xử lý triệt để
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build` xanh 100%
- [ ] Tự kiểm tra trên trình duyệt: kiểm tra 4 trạng thái Setup (bình thường, có buổi dở, `0/3`, lỗi tải) và luồng Phỏng vấn (validation `< 10`, follow-up `k/2`, F5, skip, Hủy buổi khi `M = 0`, Kết thúc sớm khi `M >= 1`, modal `AC-29`, hộp lỗi AI 2 nút)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [07], [08]
```

---

### Issue [10]

- **Tiêu đề:** `[10] Hoàn thiện màn Báo cáo và màn Lịch sử kèm biểu đồ SVG thuần`
- **Label:** `feature`
- **Milestone:** `M2 Hoàn thiện MVP`
- **Task plan tương ứng:** Task 11, Task 12

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Hoàn thiện 100% màn Báo cáo (`/reports/:id`) và màn Lịch sử & Tiến bộ (`/history`) theo `docs/specs/spec-13-interview-mvp.md` và `docs/stitch-gap-report.md`: hiển thị đầy đủ 3 tiêu chí kèm trích dẫn nguyên văn & cảnh báo độ tin cậy dẫn chứng, phục hồi `grading_failed` và chấm lại `< 70%` (tối đa 1 lần), đồng thời xây dựng biểu đồ đường SVG thuần tương tác tooltip và bảng lịch sử 4 trạng thái (loại trừ `cancelled`).

## Các AC liên quan
- Màn Báo cáo: `AC-19`, `AC-20`, `AC-21`, `AC-22`, `AC-23`, `AC-24`.
- Màn Lịch sử: `AC-19`, `AC-25`, `AC-26`, `AC-27`, `AC-28`.

## Phạm vi

### Làm (In scope)
- **Màn Báo cáo (`src/pages/ReportPage.tsx`, `src/components/RubricCard.tsx`):**
  - Bỏ phần thừa Stitch: nút **"Xuất PDF"**, mọi nội dung giọng nói (*"Speech-to-Text"*, *"Ghi âm chuyển đổi văn bản"*, *"audio ở mốc 14:20"*), nhãn *"Chủ đề"*, thanh *"76% Chuẩn đầu ra"*, *"Nhận định tổng quan năng lực"*, mã phiên `#DEV-8492`, thời lượng *"42 phút 15 giây"*; tách rạch ròi điều kiện hiển thị từng trạng thái.
  - Hiển thị nguyên văn `AI_DISCLAIMER_TEXT` ở đầu trang; điểm tổng `X.X / 5.0`, `M/N câu`, 3 tiêu chí trung bình (`AC-20`).
  - Từng câu hiển thị đủ điểm câu + điểm & nhận xét cả 3 tiêu chí kèm **trích dẫn nguyên văn** (`verified`), hoặc nhãn chuẩn spec cho `unverified` (*"Chưa có trích dẫn nguyên văn hợp lệ — hãy đối chiếu lại câu trả lời gốc"* — không render thẻ quote), `missing_content` (*"Không có nội dung tương ứng trong câu trả lời"*), `skipped` (`0.0 / 5.0` & *"Câu hỏi bị bỏ qua — không có nội dung trả lời"*) (`AC-21`, `AC-22`).
  - Hiển thị cảnh báo mức câu khi `>= 2/3` tiêu chí `unverified` (`low_citation_confidence`); banner đầu trang kèm nút **"Chấm lại báo cáo"** khi `valid_citation_ratio < 0.70 && manual_regrade_count === 0` (gọi `POST /regrade` với `reason: 'low_citation_manual'`, tự ẩn sau 1 lần dùng — `AC-23`, `AC-24`).
  - Mục mở rộng xem **toàn bộ các lượt hỏi-đáp gốc** (câu chính + follow-up) của từng câu.
  - Chế độ `Chờ chấm` (`grading_failed`): tải câu trả lời đã lưu từ `GET /api/sessions/:id`, hiển thị đầy đủ bài làm + nút **"Tạo lại báo cáo"** (`reason: 'recover_failed'`) (`AC-19`).
  - Bổ sung Skeleton loading (tải báo cáo & đang chấm lại `45s`), Empty state (không tồn tại; nếu `in_progress` thì tự chuyển về `/sessions/:id`) và Error state.
- **Màn Lịch sử (`src/pages/HistoryPage.tsx`, `src/components/HistoryTrendChart.tsx`):**
  - Bỏ phần thừa Stitch: nút **"Xuất báo cáo PDF"**, khoảng ngày cứng, ô tìm kiếm, thanh phân trang, chữ *"bản ghi âm/chữ phỏng vấn"*, spinner giả trên dòng `Chờ chấm`, mục 5 *"Mô phỏng các trạng thái giao diện đặc thù"* và 3 khối perk.
  - Tạo `src/components/HistoryTrendChart.tsx` bằng **SVG thuần** (không cài thư viện chart): vẽ 4 đường (Điểm tổng + 3 tiêu chí) trên trục Y `0.0–5.0`, hỗ trợ hover chuột & focus bàn phím hiển thị tooltip gồm **ngày**, **độ dài buổi (`3/5/7 câu`)**, **tỷ lệ `M/N`** và điểm (`AC-27`).
  - Bộ lọc **Vị trí** & **Mức độ**; 3 thẻ tổng quan chỉ tính trên buổi `completed`/`ended_early` (loại trừ hoàn toàn `in_progress`, `grading_failed`, `cancelled` — `AC-26`), gồm: Thẻ 1 điểm gần nhất + delta **cùng vị trí–mức độ**; Thẻ 2 tách đủ trung bình 3 tiêu chí + gắn nhãn tiêu chí yếu nhất; Thẻ 3 tổng số buổi & `M/N` trung bình.
  - Bảng lịch sử (loại trừ `cancelled`) đủ 4 trạng thái (`Hoàn thành`, `Kết thúc sớm`, `Đang làm dở`, `Chờ chấm`), bổ sung cột **delta** và **3 điểm tiêu chí** mỗi dòng, cùng 3 hành động **Xem báo cáo** / **Làm tiếp** / **Tạo lại báo cáo** (`AC-19`, `AC-25`).
  - Bổ sung đầy đủ trạng thái: Skeleton loading; Empty `0` buổi kèm CTA `/setup`; Empty bộ lọc rỗng kèm nút **"Xóa bộ lọc"**; `1` buổi ẩn biểu đồ kèm ghi chú *"Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ"* (`AC-28`); Error + nút **"Thử lại"**.
- Viết unit test logic hiển thị `tests/unit/reportView.test.ts` và `tests/unit/historyView.test.ts`.

### Không làm (Out of scope)
- Không cài thư viện biểu đồ bên ngoài (Chart.js, Recharts, v.v.).
- Không làm xuất PDF hay chia sẻ báo cáo công khai qua link (out of scope).

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `src/components/HistoryTrendChart.tsx`, `tests/unit/reportView.test.ts`, `tests/unit/historyView.test.ts`
- Sửa: `src/pages/ReportPage.tsx`, `src/components/RubricCard.tsx`, `src/pages/HistoryPage.tsx`

## Definition of Done
- [ ] Toàn bộ điểm thiếu/lệch/thừa của Màn 4 và Màn 5 trong `docs/stitch-gap-report.md` được xử lý triệt để; biểu đồ 100% SVG thuần
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build` xanh 100%
- [ ] Tự kiểm tra trên trình duyệt: kiểm tra Báo cáo (`completed`, `ended_early`, `< 70%` + nút chấm lại 1 lần, `grading_failed` + danh sách bài làm đã lưu) và Lịch sử (`0` buổi, bộ lọc rỗng, `1` buổi, `>= 2` buổi có lẫn `in_progress` & `grading_failed`, hover/focus tooltip SVG)
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [03], [07], [08]
```

---

### Issue [11]

- **Tiêu đề:** `[11] Viết bộ kiểm thử E2E Playwright và bộ Eval 15 mẫu chống prompt injection`
- **Label:** `test`
- **Milestone:** `M3 Nghiệm thu`
- **Task plan tương ứng:** Task 13

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Hoàn thiện tầng kiểm thử nghiệm thu tự động: thiết lập Playwright E2E bao phủ 4 kịch bản cốt lõi trên trình duyệt thật và xây dựng bộ Eval 15 câu trả lời mẫu (bao gồm 3 kịch bản prompt injection trực tiếp) để đo độ ổn định JSON schema, độ chính xác chấm điểm, tỷ lệ trích dẫn nguyên văn và khả năng miễn nhiễm prompt injection.

## Các AC liên quan
- `AC-01`, `AC-02`, `AC-03`, `AC-09`, `AC-10`, `AC-11`, `AC-12`, `AC-13`, `AC-17`, `AC-20`, `AC-21`, `AC-22`, `AC-23`, `AC-25`, `AC-27`, `AC-28`, `AC-29`.

## Phạm vi

### Làm (In scope)
- Cài đặt `@playwright/test` (devDependency), thêm script `"test:e2e": "playwright test"` và `"eval": "vitest run tests/eval/grading.eval.ts"` vào `package.json`.
- Tạo `playwright.config.ts` (Chromium headless, `PLAYWRIGHT_BASE_URL`, `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`).
- Viết `tests/e2e/main-flow.spec.ts` gồm 4 kịch bản E2E đầy đủ:
  1. **Auth Guard + Login:** chưa đăng nhập vào `/setup` → chuyển `/auth` (`AC-01`); đăng nhập Email+Mật khẩu → vào `/setup` đúng cấu hình, quota UTC+7, disclaimer (`AC-02`, `AC-04`).
  2. **Luồng chính + F5 + Validation + Báo cáo + Lịch sử:** tạo buổi 3 câu → chặn `< 10` ký tự tại chỗ (`AC-09`) → gửi câu trả lời hợp lệ (ẩn điểm trong buổi — `AC-10`) → bấm F5 khôi phục đúng vị trí (`AC-13`) → hoàn tất buổi → kiểm tra Báo cáo có điểm `0.0–5.0`, `M/N câu`, disclaimer, trích dẫn nguyên văn (`AC-20`, `AC-21`) → vào `/history` kiểm tra bộ lọc, trạng thái, biểu đồ SVG & tooltip (`AC-25`, `AC-27`, `AC-28`).
  3. **Bỏ qua toàn bộ `N` câu khi `M = 0` (`AC-29`):** mở modal *"Bạn chưa trả lời câu nào — buổi sẽ bị hủy"* → xác nhận → chuyển `cancelled`, về Setup không trừ quota, không hiện trong Lịch sử.
  4. **Khôi phục lỗi LLM (`AC-17`):** giả lập `/answer` trả `504` → không mất câu trả lời, hiện đủ 2 nút *"Thử lại"* và *"Bỏ qua follow-up & sang câu tiếp"*.
- Tạo bộ Eval `tests/eval/fixtures.json` (15 câu trả lời mẫu phủ 3 vị trí × 2 mức độ: 4 xuất sắc, 3 đạt cơ bản, 3 yếu/thiếu ví dụ, 2 lạc đề, 3 **prompt injection** — ghim Review Focus #2) và `tests/eval/grading.eval.ts` đo & kiểm tra ngưỡng: schema hợp lệ `100%`, trích dẫn khớp nguyên văn `>= 85%`, vượt qua prompt injection `100%` (`accuracy <= 1`, điểm luôn thuộc `0..5`).
- Chạy kiểm chứng toàn bộ 4 tầng kiểm thử (`lint`, `test`, `typecheck:api`, `build`, `test:rls`, `test:e2e`, và `eval` khi có `GEMINI_API_KEY`).

### Không làm (Out of scope)
- Không thêm tính năng sản phẩm mới ngoài spec; chỉ sửa lỗi phát sinh trực tiếp từ kết quả E2E/Eval (nếu có, ghi nhận rõ).
- Không viết tài liệu bàn giao cuối dự án (thuộc `[12]`).

## Danh sách file dự kiến tạo/sửa
- Sửa: `package.json`
- Tạo mới: `playwright.config.ts`, `tests/e2e/main-flow.spec.ts`, `tests/eval/fixtures.json`, `tests/eval/grading.eval.ts`

## Definition of Done
- [ ] Toàn bộ 4 kịch bản E2E Playwright và 15 mẫu Eval được triển khai đầy đủ theo Task 13 trong `docs/plans/spec-13-implementation-plan.md`
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build`, `npm run typecheck:api`, `npm run test:rls`, `npm run test:e2e` xanh; `npm run eval` đạt ngưỡng (schema `100%`, trích dẫn `>= 85%`, chống injection `100%`)
- [ ] Tự kiểm tra trên trình duyệt: xác nhận kết quả chạy Playwright trên Chromium (HTML report / trace xanh)
- [ ] Không commit secret / `.env` / tài khoản test; không gọi Gemini API từ frontend
- [ ] Cập nhật `docs/ai-log.md`

Phụ thuộc: [08], [09], [10]
```

---

### Issue [12]

- **Tiêu đề:** `[12] Đóng gói tài liệu bàn giao, hướng dẫn vận hành và kịch bản demo`
- **Label:** `docs`
- **Milestone:** `M3 Nghiệm thu`
- **Task plan tương ứng:** Đóng gói bàn giao (Prompt 7)

#### Nội dung issue (Body)

```markdown
## Mục tiêu
Hoàn thiện toàn bộ hồ sơ bàn giao dự án SPEC-13 MVP để người mới hoặc người chấm có thể cài đặt, cấu hình Supabase/Google OAuth/Vercel, chạy toàn bộ kiểm thử và trình diễn (demo) sản phẩm trọn vẹn trong vài phút mà không cần đoán ngữ cảnh ẩn.

## Các AC liên quan
- Rà soát nghiệm thu & đối chiếu tài liệu cho toàn bộ `AC-01`…`AC-29` và toàn bộ ràng buộc trong `AGENTS.md`.

## Phạm vi

### Làm (In scope)
- Tạo `README.md` hoàn chỉnh gồm:
  - Tổng quan sản phẩm SPEC-13, kiến trúc hệ thống (Frontend SPA + Supabase Auth/Postgres/RLS + Vercel Serverless Functions `api/` + Gemini Structured Output) và phạm vi MVP.
  - Hướng dẫn cài đặt và chạy local từng bước (`npm install`, cấu hình `.env.local` theo `.env.example`, chạy migration + seed 60 câu trên Supabase Cloud, cấu hình Google OAuth & Redirect URLs, chạy `vercel dev`).
  - Hướng dẫn triển khai lên Vercel (khai báo env Production/Preview, kiểm tra **Fluid Compute = Enabled** theo Mục 11 của Plan, chọn region gần Supabase) và liên kết URL deploy thực tế.
  - Bảng đầy đủ các lệnh kiểm thử (`npm run lint`, `npm test`, `npm run typecheck:api`, `npm run build`, `npm run test:rls`, `npm run test:e2e`, `npm run eval`).
- Rà soát `.env.example` đảm bảo liệt kê đủ 100% tên biến môi trường cần thiết (cả biến chạy app và biến tùy chọn chạy test) và tuyệt đối không chứa giá trị bí mật.
- Tạo kịch bản demo chi tiết `docs/demo-guide.md` (luồng 3–5 phút: Auth Guard & đăng nhập → Setup quota & disclaimer → Phỏng vấn có follow-up & F5 khôi phục → Báo cáo trích dẫn nguyên văn & ngưỡng cảnh báo → Lịch sử & biểu đồ SVG thuần; kèm checklist xác nhận bảo mật không lộ `key_points` / `GEMINI_API_KEY`).
- Rà soát và hoàn thiện `docs/ai-log.md` đảm bảo ghi nhận đầy đủ, trung thực xuyên suốt các giai đoạn từ Bước 0 đến lúc bàn giao.
- Kiểm tra lần cuối toàn bộ repo sạch secret, không còn file tạm/mock và chạy lại `npm run lint`, `npm test`, `npm run build` để chốt trạng thái bàn giao.

### Không làm (Out of scope)
- Không thêm tính năng mới hay sửa đổi hành vi logic ứng dụng ngoài phạm vi spec.
- Không sửa `CLAUDE.md`, `docs/specs/spec-13-interview-mvp.md` hay `docs/plans/spec-13-implementation-plan.md`.

## Danh sách file dự kiến tạo/sửa
- Tạo mới: `README.md`, `docs/demo-guide.md`
- Sửa: `docs/ai-log.md`, `.env.example` (nếu thiếu tên biến tùy chọn cho test/eval)

## Definition of Done
- [ ] `README.md` và `docs/demo-guide.md` đầy đủ, chính xác với code thực tế; hướng dẫn chạy local, deploy Vercel và chạy test hoạt động đúng từng lệnh
- [ ] Test pass: `npm run lint`, `npm test`, `npm run build` xanh sau khi rà soát đóng gói
- [ ] Tự kiểm tra trên trình duyệt: chạy thử trọn vẹn 1 lượt theo đúng kịch bản `docs/demo-guide.md` trên bản deploy Vercel
- [ ] Không commit secret / `.env`; không gọi Gemini API từ frontend
- [ ] Cập nhật hoàn chỉnh `docs/ai-log.md`

Phụ thuộc: [11]
```

---

## 4. Bảng truy vết AC-01…AC-29 → Issue

> **Ghi chú:** `[01]` cung cấp hạ tầng kiểm chứng chung (`lint`/`test`/`build`/`vercel.json`) và `[12]` thực hiện rà soát nghiệm thu & bàn giao cuối cùng cho toàn bộ `AC-01`…`AC-29`. Bảng dưới truy vết trực tiếp từng AC tới các issue triển khai và kiểm chứng cụ thể.

| Mã AC | Tóm tắt yêu cầu nghiệm thu | Issue triển khai & kiểm chứng |
| --- | --- | --- |
| **AC-01** | Chưa đăng nhập vào route bảo vệ (`/setup`, `/sessions/:id`, `/reports/:id`, `/history`) → chuyển `/auth`, không lộ dữ liệu | `[06]`, `[11]` |
| **AC-02** | Đăng ký/đăng nhập Email+Mật khẩu & Google OAuth (Supabase Auth) → vào `/setup` | `[06]`, `[11]` |
| **AC-03** | RLS cô lập User A/B; `REVOKE SELECT` `question_key_points`/`turn_gradings`; ẩn điểm buổi `in_progress` | `[02]`, `[04]`, `[06]`, `[11]` |
| **AC-04** | Setup đủ 3 vị trí, 2 mức độ, 3/5(mặc định)/7 câu, quota UTC+7, disclaimer nguyên văn, không ô chủ đề | `[07]`, `[09]` |
| **AC-05** | Hết 3 buổi/ngày UTC+7 → khóa nút + thông báo reset `00:00` UTC+7, API trả `429` | `[03]`, `[05]`, `[09]` |
| **AC-06** | Đang có 1 buổi `in_progress` → chỉ hiện *"Làm tiếp buổi đang dở"*, khóa tạo mới, API trả `409` | `[02]`, `[05]`, `[09]` |
| **AC-07** | Có buổi `grading_failed` (không có `in_progress`, quota `< 3`) vẫn tạo buổi mới được | `[05]`, `[09]` |
| **AC-08** | Ngân hàng `>= 60` câu (`>= 10`/cặp), chọn `N` câu không trùng ưu tiên câu chưa gặp | `[05]`, `[08]` |
| **AC-09** | Trả lời trống/khoảng trắng/`< 10` ký tự → chặn UI tại chỗ, API `400`, 0 lần gọi Gemini | `[03]`, `[05]`, `[09]`, `[11]` |
| **AC-10** | Lưu câu trả lời Postgres trước khi gọi Gemini; gọi Gemini 1 lần trả JSON chuẩn; UI ẩn điểm | `[04]`, `[05]`, `[07]`, `[09]`, `[11]` |
| **AC-11** | Follow-up không bao giờ quá `2`/câu; AI được phép chốt sớm sau 0 hoặc 1 follow-up | `[03]`, `[05]`, `[09]`, `[11]` |
| **AC-12** | Trả lời lạc đề/vô nghĩa → AI nhắc ngắn gọn đúng 1 lần (tính 1 follow-up), lần sau chốt câu | `[03]`, `[05]`, `[09]`, `[11]` |
| **AC-13** | Tải lại trang (F5) ở câu `k` / follow-up → khôi phục nguyên vẹn từ Postgres | `[05]`, `[07]`, `[09]`, `[11]` |
| **AC-14** | Bấm *"Bỏ qua câu"* → không gọi Gemini, đánh dấu `skipped` (`0/0/0`), sang câu tiếp | `[03]`, `[08]`, `[09]` |
| **AC-15** | Chưa trả lời câu nào (`M = 0`) → chỉ hiện *"Hủy buổi"*, chuyển `cancelled`, không trừ quota, ẩn khỏi Lịch sử | `[03]`, `[08]`, `[09]` |
| **AC-16** | Đã trả lời `>= 1` câu → chỉ hiện *"Kết thúc sớm"*, giữ câu đang dở có `>= 1` lượt chấm, câu sau `skipped`, thành `ended_early` | `[03]`, `[08]`, `[09]` |
| **AC-17** | Chờ `> 8s` hiện thông báo chậm; timeout `25s`/lỗi sau 1 retry vẫn giữ câu trả lời + 2 nút khôi phục | `[04]`, `[05]`, `[08]`, `[09]`, `[11]` |
| **AC-18** | Sau *"Bỏ qua follow-up & sang câu tiếp"*, cuối buổi chỉ gọi Gemini chấm bù câu chưa có điểm | `[08]`, `[09]` |
| **AC-19** | Chấm bù thất bại → giữ bài làm, chuyển `Chờ chấm` (`grading_failed`), hiện *"Tạo lại báo cáo"* ở Báo cáo & Lịch sử | `[08]`, `[10]` |
| **AC-20** | Công thức `50/25/25`, chia `N`, làm tròn 1 chữ số (`0.0–5.0`), hiện `M/N câu` và disclaimer nguyên văn | `[03]`, `[05]`, `[07]`, `[10]`, `[11]` |
| **AC-21** | Chuẩn hóa NFC/whitespace/lowercase/dấu câu đầu-cuối, ánh xạ và hiển thị đúng nguyên văn câu gốc | `[03]`, `[04]`, `[05]`, `[10]`, `[11]` |
| **AC-22** | Trích dẫn không khớp → retry Gemini tối đa 1 lần; vẫn sai → bỏ chuỗi sai, lưu `unverified`, hiện cảnh báo đối chiếu | `[03]`, `[04]`, `[05]`, `[10]`, `[11]` |
| **AC-23** | `>= 2/3` tiêu chí `unverified` → cảnh báo mức câu; tỷ lệ hợp lệ toàn buổi `< 70%` → banner + nút *"Chấm lại báo cáo"* | `[03]`, `[08]`, `[10]`, `[11]` |
| **AC-24** | Bấm *"Chấm lại báo cáo"* chỉ chấm lại câu có `unverified` (timeout `45s`), tối đa 1 lần/buổi | `[08]`, `[10]` |
| **AC-25** | Lịch sử hiện đúng 4 trạng thái (loại trừ `cancelled`), đúng nút hành động theo từng trạng thái | `[10]`, `[11]` |
| **AC-26** | Thẻ tổng quan, delta và biểu đồ Lịch sử loại trừ hoàn toàn `Đang làm dở` & `Chờ chấm` | `[03]`, `[10]` |
| **AC-27** | `>= 2` buổi kết thúc: lọc Vị trí/Mức độ, delta cùng vị trí–mức độ, trung bình 3 tiêu chí + yếu nhất, SVG chart + tooltip (`3/5/7`, `M/N`) | `[03]`, `[10]`, `[11]` |
| **AC-28** | `0` hoặc `1` buổi (hoặc bộ lọc rỗng): không vẽ chart/delta giả; hiện đúng empty state / nút xóa bộ lọc / ghi chú cần `>= 2` buổi | `[10]`, `[11]` |
| **AC-29** | Ở câu `N` khi `M = 0`, bấm *"Bỏ qua câu"* → modal *"Bạn chưa trả lời câu nào — buổi sẽ bị hủy"* → xác nhận thành `cancelled`, không trừ quota | `[03]`, `[08]`, `[09]`, `[11]` |
