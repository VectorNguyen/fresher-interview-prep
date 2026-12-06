# Kịch bản demo SPEC-13 V2 (4–5 phút)

Demo trên <https://fresher-interview-prep.vercel.app> (hoặc `npm run dev` ở local). Chuẩn bị trước:

- Dùng **Chrome hoặc Edge có WebGL & micro** cho phần Avatar 3D và nhập giọng nói 🎤.
- 1 tài khoản Email + Mật khẩu đã có sẵn tối thiểu **1 buổi Thi thật hoàn thành** (có thể là buổi V1 cũ điểm `3.8/5` để minh họa tự động quy đổi sang `76/100`) để màn Lịch sử vẽ biểu đồ tiến bộ (cần ≥ 2 buổi Thi thật).
- Mở DevTools → tab **Network** để kiểm chứng lazy-load Avatar (0 request khi tắt) và bảo mật API (không lộ đáp án trong Thi thật).

---

## 1. Auth Guard & Thiết lập V2 (≈ 45 giây) — `AC-V2-01`, `AC-V2-02`

1. Mở `/setup` ở tab ẩn danh → tự chuyển về `/auth` (Swiss Editorial Slate). Đăng nhập bằng Email/Mật khẩu → vào `/setup`.
2. Chỉ ra các nâng cấp V2 trên `/setup`:
   - **5 vị trí** (`Frontend`, `Backend`, `Fullstack`, `Mobile`, `DevOps`) tự gợi ý kỹ năng mà **không khóa**; chọn tự do `1..min(4, N)` kỹ năng trong **12 kỹ năng chuẩn**.
   - Minh họa luật an toàn: chọn `Fullstack` (4 kỹ năng) rồi chuyển sang `3 câu` → hiện cảnh báo bỏ bớt 1 kỹ năng & khóa nút bắt đầu.
   - Minh họa **kỹ năng tự gõ ngoài danh sách**: gõ `Flutter` → thêm thẻ kỹ năng (sẽ sinh câu bằng AI có nhãn **"Câu do AI tạo"**).
   - Chỉ ra **2 chế độ** (`Ôn tập` / `Thi thật`), **2 ngôn ngữ** (`Tiếng Việt` / `English`), công tắc **Avatar 3D**, **không còn giới hạn lượt ngày**, và **AI Disclaimer nguyên văn**.

---

## 2. Chế độ Ôn tập song ngữ EN + Gợi ý + Đáp án tức thì (≈ 1 phút) — `AC-V2-06`…`AC-V2-09`, `AC-V2-14`

1. Chọn **Frontend · Intern · 3 câu · Ôn tập · English · Tắt Avatar** → **Bắt đầu phỏng vấn**.
2. Kiểm tra tab Network: **0 request** tới `three`, `talkinghead`, `headaudio`, `.glb`, `piper`, `onnx` (`AC-V2-16`).
3. Chỉ ra giao diện nút vẫn bằng **tiếng Việt**, còn câu hỏi là **tiếng Anh**.
4. Bấm **"Xem gợi ý"** → hiện hộp gợi ý tiếng Anh + nhãn **"Đã dùng gợi ý"** (0 lần gọi Gemini, không trừ điểm). Bấm **F5** → hộp gợi ý giữ nguyên.
5. Nhập câu trả lời (có thể bằng tiếng Anh hoặc pha tiếng Việt) → bấm **Gửi câu trả lời** → chốt câu ngay (0 follow-up), hiện thẻ điểm `/100`, nhận xét + trích dẫn nguyên văn và khối **"Đáp án chuẩn & các ý chính cần đạt"** kèm nút **"Câu tiếp theo"**.

---

## 3. Chế độ Thi thật + Avatar 3D nhép môi + Cô lập bảo mật (≈ 1.5 phút) — `AC-V2-10`, `AC-V2-11`, `AC-V2-17`, `AC-V2-18`

1. Kết thúc sớm (hoặc tạo buổi mới): chọn **Backend · Intern · 3 câu · Thi thật · Tiếng Việt · Bật Avatar 3D** → **Bắt đầu phỏng vấn**.
2. Quan sát khung **Người phỏng vấn 3D**: tải lười mô hình GLB + Piper TTS `vi_VN` (có thanh tiến trình tải lần đầu, lưu cache OPFS), bấm **"Nghe Avatar đọc câu hỏi"** → Avatar chuyển sang trạng thái `Đang nói` và nhép môi theo audio thật (không gửi audio lên server).
3. Bấm 🎤 **"Trả lời bằng giọng nói"** → Avatar chuyển sang `Đang nghe`; nói câu trả lời → bấm **Gửi** → Avatar chuyển `Đang suy nghĩ` → AI hỏi câu follow-up (tối đa 2 lượt/câu).
4. Chỉ ra trong buổi **Thi thật**: không có nút Gợi ý, không hiện điểm hay đáp án. Kiểm tra Network `POST /api/sessions/:id/answer` xác nhận **không có** `scores`, `key_points`, `practiceFeedback` hay `referenceAnswer`.

---

## 4. Báo cáo thang 100 & Đáp án chuẩn (≈ 45 giây) — `AC-V2-12`, `AC-V2-13`, `AC-V2-20`

1. Hoàn thành buổi → vào `/reports/:id`:
   - Điểm tổng & 3 tiêu chí hiển thị thống nhất trên thang **`0–100`** (50/25/25), AI Disclaimer nguyên văn.
   - Từng câu có nhận xét + **trích dẫn nguyên văn**, nhãn **"Câu do AI tạo"** / **"Đã dùng gợi ý"** (nếu có), và khối **"Đáp án chuẩn & các ý chính cần đạt"** (hiển thị cho cả câu đã trả lời lẫn câu bỏ qua).
   - Nếu mở báo cáo buổi V1 cũ (`3.8/5`), điểm tự quy đổi thành **`76/100`** mà không sửa DB.

---

## 5. Lịch sử lọc chế độ & Biểu đồ Thi thật 0–100 (≈ 45 giây) — `AC-V2-21`…`AC-V2-23`

1. Vào `/history`:
   - 3 bộ lọc: **Chế độ** (`Tất cả / Thi thật / Ôn tập`), **Vị trí** (5 vị trí), **Mức độ**.
   - Bảng lịch sử hiện cả buổi **Ôn tập** và **Thi thật** kèm badge Chế độ & Ngôn ngữ.
   - Riêng **4 thẻ KPI, Delta và biểu đồ SVG trục `0–100`** chỉ tính trên các buổi **Thi thật** (buổi Ôn tập không làm nhiễu biểu đồ tiến bộ).
   - Chọn bộ lọc `Chế độ = Ôn tập` → ẩn khối biểu đồ Thi thật, hiện thông báo trung tính và giữ danh sách buổi Ôn tập.

---

## 6. Bằng chứng kiểm thử tự động

```powershell
npm run test:rls   # 10/10 PASS trên Supabase Cloud thật
npm run test:e2e   # 12/12 PASS (6 spec Playwright: Auth/Setup, Ôn tập, Thi thật, AI custom skill, Avatar 3D, Report/History)
```
