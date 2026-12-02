# Review Phase 1 — Chốt spec bằng brainstorming (Prompt 1)

Ngày: 2026-12-02 · Vòng sửa: 1/3 · Kết luận: **ĐẠT**

- Prompt: `reviews/prompts/phase-1.md` (nguyên văn Prompt 1 + ngữ cảnh headless + nguyên văn skill `brainstorming`).
- Hỏi-đáp: 10 lượt cùng phiên agy, Claude Code chuyển nguyên văn từng câu cho khách hàng (log đầy đủ trong `reviews/agy-log.md`).
- Vòng sửa 1: `reviews/prompts/phase-1-fix-1.md`.
- Đầu ra: `docs/specs/spec-13-interview-mvp.md` (≈ 425 dòng), 1 dòng mới trong `docs/ai-log.md`.
- Commit `db061e4`, đã push `main` lên origin ngày 2026-12-02 sau khi khách hàng đồng ý.

## Quyết định của khách hàng (đối chiếu tiêu chí 1.5)

| # | Câu hỏi | Trả lời | Ghi chú reviewer |
| --- | --- | --- | --- |
| 1 | Người dùng & nỗi đau | A — SV IT năm 3–4/mới ra trường, vòng kỹ thuật | Behavioral ngoài phạm vi → sửa Prompt 2a |
| 2 | Phạm vi MVP | A + giữ đăng nhập Google | Khớp Prompt 2a |
| 3 | Luật phiên | A + chọn 3/5/7 câu (mặc định 5) | Khớp ô chọn số câu ở Prompt 2a |
| 4 | Rubric | A + tách anchor từng điểm 0–5 (18 mốc) | Đạt yêu cầu "anchor cho từng khoảng điểm" |
| 5 | Trích dẫn | A + chuẩn hoá NFC/whitespace/lowercase/dấu câu như Prompt 3, ngưỡng ≥2/3 tiêu chí & <70% | Khớp Prompt 3 mục 5 |
| 6 | Ngân hàng câu hỏi | A — 3 vị trí × 2 mức, ≥ 60 câu, có `key_points` | Bỏ thẻ Mobile + ô chủ đề ở Prompt 2a |
| 7 | Tiến bộ | A + cột Trạng thái | Khớp bảng Lịch sử ở Prompt 2a |
| 8 | Vận hành | A — 3 buổi/ngày UTC+7, timeout 25s/45s, cảnh báo ở Setup + Báo cáo | Max duration Vercel → câu hỏi mở |
| K | Kiến trúc | 3 — 1 lần gọi Gemini/lượt trả cả điểm + `next_action` (đúng Prompt 3), `key_points` server-only | |
| R | Hiển thị điểm | A — ẩn trong buổi; điểm 1 sửa: `Chờ chấm` là trạng thái riêng, không chặn buổi mới | |

## Đối chiếu tiêu chí

| # | Tiêu chí | Kết quả |
| --- | --- | --- |
| 1.1 | Đủ 8 điểm cần chốt | Đạt — mục 1.2, 1.4–1.5, 4.1, 5.1–5.3, 4.2, 3.1 Luồng 4 / 8.5, 4.3 |
| 1.2 | Đủ 7 mục đầu ra (+ Approaches) | Đạt — mục 1, 3, 6, 4–5, 7, 8, 9; Approaches ở mục 2 |
| 1.3 | AC mã liên tục, Given/When/Then, kiểm chứng được | Đạt sau vòng sửa — AC-01…AC-29 liên tục (kiểm bằng script); AC-08 đã viết lại đo được |
| 1.4 | Mỗi màn có AC, mỗi AC thuộc luồng | Đạt — script: 0 AC không được màn nào tham chiếu; mọi AC có cột Luồng |
| 1.5 | Không có quyết định chưa được khách hàng trả lời | Đạt có ghi chú — 1 mặc định do reviewer đề xuất (bỏ qua cả N câu → huỷ buổi), đã ghi ở 9.2 "chờ khách hàng xác nhận" |
| 1.6 | Commit `docs: thêm spec SPEC-13` | Đạt |
| G1 | Không secret | Đạt |
| G2 | Dòng ai-log | Đạt |

## Lỗi đã phát hiện và sửa (vòng 1)

1. `spec-13-interview-mvp.md:164` (bản đầu) — quy tắc khi bỏ qua toàn bộ N câu tự mâu thuẫn ("chỉ cho phép hủy hoặc ghi nhận 0.0" và "vẫn kết thúc 0.0"). → Một quy tắc duy nhất: xác nhận rồi `cancelled`; thêm AC-29.
2. `spec-13-interview-mvp.md:329` (bản đầu) — spec khẳng định RLS "không trả điểm/nhận xét khi phiên `in_progress`" trong khi `raw_scores`/`raw_feedback` nằm trong bảng `Turn` client đọc được. RLS chỉ lọc dòng, không ẩn cột → người dùng truy vấn trực tiếp là thấy điểm giữa buổi. → Tách `TurnGrading` chỉ server đọc; `SessionQuestion`/`EvidenceQuote` chỉ đọc được khi buổi đã kết thúc; mở rộng AC-03.
3. AC-08 — "ưu tiên câu chưa gặp gần đây" không đo được. → "chưa từng gặp trong các buổi trước cùng Vị trí–Mức độ; chỉ bổ sung câu đã gặp khi thiếu".

## Rủi ro bảo mật (chuyển sang Phase 3 kiểm tra)

- `key_points` và `TurnGrading`: phải thu hồi `SELECT` cho `anon`/`authenticated` (không chỉ "không có policy") và kiểm bằng test truy vấn trực tiếp (AC-03).
- `SessionQuestion.final_*`: điều kiện đọc theo trạng thái phiên cần policy dùng subquery/join tới `InterviewSession.status`; Plan phải nêu cụ thể.
- Mọi ghi dữ liệu đi qua `api/` với service role → mỗi endpoint phải kiểm tra phiên thuộc `auth.uid()` từ JWT, không tin `user_id`/`session_id` từ client.

## Việc chuyển sang các phase sau

- Phase 2a: sửa danh sách màn hình Stitch theo mục 8 của spec — bỏ thẻ Mobile, bỏ ô chọn chủ đề (kể cả Behavioral), thêm nút "Kết thúc sớm"/"Hủy buổi"/"Bỏ qua câu", cột Trạng thái 4 giá trị, banner "Chấm lại báo cáo".
- Phase 3: đối chiếu max duration Vercel Function với timeout 25s/45s (spec 9.1 #1).
