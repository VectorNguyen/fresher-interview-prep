# Review — Issue #80 (`[V3-07]` Frontend: Bảng kết quả Làm được/Chưa được/Lời giải & Setup chọn thời gian trả lời)

## 1. Phạm vi thay đổi
- `src/lib/reportLogic.ts` & `tests/unit/reportView.test.ts`: thêm hàm thuần `formatDurationVN()` (định dạng thời gian làm buổi) và `hasGradingQuestions()` (phát hiện câu đang chấm để tự làm mới có giới hạn).
- `src/pages/SetupPage.tsx`: gỡ hoàn toàn công tắc Avatar 3D, bổ sung bộ chọn **Thời gian trả lời / câu** (`30 giây`, `45 giây`, `60 giây` mặc định `60`) truyền `answerSeconds` lên `POST /api/sessions`, hiển thị trong cột Tóm tắt và thêm ghi chú chuẩn bị micro + fullscreen.
- `src/pages/ReportPage.tsx`: hiển thị tổng `/100`, **Thời gian làm**, nhãn **"Trả lời bằng giọng"** (`answerSource === 'voice'`), khối 2 cột **✔ Làm được** / **✘ Chưa được**, khối **Bản chép lời**, tự poll tối đa `6 × 3s` khi còn câu `grading`, giữ nguyên **Đáp án chuẩn & Lời giải**, AI Disclaimer nguyên văn, banner `< 70%` và nút phục hồi `grading_failed`.
- `tests/e2e/v3-report-setup.spec.ts`: Playwright E2E kiểm chứng `/setup`, `/reports/:id` và `/history` cho buổi V3 trên `1440px` & `375px`.

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **AC-V3-01** *(Setup)* | PASS | `tests/e2e/v3-report-setup.spec.ts` (chọn `30/45/60 giây` mặc định 60s, không còn công tắc Avatar, có ghi chú micro + fullscreen), `reviews/v3-issue-80/setup-*.png`. |
| **AC-V3-12** | PASS | `tests/e2e/v3-report-setup.spec.ts` + `tests/unit/reportView.test.ts` (tổng `/100`, thời gian làm, ✔ Làm được, ✘ Chưa được, Bản chép lời, Lời giải, nhãn giọng nói/gợi ý, auto-poll có giới hạn), `reviews/v3-issue-80/report-*.png`. |

## 3. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **34/34 files, 214/214 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
- `npx playwright test tests/e2e/v3-report-setup.spec.ts`: **1/1 PASS** (`9.0s`, 0 console error, 0 overflow tại `1440px` & `375px`).
