# Spike Phase 2a — Avatar 3D & Giọng đọc trình duyệt (Phương án B)

- **Issue:** `#36` — Phase 2a: Spike avatar: Piper TTS web + HeadAudio + TalkingHead
- **Ngày thực hiện:** 2026-12-04
- **Nhánh throwaway tham khảo (KHÔNG merge):** `spike/v2-avatar` (commit `9abb336`)
- **Kết luận:** **ĐẠT (GO) — Giữ Phương án B** (`Piper TTS Web ONNX` + `HeadAudio` + `TalkingHead.js`) **[Agent tự quyết]**

---

## 1. Tóm tắt kết quả kiểm chứng

| Hạng mục kiểm chứng | Kết quả | Bằng chứng đo thực tế trên Chromium (Playwright + WebGL ANGLE D3D11) |
| --- | --- | --- |
| **(1) Piper TTS in-browser (ONNX Runtime Web) — Tiếng Việt (`vi_VN`)** | **ĐẠT** | `vi_VN-vais1000-medium` tổng hợp câu phỏng vấn tiếng Việt thành công 100% phía trình duyệt (**0 API key, 0 audio gửi server**): WAV `174,636 bytes` (`3.96s` @ `48 kHz`, `RMS = 0.0968`, `peak = 0.5685`). Lần 2 từ OPFS cache không tải lại model (`0 ms` download). |
| **(1) Piper TTS in-browser (ONNX Runtime Web) — Tiếng Anh (`en_US`)** | **ĐẠT** | `en_US-hfc_female-medium` tổng hợp câu phỏng vấn tiếng Anh thành công 100% phía trình duyệt: WAV `234,028 bytes` (`5.31s` @ `48 kHz`, `RMS = 0.0631`, `peak = 0.4452`). Đổi ngôn ngữ `vi → en` trong cùng tab hoạt động bình thường sau khi reset singleton. |
| **(2) TalkingHead.js + HeadAudio nhép môi thực theo audio Piper** | **ĐẠT** | `brunette.glb` hiển thị mượt ở **59–61 FPS**; `HeadAudio` AudioWorklet (`model-en-mixed.bin`, 14.3 KB) nhận luồng từ `head.audioSpeechGainNode`, bắn sự kiện `onstarted` / `onended` và cập nhật **112–126 lượt viseme** thuộc **9–12 khẩu hình Oculus phân biệt** (`viseme_aa`, `viseme_E`, `viseme_I`, `viseme_O`, `viseme_U`, `viseme_PP`, `viseme_FF`, `viseme_SS`, `viseme_TH`, `viseme_DD`, `viseme_RR`, `viseme_CH`, `viseme_kk`, `viseme_nn`, biên độ tối đa `0.75`). |
| **(3) 4 trạng thái Avatar & độ ổn định console** | **ĐẠT** | `idle`, `speaking`, `listening`, `thinking` chuyển trạng thái sạch; **0 console error**, **0 page error** ở lượt kiểm chứng chuẩn (lần 3). |

---

## 2. Số đo hiệu năng & dung lượng chi tiết

### 2.1 Dung lượng tải lần đầu (Lazy-load chỉ khi bật Avatar)

Khi công tắc Avatar **TẮT**, toàn bộ nhóm tài nguyên dưới đây **không được tải** (`0 bytes`). Khi **BẬT** lần đầu cho **1 ngôn ngữ** (ví dụ Tiếng Việt):

| Thành phần | Nguồn thử nghiệm | Dung lượng (bytes) | Quy đổi (MB) | Cơ chế cache cho buổi sau |
| --- | --- | ---: | ---: | --- |
| Avatar 3D GLB (`brunette.glb`) | `cdn.jsdelivr.net/gh/met4citizen/TalkingHead@main/avatars/brunette.glb` | 4,721,528 *(2,700,911 gzip/brotli)* | ~4.50 MB (~2.58 MB wire) | HTTP Cache / Cache Storage |
| TalkingHead + Three.js (chunk lười) | Vite bundle (dev unminified ~2.04 MB; prod gzip ước tính ~250–350 KB) | ~300 KB gzip *(ước tính prod)* | ~0.30 MB | HTTP Cache (immutable hash) |
| HeadAudio worklet + model (`headworklet.min.mjs` + `model-en-mixed.bin`) | `public/` static | 13,015 + 14,352 = 27,367 | ~0.03 MB | HTTP Cache |
| ONNX Runtime Web WASM (`ort-wasm-simd-threaded.wasm`) | `cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/` | 3,195,270 *(wire)* / 14,848,852 *(raw)* | ~3.05 MB wire | HTTP Cache / Cache Storage |
| Piper eSpeak-NG phonemizer (`piper_phonemize.wasm` + `.data`) | `cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/` | 174,668 + 6,970,748 = 7,145,416 | ~6.81 MB | HTTP Cache / cần thêm Cache Storage ở Phase 3 |
| Mô hình giọng `vi_VN-vais1000-medium.onnx` (+ `.onnx.json`) | HuggingFace `diffusionstudio/piper-voices` | 63,201,294 | ~60.27 MB | **OPFS** (lưu bền vững trong trình duyệt) |
| **Tổng tải lần đầu (1 ngôn ngữ `vi` hoặc `en`)** | | **~75.2 MB wire** | **~75 MB** | **Buổi sau: 0 MB mạng cho model ONNX** |
| *Tùy chọn nhẹ hơn (đối chiếu)*: `vi_VN-vivos-x_low.onnx` | HuggingFace `diffusionstudio/piper-voices` | 27,789,413 | ~26.50 MB | OPFS (nhẹ hơn ~34 MB nhưng chất giọng thô hơn) |

*(Nếu người dùng dùng cả 2 ngôn ngữ `vi` và `en`, model thứ 2 `en_US-hfc_female-medium.onnx` tải thêm ~60.27 MB chỉ khi vào buổi tiếng Anh lần đầu.)*

### 2.2 Thời gian phản hồi (Click-to-Speech) & FPS trên laptop thường

Môi trường đo: Windows 11, laptop thường (GPU ANGLE D3D11), Chromium headless Playwright, câu thử nghiệm dài ~15–18 từ (`Xin chào bạn! Hãy giải thích sự khác nhau giữa var, let và const trong JavaScript.` / bản EN tương đương).

| Kịch bản đo | Tải + nạp model (ms) | Thời gian tổng hợp `predict()` (ms) | Tổng từ lúc bấm đến lúc nói (ms) | Độ dài audio (s) | Số lượt viseme / số khẩu hình | FPS (Idle / Speaking) |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| **Init Avatar + HeadAudio** | 2,298 ms | — | — | — | — | **59 FPS** (idle) |
| **VI — Lần đầu (cold, chưa có OPFS)** | 22,588 ms | 2,646 ms | **25,287 ms** (~25.3s) | 3.96 s | 115 lượt / 11 viseme (`max 0.75`) | **61 FPS** (speaking) |
| **VI — Lần 2 (warm cache & session)** | 0 ms | 2,415 ms | **2,461 ms** (~2.5s) | 3.87 s | 112 lượt / 9 viseme (`max 0.75`) | **60 FPS** (speaking) |
| **EN — Lần đầu (cold, đổi giọng từ VI)** | 16,598 ms | 2,721 ms | **19,387 ms** (~19.4s) | 5.31 s | 126 lượt / 11 viseme (`max 0.75`) | **60 FPS** (speaking) |
| **EN — Lần 2 (warm cache & session)** | 0 ms | 2,774 ms | **2,857 ms** (~2.9s) | 4.81 s | 125 lượt / 12 viseme (`max 0.75`) | **60 FPS** (speaking) |

> **Ghi nhận thực tế về FPS khi tổng hợp:** Khi `session.predict()` chạy trên **main thread**, FPS khung hình 3D tạm giảm xuống ~17 FPS trong ~2.4s trước khi âm thanh bắt đầu phát, sau đó lập tức phục hồi về **60–61 FPS** suốt quá trình nói. Chuyển `TtsSession` sang **Web Worker** ở Phase 3/5 sẽ giữ giao diện và avatar mượt ~60 FPS ngay cả trong lúc tổng hợp.

### 2.3 Đánh giá chất lượng giọng & bằng chứng hình ảnh

- **Tiếng Việt (`vi_VN-vais1000-medium`):** Mô hình medium (60.3 MB, giọng nữ miền Bắc từ tập VAIS-1000) cho biên độ âm thanh chuẩn (`RMS = 0.0968–0.0996`, `peak = 0.55–0.57`, không clipping, không im lặng), hỗ trợ đầy đủ thanh điệu tiếng Việt qua eSpeak-NG (`vi`). Phù hợp rõ rệt hơn so với bản `x_low` (`vivos-x_low` nghe hơi máy). Từ chuyên ngành tiếng Anh xen kẽ (`JavaScript`, `const`) phát âm dễ nghe trong ngữ cảnh phỏng vấn kỹ thuật.
- **Tiếng Anh (`en_US-hfc_female-medium`):** Giọng nữ tự nhiên, khớp giới tính với avatar `brunette.glb`, năng lượng ổn định (`RMS = 0.063–0.065`, `peak = 0.41–0.45`), độ rõ cao.
- **Khớp môi (`HeadAudio`):** Dù mô hình `model-en-mixed.bin` được huấn luyện trên nguyên âm/phụ âm tiếng Anh, phương pháp MFCC + Mahalanobis phản ứng trực tiếp theo năng lượng và phổ âm thanh nên vẫn tạo khẩu hình mở/đóng, tròn môi (`viseme_O`, `viseme_U`), bặm môi (`viseme_PP`, `viseme_FF`), mở rộng (`viseme_aa`, `viseme_I`, `viseme_E`) đồng bộ theo thời gian thực cho cả câu tiếng Việt và tiếng Anh (có bù trễ 100ms bằng `DelayNode`).

**Ảnh chụp chứng minh trên Chromium:**

| Trạng thái Idle (miệng khép) | Đang nói Tiếng Việt (`viseme_I = 0.65`) | Đang nói Tiếng Anh |
| :---: | :---: | :---: |
| ![Avatar Idle](./assets/avatar-idle.png) | ![Avatar Speaking VI](./assets/avatar-speaking-vi.png) | ![Avatar Speaking EN](./assets/avatar-speaking-en.png) |

Toàn cảnh màn hình spike & log đo thực tế trong lúc phát Tiếng Việt:

![Full Spike Screenshot](./assets/spike-speaking-vi-full.png)

---

## 3. Thư viện, phiên bản & Giấy phép (Licenses)

| Thành phần | Gói / Nguồn | Phiên bản kiểm chứng | Giấy phép | Ghi chú tuân thủ |
| --- | --- | --- | --- | --- |
| 3D Avatar Engine | `@met4citizen/talkinghead` | `1.8.2` | **MIT** | Ghi nhận tác giả Mika Suominen trong README/LICENSE. |
| Real-time Audio Lip-sync | `@met4citizen/headaudio` (kèm `model-en-mixed.bin`) | `1.1.0` | **MIT** | Không có dependency ngoài; file `.bin` 14 KB thuộc repo MIT. |
| 3D WebGL Renderer | `three` | `^0.186` *(đi kèm TalkingHead)* | **MIT** | Lazy-load trong chunk riêng cùng TalkingHead. |
| Browser Piper TTS | `@mintplex-labs/piper-tts-web` | `1.0.5` | **MIT** | Fork từ `@diffusionstudio/vits-web`. |
| ONNX Inference Runtime | `onnxruntime-web` | `1.31.1` *(transitive)* | **MIT** | Khớp đường dẫn WASM CDN `@1.31.1`. |
| Phonemizer WASM | `@diffusionstudio/piper-wasm` (eSpeak-NG) | `1.0.0` | **GPL-3.0** *(eSpeak-NG WASM tải runtime từ CDN)* | Không bundle source vào repo; chỉ nạp runtime qua CDN hoặc lưu ý ghi rõ bản quyền trong README. |
| Giọng Tiếng Việt | `vi_VN-vais1000-medium` (`rhasspy/piper-voices` / `diffusionstudio/piper-voices`) | `v1.0.0` | **CC-BY-4.0** | Cho phép sử dụng tự do, chỉ cần ghi nguồn tác giả (VAIS-1000 / Rhasspy Piper). |
| Giọng Tiếng Anh | `en_US-hfc_female-medium` (`rhasspy/piper-voices` / `diffusionstudio/piper-voices`) | `v1.0.0` | **CC-BY-4.0** / MIT *(theo MODEL_CARD)* | Ghi nguồn Rhasspy Piper trong README. |
| Avatar GLB mẫu | `brunette.glb` (Ready Player Me trong `met4citizen/TalkingHead`) | `main` | **CC BY-NC 4.0** *(Phi thương mại)* | **Phù hợp** với dự án đồ án/cá nhân phi thương mại SPEC-13; cần ghi rõ attribution trong README. Nếu thương mại hóa sau này, thay bằng avatar Blender MPFB (`mpfb.glb`, CC0 — 36.8 MB) hoặc GLB thương mại. |

---

## 4. Rủi ro phát hiện trong Spike & Giải pháp bắt buộc cho Phase 3

Qua quá trình áp dụng `systematic-debugging` (3 lần chạy kiểm chứng), spike đã phát hiện **4 bẫy kỹ thuật thực tế** cần xử lý dứt điểm khi lập kế hoạch Phase 3:

1. **Lỗi 404 ONNX Runtime WASM (Mức độ: Cao — Đã giải quyết trong spike):**
   - *Nguyên nhân:* `@mintplex-labs/piper-tts-web@1.0.5` hardcode `ONNX_BASE = ".../onnxruntime-web/1.18.0/"`, nhưng npm cài `onnxruntime-web@1.31.1` cần `ort-wasm-simd-threaded.mjs` → 404.
   - *Giải pháp Phase 3:* Ghim phiên bản `onnxruntime-web` rõ ràng và truyền `wasmPaths.onnxWasm` trỏ đúng phiên bản đó (qua jsDelivr CDN hoặc self-host `public/`).
2. **Bug thiếu `await` trong `piper.download()` (Mức độ: Cao — Đã giải quyết trong spike):**
   - *Nguyên nhân:* Ở `@mintplex-labs/piper-tts-web@1.0.5` dòng 469, `download()` gọi `writeBlob(...)` **không có `await`**, khiến lần gọi `TtsSession.create()` ngay sau đó đọc file OPFS rỗng và báo `No graph was found in the protobuf`.
   - *Giải pháp Phase 3:* **Không dùng** `piper.download()`; luôn gọi `TtsSession.create({ voiceId, progress, wasmPaths })` (vì hàm nội bộ `getBlob()` có `await writeBlob()`).
3. **Bug singleton `TtsSession._instance` không đổi model khi chuyển ngôn ngữ VI ↔ EN (Mức độ: Cao — Đã giải quyết trong spike):**
   - *Nguyên nhân:* Constructor của `TtsSession` trả về `_instance` cũ mà không gọi lại `init()` để nạp model ONNX mới.
   - *Giải pháp Phase 3:* Tạo wrapper `AvatarTtsController` quản lý `activeVoiceId` và reset `TtsSession._instance = null` mỗi khi đổi giữa `vi` và `en`.
4. **Hiệu năng main thread & HTTP cache cho `piper_phonemize.data` (Mức độ: Trung bình):**
   - *Hiện tượng:* Chạy `session.predict()` trên main thread làm tụt FPS tạm thời (~17 FPS trong ~2.5s); ngoài ra `piper_phonemize.data` (6.97 MB) không được lưu vào OPFS (dựa vào HTTP cache trình duyệt).
   - *Giải pháp Phase 3:* Bọc `TtsSession` trong một **Web Worker** riêng để UI & Avatar luôn mượt ~60 FPS; hiển thị trạng thái tải lần đầu rõ ràng ("Đang tải giọng đọc ~65 MB — chỉ tải 1 lần đầu, các buổi sau dùng bộ nhớ đệm"); và giữ sẵn cơ chế fallback tự động về Web Speech API (🔊/🎤 của V1) nếu trình duyệt không hỗ trợ WebGL, OPFS hoặc lỗi mạng.

---

## 5. Quyết định chốt hướng đi `[Agent tự quyết]`

Cân nhắc 2 lựa chọn sau khi có số liệu thực tế:
- **Lựa chọn 1 — Giữ Phương án B (`Piper TTS Web + HeadAudio + TalkingHead.js`):** Cả 2 mục tiêu spike đều **ĐẠT** với 0 lỗi, 60 FPS, 0 API key, giọng tiếng Việt `vais1000-medium` và tiếng Anh `hfc_female-medium` tự nhiên, nhép môi đồng bộ thực tế theo audio (112–126 lượt viseme), và cả 3 bug thư viện đã được tìm ra gốc rễ và xử lý triệt để. Đánh đổi duy nhất là lần tải đầu ~75 MB (~20–25s trên mạng thường) và độ trễ ~2.5s/câu (hoàn toàn chấp nhận được khi có thanh tiến trình tải lần đầu + OPFS cache + Web Worker).
- **Lựa chọn 2 — Chuyển sang Phương án A (`Web Speech API + nhép môi ước lượng`):** Nhẹ hơn (~5 MB), nhưng giọng tiếng Việt phụ thuộc mạnh vào OS/trình duyệt (nhiều máy Windows/Linux không có giọng `vi-VN` chất lượng) và khẩu hình không khớp âm thanh thật.

**Quyết định:** Chọn **Lựa chọn 1 — Giữ Phương án B** đúng theo mục tiêu `[Chốt]` tại `docs/specs/spec-13-v2.md` §4.4, áp dụng đầy đủ 4 giải pháp kỹ thuật ở Mục 4 vào kế hoạch triển khai Phase 3.
