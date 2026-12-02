Reviewer đã đọc `docs/specs/spec-13-interview-mvp.md`. Sửa đúng 3 điểm sau, không thay đổi gì khác, không chạy git:

1. **Mâu thuẫn ở mục 4.1, dòng "Hoàn thành (`completed`)"** (khoảng dòng 164): câu hiện tại vừa nói "chỉ cho phép hủy buổi hoặc ghi nhận hoàn thành 0.0" vừa nói "vẫn kết thúc với 0.0/5.0". Thay bằng MỘT quy tắc duy nhất:
   - Nếu người dùng bấm "Bỏ qua câu" ở câu thứ `N` trong khi chưa trả lời câu chính nào (`M = 0`), UI hiện hộp thoại xác nhận "Bạn chưa trả lời câu nào — buổi sẽ bị hủy"; xác nhận thì buổi chuyển `cancelled` (không báo cáo, không hiện trong Lịch sử, không trừ quota), giống hệt nút "Hủy buổi".
   - Như vậy buổi `completed` luôn có `M ≥ 1`.
   - Bổ sung 1 AC mới (đánh số tiếp AC-29, Luồng 3, Given/When/Then) cho trường hợp này, và thêm AC-29 vào danh sách AC liên quan của màn Phỏng vấn (8.3) và US-04.
   - Ghi vào mục 9.2 Giả định: "Quy tắc bỏ qua toàn bộ N câu → hủy buổi là mặc định do reviewer đề xuất, chờ khách hàng xác nhận".

2. **RLS không ẩn được cột** (mục 7.2, dòng thực thể `Turn`): RLS chỉ lọc theo dòng, không thể "không trả điểm/nhận xét ra UI khi phiên đang `in_progress`" nếu `raw_scores`, `raw_feedback` nằm trong bảng client đọc được — người dùng có thể truy vấn trực tiếp để xem điểm giữa buổi. Sửa mô hình: tách kết quả chấm của từng lượt (`raw_scores`, `raw_feedback`, trích dẫn thô, `ai_next_action`) sang một thực thể **chỉ server đọc được** (ví dụ `TurnGrading`), còn `Turn` chỉ giữ `prompt_text`, `user_answer`, `ai_follow_up_question`, `grading_status`. Điểm và nhận xét chỉ được client đọc qua `SessionQuestion`/`EvidenceQuote` sau khi buổi đã `completed`/`ended_early` (ghi rõ điều kiện này ở cột RLS). Cập nhật sơ đồ mermaid 7.1 cho khớp. Bổ sung vào AC-03: client không đọc được điểm/nhận xét của buổi đang `in_progress`.

3. **AC-08 chưa đo được** ("ưu tiên các câu người dùng chưa gặp gần đây"): viết lại phần Then theo đúng quy tắc ở mục 4.2: các câu được chọn là câu người dùng **chưa từng gặp** trong các buổi trước của cùng Vị trí–Mức độ; chỉ khi số câu chưa gặp ít hơn `N` mới bổ sung câu đã gặp. Sửa câu tương ứng ở Luồng 2 bước 4 cho khớp.

Sau khi sửa, cập nhật cột "AI tạo ra gì" của dòng Bước 1 trong `docs/ai-log.md` nếu số AC thay đổi (28 → 29). Liệt kê ngắn các chỗ đã sửa.
