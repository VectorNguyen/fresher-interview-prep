# Review Phase 0 — Chuẩn bị repo (Prompt 0)

Ngày: 2026-12-02 · Vòng sửa: 1/3 · Kết luận: **ĐẠT** (push chờ bạn đồng ý)

Prompt gửi: `reviews/prompts/phase-0.md` (nguyên văn Prompt 0 + ngữ cảnh bổ sung: không ghi đè CLAUDE.md, không commit/push).
Vòng sửa 1: `reviews/prompts/phase-0-fix-1.md` — cập nhật 2 ô "(chờ review)" trong `docs/ai-log.md`.

## Cách kiểm tra

- Repo chưa có commit nên so hash toàn bộ file với bản chụp trước khi chạy agy.
- File thay đổi: `AGENTS.md` (mới), `docs/ai-log.md` (mới), `.env.example` (mới), `.gitignore` (bổ sung), `CLAUDE.md` (+3 dòng ở cuối), `reviews/agy-log.md` (log), `.agy-session` (đã ignore).
- `spec/`, `scripts/`, `.claude/` không đổi (hash giống hệt).
- Các file mới đều UTF-8 không BOM.

## Đối chiếu tiêu chí

| # | Tiêu chí | Kết quả |
| --- | --- | --- |
| 0.1 | AGENTS.md đủ 8 ý | Đạt — stack (dòng 7–10), cấm lộ key (15–16), no mock/localStorage trừ mock Gemini trong test (18–19), test kèm logic (21), không thêm tính năng (23), đọc docs + dừng hỏi khi mâu thuẫn (27–28), Conventional Commits + nhánh `feat/…` (39, 42), repo + quy tắc push/PR (32–34, 44–45), tác giả + không trailer (36–40) |
| 0.2 | CLAUDE.md giữ quy trình + có `@AGENTS.md` | Đạt — chỉ thêm dòng 47–48 |
| 0.3 | ai-log 6 cột + dòng bước 0 | Đạt (sau vòng sửa 1) |
| 0.4 | `.env.example` 4 biến rỗng | Đạt |
| 0.5 | `.gitignore` Node/Vite + `.agy-session` | Đạt — `git check-ignore`: `.env`, `.env.local`, `.agy-session` bị ignore; `.env.example` không bị ignore |
| 0.6 | Remote origin đúng URL | Đạt |
| 0.7 | Commit `chore: khởi tạo quy ước dự án` + push | Đạt — c8ab4cd, push `main` lên origin ngày 2026-12-02 sau khi bạn đồng ý |
| G1 | Không secret | Đạt — grep `AIza|sk-|eyJ|service_role|_KEY=<giá trị>` không có kết quả thật |
| G2 | Dòng ai-log | Đạt |
| G3 | Commit đúng quy ước | Đạt |

## Lỗi

Không có.

## Rủi ro bảo mật

- Không có. Ghi chú: `AGENTS.md` dòng 15 cho phép biến `VITE_` ở frontend; `VITE_SUPABASE_ANON_KEY` là public theo thiết kế của Supabase, an toàn chỉ khi mọi bảng bật RLS (sẽ kiểm ở Phase 3/5).

## Ghi chú quy trình

- `AGENTS.md` cho phép agent push thẳng `main` trước khi có issues; `CLAUDE.md` giữ quyền đó cho reviewer và chỉ push khi bạn đồng ý.
- Commit đầu tiên gồm luôn các file thiết lập quy trình (`CLAUDE.md`, `scripts/`, `spec/`, `reviews/`, `.claude/`).
