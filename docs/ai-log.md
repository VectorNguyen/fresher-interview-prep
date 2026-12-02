# Nhật ký cộng tác AI (AI Collaboration Log)

| Ngày | Bước/Issue | Prompt (tóm tắt) | AI tạo ra gì | Tôi đã sửa hoặc từ chối gì | Lý do |
| --- | --- | --- | --- | --- | --- |
| 2026-12-02 | Bước 0 – Chuẩn bị repo | Tạo `AGENTS.md`, bổ sung `@AGENTS.md` vào `CLAUDE.md`, tạo `docs/ai-log.md`, cập nhật `.gitignore` cho Node/Vite, tạo `.env.example`, và thêm remote Git `origin`. | Tạo `AGENTS.md`, `docs/ai-log.md`, `.env.example`; thêm `@AGENTS.md` cuối `CLAUDE.md`; bổ sung quy tắc Node/Vite vào `.gitignore`; cấu hình remote `origin` tới GitHub repo. | Không sửa nội dung; reviewer (Claude Code) kiểm tra đạt 7/7 tiêu chí Phase 0. Commit/push do reviewer làm thay vì agent. | Giữ CLAUDE.md chứa quy trình reviewer, chỉ thêm @AGENTS.md; tách quyền commit để mọi thay đổi đều qua review. |
