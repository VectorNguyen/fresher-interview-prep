# Verification Report — Issue #48 (`[V2-02]` Test RLS & Bảo mật đáp án V2 trên Supabase thật)

- **Ngày kiểm chứng:** 2026-12-05
- **Nhánh:** `feat/48-v2-rls-security-tests`
- **Target DB:** Supabase Cloud thật (`ndckfoivyjancapomjig`) với 2 tài khoản User A / User B (ephemeral, tự dọn trong `afterAll`) + `anon` + `service_role`.

## Bảng đối chiếu AC-V2 & Review Focus

| Test Case / AC-V2 | Trạng thái | Bằng chứng thực tế (`npm run test:rls`) |
| --- | :---: | --- |
| V1 Baseline (5 tests: `question_key_points`, `turn_gradings`, cô lập User A/B, ẩn điểm `in_progress`, chặn client ghi trực tiếp) | **PASS** | 5/5 PASS không hồi quy. |
| `test_v2_hints_and_sample_answers_blocked_for_authenticated_and_anon` (`AC-V2-06`, `AC-V2-07`, `AC-V2-10`, RF #1) | **PASS** | Cả `authenticated` lẫn `anon` truy vấn `hint_vi/en`, `key_points_vi/en`, `sample_answer_vi/en` đều nhận mã lỗi Postgres `42501`. |
| `test_v2_skills_tables_read_only_for_authenticated_and_blocked_for_anon` (`AC-V2-04`) | **PASS** | `authenticated` đọc `skills`/`question_skills` OK, ghi bị `42501`; `anon` đọc bị `42501`. |
| `test_v2_ai_generated_questions_isolated_by_created_by` (`AC-V2-05`, RF #2) | **PASS** | Chủ sở hữu User A đọc được prompt câu AI (`is_active=false, created_by=userA`), User B nhận `0` bản ghi (`[]`), cả 2 bị `42501` trên `question_key_points`. |
| `test_v2_trigger_blocks_exam_scores_while_active_but_allows_practice_answered` (`AC-V2-07`, `AC-V2-10`, RF #1) | **PASS** | Trigger chặn ghi `final_score` khi `exam` `in_progress` và khi `practice` chưa `answered`; cho phép ghi khi `practice` + `status='answered'`; client đọc trực tiếp `session_questions` khi `in_progress` vẫn trả `[]`. |
| `test_v2_5_roles_and_session_metadata_isolation` (`AC-V2-01`, `AC-V2-12`) | **PASS** | Phiên `role='mobile'`, `mode='practice'`, `language='en'`, `selected_skills` đọc đúng cho chủ sở hữu và trả `[]` cho user khác. |

## Tổng kết lệnh kiểm chứng
- `npm run test:rls`: **10/10 PASS** (6.91s trên Supabase Cloud thật).
