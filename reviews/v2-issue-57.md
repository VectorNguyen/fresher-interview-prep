# Review — Issue #57 (`[V2-11]` Frontend Báo cáo thang 100 & Lịch sử lọc chế độ + Biểu đồ Thi thật)

## 1. Phạm vi thay đổi
- `src/lib/formatters.ts`: thêm `MODE_LABELS` (`practice` → `Ôn tập`, `exam` → `Thi thật`) và `formatScore100` (chuẩn hóa thang 0–100, hỗ trợ hiển thị dữ liệu V1 `3.8` → `76/100`).
- `src/lib/reportLogic.ts`: thêm `questionScore100Text` cho từng câu trong báo cáo.
- `src/lib/historyLogic.ts`: bổ sung lọc `mode` (`all | practice | exam`), `PRACTICE_FILTER_ANALYTICS_NOTE`, KPI thang 100 chỉ tính buổi `exam` (`showExamAnalytics`, `totalScore100`, `accuracy100`, `structure100`, `examples100`, `delta100`, `formatDelta100`), và tooltip xu hướng `/100`.
- `src/components/HistoryTrendChart.tsx`: nâng cấp biểu đồ xu hướng sang Swiss Editorial Slate với trục Y `0–100` (`[0, 20, 40, 60, 80, 100]`).
- `src/pages/ReportPage.tsx`: gọi trực tiếp `GET /api/sessions/:id/report`, giao diện Swiss Editorial Slate, hiển thị AI Disclaimer nguyên văn, điểm tổng & 3 tiêu chí thang `/100`, badge `"Câu do AI tạo"` / `"Đã dùng gợi ý"`, khối `"Đáp án chuẩn & các ý chính cần đạt"` cho cả câu đã trả lời lẫn câu bỏ qua, banner chấm lại khi trích dẫn `< 70%`, và luồng phục hồi `grading_failed`.
- `src/pages/HistoryPage.tsx`: giao diện Swiss Editorial Slate, 3 bộ lọc (`Chế độ`, `Vị trí` 5 role, `Mức độ`), KPI & biểu đồ xu hướng chỉ tính buổi `Thi thật`, thông báo trung tính khi lọc riêng `Ôn tập`, bảng desktop + thẻ mobile responsive.
- Tests: cập nhật `tests/unit/historyView.test.ts` (12 tests), `tests/unit/reportView.test.ts` (13 tests), thêm `tests/e2e/v2-report-history.spec.ts`.

## 2. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **28/28 files, 190/190 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS** (`dist/assets/index-*.js` = `173.30 kB` gzip)
- `npx playwright test tests/e2e/v2-report-history.spec.ts`: **1/1 PASS** (real Supabase Cloud + real `/api/sessions/:id/report`, 0 console errors, 0 horizontal overflow tại 1440px và 375px).

## 3. Ảnh chụp bằng chứng
- `reviews/v2-issue-57/report-1440.png`
- `reviews/v2-issue-57/report-375.png`
- `reviews/v2-issue-57/history-1440.png`
- `reviews/v2-issue-57/history-375.png`
