# Verification Report — Issue #47 (`[V2-01]` DB Migration V2 & RLS Hardening)

- **Ngày kiểm chứng:** 2026-12-05
- **Nhánh:** `feat/47-v2-db-migrations`
- **Target DB:** Supabase Cloud `ndckfoivyjancapomjig` (`aws-1-ap-southeast-1.pooler.supabase.com:5432`)

## Bảng đối chiếu AC-V2 & tiêu chí

| Hạng mục / AC-V2 | Trạng thái | Bằng chứng thực tế |
| --- | :---: | --- |
| Repair lịch sử `0001`–`0003` & push `0004`–`0005` không lỗi | **PASS** | `npx -y supabase@latest migration list` hiển thị đủ `0001`–`0005` đồng bộ `local = remote`. |
| Dry-run giao dịch `BEGIN … ROLLBACK` trước khi áp | **PASS** | `DRYRUN_ROLLBACK_OK: All statements executed cleanly in transaction and rolled back!` |
| Chỉ THÊM/NỚI, bảo toàn 100% dữ liệu V1 (`AC-V2-20`) | **PASS** | Truy vấn thật: `total_q = 120`, `with_prompt_vi = 120`, `curated_q = 120` (0 dòng bị xóa/sửa điểm). |
| Bảng mới `skills`, `question_skills` + 9/9 bảng bật RLS (`AC-V2-04`, `AC-V2-05`) | **PASS** | `pg_tables` xác nhận 9/9 bảng public đều có `rowsecurity = true`. |
| Nới CHECK 5 vị trí & thêm `mode`/`language` (`AC-V2-01`, `AC-V2-14`) | **PASS** | `chk_questions_role_v2`, `chk_sessions_role_v2` = `('frontend','backend','fullstack','mobile','devops')`; `chk_sessions_mode_v2` = `('practice','exam')`; `chk_sessions_language_v2` = `('vi','en')`. |
| Server-only `question_key_points` (`hint_vi/en`, `key_points_vi/en`, `sample_answer_vi/en`) + `REVOKE ALL` (`AC-V2-06`, `AC-V2-07`, `AC-V2-10`, `AC-V2-12`) | **PASS** | `0005_v2_rls_and_grants.sql` tái khẳng định `REVOKE ALL ON TABLE public.question_key_points, public.turn_gradings FROM anon, authenticated`. |
| Không hồi quy RLS trên Supabase thật (`npm run test:rls`) | **PASS** | `tests/api/rls.test.ts` — **5/5 PASS** (5.12s). |
| `.env.example` có `SUPABASE_DB_URL=` không giá trị, không lộ secret | **PASS** | `.env.example` chỉ thêm `SUPABASE_DB_URL=`; 0 secret trong diff/log. |
