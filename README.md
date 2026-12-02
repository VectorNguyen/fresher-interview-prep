<div align="center">

# DevMock — Fresher Interview Prep

**Nền tảng luyện phỏng vấn kỹ thuật bằng văn bản & giọng nói tích hợp AI chấm điểm kèm trích dẫn nguyên văn dành cho Intern & Fresher IT**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Gemini AI](https://img.shields.io/badge/Google-Gemini_AI-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

[**Trải nghiệm Live Demo**](https://fresher-interview-prep.vercel.app) · [**Giao diện ứng dụng**](#giao-diện-ứng-dụng) · [**Kiến trúc & Bảo mật**](#kiến-trúc-hệ-thống) · [**API Reference**](#api-reference) · [**Cài đặt & Deploy**](#chạy-ở-máy-local)

</div>

---

## Tổng quan

**DevMock (`fresher-interview-prep`)** giúp sinh viên IT thực hành phỏng vấn kỹ thuật sát thực tế cho 3 vị trí (**Frontend**, **Backend**, **Fullstack**) ở 2 cấp độ (**Intern**, **Fresher**) từ ngân hàng **120 câu hỏi** chuẩn hóa kèm đáp án trọng tâm (`key_points`).

Mỗi buổi phỏng vấn gồm **3, 5 hoặc 7 câu hỏi chính**, với tối đa **2 câu hỏi đào sâu (follow-up)** do **Google Gemini** sinh theo câu trả lời thực tế của ứng viên. Điểm số và nhận xét được **ẩn hoàn toàn ở tầng cơ sở dữ liệu trong suốt buổi làm** và chỉ tổng hợp tại báo cáo cuối buổi theo rubric 3 tiêu chí có **trích dẫn nguyên văn** từ chính câu trả lời của người dùng.

### Điểm nhấn nổi bật

| Tính năng & Kỹ thuật | Chi tiết triển khai |
|---|---|
| **Phỏng vấn văn bản + Giọng nói trình duyệt** | Nhập câu trả lời dạng văn bản hoặc nói trực tiếp qua **Web Speech API** (nghe đọc câu hỏi tiếng Việt 🔊 & chuyển giọng nói thành chữ 🎤 trên Chrome/Edge); không gửi audio lên server. |
| **AI Follow-up & Bảo vệ Prompt Injection** | Gọi **Gemini Structured Output** (`@google/genai`) hoàn toàn từ phía server, dùng delimiter ngẫu nhiên + system prompt bảo vệ + kiểm tra Zod schema nghiêm ngặt. |
| **Chấm điểm Rubric & Xác minh trích dẫn** | Chấm theo trọng số **Độ đúng kỹ thuật 50% · Cấu trúc 25% · Ví dụ cụ thể 25%**. Tự động đối soát trích dẫn nguyên văn; nếu tỷ lệ trích dẫn hợp lệ `< 70%`, bật cảnh báo và cho phép **Chấm lại báo cáo** (tối đa 1 lần). |
| **Bảo mật đa tầng (DB-first RLS)** | Bật **Row Level Security 100%** trên cả 7 bảng Postgres; `question_key_points` và `turn_gradings` chỉ `service_role` đọc được; `GEMINI_API_KEY` & `SUPABASE_SERVICE_ROLE_KEY` không bao giờ lọt ra client bundle. |
| **Quota chuẩn giờ Việt Nam (UTC+7)** | Giới hạn **3 buổi/ngày** tính theo mốc `00:00 (UTC+7)`, tự động khôi phục đúng trạng thái buổi/câu/follow-up khi bấm **F5**, kèm cơ chế lưu câu trả lời an toàn khi Gemini gặp `429`/`503`. |
| **Theo dõi tiến bộ trực quan** | Màn **Lịch sử** lọc theo Vị trí / Mức độ, tính điểm delta so với buổi trước cùng hạng mục, chỉ ra tiêu chí yếu nhất và vẽ **biểu đồ xu hướng SVG thuần**. |

---

## Giao diện ứng dụng

<table>
  <tr>
    <td width="50%" align="center">
      <b>Thiết lập buổi phỏng vấn (<code>/setup</code>)</b><br/>
      <img src="stitch-export/screens/02-setup/screenshot.png" alt="Màn thiết lập buổi phỏng vấn DevMock" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Không gian phỏng vấn thời gian thực (<code>/sessions/:id</code>)</b><br/>
      <img src="stitch-export/screens/03-interview/screenshot.png" alt="Màn phỏng vấn kỹ thuật trực tiếp DevMock" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Báo cáo rubric & trích dẫn nguyên văn (<code>/reports/:id</code>)</b><br/>
      <img src="stitch-export/screens/04-report/screenshot.png" alt="Màn báo cáo chấm điểm rubric DevMock" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Lịch sử & biểu đồ tiến bộ (<code>/history</code>)</b><br/>
      <img src="stitch-export/screens/05-history/screenshot.png" alt="Màn lịch sử và biểu đồ tiến bộ DevMock" width="100%" />
    </td>
  </tr>
</table>

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
  SPA["React 19 + Vite 6 + Tailwind\n(Web Speech API: TTS / STT)"] -->|"JWT Bearer (/api/*)"| API["Vercel Serverless Functions\n(Node.js Fluid Compute, 120s)"]
  SPA -->|"Auth & RLS Reads (anon key)"| SUPA[("Supabase Auth + PostgreSQL\n7 Tables · 100% RLS")]
  API -->|"service_role (key_points, gradings)"| SUPA
  API -->|"Structured Output + Injection Guard"| GEMINI["Google Gemini API\n(@google/genai)"]
```

| Thành phần | Công nghệ | Trách nhiệm chính |
|---|---|---|
| **Frontend SPA (`src/`)** | React 19 · Vite 6 · TypeScript · Tailwind CSS · React Router 7 | 5 màn hình `/auth`, `/setup`, `/sessions/:id`, `/reports/:id`, `/history`, Web Speech hooks và biểu đồ SVG. Chỉ sử dụng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`. |
| **Serverless API (`api/`)** | Vercel Functions (Node.js ESM, Fluid Compute) | Xác thực Supabase JWT, quản lý quota UTC+7, state machine phiên phỏng vấn, gọi Gemini, đối soát trích dẫn và tổng hợp điểm. |
| **Shared Domain (`shared/`)** | TypeScript + Zod 4 | State machine, tính quota UTC+7, chuẩn hóa trích dẫn, công thức tính điểm & phân tích lịch sử dùng chung giữa `api/`, `src/` và test. |
| **Database (`supabase/`)** | Supabase Auth · PostgreSQL · RLS | 7 bảng với RLS bật 100%, seed 120 câu hỏi (`3 vị trí × 2 mức × 20 câu`) kèm `key_points` bảo vệ ở tầng DB. |

---

## API Reference

Tất cả endpoint dưới `/api/sessions/*` yêu cầu header `Authorization: Bearer <supabase_access_token>`.

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra tình trạng hoạt động của API server |
| `POST` | `/api/sessions` | Tạo buổi phỏng vấn mới (kiểm tra quota 3 buổi/ngày theo UTC+7) |
| `GET` | `/api/sessions/:id` | Lấy trạng thái hiện tại của buổi phỏng vấn (khôi phục khi F5) |
| `POST` | `/api/sessions/:id/answer` | Gửi câu trả lời (≥ 10 ký tự), nhận câu hỏi follow-up hoặc chuyển câu kế tiếp |
| `POST` | `/api/sessions/:id/skip` | Bỏ qua câu hỏi chính hiện tại |
| `POST` | `/api/sessions/:id/skip-followup` | Bỏ qua lượt follow-up (hữu ích khi AI quá tải hoặc muốn đi tiếp) |
| `POST` | `/api/sessions/:id/cancel` | Hủy buổi khi chưa trả lời câu nào (không tính vào báo cáo/lịch sử) |
| `POST` | `/api/sessions/:id/finish` | Kết thúc sớm buổi phỏng vấn (khi đã trả lời ≥ 1 câu) & tổng hợp báo cáo |
| `POST` | `/api/sessions/:id/regrade` | Chấm lại báo cáo tối đa 1 lần khi tỷ lệ trích dẫn hợp lệ dưới 70% |

> **Xử lý lỗi AI bền bỉ:** Khi Gemini gặp quá tải (`503`) hoặc vượt giới hạn tốc độ (`429`), API trả về `502`/`504` nhưng **câu trả lời của người dùng vẫn được lưu an toàn** để bấm **"Thử lại"** hoặc **"Bỏ qua follow-up & sang câu tiếp"**.

---

## Chạy ở máy local

### Yêu cầu
- **Node.js 20+**
- Một project **Supabase Cloud** và khóa **Google Gemini API**

### Các bước thiết lập

1. **Clone & cài đặt dependencies**

```bash
git clone https://github.com/VectorNguyen/fresher-interview-prep.git
cd fresher-interview-prep
npm install
```

2. **Tạo file `.env.local` từ [`.env.example`](.env.example)**

| Biến môi trường | Bắt buộc | Nguồn lấy |
|---|---|---|
| `VITE_SUPABASE_URL` | Có | Supabase → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Có | Supabase → Project Settings → API → `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Có | Supabase → Project Settings → API → `service_role` key (**chỉ dùng ở server**) |
| `GEMINI_API_KEY` | Có | Google AI Studio |
| `GEMINI_MODEL` | Không | Mặc định `gemini-3.5-flash-lite` |
| `PLAYWRIGHT_BASE_URL` | Không | URL để chạy Playwright E2E trực tiếp trên bản deploy |

3. **Khởi tạo schema & dữ liệu trên Supabase (đúng thứ tự)**

Chạy lần lượt trong Supabase SQL Editor hoặc Supabase CLI:
1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
2. [`supabase/migrations/0002_rls_policies.sql`](supabase/migrations/0002_rls_policies.sql)
3. [`supabase/migrations/0003_grants_hardening.sql`](supabase/migrations/0003_grants_hardening.sql)
4. [`supabase/seed.sql`](supabase/seed.sql) *(seed idempotent 120 câu hỏi kèm `key_points`)*

4. **Cấu hình Supabase Authentication**
- **URL Configuration:** Đặt Site URL là URL production; thêm Redirect URLs gồm `http://localhost:5173/**`, `https://*.vercel.app/**`, và `https://fresher-interview-prep.vercel.app/**`.
- **Google OAuth (tùy chọn):** Tạo OAuth Client ID (Web) trên Google Cloud Console với redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, sau đó nhập Client ID/Secret vào **Supabase → Authentication → Providers → Google**.

5. **Khởi chạy phát triển**

```bash
npm run dev
```

Mở http://localhost:5173. Plugin dev trong `vite.config.ts` tự phục vụ đồng thời cả Frontend và các handler trong `api/`, không cần chạy `vercel dev`.

---

## Deploy lên Vercel

1. Import repo `VectorNguyen/fresher-interview-prep` trên Vercel với Production Branch là `main`.
2. Khai báo đầy đủ 4 biến môi trường bắt buộc (và `GEMINI_MODEL` nếu cần) cho cả **Production** và **Preview** tại **Project Settings → Environment Variables**, sau đó **Redeploy**.
3. Kiểm tra **Project Settings → Functions → Fluid Compute = Enabled** (`vercel.json` đã cấu hình `fluid: true` và `maxDuration: 120` cho `api/**/*.ts`); ưu tiên chọn Function Region gần Supabase (ví dụ `sin1`).

> **Lưu ý kỹ thuật đã có unit test bảo vệ chống hồi quy:**
> - Vercel chạy `api/` dưới dạng **Node ESM không bundle**, nên mọi import tương đối trong `api/` và `shared/` bắt buộc có hậu tố `.js` (kiểm tra tự động bởi `tests/unit/esmImports.test.ts`).
> - Luật SPA rewrite trong `vercel.json` phải loại trừ `/api/` (`/((?!api/).*)`) để không chặn các function động `api/sessions/[id]/*` (kiểm tra bởi `tests/unit/vercelConfig.test.ts`).

---

## Kiểm thử & Đánh giá chất lượng

| Lệnh | Phạm vi kiểm thử | Điều kiện chạy |
|---|---|---|
| `npm run lint` | Kiểm tra ESLint toàn bộ mã nguồn | Không cần biến môi trường |
| `npm run typecheck:api` | Kiểm tra TypeScript riêng cho `api/` + `shared/` | Không cần biến môi trường |
| `npm run build` | `tsc -b` + đóng gói production bằng Vite | Không cần biến môi trường |
| `npm test` | Toàn bộ Unit Test & API Test (Vitest, memory repo) | Không cần biến môi trường |
| `npm run test:rls` | 5 bài test RLS bằng JWT thật trên Supabase (AC-03) | Cấu hình Supabase thật trong `.env.local` |
| `npm run test:e2e` | 4 kịch bản Playwright E2E (Auth Guard, main flow + F5 + report + history, AC-29, lỗi AI 504) | Supabase + Gemini thật (`npx playwright install chromium`) |
| `npm run eval` | Bộ đánh giá 15 câu trả lời mẫu bằng Gemini thật (ngưỡng: schema 100%, trích dẫn ≥ 85%, chống injection 100%) | `GEMINI_API_KEY` |

---

## Cấu trúc thư mục

```text
fresher-interview-prep/
├── api/                    # Vercel Serverless Functions (health, sessions, answer, skip, finish, regrade)
│   └── _lib/               # Supabase JWT auth, service_role client, prompt builder, Gemini & grading services
├── shared/                 # Pure domain logic: state machine, quota UTC+7, citation, scoring, Zod schemas
├── src/
│   ├── pages/              # AuthPage, SetupPage, InterviewPage, ReportPage, HistoryPage
│   ├── components/         # AppLayout, RubricCard, HistoryTrendChart, ConfirmDialog, ProtectedRoute
│   ├── hooks/              # useSpeechRecognition (STT), useSpeechSynthesis (TTS)
│   └── lib/                # API client, Supabase client, formatters, view models
├── supabase/               # 3 SQL migrations (schema, RLS, grants hardening) + seed 120 questions
├── tests/                  # unit/, api/ (+ rls.test.ts), e2e/ (Playwright), eval/ (Gemini 15-case eval)
├── stitch-export/          # Design system tokens & UI reference screenshots
└── docs/                   # Spec AC-01..AC-29, implementation plan, demo guide, stitch gap report, AI log
```

---

## Tài liệu dự án

- [Đặc tả sản phẩm (SPEC-13: AC-01 → AC-29)](docs/specs/spec-13-interview-mvp.md)
- [Kế hoạch triển khai kỹ thuật](docs/plans/spec-13-implementation-plan.md)
- [Kịch bản demo (3–5 phút)](docs/demo-guide.md)
- [Báo cáo đối chiếu thiết kế Stitch](docs/stitch-gap-report.md)
- [Nhật ký làm việc với AI](docs/ai-log.md)
