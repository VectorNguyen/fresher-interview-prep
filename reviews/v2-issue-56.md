# Verification Evidence — Issue #56 (`[V2-10]` Frontend Avatar 3D Lazy-load: TalkingHead + HeadAudio + Piper TTS Web Worker)

- **Branch:** `feat/56-v2-avatar-3d`
- **Skills applied:** `executing-plans`, `ponytail`, `test-driven-development`, `verification-before-completion`, `ui-ux-pro-max`, `design-system`, `ui-styling`
- **ACs & Review Focus covered:** `AC-V2-16`, `AC-V2-17`, `AC-V2-18`, `AC-V2-19` (Review Focus #5)

## 1. Thay đổi chính

- **Cài đặt gói npm & tài nguyên tĩnh:**
  - Cài `@met4citizen/talkinghead@1.8.2`, `@met4citizen/headaudio@1.1.0`, `@mintplex-labs/piper-tts-web@1.0.5`, `three@^0.186` (khớp `onnxruntime-web@1.31.1`).
  - Copy `headworklet.min.mjs` (13 KB) và `model-en-mixed.bin` (14 KB) vào `public/avatar/`.
- **Web Worker Piper TTS (`src/lib/avatar/piperWorker.ts`) & cấu hình (`src/lib/avatar/avatarConfig.ts`):**
  - Áp dụng đủ 3 bản vá kỹ thuật từ Spike Phase 2a (`docs/spikes/v2-avatar.md`):
    1. `wasmPaths.onnxWasm` trỏ đúng `onnxruntime-web@1.31.1/dist/`.
    2. Gọi `TtsSession.create({ voiceId, progress, wasmPaths })` trực tiếp (không gọi `piper.download()` bị thiếu `await` OPFS), đẩy tiến trình tải `0–100%` và cờ `cached` về UI.
    3. Reset `TtsSession._instance = null` mỗi khi đổi `vi_VN-vais1000-medium` ↔ `en_US-hfc_female-medium`.
- **Lazy-load 100% (`src/components/avatar/AvatarPanel.tsx`, `src/pages/InterviewPage.tsx`, `vite.config.ts`):**
  - Nạp `AvatarPanel` bằng `React.lazy(() => import('../components/avatar/AvatarPanel'))` chỉ khi `avatarEnabled === true`.
  - Kết nối `TalkingHead` + `HeadAudio` AudioWorklet + `DelayNode(0.1)` + 4 trạng thái `idle` / `speaking` / `listening` / `thinking`.
  - Kiểm tra WebGL (`detectWebGLSupport`) và tự động chuyển sang giọng đọc nhẹ (🔊/🎤) kèm `V2Alert` nếu trình duyệt không hỗ trợ WebGL hoặc lỗi tải mạng (`AC-V2-19`).
  - Dùng `head.audioCtx.suspend()` khi unmount/StrictMode để tránh lỗi `Cannot suspend/resume a closed AudioContext`.

## 2. Kết quả kiểm thử & Kích thước bundle

- **Vite Production Build (`npm run build`):** **PASS (5.29s)**
  - Chunk chính `dist/assets/index-*.js`: **`607.02 kB │ gzip: 173.99 kB`** (chỉ tăng **+0.81 KB gzip** so với `173.18 kB` ở `#55`, đạt xa ngưỡng ≤ +15 KB gzip).
  - Chunk lười tách riêng: `AvatarPanel-*.js` (`924.34 kB │ gzip: 239.91 kB`), `piperWorker-*.js` (`16.09 kB`).
- **Unit & API tests (`npm test`):** **28/28 file, 188/188 test PASS** (gồm `tests/unit/avatarLazyLoad.test.ts` 4/4 xác minh không có file nào ngoài `src/components/avatar/` và `src/lib/avatar/` static-import 4 thư viện 3D/TTS).
- **Static checks:** `npm run lint` → **PASS**, `npm run typecheck:api` → **PASS**.
- **Playwright Network Audit & E2E thật (`tests/e2e/v2-avatar-3d.spec.ts`):** **2/2 PASS (42.1s)**
  1. **Avatar TẮT (`?avatar=0`):** **0 request mạng** tới `three`/`talkinghead`/`headaudio`/`headworklet`/`model-en-mixed`/`.glb`/`.onnx`/`piperWorker`/`AvatarPanel`.
  2. **Bật Avatar giữa buổi:** Lazy-load `AvatarPanel` + `brunette.glb` + `HeadAudio`, trạng thái `idle` → bấm *"Nghe Avatar đọc câu hỏi"* → Piper Web Worker tổng hợp âm thanh + HeadAudio bắn viseme thật (`data-viseme-count > 0`), **0 tràn ngang** 1440px & 375px, **0 console error**.
  3. **WebGL lỗi (giả lập `getContext -> null`):** Tự động fallback mượt sang 🔊/🎤 kèm thông báo, `#answerInput` vẫn hoạt động bình thường, **0 page error**.
  - Ảnh chụp bằng chứng:
    - `reviews/v2-issue-56/avatar-on-1440.png`
    - `reviews/v2-issue-56/avatar-on-375.png`
