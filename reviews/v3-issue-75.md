# Review — Issue #75 (`[V3-02]` DB & Shared: thời gian trả lời, mốc mở câu, nguồn trả lời, bản chép lời, Làm được/Chưa được)

## 1. Phạm vi thay đổi
- `supabase/migrations/0006_v3_timed_interview_schema.sql` (chỉ THÊM/NỚI, bảo toàn 100% buổi V1/V2 và cột follow-up cũ):
  - `interview_sessions`: thêm `answer_seconds smallint CHECK (IS NULL OR IN (30, 45, 60))` và `flow_version text NOT NULL DEFAULT 'v2' CHECK (IN ('v2', 'v3'))`.
  - `session_questions`: thêm `question_started_at timestamptz`, `hint_used boolean NOT NULL DEFAULT false`, `covered_key_points smallint[]`, `missing_key_points smallint[]`.
  - `turns`: thêm `answer_source text NOT NULL DEFAULT 'text' CHECK (IN ('text', 'voice'))` (bản chép lời lưu chung cột `user_answer`).
  - `turn_gradings` (server-only): thêm `covered_key_points smallint[]`, `missing_key_points smallint[]`.
  - Mở rộng trigger `enforce_no_scores_while_active()` để chặn cả việc ghi `covered_key_points`/`missing_key_points` lên `session_questions` khi buổi `exam` đang `in_progress`.
- `shared/types.ts`, `shared/schemas.ts`, `shared/timer.ts`: bổ sung `AnswerSeconds`, `FlowVersion`, `AnswerSource`, `covered_key_points`/`missing_key_points` (optional tương thích ngược), `CreateSessionSchema.answerSeconds` (30/45/60, mặc định 60), và hai hàm thuần `remainingSeconds()`, `isLateSubmission()`.
- `tests/unit/timer.test.ts` (TDD RED → GREEN) và `tests/api/rls.test.ts` (`test_v3_timed_columns_and_exam_key_points_trigger_isolation` trên Supabase Cloud thật).

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **Nền AC-V3-03, 04, 09, 12** | PASS | Migration `0006` đã áp lên Supabase Cloud (`ndckfoivyjancapomjig`), `tests/unit/timer.test.ts` (3/3 PASS), `npm run test:rls` (**11/11 PASS**). |

## 3. Kết quả kiểm chứng
- `npm run test:rls`: **11/11 PASS** trên Supabase Cloud thật
- `npm run lint`: **PASS**
- `npm test`: **30/30 files, 196/196 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
