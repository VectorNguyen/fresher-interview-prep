Reviewer đã đọc `docs/plans/spec-13-implementation-plan.md`. Sửa đúng điểm sau, không đổi gì khác, không chạy git:

**Ngân sách thời gian của `POST /api/sessions/:id/answer` vượt `maxDuration: 60`.**
Mục 8.2 (dòng "Lượt trả lời") ghi tổng xấu nhất ~52–55s, nhưng Mục 4.2 bước 6, Mục 5.2 và Mục 8.3 cho phép trên CÙNG một request tới 3 loại retry độc lập: retry `429`/`503`/timeout (1 lần), retry sai schema zod (1 lần), retry trích dẫn ở lượt chốt câu (1 lần). Mỗi lần gọi có timeout 25s → xấu nhất 4 lần gọi ≈ 100s + backoff, vượt `maxDuration: 60`. Khi Vercel ngắt function, request bị cắt giữa chừng nên `turns.grading_status` có thể kẹt ở `pending` và UI không nhận `turnId` để bấm "Thử lại".

Yêu cầu sửa trong plan:
1. Thêm khái niệm **deadline tổng cho mỗi request** (ví dụ `deadlineMs` tính từ lúc nhận request, để chừa ≥ 8s trước `maxDuration` để ghi DB và trả lỗi). Mọi lần gọi Gemini dùng `timeout = min(25000, deadline còn lại)`; nếu thời gian còn lại không đủ cho một lần gọi có ý nghĩa thì không retry nữa mà đánh dấu `grading_status = 'failed'` và trả `504 AI_TIMEOUT` kèm `turnId`.
2. Ghi rõ thứ tự ưu tiên khi nhiều retry cùng cần: tổng số lần gọi Gemini tối đa cho 1 request `answer` (ví dụ ≤ 2), và retry trích dẫn chỉ chạy nếu còn đủ deadline; nếu không đủ thì lưu trích dẫn không khớp là `unverified` (đúng quy tắc mục 5.2) thay vì gọi thêm.
3. Áp dụng cùng nguyên tắc deadline cho `finish.ts` / `regrade.ts` (timeout 45s, `maxDuration: 120`), nhất quán với câu "dừng sớm nếu quỹ thời gian còn < 10s" đã có.
4. Cập nhật bảng Mục 8.2 (con số tổng xấu nhất phải khớp `maxDuration`), Mục 1.3 (luồng dữ liệu), chữ ký hàm liên quan ở Task 4 (`gemini.ts`/`gradingService.ts`) và thêm test ở Task 4/Task 5: Gemini mock luôn chậm/lỗi → request `answer` kết thúc trước deadline, trả `504` kèm `turnId`, `turns.grading_status = 'failed'`, số lần gọi Gemini không vượt giới hạn.

Khi xong, liệt kê ngắn các chỗ đã sửa (mục/dòng).
