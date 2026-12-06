# Review — Issue #74 (`[V3-01]` Kịch bản & tài nguyên video người phỏng vấn)

## 1. Phạm vi thay đổi
- `public/scene/README.md`: lời thoại hoàn chỉnh VI + EN (`intro-vi`, `intro-en`, `outro-vi`, `outro-en`), thông số quay 720p 16:9, yêu cầu quyền hình ảnh, hướng dẫn tạo miễn phí và lệnh nén.
- `scripts/compress-scene-video.ps1`: script PowerShell dùng `ffmpeg` nén clip về MP4 H.264 720p ≤ 3 MB (`-movflags +faststart`), tự xuất `<clip>-poster.jpg`, xuất `office-tv.jpg` từ khung cuối clip chào và cập nhật `public/scene/manifest.json`.
- `public/scene/placeholder-interviewer.svg`, `public/scene/office-tv-placeholder.svg`, `public/scene/manifest.json`: bộ tài nguyên placeholder trung tính tông Swiss Editorial Slate (không dùng ảnh người thật).
- `src/lib/scene/sceneAssets.ts` & `tests/unit/sceneAssets.test.ts`: chọn clip/poster/phụ đề theo ngôn ngữ, tự fallback sang placeholder khi manifest thiếu hoặc lỗi mạng (TDD RED → GREEN).

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **AC-V3-15** *(cấu hình + placeholder)* | PASS | `tests/unit/sceneAssets.test.ts` (3/3 PASS), `public/scene/manifest.json`, `public/scene/placeholder-interviewer.svg`, `public/scene/office-tv-placeholder.svg`. |

## 3. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **29/29 files, 193/193 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
