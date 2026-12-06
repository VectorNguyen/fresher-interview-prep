# Kịch bản demo SPEC-13 V3 — Phòng phỏng vấn mô phỏng (4–5 phút)

Demo trên <https://fresher-interview-prep.vercel.app> (hoặc `npm run dev` ở local). Chuẩn bị trước:

- Dùng **Chrome hoặc Edge có micro** để trình diễn ghi âm tự động sau `3–2–1` (hoặc chặn quyền micro ở tab khác để minh họa chế độ gõ chữ dự phòng).
- 1 tài khoản Email + Mật khẩu đã có sẵn tối thiểu **1 buổi Thi thật hoàn thành** để màn Lịch sử vẽ biểu đồ tiến bộ `0–100`.
- Mở DevTools → tab **Network** để kiểm chứng: **0 request** tới `.glb`/`.onnx`/`three`/`piper`, và không rò rỉ đáp án/điểm trong buổi **Thi thật**.

---

## 1. Auth Guard & Thiết lập V3 (≈ 45 giây) — `AC-V3-01`, `AC-V3-11`, `AC-V3-14`

1. Mở `/setup` ở tab ẩn danh → tự chuyển về `/auth`. Đăng nhập → vào `/setup`.
2. Giới thiệu màn thiết lập V3:
   - **5 vị trí** (`Frontend`, `Backend`, `Fullstack`, `Mobile`, `DevOps`), **12 kỹ năng chuẩn** + **kỹ năng tự gõ ngoài danh sách** (ví dụ `Flutter` → sinh câu AI có nhãn **"Câu do AI tạo"**).
   - **2 chế độ** (`Ôn tập` / `Thi thật`) và **2 ngôn ngữ** (`Tiếng Việt` / `English`).
   - **Giới hạn thời gian trả lời mỗi câu:** `30 giây` / `45 giây` / **`60 giây` (mặc định)**.
   - Nhắc nhẹ về **micro & toàn màn hình** ngay dưới nút bắt đầu; không còn công tắc Avatar 3D.

---

## 2. Chế độ Ôn tập: Vào phòng → TV 3-2-1 → Ghi âm / Phím tắt → Lời giải (≈ 1.5 phút) — `AC-V3-01`…`AC-V3-07`, `AC-V3-09`, `AC-V3-12`

1. Chọn **Frontend · Intern · 3 câu · Ôn tập · Tiếng Việt · 60 giây** → bấm **"Bắt đầu phỏng vấn"**.
2. Quan sát luồng cảnh V3:
   - Tự bật **Toàn màn hình** (có nút **"Thoát toàn màn hình"** rõ ràng).
   - Chạy cảnh **Vào phòng (intro)** kèm nút **"Bỏ qua giới thiệu"** → chuyển mượt vào **Phòng phỏng vấn có TV lớn** hiển thị câu hỏi.
3. Trình diễn tương tác câu hỏi:
   - Đếm chuẩn bị **`3–2–1`** → tự bật micro (hiện thanh sóng âm + nút **"Nộp câu trả lời"**).
   - Minh họa phím tắt: bấm **`H`** (xem Gợi ý không tốn lượt AI), **`P`** (Tạm dừng/Tiếp tục đồng hồ), **`R`** (nghe đọc câu hỏi bằng giọng trình duyệt 🔊), **`C`** (chuyển sang gõ chữ nếu muốn).
   - Bấm **`Enter`** (hoặc nói câu trả lời rồi nộp) → nhận **Lời giải mẫu & ý chính** ngay tại chỗ (`GET /solution`, 0 lần gọi Gemini) trước khi sang câu tiếp theo.
4. Bấm **F5** giữa câu → phòng giữ đúng thời gian còn lại theo đồng hồ server (`question_started_at`), không cộng thêm giờ.

---

## 3. Chế độ Thi thật: Nghiêm ngặt & Cô lập bảo mật (≈ 1 phút) — `AC-V3-04`, `AC-V3-08`, `AC-V3-10`

1. Tạo buổi **Thi thật (`exam`)** → chỉ ra sự khác biệt:
   - **Không** có nút Gợi ý, **không** có Tạm dừng, **không** hiện Lời giải hay điểm số giữa buổi.
   - Trả lời xong chuyển thẳng sang câu tiếp theo (0 follow-up ở V3).
   - Kiểm tra tab **Network**: response của `GET /api/sessions/:id` và `POST /api/sessions/:id/answer-audio` không hề lộ điểm, `key_points` hay `referenceAnswer`.
2. Khi nộp xong câu cuối → phát cảnh **Chào kết (outro)** rồi mở thẳng trang **Báo cáo**.

---

## 4. Báo cáo V3: Làm được / Chưa được / Bản chép lời & Lời giải (≈ 45 giây) — `AC-V3-10`, `AC-V3-13`

1. Trên `/reports/:id`:
   - Điểm tổng & 3 tiêu chí thang **`0–100`** kèm tổng thời lượng buổi và AI Disclaimer nguyên văn.
   - Từng câu hiển thị nhãn **"Trả lời bằng giọng"** (nếu nộp qua mic), 2 cột đối chiếu **✔ Làm được** / **✘ Chưa được**, khối **Bản chép lời** và **Lời giải chuẩn & các ý chính cần đạt**.
2. Kiểm tra tab **Network**: xác nhận **0 request** tới `.glb`, `.onnx`, `three`, `piper`, `talkinghead`.

---

## 5. Lịch sử & Biểu đồ Thi thật 0–100 (≈ 30 giây)

1. Mở `/history`:
   - Lọc theo **Chế độ / Vị trí / Mức độ**.
   - 4 thẻ KPI, Delta và biểu đồ SVG `0–100` chỉ tính trên các buổi **Thi thật**.

---

## 6. Bằng chứng kiểm thử tự động

```powershell
npm run test:rls   # 11/11 PASS trên Supabase Cloud thật
npm run test:e2e   # Playwright E2E toàn luồng V3 + hồi quy V1/V2
```
