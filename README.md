<div align="center">

# DevMock V3 — Fresher Interview Prep

**Nền tảng phòng phỏng vấn mô phỏng song ngữ (VI/EN) toàn màn hình — đếm ngược 30/45/60 giây, trả lời bằng giọng nói (hoặc văn bản dự phòng), chế độ Ôn tập & Thi thật và AI chấm điểm thang 100 kèm đối chiếu Làm được / Chưa được & Lời giải cho Intern & Fresher IT**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Gemini AI](https://img.shields.io/badge/Google-Gemini_AI-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

[**Trải nghiệm Live Demo**](https://fresher-interview-prep.vercel.app) · [**Giao diện V3**](#giao-diện-ứng-dụng-v3) · [**Kiến trúc & Bảo mật**](#kiến-trúc-hệ-thống) · [**API Reference**](#api-reference) · [**Video người phỏng vấn**](#video-người-phỏng-vấn--tài-nguyên-phòng-v3) · [**Cài đặt & Deploy**](#chạy-ở-máy-local)

</div>

---

## Tổng quan (V3)

**DevMock (`fresher-interview-prep`)** giúp sinh viên IT thực hành phỏng vấn kỹ thuật sát thực tế cho **5 vị trí** (**Frontend**, **Backend**, **Fullstack**, **Mobile**, **DevOps**) và **12 kỹ năng chuẩn** (kèm khả năng tự gõ kỹ năng ngoài danh sách như `Flutter`, `Kotlin`, `GraphQL` để AI sinh câu hỏi minh bạch với nhãn **"Câu do AI tạo"**) ở 2 cấp độ (**Intern**, **Fresher**) từ ngân hàng **240 câu hỏi chuẩn song ngữ VI+EN** (bảo toàn 100% 120 câu hỏi & lịch sử V1/V2).

### Điểm nhấn nổi bật của V3

| Tính năng & Kỹ thuật | Chi tiết triển khai |
|---|---|
| **Phòng phỏng vấn mô phỏng toàn màn hình** | Luồng cảnh điện ảnh 3 hồi: **Vào phòng (intro)** → **Phòng phỏng vấn với TV hiển thị câu hỏi** → **Chào kết (outro)** rồi mở thẳng báo cáo. Tự vào Fullscreen ngay cử chỉ bấm **"Bắt đầu phỏng vấn"**, luôn có nút thoát rõ ràng và hỗ trợ `prefers-reduced-motion`. |
| **Giới hạn thời gian 30 / 45 / 60 giây & Voice-first** | Chọn giới hạn trả lời trên `/setup` (mặc định `60 giây`), đếm chuẩn bị `3–2–1` rồi tự bật micro (`MediaRecorder` + thanh sóng âm `AnalyserNode`), hết giờ tự khóa và gửi. Nếu không cấp micro hoặc trình duyệt không hỗ trợ, tự chuyển sang nhập văn bản với cùng đồng hồ đếm ngược. Ghi âm gửi lên server chép lời trực tiếp qua Gemini (`inlineData`), **không lưu file audio**. |
| **2 Chế độ: Ôn tập & Thi thật** | **Ôn tập (`practice`):** cho phép xem **Gợi ý** (0 lần gọi Gemini), **Tạm dừng** đồng hồ, xem **Lời giải mẫu** ngay sau khi nộp (`GET /solution`, 0 lần gọi Gemini) và chấm điểm nền. **Thi thật (`exam`):** nghiêm ngặt như phỏng vấn thật — không tạm dừng, không gợi ý, không lời giải trong buổi, khóa chặt ở cả API lẫn tầng DB (RLS + trigger). |
| **Phím tắt trọn luồng & Khôi phục F5** | Hỗ trợ phím tắt `Enter` (gửi sớm), `H` (gợi ý), `S` (bỏ qua), `R` (đọc lại 🔊), `C` (chuyển sang gõ), `P` (tạm dừng Ôn tập), giữ `Esc` 1 giây (thoát), `F` (toàn màn hình). Mốc `question_started_at` lưu trên server giúp F5 giữ đúng thời gian còn lại, không cộng thêm giờ. |
| **Báo cáo thang 100: Làm được / Chưa được / Lời giải** | Hiển thị tổng điểm & 3 tiêu chí thang **0–100**, tổng thời lượng buổi, nhãn **"Trả lời bằng giọng"**, đối chiếu 2 cột **✔ Làm được / ✘ Chưa được**, **Bản chép lời** và **Lời giải chuẩn & các ý chính** cho mọi câu (kể cả câu bỏ qua). Tự động thăm dò trạng thái chấm nền (tối đa 6 lần) nếu câu cuối vừa nộp. |
| **Lịch sử tách Thi thật & Bảo mật đa tầng** | Bật **Row Level Security 100%** trên toàn bộ 9 bảng Postgres; `question_key_points` và `turn_gradings` bị `REVOKE ALL` khỏi `anon`/`authenticated`; `GEMINI_API_KEY` & `SUPABASE_SERVICE_ROLE_KEY` chỉ tồn tại ở server (`api/`). Lịch sử lọc theo Chế độ / Vị trí / Mức độ; KPI & biểu đồ SVG `0–100` chỉ tính trên buổi **Thi thật**. |

---

## Giao diện ứng dụng V3

Thiết kế **Swiss Editorial Slate** (tối giản chuyên nghiệp, tương phản WCAG AA, responsive đầy đủ `375px` & `1440px`):

<table>
  <tr>
    <td width="50%" align="center">
      <b>Thiết lập V3 — Thời lượng 30/45/60 giây &amp; kỹ năng (<code>/setup</code>)</b><br/>
      <img src="reviews/v3-issue-80/setup-1440.png" alt="Màn thiết lập buổi phỏng vấn DevMock V3" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Phòng phỏng vấn mô phỏng + TV đếm ngược &amp; Micro (<code>/sessions/:id</code>)</b><br/>
      <img src="reviews/v3-issue-79/practice-1440.png" alt="Phòng phỏng vấn mô phỏng DevMock V3" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Báo cáo V3 — Làm được / Chưa được &amp; Lời giải (<code>/reports/:id</code>)</b><br/>
      <img src="reviews/v3-issue-80/report-1440.png" alt="Báo cáo thang 100 DevMock V3" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Lịch sử lọc chế độ &amp; Biểu đồ Thi thật 0–100 (<code>/history</code>)</b><br/>
      <img src="reviews/v2-issue-57/history-1440.png" alt="Lịch sử và biểu đồ Thi thật DevMock" width="100%" />
    </td>
  </tr>
</table>

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
  SPA["React 19 + Vite 6 + Tailwind\n(Phòng mô phỏng V3 · MediaRecorder + Web Speech 🔊 · Zero 3D/WASM)"] -->|"JWT Bearer (/api/*)"| API["Vercel Serverless Functions\n(4 Functions · Node.js Fluid Compute, 120s)"]
  SPA -->|"Auth & RLS Reads (anon key)"| SUPA[("Supabase Auth + PostgreSQL\n9 Tables · 100% RLS")]
  API -->|"service_role (key_points, gradings, reports)"| SUPA
  API -->|"Audio Transcribe + Structured Grading"| GEMINI["Google Gemini API\n(@google/genai)"]
```

| Thành phần | Công nghệ | Trách nhiệm chính |
|---|---|---|
| **Frontend SPA (`src/`)** | React 19 · Vite 6 · TypeScript · Tailwind CSS · React Router 7 | 5 tuyến `/auth`, `/setup`, `/sessions/:id` (`InterviewRoomPage`), `/reports/:id`, `/history`, state machine cảnh phòng (`sceneMachine.ts`), hook ghi âm `useTimedRecorder`, Web Speech 🔊 (`useSpeechSynthesis`), biểu đồ SVG `0–100`. |
| **Serverless API (`api/`)** | Vercel Functions (4 functions gọn gàng, Node.js ESM, Fluid Compute) | Hợp nhất các action phiên trong `api/sessions/[id]/[action].ts`: bắt đầu đồng hồ (`/start-question`), chép lời & chấm bài (`/answer-audio`, `/answer`), gợi ý (`/hint`), lời giải Ôn tập (`/solution`), bỏ qua, kết thúc và tổng hợp báo cáo (`/report`). |
| **Shared Domain (`shared/`)** | TypeScript + Zod 4 | Tính đồng hồ server (`shared/timer.ts`), danh mục 12 kỹ năng & phân bổ `floor(N/K)`, đối soát trích dẫn song ngữ VI/EN, quy đổi thang 100 (`toScore100`) và schemas xác thực. |
| **Database (`supabase/`)** | Supabase Auth · PostgreSQL · RLS | 6 migrations (`0001`–`0006`), 9 bảng bật RLS 100%, trigger bảo vệ điểm Thi thật, lưu `answer_seconds`, `flow_version`, `question_started_at`, `covered_key_points`, `missing_key_points` và `answer_source`. |

---

## API Reference

Tất cả endpoint dưới `/api/sessions/*` yêu cầu header `Authorization: Bearer <supabase_access_token>`.

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra tình trạng hoạt động của API server |
| `POST` | `/api/sessions` | Tạo buổi phỏng vấn mới (5 vị trí, 1–`min(4, N)` kỹ năng, `mode`, `language`, `answerSeconds ∈ {30, 45, 60}`, `flowVersion: 'v3'`) |
| `GET` | `/api/sessions/:id` | Lấy trạng thái hiện tại của buổi + mốc `questionStartedAt` & `serverNow` để đồng bộ đồng hồ khi F5 |
| `POST` | `/api/sessions/:id/start-question` | Ghi mốc `question_started_at` trên server cho câu hiện tại (idempotent, không cộng thêm giờ khi gọi lại) |
| `POST` | `/api/sessions/:id/answer-audio` | Nhận audio ghi âm (≤ 3 MB, kiểm MIME, không lưu file) → Gemini chép lời → lưu `answer_source = 'voice'` & chấm bài (0 follow-up ở V3) |
| `POST` | `/api/sessions/:id/answer` | Nhận câu trả lời văn bản (fallback khi không có micro hoặc chế độ văn bản); hỗ trợ `clientAttemptId` chống gửi trùng |
| `POST` | `/api/sessions/:id/hint` | Lấy gợi ý ngắn đã lưu sẵn cho câu đang làm ở chế độ **Ôn tập** (`403` ở Thi thật, 0 lần gọi Gemini) |
| `GET` | `/api/sessions/:id/solution` | Trả **Lời giải chuẩn & các ý chính** cho câu vừa nộp trong chế độ **Ôn tập** (`403` ở Thi thật, `409` nếu chưa nộp câu, 0 lần gọi Gemini) |
| `POST` | `/api/sessions/:id/skip` | Bỏ qua câu hỏi chính hiện tại (`0/100`, 0 lần gọi Gemini) |
| `POST` | `/api/sessions/:id/cancel` | Hủy buổi khi chưa trả lời câu nào (không lưu vào lịch sử/báo cáo) |
| `POST` | `/api/sessions/:id/finish` | Kết thúc buổi / kết thúc sớm (`M ≥ 1` câu) & tổng hợp điểm |
| `GET` | `/api/sessions/:id/report` | Trả báo cáo thang `/100`, 2 cột **Làm được / Chưa được**, bản chép lời, lời giải chuẩn và trạng thái chấm (`grading`/`ready`/`ungraded`) |
| `POST` | `/api/sessions/:id/regrade` | Phục hồi buổi `grading_failed` hoặc chấm lại tối đa 1 lần khi tỷ lệ trích dẫn hợp lệ `< 70%` |

---

## Video người phỏng vấn & Tài nguyên phòng V3

Phòng phỏng vấn V3 đọc cấu hình cảnh từ [`public/scene/manifest.json`](public/scene/manifest.json) và hỗ trợ sẵn **SVG placeholder** (Swiss Editorial Slate) để hoạt động mượt ngay cả khi chưa nạp video thật hoặc khi mạng chậm.

- **Cách thay video thật (intro / outro / ảnh nền phòng):** xem hướng dẫn chi tiết và kịch bản cảnh tại [`public/scene/README.md`](public/scene/README.md).
- **Script nén video tự động (`≤ 1.8 MB/clip`, 720p H.264 + WebM + poster):** chạy [`scripts/compress-scene-video.ps1`](scripts/compress-scene-video.ps1) bằng FFmpeg.
- **Giọng đọc câu hỏi:** dùng Web Speech API có sẵn trên trình duyệt (`src/hooks/useSpeechSynthesis.ts`), không tải bất kỳ mô hình 3D/WASM/ONNX nặng nào.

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
| `GEMINI_MODEL` | Không | Mặc định `gemini-2.5-flash-lite` |
| `SUPABASE_DB_URL` | Khi chạy migration CLI | Postgres connection string (chỉ dùng local để chạy `supabase db push`, **không đưa lên Vercel**) |
| `PLAYWRIGHT_BASE_URL` | Không | URL để chạy Playwright E2E trực tiếp trên bản deploy |

3. **Áp migrations & seed trên Supabase (đúng thứ tự)**

Chạy lần lượt qua Supabase CLI (`npx -y supabase@latest db push --db-url ...`) hoặc Supabase SQL Editor:
1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
2. [`supabase/migrations/0002_rls_policies.sql`](supabase/migrations/0002_rls_policies.sql)
3. [`supabase/migrations/0003_grants_hardening.sql`](supabase/migrations/0003_grants_hardening.sql)
4. [`supabase/migrations/0004_v2_schema_skills_modes.sql`](supabase/migrations/0004_v2_schema_skills_modes.sql)
5. [`supabase/migrations/0005_v2_rls_and_grants.sql`](supabase/migrations/0005_v2_rls_and_grants.sql)
6. [`supabase/migrations/0006_v3_timed_interview_schema.sql`](supabase/migrations/0006_v3_timed_interview_schema.sql)
7. [`supabase/seed.sql`](supabase/seed.sql) *(120 câu V1, idempotent)*
8. [`supabase/seed_v2.sql`](supabase/seed_v2.sql) *(12 kỹ năng + 240 câu chuẩn song ngữ VI+EN, idempotent)*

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
> - Toàn bộ stack Avatar 3D/WASM/ONNX đã được gỡ bỏ (`tests/unit/noAvatarDeps.test.ts`) giúp bundle gọn nhẹ và 0 request `.glb`/`.onnx`.

---

## Kiểm thử & Đánh giá chất lượng

| Lệnh | Phạm vi kiểm thử | Điều kiện chạy |
|---|---|---|
| `npm run lint` | Kiểm tra ESLint toàn bộ mã nguồn | Không cần biến môi trường |
| `npm run typecheck:api` | Kiểm tra TypeScript riêng cho `api/` + `shared/` | Không cần biến môi trường |
| `npm run build` | `tsc -b` + đóng gói production bằng Vite | Không cần biến môi trường |
| `npm test` | 30+ file Unit Test & API Test (Vitest, memory repo) | Không cần biến môi trường |
| `npm run test:rls` | 11 bài test RLS & bảo mật đáp án V2/V3 bằng JWT thật trên Supabase | Supabase thật trong `.env.local` |
| `npm run test:e2e` | Kịch bản Playwright E2E toàn luồng V3 + hồi quy V1/V2 | Supabase + Gemini thật (`npx playwright install chromium`) |
| `npm run eval` | Bộ đánh giá 15 câu trả lời mẫu bằng Gemini thật | `GEMINI_API_KEY` |

---

## Tài liệu dự án

- [Thiết kế Phòng phỏng vấn mô phỏng V3 (15 `AC-V3`)](docs/specs/2026-12-06-v3-interview-room-design.md)
- [Đặc tả sản phẩm V2 (SPEC-13 V2: 24 `AC-V2`)](docs/specs/spec-13-v2.md)
- [Kịch bản demo V3 (4–5 phút)](docs/demo-guide.md)
- [Hướng dẫn quay & nén video phòng phỏng vấn](public/scene/README.md)
- [Nhật ký làm việc với AI](docs/ai-log.md)
