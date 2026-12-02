Tôi bắt đầu dự án SPEC-13: ứng dụng web luyện phỏng vấn bằng văn bản cho sinh viên IT ứng tuyển vị trí Intern/Fresher. Repo đang trống. Chưa viết code tính năng.

Hãy tạo các file sau:

1. `AGENTS.md` – quy ước cho mọi agent làm việc trong repo:
   - Stack: React + Vite + TypeScript + Tailwind; Supabase Cloud (Auth, Postgres, RLS); Gemini API chỉ được gọi từ Vercel Serverless Functions (Node.js) trong thư mục `api/`; deploy trên Vercel.
   - Luật bắt buộc: không lộ API key ở frontend; app không dùng mock data hay localStorage thay cho persistence thật (riêng trong test được mock Gemini); mỗi thay đổi logic phải kèm test; không tự thêm tính năng ngoài spec.
   - Luôn đọc `docs/specs/` và `docs/plans/` trước khi code. Nếu yêu cầu mâu thuẫn với spec thì dừng lại hỏi.
   - Commit theo Conventional Commits; tên nhánh `feat/<số-issue>-<mô-tả-ngắn>`.
   - Repo GitHub: https://github.com/VectorNguyen/fresher-interview-prep (remote `origin`, nhánh chính `main`).
   - Commit bằng tên VectorNguyen, email giathang2k3@gmail.com. Không thêm dòng Co-Authored-By hay trailer nào khác vào commit và PR.
   - Trước khi có issues: tài liệu (spec, plan, ai-log) được commit và push thẳng lên `main`. Kể từ khi có issues: mọi thay đổi đi qua nhánh riêng + Pull Request vào `main`, không push thẳng lên `main`.
   - Không bao giờ commit `.env` hay bất kỳ secret nào.
2. `CLAUDE.md` chỉ gồm một dòng `@AGENTS.md` (để Claude Code cũng đọc được quy ước).
3. `docs/ai-log.md` – nhật ký cộng tác AI, dạng bảng: Ngày | Bước/Issue | Prompt (tóm tắt) | AI tạo ra gì | Tôi đã sửa hoặc từ chối gì | Lý do. Điền sẵn dòng đầu cho bước này.
4. `.gitignore` cho Node/Vite và `.env.example` gồm các biến VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY (chỉ tên biến, không có giá trị).

5. Thiết lập Git và đẩy lên GitHub:
   - Chạy `git init -b main` nếu repo chưa có Git. Thêm remote: `git remote add origin https://github.com/VectorNguyen/fresher-interview-prep.git`; nếu remote đã tồn tại thì kiểm tra URL có đúng không.
   - Trong repo này chạy `git config user.name "VectorNguyen"` và `git config user.email "giathang2k3@gmail.com"`.
   - Nếu trên GitHub đã có commit sẵn (README, LICENSE…), chạy `git pull origin main --rebase` trước.
   - Commit `chore: khởi tạo quy ước dự án` rồi chạy `git push -u origin main`.

Xong thì liệt kê các file đã tạo cùng kết quả push, rồi dừng.

---

## Ngữ cảnh bổ sung (ưu tiên hơn phần trên khi mâu thuẫn)

Repo này đã được chuẩn bị sẵn một quy trình: bạn (agy) viết file, còn một reviewer (Claude Code) kiểm tra và tự commit. Vì vậy:

- Repo đã có `git init -b main` và đã cấu hình user.name/user.email. Repo chưa có commit nào. Đã có sẵn các thư mục/file: `spec/`, `scripts/`, `reviews/`, `.claude/`, `CLAUDE.md`, `.gitignore`. KHÔNG sửa hay xoá `spec/`, `scripts/`, `reviews/`, `.claude/`.
- Mục 2 (`CLAUDE.md`): file này đã tồn tại và chứa quy trình reviewer. KHÔNG ghi đè. Chỉ thêm vào **cuối file** một dòng trống rồi dòng `@AGENTS.md`.
- Mục 4 (`.gitignore`): file đã có các dòng `.agy-session`, `node_modules/`, `.env`, `dist/`, `build/`. Giữ nguyên các dòng đó và bổ sung phần còn thiếu cho Node/Vite (ví dụ `.env.*` nhưng vẫn giữ `!.env.example`, `*.log`, `.vercel`, `coverage/`, `.DS_Store`...).
- Mục 5: CHỈ thêm remote `origin` (hoặc kiểm tra URL nếu đã có). KHÔNG chạy `git pull`, `git add`, `git commit` hay `git push`. Reviewer sẽ tự commit và push sau khi kiểm tra.
- Ngày hôm nay: 2026-12-02. Dòng đầu trong `docs/ai-log.md` ghi cho "Bước 0 – Chuẩn bị repo"; cột "Tôi đã sửa hoặc từ chối gì" và "Lý do" để trống hoặc ghi "(chờ review)".
- Tất cả file viết bằng UTF-8 không BOM.

Khi xong, liệt kê các file đã tạo/sửa và lệnh git đã chạy, rồi dừng.
