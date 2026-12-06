# SPEC-13 V3 — Phòng phỏng vấn mô phỏng (Video người thật + Màn hình TV + Ghi âm có giờ)

> Ngày chốt: 2026-12-06. Nguồn: ý tưởng người dùng + phân tích của Claude (brainstorming).
> Thay thế phần **Avatar 3D** và **luồng hỏi–đáp có follow-up** của V2. Mọi điểm khác của `docs/specs/spec-13-v2.md` giữ nguyên hiệu lực.
> Ký hiệu: **[Chốt]** = người dùng quyết định; **[Đề xuất]** = Claude đề xuất, người dùng đã giao quyền "xem ổn thì chốt" — agent làm theo, không hỏi lại.

## 1. Vì sao đổi

- Bản V2 (TalkingHead 3D + Piper TTS + HeadAudio) **không giống người thật, tải lâu** (chunk 3D ~240 KB gzip + mô hình giọng 20–60 MB lần đầu).
- Người dùng muốn **cảm giác một buổi phỏng vấn thật**: bấm vào bài là toàn màn hình, có người phỏng vấn thật chào hỏi, câu hỏi hiện lên rồi trả lời bằng giọng trong thời gian giới hạn.
- Chỉ dùng **vài video cố định** (chào / cảm ơn) thay vì dựng video cho từng câu → miễn phí, tải nhanh, không cần nhép môi theo nội dung.

## 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
1. Bấm *Bắt đầu* ở Setup → vào **toàn màn hình** ngay, video người phỏng vấn (một "anh dev") chào và giới thiệu buổi phỏng vấn. [Chốt]
2. Hết lời chào → **chuyển cảnh sang màn hình TV** hiện câu hỏi. [Chốt]
3. Mỗi câu có **thời gian trả lời 30 giây – 1 phút**, **ghi âm** câu trả lời từ lúc câu hỏi hiện tới khi hết giờ, rồi tự sang câu tiếp. [Chốt]
4. **Gợi ý** được chuẩn bị sẵn cùng câu hỏi, chỉ hiện khi người dùng bấm *Hiện gợi ý*. [Chốt]
5. Hết câu cuối → chuyển cảnh về video người phỏng vấn **nói cảm ơn** → **bảng kết quả**: điểm /100, điểm nào **làm được**, điểm nào **chưa được**, và **lời giải**. [Chốt]
6. Có các **phím chức năng** trên màn phỏng vấn. [Chốt]

**Không làm**
- Không dựng video riêng cho từng câu hỏi, không nhép môi theo nội dung, không avatar 3D, không dịch vụ avatar trả phí.
- Không lưu file ghi âm lâu dài (chỉ lưu bản chép lời). [Đề xuất — quyền riêng tư + dung lượng]

**Thất bại nếu**
- Vào bài phải chờ tải lâu (> 3 giây trên mạng 4G thường) mới thấy người phỏng vấn.
- Mất câu trả lời khi mạng/AI lỗi giữa chừng.
- Tải lại trang (F5) để được thêm giờ ở chế độ Thi thật.
- Lộ gợi ý / điểm / lời giải trong buổi Thi thật.

## 3. Luồng chi tiết

```
Setup ──[Bắt đầu]──▶ (fullscreen) VIDEO CHÀO ──▶ chuyển cảnh ──▶ TV: Câu 1 ─▶ … ─▶ TV: Câu N ──▶ VIDEO CẢM ƠN ──▶ BẢNG KẾT QUẢ
                         [Bỏ qua lời chào]                         ↑ đếm ngược + ghi âm từng câu
```

### 3.1 Video người phỏng vấn
- **4 clip cố định** [Đề xuất]: `intro-vi.mp4`, `intro-en.mp4`, `outro-vi.mp4`, `outro-en.mp4` — clip chào dài 10–20 giây, clip cảm ơn 4–8 giây. Chọn theo ngôn ngữ buổi.
- Lời thoại do agent soạn (mục 7), **người dùng tự quay hoặc tự tạo clip** (quay bằng điện thoại một người đồng ý cho dùng hình ảnh, hoặc công cụ AI miễn phí). Khi chưa có clip thật: dùng ảnh tĩnh + phụ đề lời thoại làm placeholder để app vẫn chạy.
- Clip chào kết thúc bằng cảnh người phỏng vấn **bấm điều khiển/nhìn về phía TV** → app nối bằng hiệu ứng **zoom vào TV** (CSS transform/opacity, không thêm thư viện animation). [Đề xuất]
- Nút **"Bỏ qua lời chào"** cho người dùng lặp lại nhiều lần. [Đề xuất]
- Tối ưu tải: MP4 H.264 720p, ≤ 3 MB/clip, có `poster`; **tải trước clip chào ngay khi vào màn Setup** (`<link rel="preload">` hoặc `<video preload="auto">`), clip cảm ơn tải trước khi bắt đầu câu cuối. Đặt trong `public/scene/` (Vercel CDN). [Đề xuất]

### 3.2 Màn hình TV & câu hỏi
- Nền văn phòng (ảnh tĩnh lấy từ khung cuối clip chào cho liền mạch) + khung TV ở giữa hiển thị: số thứ tự câu, kỹ năng, nội dung câu hỏi (đúng ngôn ngữ buổi), nhãn "Câu do AI tạo" nếu có.
- **Đếm ngược chuẩn bị 3–2–1** rồi bắt đầu ghi âm + đồng hồ thời gian trả lời. [Đề xuất — tránh ghi âm khoảng lặng lúc đang đọc đề]
- **Thời gian trả lời** chọn ở Setup: **30 / 45 / 60 giây**, mặc định **60**. [Đề xuất — khớp "30s–1p"]
- Nút **🔊 Nghe câu hỏi** (giọng trình duyệt sẵn có, không tính giờ lại).

### 3.3 Ghi âm & chép lời
- Ghi âm bằng **MediaRecorder** (WebM/Opus hoặc MP4/AAC trên Safari), hiển thị thanh mức âm lượng micro.
- Hết giờ hoặc bấm **"Trả lời xong"** → gửi audio lên `api/` → **Gemini chép lời** (đúng ngôn ngữ buổi, chấp nhận trộn VI/EN) → lưu `turn` vào Supabase **trước khi chấm**. [Đề xuất — chính xác hơn Web Speech API, chạy được mọi trình duyệt có MediaRecorder, dùng key Gemini đã có, không thêm dịch vụ]
- **UI không chờ chấm điểm**: gửi xong là sang câu tiếp ngay; chấm điểm chạy ở request đó (không chặn UI) hoặc được chấm bù khi kết thúc buổi (tái dùng cơ chế `ungraded` / `grading_failed` của V1).
- Audio giữ trong bộ nhớ trình duyệt tới khi server xác nhận đã lưu bản chép lời; lỗi mạng → tự thử lại tối đa 2 lần, vẫn lỗi → báo và cho **"Thử gửi lại"**, không mất câu trả lời.
- Bản chép lời rỗng hoặc < 10 ký tự sau trim → câu tính là **bỏ qua** (0 điểm), không gọi chấm.
- **Không có micro / từ chối quyền micro** → tự chuyển sang ô **gõ câu trả lời** với cùng đồng hồ. [Đề xuất]
- **Không còn follow-up** trong cả hai chế độ (luồng có giờ, mỗi câu trả lời 1 lượt). [Đề xuất]

### 3.4 Phím chức năng (thanh dưới màn hình)
| Nút | Phím tắt | Chế độ |
|---|---|---|
| Trả lời xong (sang câu tiếp) | `Enter` | cả hai |
| Hiện gợi ý | `H` | **chỉ Ôn tập** (giữ luật V2: Thi thật không có gợi ý) |
| Bỏ qua câu | `S` | cả hai |
| Nghe câu hỏi | `R` | cả hai |
| Tắt/bật phụ đề video | `C` | cả hai |
| Tạm dừng | `P` | **chỉ Ôn tập** |
| Kết thúc buổi | `Esc` giữ 1 giây / nút | cả hai (hỏi xác nhận) |
| Thoát toàn màn hình | `F` | cả hai (buổi vẫn tiếp tục) |

### 3.5 Hai chế độ trong phòng mới
| | Ôn tập | Thi thật |
|---|---|---|
| Gợi ý | Có (bấm mới hiện; câu đã mở gợi ý bị đánh dấu) | Không |
| Tạm dừng | Có | Không |
| Sau mỗi câu | Hiện thẻ **Lời giải** (sample answer + key points, có sẵn trong DB — không chờ AI) và nút **Câu tiếp** | Tự sang câu tiếp, không hiện gì |
| Kết quả | Bảng kết quả cuối buổi | Bảng kết quả cuối buổi |

### 3.6 Bảng kết quả
- Tổng điểm **/100**, thời gian làm, số câu trả lời/bỏ qua.
- Mỗi câu: điểm /100, **✔ Làm được** (các key point đã nêu), **✘ Chưa được** (key point thiếu/sai), **bản chép lời** của người dùng, **Lời giải** (sample answer), nhãn "đã dùng gợi ý" / "Câu do AI tạo".
- "Làm được / Chưa được" lấy từ kết quả chấm: mở rộng đầu ra Gemini thêm `covered_key_points` và `missing_key_points` (theo chỉ số key point), vẫn giữ kiểm chứng trích dẫn nguyên văn của V1/V2. [Đề xuất]
- Giữ nguyên AI disclaimer, Lịch sử, biểu đồ Thi thật của V2.

### 3.7 Chống gian lận & khôi phục (Thi thật)
- Server ghi `question_started_at` khi câu được mở; thời gian còn lại = giới hạn − thời gian đã trôi. F5 → quay lại đúng câu với **thời gian còn lại**, không được cộng giờ; đã hết giờ mà chưa có câu trả lời → câu bị tính bỏ qua.
- Server từ chối câu trả lời nộp sau `question_started_at + giới hạn + 10 giây` (biên cho độ trễ mạng/upload). [Đề xuất]

## 4. Gỡ bỏ
- Toàn bộ Avatar 3D: `src/components/avatar/`, `src/lib/avatar/`, `public/avatar/`, các gói `@met4citizen/talkinghead`, `@met4citizen/headaudio`, `@mintplex-labs/piper-tts-web`, `three` (nếu chỉ dùng cho avatar), công tắc Avatar ở Setup.
- Luồng follow-up ở UI (API cũ giữ tương thích cho buổi V2 đang dở nếu cần, nhưng buổi mới không sinh follow-up).

## 5. Tiêu chí nghiệm thu (AC-V3)

| Mã | Given / When / Then |
|---|---|
| **AC-V3-01** | **Given** người dùng ở Setup đã chọn đủ cấu hình, **When** bấm *Bắt đầu*, **Then** app vào chế độ toàn màn hình và clip chào đúng ngôn ngữ bắt đầu phát trong ≤ 3 giây (clip đã được tải trước ở Setup); trình duyệt chặn fullscreen thì vẫn chạy ở chế độ cửa sổ. |
| **AC-V3-02** | **Given** clip chào đang phát, **When** clip kết thúc hoặc bấm *Bỏ qua lời chào*, **Then** có hiệu ứng chuyển cảnh vào TV và câu 1 hiện đúng ngôn ngữ buổi. |
| **AC-V3-03** | **Given** câu hỏi hiện trên TV, **When** hết đếm ngược 3–2–1, **Then** bắt đầu ghi âm, hiện đồng hồ đúng giới hạn đã chọn (30/45/60 s) và thanh mức micro. |
| **AC-V3-04** | **Given** đang ghi âm, **When** hết giờ hoặc bấm *Trả lời xong*, **Then** audio được gửi, bản chép lời được lưu vào Supabase trước khi chấm, và UI sang câu tiếp ngay mà không chờ chấm điểm. |
| **AC-V3-05** | **Given** bản chép lời rỗng hoặc < 10 ký tự, **When** server xử lý, **Then** câu được tính bỏ qua 0 điểm và không gọi chấm. |
| **AC-V3-06** | **Given** từ chối quyền micro hoặc trình duyệt không có MediaRecorder, **When** vào câu hỏi, **Then** hiện ô gõ câu trả lời với cùng đồng hồ, luồng vẫn đi tiếp bình thường. |
| **AC-V3-07** | **Given** buổi Ôn tập, **When** bấm *Hiện gợi ý*, **Then** gợi ý của đúng câu hiện ra và câu bị đánh dấu "đã dùng gợi ý"; **Given** buổi Thi thật, **Then** không có nút gợi ý và API gợi ý trả 403. |
| **AC-V3-08** | **Given** buổi Ôn tập, **When** một câu kết thúc, **Then** hiện thẻ Lời giải của câu đó và chỉ sang câu tiếp khi bấm *Câu tiếp*; buổi Thi thật tự sang câu tiếp và không lộ điểm/lời giải (kiểm cả response mạng). |
| **AC-V3-09** | **Given** buổi Thi thật đang ở câu k còn T giây, **When** tải lại trang, **Then** quay lại câu k với thời gian còn lại ≤ T (không cộng giờ); hết giờ mà chưa nộp thì câu tính bỏ qua. Server từ chối câu trả lời nộp quá hạn + 10 s. |
| **AC-V3-10** | **Given** gửi audio lỗi mạng, **When** thử lại tự động 2 lần vẫn lỗi, **Then** hiện *Thử gửi lại*, audio vẫn còn trong trình duyệt, không mất câu trả lời. |
| **AC-V3-11** | **Given** xong câu cuối, **When** chuyển cảnh, **Then** phát clip cảm ơn đúng ngôn ngữ rồi hiện Bảng kết quả. |
| **AC-V3-12** | **Given** Bảng kết quả, **When** hiển thị, **Then** có tổng điểm /100 và với mỗi câu: điểm /100, danh sách Làm được, Chưa được, bản chép lời, Lời giải, nhãn gợi ý/AI; câu chưa chấm kịp thì hiện trạng thái đang chấm rồi tự cập nhật (hoặc nút Tạo lại báo cáo khi `grading_failed`). |
| **AC-V3-13** | **Given** đang ở màn phỏng vấn, **When** dùng các phím tắt ở mục 3.4, **Then** mỗi phím làm đúng chức năng và chỉ hoạt động ở chế độ cho phép. |
| **AC-V3-14** | **Given** bản build production, **When** kiểm tra bundle & network, **Then** không còn tải `three`, TalkingHead, HeadAudio, Piper, `.glb`, `.onnx`; chunk chính không tăng quá +15 KB gzip so với V2. |
| **AC-V3-15** | **Given** chưa có clip thật trong `public/scene/`, **When** chạy app, **Then** placeholder (ảnh tĩnh + phụ đề lời thoại) hiển thị và luồng vẫn chạy trọn vẹn. |

**AC V2 bị thay thế:** `AC-V2-16…19` (avatar 3D) → `AC-V3-01, 02, 11, 14, 15`; AC follow-up (`AC-11`, `AC-12`, `AC-18`) → không áp dụng cho buổi mới; `AC-V2-08/09` (chế độ trong buổi) → `AC-V3-07, 08`.

## 6. Ràng buộc giữ nguyên
- Gemini chỉ gọi từ `api/`; không secret ở frontend; không mock/localStorage thay Supabase (ngoại lệ: mock Gemini trong test).
- RLS mọi bảng; migration chỉ THÊM/NỚI; `npm run test:rls` trên Supabase thật cho mọi migration.
- Giới hạn body Vercel Function 4,5 MB: 90 giây Opus ~0,5–1 MB — đủ; server từ chối audio > 3 MB.
- Design tokens Swiss Editorial Slate (`src/styles/tokens.css`); UI tiếng Việt.

## 7. Lời thoại video (agent hoàn thiện, người dùng quay)
- **intro-vi:** "Chào bạn, mình là [tên], kỹ sư phần mềm tại công ty. Cảm ơn bạn đã đến buổi phỏng vấn hôm nay. Buổi này gồm vài câu hỏi kỹ thuật, mỗi câu bạn có khoảng một phút để trả lời bằng lời. Cứ thoải mái nhé — mình bắt đầu thôi." (bấm điều khiển hướng về TV)
- **outro-vi:** "Cảm ơn bạn đã hoàn thành buổi phỏng vấn. Kết quả và nhận xét chi tiết sẽ có ngay sau đây. Chúc bạn may mắn!"
- **intro-en / outro-en:** bản tiếng Anh tương đương.
- Yêu cầu quay: 720p ngang 16:9, ánh sáng trước mặt, phông văn phòng có TV/màn hình phía sau hoặc bên cạnh, người nhìn camera, âm thanh rõ; người xuất hiện phải đồng ý cho dùng hình ảnh.

## 8. Để lại cho người lập plan / agent
- Schema cụ thể (`answer_seconds` trên phiên, `question_started_at`, `answer_source` voice/text, `transcript`, `covered/missing_key_points`).
- Định dạng gửi audio (multipart hay base64 JSON) và giới hạn kích thước.
- Cách Playwright giả lập micro (`--use-fake-device-for-media-stream`, `--use-file-for-fake-audio-capture`) và mock chép lời trong test.
