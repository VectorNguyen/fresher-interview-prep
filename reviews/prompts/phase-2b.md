Tôi vừa chép code React/Tailwind export từ Google Stitch vào `stitch-export/`. Đọc `AGENTS.md` và `docs/specs/spec-13-interview-mvp.md` (đặc biệt mục 8 "Danh sách màn hình UI").

1. Khởi tạo dự án Vite + React + TypeScript + Tailwind nếu chưa có. Đưa mỗi màn hình vào `src/pages/`, tách các phần lặp lại vào `src/components/`.
2. Thêm React Router với route cho từng màn hình trong spec.
3. Giữ nguyên giao diện. Gom dữ liệu hiển thị tạm vào một chỗ duy nhất, đánh dấu `// TODO: thay bằng dữ liệu thật` để thay ở bước triển khai.
4. Đối chiếu từng màn hình với spec: liệt kê phần thừa (ngoài spec) và phần thiếu. Chưa sửa, chỉ báo cáo dạng bảng.
5. Chạy `npm run build` và `npm run dev`, bảo đảm không lỗi.

Báo lại danh sách file và bảng đối chiếu, ghi một dòng vào `docs/ai-log.md`, rồi commit `chore: đưa UI từ Google Stitch vào dự án` và push lên `main`.

---

## Ngữ cảnh bổ sung (ưu tiên hơn phần trên khi mâu thuẫn)

- Route theo đúng spec mục 8: `/auth`, `/setup`, `/sessions/:id`, `/reports/:id`, `/history`. Mỗi màn hình đúng 1 file trong `src/pages/`.
- Dữ liệu tạm gom vào MỘT file duy nhất (ví dụ `src/data/placeholder.ts`); mọi chỗ dùng có comment `// TODO: thay bằng dữ liệu thật`. Không dùng `localStorage`. Chưa cài Supabase SDK hay gọi bất kỳ API/Gemini nào.
- Chưa thêm thư viện ngoài React Router và những gì Vite/Tailwind cần. Nếu code Stitch dùng thêm thư viện (icon, chart…), liệt kê trong báo cáo và hỏi trước khi cài.
- Giữ `stitch-export/` nguyên vẹn làm bản gốc để đối chiếu (không xoá, không sửa).
- KHÔNG sửa `CLAUDE.md`, `spec/`, `scripts/`, `reviews/`, `.claude/`. Giữ nguyên các dòng đã có trong `.gitignore`.
- KHÔNG chạy `git add`, `git commit`, `git push` — reviewer (Claude Code) sẽ review rồi commit/push.
- Bảng đối chiếu ghi theo từng màn: Thành phần trong spec | Có trong UI? | Phần thừa ngoài spec. Lưu bảng vào `docs/stitch-gap-report.md` và in lại trong câu trả lời.
- `stitch-export/react/*.tsx` là bản React đã export (dùng làm gốc), `stitch-export/screens/*/code.html` + `screenshot.png` để đối chiếu giao diện, `stitch-export/tailwind.config.js` chứa theme (màu, font) cần đưa vào cấu hình Tailwind của dự án.
- Code Stitch dùng font icon Material Symbols và web font qua Google Fonts CDN (thẻ `<link>`): được giữ dạng `<link>` trong `index.html`, không cài gói npm icon nào; ghi rõ điều này trong báo cáo.
- Màn Phỏng vấn/Setup/Báo cáo hiện vẽ nhiều trạng thái cùng lúc (banner, lỗi, loading). Giữ nguyên hiển thị như Stitch ở bước này; chỉ ghi vào bảng đối chiếu.
- Khi xong, dừng và liệt kê: file đã tạo/sửa, kết quả `npm run build`, kết quả `npm run dev` (port), bảng đối chiếu.
