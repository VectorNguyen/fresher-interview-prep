# Review Phase 2a + 2b — UI Google Stitch → dự án Vite

Ngày: 2026-12-02 · Vòng sửa: 0/3 · Kết luận: **ĐẠT** (chờ khách hàng quyết định bảng đối chiếu trước Phase 3)

- 2a: khách hàng tự gửi `reviews/prompts/phase-2a-stitch.md` cho agy (Stitch MCP, project "SPEC-13 Interview Prep"); export ở `stitch-export/`.
- 2b: `reviews/prompts/phase-2b.md` (nguyên văn Prompt 2b + ngữ cảnh), phiên agy mới.

## Đối chiếu tiêu chí

| # | Tiêu chí | Kết quả |
| --- | --- | --- |
| 2a.1 | Danh sách màn khớp spec mục 8 | Đạt có ghi chú: đủ 5 màn; không có thẻ Mobile/ô chọn chủ đề; có 3/5/7, quota, banner Làm tiếp, Bỏ qua câu/Hủy buổi/Kết thúc sớm, Chấm lại báo cáo, 4 trạng thái Lịch sử. Phần thừa (Xuất PDF, Speech-to-Text, nhãn "Chủ đề"…) ghi ở `docs/stitch-gap-report.md` |
| 2a.2 | Export nằm trong repo | Đạt — `stitch-export/` (react/, screens/, tailwind.config.js) |
| 2b.1 | Build 0 lỗi, dev chạy, mọi route render | Đạt — reviewer tự chạy `npm run build` (exit 0); dev 5173, mở `/auth`, `/setup`, `/sessions/demo-1`, `/reports/demo-1`, `/history` trong trình duyệt, 0 lỗi console |
| 2b.2 | 1 file page + 1 route/màn | Đạt — `src/pages/*Page.tsx` ×5, `src/App.tsx` |
| 2b.3 | Dữ liệu tạm 1 file + TODO | Đạt — `src/data/placeholder.ts`; grep dữ liệu mẫu (tên, mã phiên, câu hỏi) chỉ có trong file này |
| 2b.4 | Giữ nguyên giao diện | Đạt — so screenshot Stitch với trang chạy thật |
| 2b.5 | Bảng thừa/thiếu, chưa sửa | Đạt — `docs/stitch-gap-report.md` |
| 2b.6 | Không Gemini/key trong src | Đạt — grep `localStorage|gemini|supabase|AIza|sk-|SERVICE_ROLE|fetch(`: 0 kết quả (chỉ comment TODO Supabase) |
| G1 | Không secret | Đạt (cả `stitch-export/`) |
| G2 | Dòng ai-log | Đạt — dòng "Bước 2b" |
| G4 | lint/test/build | Một phần — chỉ có `build`; chưa có script lint/test. Chuyển sang Phase 3 (Plan phải thêm Vitest + ESLint) |

## Lỗi

Không có lỗi chặn. Các sai lệch với spec là đối tượng của bảng đối chiếu, chưa sửa theo đúng yêu cầu Prompt 2b.

## Rủi ro bảo mật / ghi chú

- Google Fonts + Material Symbols tải qua CDN trong `index.html` (không phải thư viện npm); chấp nhận, cần CSP cho phép `fonts.googleapis.com`/`fonts.gstatic.com` nếu sau này bật CSP.
- Màn Report/History có chữ "Speech-to-Text", "Xuất PDF" — ngoài phạm vi (spec 1.5), cần bỏ ở bước khách hàng quyết định.
- Banner Setup có nút "Hủy buổi cũ" cho buổi đã trả lời 2/5 câu — mâu thuẫn quy tắc "Hủy chỉ khi M = 0".
