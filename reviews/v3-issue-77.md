# Review — Issue #77 (`[V3-04]` Chấm điểm Làm được/Chưa được, Lời giải ôn tập & mở rộng báo cáo)

## 1. Phạm vi thay đổi
- `api/_lib/gemini.ts` & `api/_lib/promptBuilder.ts`: bổ sung `covered_key_points` và `missing_key_points` (chỉ số 0-based của `key_points`) vào `GEMINI_GRADING_RESPONSE_SCHEMA` và hướng dẫn prompt chấm, vẫn giữ nguyên rubric 18 mốc & kiểm chứng trích dẫn nguyên văn.
- `api/_lib/sessionRepo.ts`, `api/_lib/gradingService.ts`, `tests/api/helpers/memoryRepo.ts`: lưu và đọc `covered_key_points`/`missing_key_points` qua `turn_gradings` và chốt lên `session_questions` khi hoàn tất buổi.
- `api/_lib/lifecycleService.ts`: mở rộng `GET /api/sessions/:id/report` trả thêm `coveredKeyPoints` (text), `missingKeyPoints` (text), `transcript`, `answerSource`, `gradingState` (`graded|grading|ungraded`), `answerSeconds`, `flowVersion`; bảo toàn 100% tương thích ngược với các báo cáo V1/V2 cũ (`null` key point indices).
- `api/_lib/timedAnswerService.ts` & `api/sessions/[id]/[action].ts`: thêm endpoint `GET /api/sessions/:id/solution` trả `sampleAnswer` + `keyPoints` với đủ 3 điều kiện bảo mật (đúng chủ sở hữu `404`, chế độ `practice` → `exam` trả `403`, câu đã nộp/bỏ qua → `pending/in_progress` trả `409`), 0 lần gọi Gemini.
- `tests/api/v3ReportAndSolution.test.ts`: 3 kịch bản TDD kiểm chứng đầy đủ Làm được/Chưa được, 3 hàng rào bảo mật `/solution` và tương thích báo cáo V2 cũ.

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **AC-V3-07, 08** *(API lời giải)* | PASS | `tests/api/v3ReportAndSolution.test.ts` (403 trên Thi thật, 404 sai chủ sở hữu, 409 khi chưa nộp, 200 với 0 lần gọi Gemini sau khi nộp ở Ôn tập). |
| **AC-V3-12** *(dữ liệu báo cáo)* | PASS | `tests/api/v3ReportAndSolution.test.ts` (`coveredKeyPoints`, `missingKeyPoints`, `transcript`, `answerSource`, `gradingState`, tương thích ngược V2). |

## 3. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **32/32 files, 205/205 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
