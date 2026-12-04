# Rà soát chuyên môn Ngân hàng 240 Câu hỏi V2 Song ngữ VI+EN (Issue `#49`)

- **Ngày soạn & rà chéo:** 2026-12-05
- **Quy mô:** **240 câu chuẩn V2 mới** (`12 kỹ năng × 2 mức Intern/Fresher × 10 câu`) + ánh xạ bảo toàn nguyên vẹn **120 câu V1** sang `question_skills` (tổng DB sau seed: `360` câu chuẩn, **0** câu V1 bị xóa).
- **Nguồn dữ liệu sạch:** `supabase/data/v2-questions/01-frontend.json` .. `04-engineering.json` → biên dịch tự động sang `supabase/seed_v2_skills.sql` (idempotent `ON CONFLICT DO UPDATE` / `DO NOTHING`).
- **Quyết định `[Agent tự quyết]`:** Theo chấp thuận tự chạy của người dùng, agent đã tự soạn đủ 240 câu, rà chéo độ đúng kỹ thuật từng `key_point` đối chiếu tài liệu chính thức bên dưới, xác nhận bằng bộ test tự động `tests/unit/seedV2.test.ts`, chạy thử giao dịch `ROLLBACK` rồi mới seed lên Supabase Cloud.

---

## 1. Bảng phủ 12 kỹ năng × 2 mức độ

| # | Skill Slug | Tên hiển thị | Gói dữ liệu | Intern | Fresher | Tổng V2 | Ánh xạ thêm câu V1 |
| :---: | --- | --- | --- | ---: | ---: | ---: | --- |
| 1 | `javascript-typescript` | JavaScript/TypeScript | `01-frontend.json` | 10 | 10 | 20 | `JavaScript/TypeScript cốt lõi` |
| 2 | `react` | React | `01-frontend.json` | 10 | 10 | 20 | `React (State, Lifecycle, Hooks)`, `State & Caching cơ bản` |
| 3 | `html-css` | HTML/CSS | `01-frontend.json` | 10 | 10 | 20 | `HTML/CSS & Responsive`, `Hiệu năng & Bảo mật web cơ bản` |
| 4 | `java` | Java | `02-languages.json` | 10 | 10 | 20 | — |
| 5 | `csharp-dotnet` | C#/.NET | `02-languages.json` | 10 | 10 | 20 | — |
| 6 | `python` | Python | `02-languages.json` | 10 | 10 | 20 | — |
| 7 | `cpp` | C++ | `03-systems-db.json` | 10 | 10 | 20 | — |
| 8 | `sql-db` | SQL & CSDL | `03-systems-db.json` | 10 | 10 | 20 | `Cơ sở dữ liệu (SQL, Indexing, Transaction)`, `Cơ sở dữ liệu & tích hợp API` |
| 9 | `nodejs-rest-api` | Node.js/REST API | `03-systems-db.json` | 10 | 10 | 20 | `HTTP/REST API & Auth`, `Kiến trúc & Bất đồng bộ`, `Xử lý lỗi & Bảo mật API`, `Luồng dữ liệu FE–BE`, `CSDL & tích hợp API` |
| 10 | `git` | Git | `04-engineering.json` | 10 | 10 | 20 | `Debug & Deploy thực tế` |
| 11 | `docker-cicd` | Docker & CI/CD | `04-engineering.json` | 10 | 10 | 20 | `Debug & Deploy thực tế` |
| 12 | `oop-dsa` | OOP & Cấu trúc dữ liệu | `04-engineering.json` | 10 | 10 | 20 | — |
| **Tổng** | **12 kỹ năng** | | **4 gói JSON** | **120** | **120** | **240** | **120 câu V1 giữ nguyên + ánh xạ** |

---

## 2. Nguồn tài liệu tham khảo & Các điểm kỹ thuật đã rà chéo chống hiểu nhầm phổ biến

1. **JavaScript / TypeScript / HTML / CSS / React**
   - *Nguồn:* MDN Web Docs, ECMAScript Language Specification (ECMA-262), TypeScript Handbook (4.9+/5.x), React 18/19 Official Documentation (`react.dev`), W3C CSS Specifications & web.dev Core Web Vitals.
   - *Rà chéo trọng điểm:* `let`/`const` vẫn được hoist vào block scope nhưng nằm trong TDZ (`ReferenceError`); `structuredClone()` không clone function/DOM node; `Promise.any` reject với `AggregateError`; WHATWG microtask queue drain hoàn toàn trước macrotask; React 18+ `createRoot` automatic batching + `useEffect` chạy sau paint + tránh race condition bằng `AbortController`/ignore flag; CSS Stacking Context (`opacity < 1`, `transform`, `isolation: isolate`) và ngoại lệ containing block của `position: fixed`.

2. **Java / C# (.NET) / Python**
   - *Nguồn:* Oracle Java 17/21 SE Docs & Spring Framework 6 Docs, Microsoft .NET 8 / C# 12 / ASP.NET Core / EF Core Docs, Official Python 3.12 Docs, FastAPI & Django Docs.
   - *Rà chéo trọng điểm:* Java `HashMap` treeification (Java 8+: ngưỡng 8 / capacity 64), `ConcurrentHashMap` dùng CAS + per-bin lock (không còn segment như Java 7), `finalize()` deprecated for removal (JEP 421), Spring `@Transactional` proxy self-invocation; C# value types không luôn nằm trên stack (field trong class / phần tử mảng nằm inline trên heap), `IEnumerable` vs `IQueryable`, Captive Dependency trong ASP.NET Core DI, EF Core `AsNoTracking()`/`AsSplitQuery()`; Python mutable default arg đánh giá lúc `def`, `dict` giữ thứ tự từ 3.7+, CPython GIL vs `asyncio.to_thread()`/`multiprocessing`, FastAPI `async def` vs `def` threadpool.

3. **C++ / SQL & CSDL / Node.js & REST API**
   - *Nguồn:* `cppreference.com` (C++17/20), PostgreSQL 16 Official Documentation, RFC 9110 (HTTP Semantics), Node.js 20+ Official Documentation.
   - *Rà chéo trọng điểm:* C++ `std::move` chỉ là cast sang rvalue reference (không di chuyển lúc runtime), Undefined Behavior (non-virtual base destructor, signed integer overflow, data race), `std::string_view` dangling/non-null-terminated, Rule of 3/5/0; PostgreSQL `UNIQUE` mặc định coi nhiều `NULL` là khác nhau (trừ PG 15+ `NULLS NOT DISTINCT`), PostgreSQL không có Dirty Read (`Read Uncommitted` xử lý như `Read Committed`), `Repeatable Read` chặn Phantom Read và ném `40001`, `EXPLAIN ANALYZE`, SARGable predicates & keyset pagination; RFC 9110 Safe vs Idempotent (`PUT`/`DELETE` idempotent, `PATCH` không đảm bảo), `401` vs `403`, `422 Unprocessable Content`, `Cache-Control` `no-cache` vs `no-store`, Node.js `process.nextTick` vs `Promise` microtasks và `stream.pipeline()`.

4. **Git / Docker & CI/CD / OOP & DSA**
   - *Nguồn:* Pro Git Book (`git-scm.com`), Docker Official Documentation, GitHub Actions Documentation, CLRS (*Introduction to Algorithms*) & SOLID/GoF.
   - *Rà chéo trọng điểm:* Git Golden Rule không rebase nhánh chia sẻ, `--force-with-lease`, xử lý lộ secret (thu hồi key trước rồi mới `git filter-repo`), `git bisect` `O(log N)`; Docker Container dùng chung host kernel qua Linux namespaces/cgroups, exec form vs shell form cho PID 1 `SIGTERM`, multi-stage build + `non-root USER`, `HEALTHCHECK` & `BuildKit --mount=type=secret`; DSA overflow-safe binary search `left + (right - left) / 2`, Binary Heap `O(n)` heapify & Min-Heap Top-K `O(n log k)`, DP Optimal Substructure + Overlapping Subproblems.

---

## 3. Tiêu chuẩn kiểm tra tự động (`tests/unit/seedV2.test.ts`)

- Đủ đúng 12 `skillSlug` chuẩn × 2 `level` (`intern`/`fresher`) × `≥ 10` câu/cặp (`240` câu, 0 trùng `slug`).
- 100% câu có đủ `promptVi`/`promptEn`, `hintVi`/`hintEn` (gợi ý ngắn, không lộ trọn `sampleAnswer`), `keyPointsVi`/`keyPointsEn` (3–4 ý chuẩn xác/câu), `sampleAnswerVi`/`sampleAnswerEn`.
- File `supabase/seed_v2_skills.sql` hoàn toàn idempotent (`ON CONFLICT DO UPDATE` / `DO NOTHING`), **0 lệnh** `DELETE FROM`, `TRUNCATE`, `DROP TABLE`.
