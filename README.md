<div align="center">

# DevMock V2 — Fresher Interview Prep

**Nền tảng luyện phỏng vấn kỹ thuật song ngữ (VI/EN) tích hợp chế độ Ôn tập & Thi thật, Avatar 3D nhép môi phía trình duyệt và AI chấm điểm thang 100 kèm trích dẫn nguyên văn dành cho Intern & Fresher IT**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Gemini AI](https://img.shields.io/badge/Google-Gemini_AI-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

[**Trải nghiệm Live Demo**](https://fresher-interview-prep.vercel.app) · [**Giao diện V2**](#giao-diện-ứng-dụng-v2) · [**Kiến trúc & Bảo mật**](#kiến-trúc-hệ-thống) · [**API Reference**](#api-reference) · [**Cài đặt & Deploy**](#chạy-ở-máy-local) · [**Giấy phép mã nguồn mở**](#giấy-phép--ghi-nhận-mã-nguồn-mở)

</div>

---

## Tổng quan (V2)

**DevMock (`fresher-interview-prep`)** giúp sinh viên IT thực hành phỏng vấn kỹ thuật sát thực tế cho **5 vị trí** (**Frontend**, **Backend**, **Fullstack**, **Mobile**, **DevOps**) và **12 kỹ năng chuẩn** (kèm khả năng tự gõ kỹ năng ngoài danh sách như `Flutter`, `Kotlin`, `GraphQL` để AI sinh câu hỏi minh bạch với nhãn **"Câu do AI tạo"**) ở 2 cấp độ (**Intern**, **Fresher**) từ ngân hàng **240 câu hỏi chuẩn song ngữ VI+EN** (bảo toàn 100% 120 câu hỏi & lịch sử V1).

### Điểm nhấn nổi bật của V2

| Tính năng & Kỹ thuật | Chi tiết triển khai |
|---|---|
| **2 Chế độ: Ôn tập & Thi thật** | **Ôn tập (`practice`):** hỗ trợ nút **Gợi ý** (0 lần gọi Gemini, lưu `hint_used`, không trừ điểm), chấm ngay từng câu thang `/100`, hiển thị nhận xét + trích dẫn nguyên văn + **Đáp án chuẩn**, không follow-up. **Thi thật (`exam`):** ẩn hoàn toàn điểm/gợi ý/đáp án suốt buổi ở cả API lẫn tầng DB, AI hỏi đào sâu tối đa 2 lượt follow-up/câu. |
| **Song ngữ phỏng vấn VI / EN** | Giao diện điều hướng giữ tiếng Việt thống nhất; toàn bộ câu hỏi, gợi ý, follow-up, nhận xét AI, đáp án chuẩn và giọng đọc tự động chuyển theo ngôn ngữ buổi (`vi` / `en`). Hỗ trợ trả lời tiếng Việt, tiếng Anh hoặc pha thuật ngữ. |
| **5 Vị trí · 12 Kỹ năng + Kỹ năng tự gõ AI** | Chọn 1–`min(4, N)` kỹ năng (`N ∈ {3, 5, 7}`), chia đều câu hỏi theo `floor(N/K)` (dư `+1` cho kỹ năng chọn trước). Kỹ năng ngoài danh sách gọi Gemini sinh gọn theo 1 batch, lưu `source = 'ai_generated'` & `created_by = user_id`, gắn nhãn **"Câu do AI tạo"** ở cả Phỏng vấn & Báo cáo. Không giới hạn số buổi mỗi ngày. |
| **Avatar 3D Lazy-load & Piper TTS phía trình duyệt** | Sử dụng **TalkingHead** + **HeadAudio** + **Piper TTS Web Worker** (`vi_VN-vais1000-medium` / `en_US-hfc_female-medium`, lưu cache OPFS). Khi công tắc Avatar **TẮT**: **0 network request** tới thư viện 3D/ONNX, tự dùng lại Web Speech API (🔊/🎤). Hỗ trợ 4 trạng thái (`idle`, `speaking`, `listening`, `thinking`) và fallback sạch khi thiếu WebGL. |
| **Báo cáo thang 100 & Lịch sử tách Thi thật** | Chuẩn hóa hiển thị thang nguyên **0–100** (tự động quy đổi dữ liệu V1 thang 5 như `3.8 → 76/100` mà không sửa DB), kèm **Đáp án chuẩn & các ý chính cần đạt** cho mọi câu (kể cả câu bỏ qua). Lịch sử hỗ trợ lọc **Chế độ / Vị trí / Mức độ**; KPI, Delta và biểu đồ SVG trục `0–100` chỉ tính trên các buổi **Thi thật**. |
| **Bảo mật đa tầng (DB-first RLS)** | Bật **Row Level Security 100%** trên toàn bộ 9 bảng Postgres; `question_key_points` và `turn_gradings` bị `REVOKE ALL` khỏi `anon`/`authenticated`; trigger DB chặn ghi điểm trong buổi `exam` đang mở; `GEMINI_API_KEY` & `SUPABASE_SERVICE_ROLE_KEY` chỉ tồn tại ở server (`api/`). |

---

## Giao diện ứng dụng V2

Thiết kế **Swiss Editorial Slate** (tối giản chuyên nghiệp, tương phản WCAG AA, responsive đầy đủ `375px` & `1440px`):

<table>
  <tr>
    <td width="50%" align="center">
      <b>Thiết lập V2 — 5 vị trí, 12 kỹ năng &amp; chế độ (<code>/setup</code>)</b><br/>
      <img src="reviews/v2-issue-54/setup-1440.png" alt="Màn thiết lập buổi phỏng vấn DevMock V2" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Phòng phỏng vấn Ôn tập + Đáp án tức thì (<code>/sessions/:id</code>)</b><br/>
      <img src="reviews/v2-issue-55/practice-1440.png" alt="Phòng phỏng vấn chế độ Ôn tập DevMock V2" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Báo cáo thang 100 &amp; Đáp án chuẩn (<code>/reports/:id</code>)</b><br/>
      <img src="reviews/v2-issue-57/report-1440.png" alt="Báo cáo thang 100 DevMock V2" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Lịch sử lọc chế độ &amp; Biểu đồ Thi thật 0–100 (<code>/history</code>)</b><br/>
      <img src="reviews/v2-issue-57/history-1440.png" alt="Lịch sử và biểu đồ Thi thật DevMock V2" width="100%" />
    </td>
  </tr>
</table>

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
  SPA["React 19 + Vite 6 + Tailwind\n(Swiss Editorial Slate · Lazy Avatar 3D + Piper Worker / Web Speech)"] -->|"JWT Bearer (/api/*)"| API["Vercel Serverless Functions\n(Node.js Fluid Compute, 120s)"]
  SPA -->|"Auth & RLS Reads (anon key)"| SUPA[("Supabase Auth + PostgreSQL\n9 Tables · 100% RLS")]
  API -->|"service_role (key_points, gradings, reports)"| SUPA
  API -->|"Structured Output + Injection Guard"| GEMINI["Google Gemini API\n(@google/genai)"]
```

| Thành phần | Công nghệ | Trách nhiệm chính |
|---|---|---|
| **Frontend SPA (`src/`)** | React 19 · Vite 6 · TypeScript · Tailwind CSS · React Router 7 | 5 tuyến `/auth`, `/setup`, `/sessions/:id`, `/reports/:id`, `/history`, design tokens (`src/styles/tokens.css`), `AvatarPanel` lazy chunk (`React.lazy`), Piper TTS Web Worker, Web Speech hooks, biểu đồ SVG 0–100. |
| **Serverless API (`api/`)** | Vercel Functions (Node.js ESM, Fluid Compute) | Xác thực Supabase JWT, phân bổ câu theo kỹ năng, sinh batch câu AI, phục vụ gợi ý Ôn tập (`/hint`), chấm song ngữ + đối soát trích dẫn, cô lập Thi thật và tổng hợp báo cáo (`/report`). |
| **Shared Domain (`shared/`)** | TypeScript + Zod 4 | Danh mục 12 kỹ năng & phân bổ `floor(N/K)`, state machine, chuẩn hóa trích dẫn song ngữ VI/EN, quy đổi thang 100 (`toScore100`) và schemas xác thực đầu vào. |
| **Database (`supabase/`)** | Supabase Auth · PostgreSQL · RLS | 5 migrations (`0001`–`0005`), 9 bảng bật RLS 100%, trigger bảo vệ điểm Thi thật, seed 120 câu V1 + 240 câu chuẩn song ngữ V2 (`seed_v2.sql`). |

---

## API Reference

Tất cả endpoint dưới `/api/sessions/*` yêu cầu header `Authorization: Bearer <supabase_access_token>`.

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra tình trạng hoạt động của API server |
| `POST` | `/api/sessions` | Tạo buổi phỏng vấn mới (5 vị trí, 1–`min(4, N)` kỹ năng, `mode`, `language`, không giới hạn lượt ngày) |
| `GET` | `/api/sessions/:id` | Lấy trạng thái hiện tại của buổi (khôi phục F5; `practice` trả `practiceFeedback` cho câu đã nộp, `exam` ẩn tuyệt đối) |
| `POST` | `/api/sessions/:id/hint` | Lấy gợi ý ngắn đã lưu sẵn cho câu đang làm ở chế độ **Ôn tập** (trả `403` ở Thi thật, 0 lần gọi Gemini) |
| `POST` | `/api/sessions/:id/answer` | Gửi câu trả lời (≥ 10 ký tự): Ôn tập chấm ngay + trả đáp án chuẩn; Thi thật hỏi follow-up (tối đa 2) hoặc chuyển câu |
| `POST` | `/api/sessions/:id/skip` | Bỏ qua câu hỏi chính hiện tại (`0/100`, 0 lần gọi Gemini) |
| `POST` | `/api/sessions/:id/skip-followup` | Bỏ qua lượt follow-up (khi AI quá tải hoặc muốn đi tiếp) |
| `POST` | `/api/sessions/:id/cancel` | Hủy buổi khi chưa trả lời câu nào (không lưu vào lịch sử/báo cáo) |
| `POST` | `/api/sessions/:id/finish` | Kết thúc buổi / kết thúc sớm (`M ≥ 1` câu) & tổng hợp điểm |
| `GET` | `/api/sessions/:id/report` | Trả báo cáo thang `/100`, nhận xét + trích dẫn và **đáp án chuẩn** (gồm cả câu bỏ qua; `409` nếu buổi chưa xong) |
| `POST` | `/api/sessions/:id/regrade` | Phục hồi buổi `grading_failed` hoặc chấm lại tối đa 1 lần khi tỷ lệ trích dẫn hợp lệ `< 70%` |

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
| `GEMINI_API_KEY` | Có | Google AI Studio (**chỉ dùng ở server**) |
| `GEMINI_MODEL` | Không | Mặc định `gemini-3.5-flash-lite` |
| `SUPABASE_DB_URL` | Khi chạy migration CLI | Postgres connection string (chỉ dùng local để chạy `supabase db push`, **không đưa lên Vercel**) |
| `PLAYWRIGHT_BASE_URL` | Không | URL để chạy Playwright E2E trực tiếp trên bản deploy |

3. **Áp migrations & seed trên Supabase (đúng thứ tự)**

Chạy lần lượt qua Supabase CLI (`npx -y supabase@latest db push --db-url ...`) hoặc Supabase SQL Editor:
1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
2. [`supabase/migrations/0002_rls_policies.sql`](supabase/migrations/0002_rls_policies.sql)
3. [`supabase/migrations/0003_grants_hardening.sql`](supabase/migrations/0003_grants_hardening.sql)
4. [`supabase/migrations/0004_v2_schema_skills_modes.sql`](supabase/migrations/0004_v2_schema_skills_modes.sql)
5. [`supabase/migrations/0005_v2_rls_and_grants.sql`](supabase/migrations/0005_v2_rls_and_grants.sql)
6. [`supabase/seed.sql`](supabase/seed.sql) *(120 câu V1, idempotent)*
7. [`supabase/seed_v2.sql`](supabase/seed_v2.sql) *(12 kỹ năng + 240 câu chuẩn song ngữ VI+EN, idempotent)*

4. **Cấu hình Supabase Authentication**
- **URL Configuration:** Đặt Site URL là URL production; thêm Redirect URLs gồm `http://localhost:5173/**`, `https://*.vercel.app/**`, và `https://fresher-interview-prep.vercel.app/**`.
- **Google OAuth (tùy chọn):** Tạo OAuth Client ID (Web) trên Google Cloud Console với redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, sau đó nhập Client ID/Secret vào **Supabase → Authentication → Providers → Google**.

5. **Khởi chạy phát triển**

```bash
npm run dev
```

Mở http://localhost:5173. Plugin dev trong `vite.config.ts` tự phục vụ đồng thời Frontend và các handler trong `api/`.

---

## Deploy lên Vercel

1. Import repo `VectorNguyen/fresher-interview-prep` trên Vercel với Production Branch là `main`.
2. Khai báo đầy đủ 4 biến môi trường bắt buộc (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) và `GEMINI_MODEL` (tùy chọn) cho cả **Production** và **Preview** tại **Project Settings → Environment Variables**, sau đó **Redeploy**.
3. Kiểm tra **Project Settings → Functions → Fluid Compute = Enabled** (`vercel.json` đã cấu hình `fluid: true` và `maxDuration: 120` cho `api/**/*.ts`); ưu tiên chọn Function Region gần Supabase (ví dụ `sin1`).

> **Lưu ý kỹ thuật đã có unit test bảo vệ chống hồi quy:**
> - Vercel chạy `api/` dưới dạng **Node ESM không bundle**, nên mọi import tương đối trong `api/` và `shared/` bắt buộc có hậu tố `.js` (`tests/unit/esmImports.test.ts`).
> - Luật SPA rewrite trong `vercel.json` loại trừ `/api/` (`/((?!api/).*)`) để không chặn `api/sessions/[id]/*` (`tests/unit/vercelConfig.test.ts`).
> - Các thư viện 3D/TTS (`three`, `@met4citizen/talkinghead`, `@met4citizen/headaudio`, `@mintplex-labs/piper-tts-web`) chỉ được import bên trong chunk lazy `AvatarPanel` & `piperWorker` (`tests/unit/avatarLazyLoad.test.ts`).

---

## Kiểm thử & Đánh giá chất lượng

| Lệnh | Phạm vi kiểm thử | Điều kiện chạy |
|---|---|---|
| `npm run lint` | Kiểm tra ESLint toàn bộ mã nguồn | Không cần biến môi trường |
| `npm run typecheck:api` | Kiểm tra TypeScript riêng cho `api/` + `shared/` | Không cần biến môi trường |
| `npm run build` | `tsc -b` + đóng gói production bằng Vite | Không cần biến môi trường |
| `npm test` | 28 file (190+ test) Unit Test & API Test (Vitest, memory repo) | Không cần biến môi trường |
| `npm run test:rls` | 10 bài test RLS & bảo mật đáp án V2 bằng JWT thật trên Supabase | Supabase thật trong `.env.local` |
| `npm run test:e2e` | 12 kịch bản Playwright E2E toàn luồng V2 + hồi quy V1 (6 file spec) | Supabase + Gemini thật (`npx playwright install chromium`) |
| `npm run eval` | Bộ đánh giá 15 câu trả lời mẫu bằng Gemini thật | `GEMINI_API_KEY` |

---

## Giấy phép & Ghi nhận mã nguồn mở

Các thành phần mã nguồn mở và tài nguyên giọng nói / 3D được sử dụng trong tính năng **Avatar 3D & Giọng đọc phía trình duyệt**:

| Thành phần | Phiên bản / Nguồn | Giấy phép | Vai trò |
|---|---|---|---|
| **TalkingHead** (`@met4citizen/talkinghead`) | `1.8.2` — Mika Suominen | **MIT** | Dựng & điều khiển Avatar 3D GLB + blend shapes trên trình duyệt |
| **HeadAudio** (`@met4citizen/headaudio`) | `1.1.0` — Mika Suominen | **MIT** | AudioWorklet phân tích audio thành viseme nhép môi thời gian thực (`public/avatar/headworklet.min.mjs`, `model-en-mixed.bin`) |
| **Three.js** (`three`) | `^0.186` | **MIT** | WebGL 3D renderer (nạp lười trong chunk `AvatarPanel`) |
| **Piper TTS Web** (`@mintplex-labs/piper-tts-web`) | `1.0.5` — Mintplex Labs | **MIT** | Tổng hợp giọng nói neural trực tiếp trong Web Worker + cache OPFS |
| **ONNX Runtime Web** (`onnxruntime-web`) | `1.31.1` (CDN WASM) | **MIT** | Thực thi mô hình ONNX của Piper trên trình duyệt |
| **Piper WASM / eSpeak-NG phonemizer** | `@diffusionstudio/piper-wasm` (nạp runtime qua CDN khi bật Avatar) | **GPL-3.0** (eSpeak-NG) | Chuyển đổi văn bản sang âm vị cho Piper TTS (không đóng gói tĩnh trong repo) |
| **Mô hình giọng nói Piper** (`vi_VN-vais1000-medium`, `en_US-hfc_female-medium`) | Rhasspy / Hugging Face `piper-voices` | **CC-BY-4.0** / nguồn mở học thuật | Giọng đọc Tiếng Việt (`vi_VN`) và Tiếng Anh (`en_US`) |
| **Mô hình Avatar 3D** (`brunette.glb`) | TalkingHead sample avatar (Ready Player Me) | **CC BY-NC 4.0** *(chỉ dùng phi thương mại / học thuật)* | Mô hình 3D mẫu có sẵn ARKit/Oculus viseme blend shapes; thay thế bằng mô hình GLB thương mại riêng nếu triển khai thương mại |

---

## Tài liệu dự án

- [Đặc tả sản phẩm V2 (SPEC-13 V2: 24 `AC-V2`)](docs/specs/spec-13-v2.md)
- [Kế hoạch triển khai kỹ thuật V2](docs/plans/spec-13-v2-implementation-plan.md)
- [Báo cáo kiểm thử E2E & đối chiếu 24 `AC-V2`](docs/plans/v2-e2e-verification.md)
- [Kịch bản demo V2 (3–5 phút)](docs/demo-guide.md)
- [Báo cáo rà soát phát hành V2](reviews/v2-final.md)
- [Nhật ký làm việc với AI](docs/ai-log.md)
