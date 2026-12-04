# Verification Report — Issue #49 (`[V2-03]` Ngân hàng 240 câu hỏi chuẩn song ngữ VI+EN & Seed)

- **Ngày kiểm chứng:** 2026-12-05
- **Nhánh:** `feat/49-v2-question-bank-240`
- **Target DB:** Supabase Cloud thật (`ndckfoivyjancapomjig`)

## Bảng đối chiếu AC-V2 & tiêu chí

| Hạng mục / AC-V2 | Trạng thái | Bằng chứng thực tế |
| --- | :---: | --- |
| Đủ 12 kỹ năng chuẩn trong `public.skills` (`AC-V2-04`) | **PASS** | Truy vấn thật Supabase: `total_skills = 12` (`is_active = true`). |
| Đủ 240 câu chuẩn song ngữ VI+EN (`12 × 2 × 10`), 0 trùng slug (`AC-V2-04`, `AC-V2-14`) | **PASS** | `tests/unit/seedV2.test.ts` 3/3 PASS; truy vấn Supabase: `bilingual_q = 240`, tất cả **24/24 cặp `(skill, level)`** đều có `bilingual_cnt = 10`. |
| Bảo toàn 100% 120 câu V1 & ánh xạ sang `question_skills` (`AC-V2-20`) | **PASS** | Truy vấn Supabase: `total_q = 360` (`legacy_v1_q = 120` nguyên vẹn, không xóa/sửa), `total_linked` cho các kỹ năng có câu V1 tăng từ 15–36 câu/cặp. |
| Gợi ý (`hint_vi/en`), `key_points_vi/en` (≥3 ý) & `sample_answer_vi/en` nằm trong `question_key_points` server-only (`AC-V2-06`, `AC-V2-12`) | **PASS** | `seedV2.test.ts` xác nhận 240/240 câu đủ trường và hint không lộ trọn đáp án; `npm run test:rls` 10/10 PASS xác nhận client bị chặn `42501`. |
| Seed idempotent, dry-run `ROLLBACK` trước khi áp & 0 lệnh xóa | **PASS** | `DRYRUN_ROLLBACK_OK`, chạy thật thành công (`DO`), 0 câu lệnh `DELETE FROM`/`TRUNCATE`/`DROP TABLE`. |
| Rà chéo chuyên môn từng `key_point` + ghi nguồn tham khảo | **PASS** | `docs/plans/v2-question-bank-review.md` ghi rõ nguồn chính thức (MDN, ECMAScript, React Docs, Oracle Java, .NET Docs, Python 3.12, cppreference, PostgreSQL 16, RFC 9110, Pro Git, Docker Docs, CLRS). |
