# Tài nguyên Video Phòng Phỏng Vấn (`public/scene/`)

Thư mục này chứa 4 clip ngắn cố định của người phỏng vấn và ảnh nền TV cho chế độ phòng phỏng vấn mô phỏng V3 (`docs/specs/2026-12-06-v3-interview-room-design.md`).

> **Trạng thái mặc định:** Khi chưa có clip thật, ứng dụng đọc `public/scene/manifest.json` (`false`) và tự động hiển thị ảnh minh họa trung tính (`placeholder-interviewer.svg`, `office-tv-placeholder.svg`) kèm phụ đề lời thoại để toàn bộ luồng phỏng vấn vẫn chạy trọn vẹn (`AC-V3-15`).

---

## 1. Danh sách 4 file cần cung cấp

| File đầu ra | Nội dung | Thời lượng khuyến nghị | Dung lượng tối đa |
| --- | --- | --- | --- |
| `public/scene/intro-vi.mp4` | Lời chào & hướng dẫn (Tiếng Việt) + động tác bấm điều khiển/nhìn về TV ở 2 giây cuối | 10–20 giây | ≤ 3 MB |
| `public/scene/intro-en.mp4` | Lời chào & hướng dẫn (English) + động tác bấm điều khiển/nhìn về TV ở 2 giây cuối | 10–20 giây | ≤ 3 MB |
| `public/scene/outro-vi.mp4` | Lời cảm ơn kết thúc buổi (Tiếng Việt) | 4–8 giây | ≤ 3 MB |
| `public/scene/outro-en.mp4` | Lời cảm ơn kết thúc buổi (English) | 4–8 giây | ≤ 3 MB |

Ngoài ra, script nén tự động xuất thêm:
- `intro-vi-poster.jpg`, `intro-en-poster.jpg`, `outro-vi-poster.jpg`, `outro-en-poster.jpg` (khung hình đầu của từng clip để hiện tức thì trước khi video phát).
- `office-tv.jpg` (khung hình cuối của `intro-vi.mp4` hoặc `intro-en.mp4` làm nền cho màn hình TV).
- Tự động cập nhật cờ `true` tương ứng trong `public/scene/manifest.json`.

---

## 2. Lời thoại hoàn chỉnh (VI & EN)

### `intro-vi.mp4` (≈ 14–18 giây)
> "Chào bạn, mình là kỹ sư phần mềm phụ trách buổi phỏng vấn kỹ thuật hôm nay. Buổi phỏng vấn gồm các câu hỏi ngắn theo kỹ năng bạn chọn. Mỗi câu bạn sẽ trả lời trực tiếp bằng giọng nói trong thời gian quy định. Cứ bình tĩnh, trình bày rõ ý và ví dụ thực tế nhé — mình chuyển sang màn hình câu hỏi và bắt đầu ngay thôi!"
>
> *(Động tác cuối: mỉm cười, bấm nhẹ điều khiển hoặc quay nhẹ ánh mắt về phía màn hình TV ở phông nền.)*

### `intro-en.mp4` (≈ 14–18 giây)
> "Hi there, I'm a software engineer hosting your technical interview today. We'll walk through a few focused questions based on your selected skills, with a timed window to answer each one by voice. Take a breath, structure your answer clearly with concrete examples — let's switch to the screen and get started!"
>
> *(Final gesture: smile, click a remote or glance toward the TV screen in the background.)*

### `outro-vi.mp4` (≈ 5–7 giây)
> "Cảm ơn bạn đã hoàn thành buổi phỏng vấn hôm nay. Hệ thống đang tổng hợp điểm số, nhận xét chi tiết và lời giải tham khảo ngay sau đây. Chúc bạn ôn tập thật tốt!"

### `outro-en.mp4` (≈ 5–7 giây)
> "Thank you for completing today's technical interview. Your detailed score breakdown, feedback, and reference solutions will be ready in just a moment. Best of luck!"

---

## 3. Yêu cầu quay & Cách tạo miễn phí

- **Thông số quay:** Ngang 16:9, tối thiểu 720p (`1280×720`), 30fps.
- **Ánh sáng & bối cảnh:** Ánh sáng chiếu từ phía trước mặt, phông nền văn phòng gọn gàng có TV hoặc màn hình lớn phía sau/bên cạnh để chuyển cảnh zoom vào TV được liền mạch.
- **Âm thanh & góc máy:** Người phỏng vấn nhìn thẳng camera, âm thanh rõ, ít tạp âm.
- **Quyền hình ảnh (bắt buộc):** Chỉ sử dụng hình ảnh của chính bạn hoặc người đã đồng ý rõ ràng cho phép sử dụng trong dự án.
- **Cách tạo miễn phí:**
  1. **Tự quay bằng điện thoại** đặt cố định trên giá đỡ (khuyến nghị — tự nhiên, nhanh, 0 chi phí).
  2. Hoặc tạo clip ngắn bằng các công cụ AI video miễn phí (gói free tier có phép dùng phi thương mại), sau đó nén lại bằng script bên dưới.

---

## 4. Lệnh nén & tích hợp tự động (`ffmpeg`)

Đặt các file quay gốc (`intro-vi.mp4`, `intro-en.mp4`, `outro-vi.mp4`, `outro-en.mp4` — hoặc `.mov`) vào một thư mục tạm (ví dụ `.\raw-scene\`) rồi chạy:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\compress-scene-video.ps1 -InputDir .\raw-scene
```

Script sẽ tự động:
1. Nén từng clip về chuẩn **MP4 H.264 720p, AAC 96kbps, `-movflags +faststart`**, kiểm soát kích thước **≤ 3 MB/clip**.
2. Xuất ảnh `poster` cho từng clip và ảnh nền `office-tv.jpg` từ khung cuối của clip chào.
3. Cập nhật `public/scene/manifest.json` để ứng dụng tự nhận video thật mà không cần sửa code.
