# AGENTS.md — Quy ước dự án SPEC-13

Tài liệu này quy định các nguyên tắc bắt buộc cho mọi AI agent và lập trình viên làm việc trong repository **SPEC-13** (ứng dụng web luyện phỏng vấn bằng văn bản cho sinh viên IT ứng tuyển vị trí Intern/Fresher).

## 1. Tech Stack & Kiến trúc

- **Frontend:** React + Vite + TypeScript + Tailwind CSS.
- **Backend / Database / Auth:** Supabase Cloud (Authentication, Postgres, Row Level Security - RLS).
- **AI Integration:** Gemini API **chỉ được gọi từ Vercel Serverless Functions (Node.js)** nằm trong thư mục `api/`. Tuyệt đối không gọi Gemini trực tiếp từ frontend.
- **Deploy:** Vercel.

## 2. Luật bắt buộc

- **Bảo mật & Secrets:**
  - Không bao giờ để lộ API key hay bất kỳ secret nào ở frontend (chỉ các biến public được phép dùng tiền tố `VITE_`).
  - Không bao giờ commit `.env` hay bất kỳ secret nào vào Git. Chỉ cung cấp tên biến không có giá trị trong `.env.example`.
- **Dữ liệu thật (No Mock in App):**
  - Ứng dụng không dùng mock data hay `localStorage` thay cho persistence thật (Supabase Postgres).
  - Ngoại lệ duy nhất: trong bộ test tự động được phép mock Gemini API.
- **Kiểm thử:**
  - Mọi thay đổi logic đều phải đi kèm test tương ứng.
- **Phạm vi sản phẩm:**
  - Không tự ý thêm tính năng ngoài spec.

## 3. Quy trình làm việc với tài liệu

- **Luôn đọc** toàn bộ tài liệu liên quan trong `docs/specs/` và `docs/plans/` trước khi viết code.
- Nếu có bất kỳ yêu cầu nào **mâu thuẫn với spec**, **dừng lại và hỏi người dùng** trước khi thực hiện.

## 4. Quy ước Git & GitHub

- **Repository:** `https://github.com/VectorNguyen/fresher-interview-prep`
  - Remote: `origin`
  - Nhánh chính: `main`
- **Thông tin tác giả commit:**
  - `user.name`: `VectorNguyen`
  - `user.email`: `giathang2k3@gmail.com`
- **Định dạng commit:**
  - Tuân thủ **Conventional Commits** (ví dụ: `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`, `test: ...`, `refactor: ...`).
  - **Không thêm** dòng `Co-Authored-By` hay bất kỳ git trailer nào khác vào commit message và nội dung Pull Request.
- **Quy ước đặt tên nhánh:**
  - `feat/<số-issue>-<mô-tả-ngắn>` (ví dụ: `feat/12-auth-login`).
- **Quy trình nhánh & push:**
  - **Trước khi có issues:** tài liệu (`spec`, `plan`, `ai-log`, quy ước khởi tạo) được phép commit và push thẳng lên `main`.
  - **Kể từ khi có issues:** mọi thay đổi phải đi qua nhánh riêng và tạo **Pull Request** vào `main`; không push thẳng lên `main`.
