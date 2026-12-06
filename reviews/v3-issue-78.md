# Review — Issue #78 (`[V3-05]` Frontend: khung cảnh phòng phỏng vấn toàn màn hình)

## 1. Phạm vi thay đổi
- `src/lib/scene/sceneMachine.ts` & `tests/unit/sceneMachine.test.ts`: state machine thuần điều phối `intro → transition_to_tv → question(1..N) → outro → results`, hỗ trợ `SKIP_INTRO`, `TOGGLE_PAUSE` (chỉ Ôn tập), `TOGGLE_SUBTITLES`, `RESUME_AT_QUESTION` (F5 không phát lại lời chào), và `shouldPreloadOutro()` ở câu cuối.
- `src/index.css`: thêm hiệu ứng CSS zoom `.scene-zoom-enter` tôn trọng `@media (prefers-reduced-motion: reduce)` (không thêm thư viện animation).
- `src/pages/SetupPage.tsx`: preload clip chào khi có video thật trong `manifest.json`, gọi `requestFullscreen()` trong user gesture khi bấm *"Bắt đầu phỏng vấn"* (chặn fullscreen vẫn chạy mượt ở cửa sổ), gửi `flowVersion: 'v3'`.
- `src/pages/InterviewRoomPage.tsx` & `src/App.tsx`: sân khấu toàn màn hình tông Swiss Editorial Slate (`intro` → `transition` → màn hình TV hiện số câu/kỹ năng/nhãn *"Câu do AI tạo"* → `outro` gọi song song `/finish` → điều hướng `/reports/:id`), tự fallback sang `InterviewPage` cũ nếu mở lại buổi `flowVersion = 'v2'`.
- `tests/e2e/v3-room-scene.spec.ts`: Playwright E2E thật đi trọn luồng `Setup → Fullscreen Intro → Thoát toàn màn hình → 375px & 1440px → Bỏ qua lời chào → Màn TV → Nộp/Bỏ qua → Outro → Báo cáo`.

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **AC-V3-01** | PASS | `tests/e2e/v3-room-scene.spec.ts` (vào Fullscreen thật từ nút Bắt đầu, thoát fullscreen giữ phiên chạy, preload clip chào ở Setup). |
| **AC-V3-02** | PASS | `tests/e2e/v3-room-scene.spec.ts` + `tests/unit/sceneMachine.test.ts` (hết/bỏ qua lời chào → chuyển cảnh CSS zoom vào TV → Câu 1). |
| **AC-V3-11** | PASS | `tests/e2e/v3-room-scene.spec.ts` (xong câu cuối → clip cảm ơn `scene-outro` → `/reports/:id`, preload outro ở câu cuối). |
| **AC-V3-15** | PASS | `reviews/v3-issue-78/{intro-1440,intro-375,tv-1440,tv-375,outro-1440}.png` (placeholder SVG + phụ đề chạy trọn luồng, 0 lỗi console, 0 overflow). |

## 3. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **33/33 files, 209/209 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
- `npx playwright test tests/e2e/v3-room-scene.spec.ts`: **1/1 PASS** (`14.8s`, 0 console error, 0 overflow tại `1440px` & `375px`).
