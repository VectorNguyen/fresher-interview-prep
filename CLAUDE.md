# CLAUDE.md — Quy trình Reviewer/QA với Antigravity CLI

## Chế độ hiện tại (từ 2026-12-02, issue [04] trở đi) — người dùng quyết định

- agy đã hết token: **Claude Code tự viết code** các issue còn lại theo `docs/plans/spec-13-implementation-plan.md` và thân issue trên GitHub (TDD, đúng file/AC của issue).
- Mỗi issue: nhánh `feat/<số-issue>-<mô-tả>` → lint + test + typecheck:api + build pass → PR vào `main` → Vercel Preview Ready (+ `npm run test:rls` pass nếu issue có migration) → **Claude tự merge** (`gh pr merge --merge`, không squash vì các nhánh xếp chồng) → issue tiếp theo.
- Vẫn DỪNG hỏi khi: cần key/cấu hình bên ngoài, 3 vòng sửa vẫn lỗi, cần thư viện/kiến trúc ngoài plan, spec mâu thuẫn.
- Phần "Vai trò"/"Gọi agy" bên dưới chỉ áp dụng lại khi người dùng bật lại agy.

## Vai trò

- Claude Code là **REVIEWER/QA**. KHÔNG tự viết hay sửa code tính năng.
- Mọi việc viết/sửa code (kể cả `AGENTS.md`, `docs/`, `src/`, `api/`, `supabase/`, test, config build) giao cho **agy** qua `scripts/agy.ps1`.
- Claude Code chỉ được tự sửa file quy trình: `CLAUDE.md`, `scripts/`, `reviews/`, `spec/phases.md`.
- agy không được ghi đè `CLAUDE.md`. Khi đề bài yêu cầu `CLAUDE.md` chỉ chứa `@AGENTS.md` (Prompt 0), giữ file này và thêm dòng `@AGENTS.md` ở cuối thay vì thay thế.

## Gọi agy

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -Prompt "<prompt ngắn>"
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -File reviews/prompts/<tên>.md
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -New                  # bỏ phiên cũ
```

- Prompt dài, hoặc có dấu `"` / xuống dòng: ghi vào `reviews/prompts/phase-N-*.md` rồi dùng `-File`. (Windows PowerShell 5.1 làm vỡ dấu `"` trong `-Prompt` khi gọi `powershell.exe`.)
- Lệnh agy có thể chạy lâu: luôn đặt **timeout 600000 ms**; việc lớn hơn thì chia nhỏ prompt.
- Script luôn chạy từ thư mục gốc, nối phiên qua `.agy-session`, ghi log vào `reviews/agy-log.md`, exit ≠ 0 khi status ≠ SUCCESS.
- Mỗi phase mới nên mở phiên mới (`-New`) như bộ prompt gốc khuyên.

## Quy trình mỗi phase

1. Đọc toàn bộ `spec/fresher-interview-prep/`, giữ đúng thứ tự prompt gốc (Prompt 0 → 7). Chia phase và viết tiêu chí nghiệm thu đo được vào `spec/phases.md`. **Lần đầu phải chờ người dùng duyệt.**
2. Gửi prompt của phase hiện tại cho agy — ưu tiên **nguyên văn prompt gốc**, chỉ bổ sung ngữ cảnh cần thiết (ví dụ: không ghi đè CLAUDE.md, không tự commit nếu quy trình bên dưới lo commit).
3. Khi agy xong: xem `git status` + `git diff`, chạy build + test + lint (khi đã có `package.json`), chạy thử app nếu được.
4. Đối chiếu tiêu chí → ghi `reviews/phase-N.md` gồm: **Đạt / Chưa đạt / Lỗi (kèm file:dòng) / Rủi ro bảo mật**.
   - **Tiêu chí Đạt bắt buộc cho mỗi issue (Phase 5+):**
     1. **Vercel Preview** của PR phải đạt trạng thái **Ready** (không Build Failed / Error).
     2. Với mọi issue có **migration** (`supabase/migrations/*`): bộ test tương ứng (vd `npm run test:rls`) chạy trên **Supabase thật** phải **PASS**.
5. Còn lỗi → viết prompt sửa cụ thể (file, vấn đề, kết quả mong đợi) gửi lại agy. **Tối đa 3 vòng/phase.**
6. Đạt → `git commit` với message rõ ràng (Conventional Commits), **không thêm dòng Co-Authored-By** hay trailer nào. Sang phase tiếp.
7. **DỪNG hỏi người dùng** khi:
   - spec mơ hồ hoặc mâu thuẫn;
   - 3 vòng sửa vẫn lỗi;
   - agy muốn đổi kiến trúc hoặc thêm thư viện lớn ngoài spec;
   - cần API key, tài khoản, hoặc thao tác bên ngoài (Supabase, Vercel, Google Stitch, `gh auth`, push GitHub lần đầu);
   - bộ prompt gốc yêu cầu người dùng duyệt/trả lời (Prompt 1 brainstorming, bảng đối chiếu 2b, plan 3, bảng issue 4, review PR 5c).

## Bảo mật

- Không bao giờ ghi API key/secret vào code hay commit. Dùng `.env` (đã gitignore) và `.env.example` chỉ chứa tên biến.
- Mỗi lần review: kiểm tra diff không có key, không gọi Gemini từ frontend, bảng Supabase có RLS, API có xác thực JWT.

## Git

- Repo cục bộ: user.name `VectorNguyen`, user.email `giathang2k3@gmail.com` (đã cấu hình trong repo).
- Không push hay tạo PR/issue khi người dùng chưa đồng ý cho bước đó.

@AGENTS.md

