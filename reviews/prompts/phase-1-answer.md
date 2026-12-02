A. Điểm 1 đổi lại: buổi lỗi chấm có trạng thái riêng "Chờ chấm" (`grading_failed`), KHÔNG tính là buổi đang mở nên không chặn việc tạo buổi mới, không tính vào điểm/biểu đồ/thẻ tổng quan cho tới khi chấm xong, và vẫn có nút "Tạo lại báo cáo" (ở màn Báo cáo và Lịch sử). Cột Trạng thái trong Lịch sử vì vậy có 4 giá trị: Hoàn thành / Kết thúc sớm / Đang làm dở / Chờ chấm. Các điểm 2–5 đồng ý.

Chốt MVP. Hãy viết spec vào `docs/specs/spec-13-interview-mvp.md` theo đủ các mục đầu ra trong Prompt 1 (kèm mục Approaches), ghi 1 dòng vào `docs/ai-log.md`, KHÔNG chạy git. Lưu ý khi viết:

- Ghi lại MỌI quyết định đã chốt trong cuộc hỏi-đáp (8 mục + kiến trúc + 5 điểm rà soát + thời điểm hiển thị điểm), không thêm tính năng ngoài những gì đã chốt.
- Rubric: viết đủ 18 mốc chấm (3 tiêu chí × điểm 0, 1, 2, 3, 4, 5), mỗi mốc phân biệt rõ với mốc liền kề.
- AC đánh mã liên tục AC-01, AC-02…, dạng Given/When/Then, mỗi AC kiểm chứng được bằng con số/hành vi cụ thể. Mỗi màn hình UI liệt kê AC liên quan; mỗi AC thuộc ít nhất 1 luồng.
- Danh sách màn hình: Đăng nhập/Đăng ký (email + mật khẩu và Google), Setup (thẻ vị trí Frontend/Backend/Fullstack, chọn Intern/Fresher, chọn số câu 3/5/7, lượt còn lại trong ngày, cảnh báo tham khảo — KHÔNG có ô chọn chủ đề), Phỏng vấn, Báo cáo, Lịch sử; mỗi màn có trạng thái loading/empty/error.
- Mục "Câu hỏi còn mở và giả định" phải có: thời gian chạy tối đa của Vercel Function theo gói đang dùng (25s/45s là timeout tự đặt).
