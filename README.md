# SPEC-13 — Luyện phỏng vấn kỹ thuật bằng văn bản cho Intern/Fresher IT

Ứng dụng web giúp sinh viên IT luyện phỏng vấn **bằng văn bản** (có thể nghe đọc câu hỏi 🔊 và nói để nhập câu trả lời 🎤 qua Web Speech API của trình duyệt) cho vị trí **Frontend / Backend / Fullstack**, mức **Intern / Fresher**. Mỗi buổi gồm 3, 5 hoặc 7 câu hỏi chính, mỗi câu có tối đa 2 câu hỏi follow-up do AI sinh. Điểm và nhận xét **chỉ hiện ở báo cáo cuối buổi**. Báo cáo chấm theo rubric 3 tiêu chí (Độ đúng kỹ thuật 50% · Cấu trúc 25% · Ví dụ 25%), mỗi nhận xét kèm **trích dẫn nguyên văn** từ câu trả lời. Màn Lịch sử có biểu đồ tiến bộ.

- Bản deploy: <https://fresher-interview-prep.vercel.app>
- Spec: [`docs/specs/spec-13-interview-mvp.md`](docs/specs/spec-13-interview-mvp.md) (AC-01 … AC-29)
- Kế hoạch kỹ thuật: [`docs/plans/spec-13-implementation-plan.md`](docs/plans/spec-13-implementation-plan.md)
- Kịch bản demo: [`docs/demo-guide.md`](docs/demo-guide.md)
- Nhật ký làm việc với AI: [`docs/ai-log.md`](docs/ai-log.md)

## Kiến trúc

| Thành phần | Công nghệ | Trách nhiệm |
| --- | --- | --- |
| Frontend SPA (`src/`) | React 19 + Vite + TypeScript + Tailwind | 5 màn `/auth`, `/setup`, `/sessions/:id`, `/reports/:id`, `/history`. Chỉ giữ `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. |
| API (`api/`) | Vercel Serverless Functions (Node.js, Fluid Compute) | Xác thực JWT Supabase, quota 3 buổi/ngày theo giờ Việt Nam (UTC+7), state machine phiên, gọi Gemini, kiểm tra trích dẫn, tính điểm. |
| Logic thuần (`shared/`) | TypeScript | State machine, quota UTC+7, chuẩn hóa trích dẫn, công thức điểm, Zod schemas. Dùng chung cho `api/`, `src/` và test. |
| Dữ liệu (`supabase/`) | Supabase Auth + Postgres + RLS | 7 bảng, RLS bật 100%. `question_key_points` và `turn_gradings` chỉ server đọc được. Điểm bị ẩn ngay ở tầng DB khi buổi còn đang làm. |
| AI | Gemini qua `@google/genai` (Structured Output) | Chỉ được gọi từ `api/`. Chống prompt injection bằng delimiter ngẫu nhiên + chỉ thị hệ thống + kiểm tra schema. |

**Bảo mật:** `GEMINI_API_KEY` và `SUPABASE_SERVICE_ROLE_KEY` chỉ tồn tại ở server. Frontend không bao giờ gọi Gemini. Không có mock data hay `localStorage` thay cho Postgres.

## Chạy ở máy local

Yêu cầu: Node.js 20+ và một project Supabase Cloud.

1. Cài thư viện:

   ```powershell
   npm install
   ```

2. Tạo `.env.local` theo [`.env.example`](.env.example):

   | Biến | Bắt buộc | Lấy ở đâu |
   | --- | --- | --- |
   | `VITE_SUPABASE_URL` | Có | Supabase → Project Settings → API → Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Có | Supabase → Project Settings → API → `anon` key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Có | Supabase → Project Settings → API → `service_role` key (**chỉ server**) |
   | `GEMINI_API_KEY` | Có | Google AI Studio |
   | `GEMINI_MODEL` | Không | Mặc định `gemini-3.5-flash-lite` |
   | `PLAYWRIGHT_BASE_URL` | Không | Chạy E2E trên bản deploy thay vì local |

3. Tạo schema và dữ liệu trên Supabase (SQL Editor hoặc Supabase CLI), **đúng thứ tự**:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_grants_hardening.sql`
   4. `supabase/seed.sql`: 120 câu hỏi (3 vị trí × 2 mức × 20 câu) kèm `key_points`, chạy lại nhiều lần không bị trùng.

4. Cấu hình đăng nhập trên Supabase → Authentication:
   - **URL Configuration:** Site URL là URL production. Redirect URLs gồm `http://localhost:5173/**`, `https://*.vercel.app/**`, `https://fresher-interview-prep.vercel.app/**`.
   - **Providers → Google (tùy chọn, cho nút "Tiếp tục với Google"):** tạo OAuth Client ID (Web) trên Google Cloud Console, thêm redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, rồi dán Client ID/Secret vào Supabase.

5. Chạy app:

   ```powershell
   npm run dev
   ```

   Mở <http://localhost:5173>. `npm run dev` vừa phục vụ giao diện vừa chạy các hàm trong `api/` qua plugin dev-only trong `vite.config.ts`, nên không cần `vercel dev`.

## Deploy lên Vercel

1. Import repo `VectorNguyen/fresher-interview-prep` trên Vercel, Production Branch là `main`. Mỗi PR có Preview riêng, mỗi lần merge vào `main` sẽ tự deploy production.
2. **Project Settings → Environment Variables**: khai báo 4 biến bắt buộc ở trên (và `GEMINI_MODEL` nếu muốn) cho cả **Production** và **Preview**. Thiếu biến thì trang vẫn build được, nhưng không đăng nhập hay chấm điểm được.
3. **Project Settings → Functions**: kiểm tra **Fluid Compute = Enabled** (`vercel.json` đặt `maxDuration` 120s cho `api/**`). Nên chọn Function Region gần Supabase (ví dụ `sin1`).
4. Sau khi đổi biến môi trường, cần **Redeploy** bản production để biến có hiệu lực.

Hai điểm dễ sai khi deploy (đều có test chặn tái phát):

- Vercel chạy `api/` như ES module của Node và **không bundle**, nên mọi import tương đối trong `api/` và `shared/` phải có đuôi `.js` (ví dụ `'../_lib/http.js'`). Test: `tests/unit/esmImports.test.ts`.
- Luật rewrite SPA trong `vercel.json` phải loại trừ `/api/` (`/((?!api/).*)`). Trên Vercel, rewrites được xét trước các function động `api/sessions/[id]/...`. Test: `tests/unit/vercelConfig.test.ts`.

Khi Gemini quá tải (503) hoặc hết quota (429), API trả 502/504 nhưng câu trả lời vẫn được lưu. Người dùng bấm **"Thử lại"** hoặc **"Bỏ qua follow-up & sang câu tiếp"**.

## Kiểm thử

| Lệnh | Nội dung | Cần gì |
| --- | --- | --- |
| `npm run lint` | ESLint toàn repo | — |
| `npm test` | Unit + API test (Vitest, Gemini và DB mock) | — |
| `npm run typecheck:api` | Kiểm kiểu riêng `api/` + `shared/` | — |
| `npm run build` | `tsc -b` + Vite build | — |
| `npm run test:rls` | 5 test RLS bằng JWT thật (AC-03) | Supabase thật trong `.env.local` |
| `npm run test:e2e` | 4 kịch bản Playwright: Auth Guard & đăng nhập, luồng chính + F5 + báo cáo + lịch sử, AC-29, lỗi AI 504 | Supabase + Gemini thật. Tự bật `npm run dev`, mỗi kịch bản tạo rồi xóa 1 user tạm |
| `npm run eval` | 15 câu trả lời mẫu chấm bằng Gemini thật. Ngưỡng: schema 100%, trích dẫn ≥ 85%, chống injection 100% | `GEMINI_API_KEY` |

Lần chạy đầu E2E cần cài trình duyệt: `npx playwright install chromium`. Key Gemini free tier giới hạn số request mỗi phút. Bộ eval đã giãn cách và tự thử lại khi gặp 429/503, nhưng nếu hết quota ngày thì phải chờ sang ngày.

## Cấu trúc thư mục

```text
api/            Vercel Functions (sessions, answer, skip, skip-followup, cancel, finish, regrade, health)
api/_lib/       auth JWT, Supabase service_role, prompt builder, Gemini wrapper, grading/lifecycle service
shared/         logic thuần dùng chung (state machine, quota, citation, scoring, schemas)
src/            SPA React: pages, components, contexts, lib
supabase/       migrations + seed 120 câu
tests/unit      unit test logic thuần và view model
tests/api       test API (repo trong bộ nhớ) + rls.test.ts (Supabase thật)
tests/e2e       Playwright
tests/eval      bộ eval Gemini 15 mẫu
docs/           spec, plan, gap report, demo guide, ai-log
```
