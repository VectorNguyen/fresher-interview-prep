# Review & Bằng chứng Issue #81 (`[V3-08]` Gỡ Avatar 3D & kiểm bundle)

- **Nhánh:** `feat/81-v3-remove-avatar-3d`
- **AC liên quan:** `AC-V3-14`

## 1. Bảng đối chiếu AC-V3

| AC | Yêu cầu | Trạng thái | Bằng chứng |
|---|---|---|---|
| `AC-V3-14` | Gỡ toàn bộ stack Avatar 3D (`TalkingHead`, `HeadAudio`, `Piper`, `three`, `onnxruntime-web`), giữ hook 🔊 trình duyệt, 0 request `.glb`/`.onnx`/3D, bundle chính không vượt V2 + 15 KB gzip | **PASS** | `tests/unit/noAvatarDeps.test.ts` (4/4 PASS), `npm run build` (`index-*.js` = `182.57 kB` gzip ≤ `188.35 kB` gzip), Playwright `tests/e2e/v3-room-scene.spec.ts` (0 request `.glb`/`.onnx`/`three`/`piper`/`AvatarPanel`, 0 console error), `src/hooks/useSpeechSynthesis.ts` giữ nguyên |

## 2. So sánh kích thước Bundle trước / sau

| Tài nguyên build (`dist/`) | Mốc V2 (`#42`) | Trước `#81` (`#80`) | Sau `#81` | Chênh lệch |
|---|---:|---:|---:|---:|
| `index-*.js` (gzip) | `173.35 kB` | `184.16 kB` | **`182.57 kB`** | `+9.22 kB` so với V2 (`≤ +15 kB` ✅) / `-1.59 kB` so với `#80` |
| `index-*.css` (gzip) | `7.12 kB` | `8.08 kB` | **`8.08 kB`** | `+0.96 kB` |
| `AvatarPanel-*.js` (gzip) | `240.00 kB` | `240.00 kB` | **Đã gỡ (0 kB)** | `-240.00 kB` |
| `piperWorker-*.js` (gzip) | `104.89 kB` | `104.89 kB` | **Đã gỡ (0 kB)** | `-104.89 kB` |
| `ort-wasm-*.wasm` (gzip) | `3,836.89 kB` | `3,836.89 kB` | **Đã gỡ (0 kB)** | `-3,836.89 kB` |
| `draco_decoder_gltf-*.wasm` (gzip) | `152.10 kB` | `152.10 kB` | **Đã gỡ (0 kB)** | `-152.10 kB` |
| `public/avatar/` (`headworklet.min.mjs`, `model-en-mixed.bin`) | Có | Có | **Đã gỡ (0 kB)** | Đã xóa sạch |

## 3. Kết quả kiểm chứng

- **TDD RED → GREEN:** `tests/unit/noAvatarDeps.test.ts` (RED `3 failed / 1 passed` trước khi gỡ → GREEN `4 passed` sau khi gỡ).
- `npm run lint`: PASS (0 warnings/errors).
- `npm test`: PASS (**34/34 files, 214/214 tests**).
- `npm run typecheck:api`: PASS (0 errors).
- `npm run build`: PASS (`index-DBBkRJpa.js 636.37 kB │ gzip: 182.57 kB`, 0 chunk 3D/WASM/ONNX).
- `npx playwright test tests/e2e/v3-room-scene.spec.ts`: **1/1 PASS** (15.4s, 0 forbidden requests `.glb`/`.onnx`/`three`/`piper`/`AvatarPanel`, 0 console errors).
