# Kịch bản demo SPEC-13 (3–5 phút)

Demo trên <https://fresher-interview-prep.vercel.app> (hoặc `npm run dev` ở local). Chuẩn bị trước:

- Dùng **Chrome hoặc Edge trên máy có micro** cho phần giọng nói. Firefox không hỗ trợ nhận dạng giọng nói, nên nút 🎤 sẽ tự ẩn.
- 1 tài khoản Email + Mật khẩu **còn đủ lượt trong ngày** (`Còn 3/3 buổi hôm nay`), đã có sẵn ít nhất 1 buổi hoàn thành để màn Lịch sử vẽ được biểu đồ (cần ≥ 2 buổi).
- Mở DevTools → tab **Network** để chứng minh bảo mật ở bước 6.
- Soạn sẵn 1 câu trả lời Backend Intern có ví dụ cụ thể để dán vào (giúp AI có đoạn để trích dẫn).

## 1. Auth Guard & đăng nhập (≈ 30 giây) — AC-01, AC-02

1. Ở tab ẩn danh, mở thẳng `/setup` → bị chuyển về `/auth`.
2. Đăng nhập bằng Email + Mật khẩu (có thể chỉ thêm nút **"Tiếp tục với Google"**) → vào `/setup`, header hiện email thật.

## 2. Thiết lập buổi (≈ 30 giây) — AC-04 … AC-07

1. Chỉ ra: 3 vị trí, 2 mức độ, số câu 3/5/7 (mặc định 5), dòng `Còn X/3 buổi hôm nay`, mốc reset `00:00 (giờ Việt Nam, UTC+7)` và disclaimer AI nguyên văn.
2. Chọn **Backend · Intern · 3 câu** → **Bắt đầu phỏng vấn**.

## 3. Phỏng vấn, follow-up, F5 & giọng nói (≈ 2 phút) — AC-09 … AC-13, AC-30 … AC-33

1. Gõ một câu dưới 10 ký tự → bấm Gửi → bị chặn ngay tại chỗ, không có request nào (AC-09).
2. Dán câu trả lời hợp lệ → AI hỏi follow-up hoặc chuyển sang câu tiếp. Chỉ báo `Follow-up k/2` thay đổi. **Không có điểm hay nhận xét nào** xuất hiện trong buổi (AC-10, AC-11).
3. Bấm **F5** → quay lại đúng câu, đúng lượt follow-up, đúng số câu đã trả lời (AC-13).
4. Chỉ ra 2 nút thoát: **Hủy buổi** (khi chưa trả lời câu nào) và **Kết thúc sớm** (khi đã trả lời ≥ 1 câu).
5. **Giọng nói (AC-30 … AC-33), dùng Chrome hoặc Edge có micro:** bấm 🔊 **"Đọc câu hỏi"** để nghe câu hỏi bằng giọng tiếng Việt (bấm lại để dừng). Bấm 🎤 **"Trả lời bằng giọng nói"** rồi nói: chữ hiện dần vào ô trả lời. Bấm **"Dừng ghi âm"**, sửa lại chữ nếu cần rồi mới gửi. Luật tối thiểu 10 ký tự vẫn áp dụng. Nếu chặn quyền micro, nút 🎤 ẩn đi và hiện thông báo tiếng Việt, vẫn gõ chữ được. Audio không gửi lên server.
6. Trả lời nốt các câu (hoặc bấm **Bỏ qua câu**) → hệ thống tự tổng hợp báo cáo.

## 4. Báo cáo (≈ 45 giây) — AC-20 … AC-24

1. Điểm tổng `x.x / 5.0`, `Hoàn thành M/N câu`, 3 thẻ tiêu chí có trọng số 50/25/25, disclaimer AI.
2. Mở 1 câu: mỗi tiêu chí có nhận xét kèm **trích dẫn nguyên văn** từ chính câu trả lời ở bước 3. Đối chiếu từng chữ với lượt hỏi-đáp gốc.
3. Nhắc ngưỡng cảnh báo: nếu dưới 70% tiêu chí có trích dẫn hợp lệ, báo cáo hiện banner và nút **"Chấm lại báo cáo"** (chỉ 1 lần).

## 5. Lịch sử & Tiến bộ (≈ 30 giây) — AC-25 … AC-28

1. Vào `/history`: 3 thẻ tổng quan, bảng các buổi có trạng thái, delta và điểm 3 tiêu chí.
2. Rê chuột hoặc Tab vào điểm trên **biểu đồ SVG thuần** → tooltip hiện ngày, số câu, `M/N`, điểm.
3. Đổi bộ lọc Vị trí / Mức độ → bảng và biểu đồ lọc theo. Buổi đã hủy không xuất hiện.

## 6. Checklist bảo mật (≈ 30 giây)

Trong tab Network của buổi vừa làm:

- [ ] Phản hồi `POST /api/sessions/:id/answer` chỉ có `turnId`, `outcome`, `followUpQuestion`, **không có** `scores`, `accuracy`, `key_points`.
- [ ] Không có request nào tới `generativelanguage.googleapis.com` từ trình duyệt (Gemini chỉ được gọi từ server), và không có request upload audio khi dùng 🎤.
- [ ] Tìm `GEMINI_API_KEY` / `service_role` trong Sources (bundle JS) → không có kết quả.
- [ ] Gọi `supabase.from('question_key_points').select()` bằng tài khoản thường sẽ bị từ chối quyền. Đã chứng minh tự động bằng `npm run test:rls`.

## Bằng chứng tự động (nếu được hỏi)

```powershell
npm run test:e2e
```

```powershell
npm run eval
```

E2E chạy đủ 4 kịch bản trên Chromium. Eval in bảng 15 mẫu và 3 tỷ lệ: schema, trích dẫn, chống prompt injection.
