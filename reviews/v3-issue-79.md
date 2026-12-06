# Review — Issue #79 (`[V3-06]` Frontend: ghi âm có giờ, đồng hồ, phím chức năng, gợi ý & lời giải ôn tập, F5 khôi phục)

## 1. Phạm vi thay đổi
- `src/lib/scene/recorderUtils.ts` & `tests/unit/timedRecorder.test.ts`: chọn MIME ghi âm tốt nhất (`pickSupportedAudioMime`), chuyển Blob sang base64 (`blobToBase64`), tự động thử lại 2 lần khi lỗi mạng (`uploadWithAutoRetry`), ánh xạ đủ 8 phím tắt theo chế độ (`resolveShortcutAction`), định dạng `mm:ss`.
- `src/hooks/useTimedRecorder.ts`: quản lý `MediaRecorder`, `AnalyserNode` (thanh mức âm lượng micro thời gian thực), tạm dừng/tiếp tục trong Ôn tập, và tự động fallback sang ô gõ chữ khi không có micro / từ chối quyền / thiếu MediaRecorder (`AC-V3-06`).
- `src/pages/InterviewRoomPage.tsx`:
  - Đếm ngược chuẩn bị 3–2–1 (bỏ qua khi F5 khôi phục câu đang chạy), đồng hồ đồng bộ server (`question_started_at` + `shared/timer.ts`), hết giờ ở Thi thật tự nộp/bỏ qua.
  - Giữ audio/text trong bộ nhớ tới khi server xác nhận; retry tự động 2 lần, vẫn lỗi → hiện nút **"Thử gửi lại"** không mất câu trả lời (`AC-V3-10`).
  - Chế độ Ôn tập: nút **Hiện gợi ý (`H`)**, **Tạm dừng (`P`)**, thẻ **Lời giải & các ý chính cần đạt** sau mỗi câu + nút **Câu tiếp (`Enter`)**. Chế độ Thi thật: ẩn hoàn toàn gợi ý/tạm dừng/lời giải và tự sang câu kế.
  - 🔊 **Nghe câu hỏi (`R`)** dùng `useSpeechSynthesis(language)` không tính lại giờ.
  - Thanh phím chức năng đủ 8 phím tắt mục 3.4 (`Enter`, `H`, `S`, `R`, `C`, `P`, `Esc` giữ 1s, `F`) có `aria-label` và focus rõ ràng.
- `tests/e2e/v3-timed-room.spec.ts` & cập nhật `tests/e2e/v3-room-scene.spec.ts`: Playwright E2E với micro giả (`--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`) và nhánh từ chối micro + F5 không cộng giờ + kiểm response mạng Thi thật.

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **AC-V3-03** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#1: đếm ngược 3–2–1 → bật ghi âm + `answer-timer` + `mic-meter`). |
| **AC-V3-04, 05** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#1 & #2: gửi `answer-audio` qua server thật, không chờ follow-up). |
| **AC-V3-06** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#2: từ chối `getUserMedia` → tự mở `text-fallback-input` cùng đồng hồ). |
| **AC-V3-07** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#1 phím `H` mở gợi ý + badge *"Đã dùng gợi ý"*; #2 Thi thật 0 nút gợi ý). |
| **AC-V3-08** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#1 hiện `practice-solution-card` + *"Câu tiếp"*; #2 Thi thật tự sang câu & 0 lộ trong network response). |
| **AC-V3-09** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#2 đợi 2.5s rồi F5 → `afterReload <= beforeReload`, không cộng giờ). |
| **AC-V3-10** | PASS | `tests/e2e/v3-timed-room.spec.ts` (#1 mô phỏng 3 lỗi 503 → tự retry 2 lần → hiện *"Thử gửi lại"* giữ nguyên audio → bấm gửi thành công). |
| **AC-V3-13** | PASS | `tests/unit/timedRecorder.test.ts` + `tests/e2e/v3-timed-room.spec.ts` (phím `H`, `P` chỉ chạy ở Ôn tập; đủ 8 nút có `aria-label`). |

## 3. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **34/34 files, 212/212 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
- `npx playwright test tests/e2e/v3-timed-room.spec.ts`: **2/2 PASS** (`31.8s`, 0 console error, 0 overflow tại `1440px` & `375px`).
