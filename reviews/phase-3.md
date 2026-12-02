# Review Phase 3 — Plan kỹ thuật (Prompt 3, writing-plans)

Ngày: 2026-12-02 · Vòng sửa: 1/3 · Kết luận: **ĐẠT** — chờ khách hàng review plan

- Prompt: `reviews/prompts/phase-3.md` (nguyên văn Prompt 3 + ngữ cảnh: quyết định bảng đối chiếu, ràng buộc bảo mật, nguyên văn skill `writing-plans`).
- Vòng sửa 1: `reviews/prompts/phase-3-fix-1.md`.
- Đầu ra: `docs/plans/spec-13-implementation-plan.md` (~1070 dòng, 13 task, 4 giai đoạn A–D), 1 dòng ai-log.

## Đối chiếu tiêu chí

| # | Tiêu chí | Kết quả |
| --- | --- | --- |
| 3.1 | Đủ 11 mục Prompt 3 | Đạt — mục 1–11 + mục 12 bảng truy vết AC → task |
| 3.2 | Mọi AC có task | Đạt — script: 29/29 mã AC của spec xuất hiện trong phần Task (mục 10), không tính bảng truy vết |
| 3.3 | Nhóm task đầu ra bản deploy luồng mỏng | Đạt — Giai đoạn A (Task 1–6), Task 6 DoD: đăng nhập → chọn vị trí → trả lời → chấm → lưu Postgres → deploy Vercel |
| 3.4 | Không gọi Gemini từ frontend; API xác thực JWT | Đạt — Gemini chỉ trong `api/_lib/gemini.ts`; mọi endpoint (trừ `/api/health`) `auth.getUser(token)` + kiểm tra sở hữu, trả 404 với phiên người khác; không có `VITE_GEMINI` |
| 3.5 | RLS mọi bảng; `model_version`/`prompt_version` | Đạt — RLS 7/7 bảng; REVOKE ALL `question_key_points`/`turn_gradings`; policy theo `status` cho `session_questions`/`evidence_quotes`; CHECK chặn điểm ở `interview_sessions` khi chưa kết thúc; trigger chặn `final_*`; `turn_gradings.model_version/prompt_version NOT NULL` |
| 3.6 | JSON Schema + zod + retry 1 lần | Đạt — mục 4.2 |
| 3.7 | Chuẩn hoá trích dẫn + quy tắc ít trích dẫn | Đạt — mục 5.1 (NFC, `\s+`, lowercase, bỏ `\p{P}\p{S}` đầu/cuối, ánh xạ về nguyên văn), 5.2 (≥ 2/3 mức câu, < 70% mức buổi, regrade 1 lần) |
| 3.8 | Task đủ trường | Đạt — script: 13/13 task có Mục tiêu, AC, Input/Output, Phụ thuộc, Files, Cách kiểm tra & bằng chứng, DoD |
| 3.9 | Commit `docs: thêm plan triển khai SPEC-13` | Đạt |
| G1 | Không secret | Đạt |
| G2 | Dòng ai-log | Đạt |

## Lỗi đã phát hiện và sửa (vòng 1)

1. Mục 8.2/4.2/5.2 (bản đầu) — `answer.ts` cho phép 3 loại retry độc lập (429/503, zod, trích dẫn), mỗi lần 25s → xấu nhất ~100s, vượt `maxDuration: 60`; Vercel cắt request làm `turns.grading_status` kẹt `pending`, UI không nhận `turnId`. → Thêm `deadlineMs` (52s/110s), trần ≤ 2 lần gọi Gemini/request, thứ tự ưu tiên retry, hết ngân sách thì `unverified`/`504 AI_TIMEOUT` kèm `turnId`; thêm test ở Task 4/5/7.

## Rủi ro / việc cần theo dõi ở Phase 5

- Giới hạn Vercel Hobby (300s khi bật Fluid Compute) do agy nêu, plan đã ghi "cần kiểm tra trên tài khoản thực tế" — reviewer kiểm lại khi deploy Task 6.
- `vercel.json` có cả glob `api/**/*.ts` lẫn đường dẫn cụ thể cho `maxDuration` — kiểm tra thứ tự ưu tiên khi triển khai Task 1.
- Task 6 lớn (Auth + 3 màn + xoá placeholder + deploy) — khi tạo issue (Phase 4) cân nhắc tách nhỏ.
- Test RLS (`npm run test:rls`) cần Supabase Cloud thật → phụ thuộc khách hàng tạo project (mục 11).
