# Backlog GitHub Issues V2 — SPEC-13 (Phase 4)

- **Issue nguồn:** `#39` — Phase 4: Tạo backlog GitHub Issues V2
- **Ngày tạo:** 2026-12-04
- **Milestone:** `V2` (#4)
- **Labels sử dụng:** `v2`, `feat`, `db`, `ui`, `security`, `ai`, `avatar`, `e2e`
- **GitHub Project:** Project 13 (`VectorNguyen`) — toàn bộ 12 issue đã được tạo thật và đặt trạng thái **`Todo`** `[Agent tự quyết]` theo chế độ tự chạy đã duyệt.
- **Tài liệu nguồn:** [`docs/plans/spec-13-v2-implementation-plan.md`](./spec-13-v2-implementation-plan.md) & [`docs/specs/spec-13-v2.md`](../specs/spec-13-v2.md)

---

## 1. Bảng tổng hợp 12 GitHub Issues V2 (`#47`–`#58`)

| Task | Issue | Tiêu đề | Labels | Blocked by | AC-V2 phủ |
| :---: | :---: | --- | --- | --- | --- |
| **T01** | [#47](https://github.com/VectorNguyen/fresher-interview-prep/issues/47) | `[V2-01]` DB Migration V2: skills, song ngữ VI/EN, mode/language & siết RLS/trigger | `v2`, `db`, `security` | `#39` | `AC-V2-01, 04, 05, 06, 07, 10, 12, 20` |
| **T02** | [#48](https://github.com/VectorNguyen/fresher-interview-prep/issues/48) | `[V2-02]` Test RLS & Bảo mật đáp án V2 trên Supabase thật | `v2`, `db`, `security` | `#47` | `AC-V2-05, 06, 07, 10, 12` (RF #1, #2) |
| **T03** | [#49](https://github.com/VectorNguyen/fresher-interview-prep/issues/49) | `[V2-03]` Ngân hàng ~240 câu hỏi chuẩn song ngữ VI+EN (12 kỹ năng × 2 mức × ≥10) & Seed | `v2`, `db`, `ai` | `#47` | `AC-V2-04, 06, 12, 14` |
| **T04** | [#50](https://github.com/VectorNguyen/fresher-interview-prep/issues/50) | `[V2-04]` Shared Domain Core V2 (5 roles, 12 skills, thang 100, trích dẫn song ngữ) & xóa quota V1 | `v2`, `feat` | `#47` | `AC-V2-01, 02, 04, 05, 15, 20` (RF #3, #4) |
| **T05** | [#51](https://github.com/VectorNguyen/fresher-interview-prep/issues/51) | `[V2-05]` Backend `POST /api/sessions` V2: phân bổ kỹ năng & batch AI sinh câu tự gõ | `v2`, `feat`, `ai` | `#49`, `#50` | `AC-V2-01..05, 14` (RF #2, #3) |
| **T06** | [#52](https://github.com/VectorNguyen/fresher-interview-prep/issues/52) | `[V2-06]` Backend Chế độ Ôn tập (`POST /hint` & đáp án sau nộp), Thi thật cô lập & Chấm song ngữ | `v2`, `feat`, `security`, `ai` | `#51` | `AC-V2-06..11, 14, 15` (RF #1) |
| **T07** | [#53](https://github.com/VectorNguyen/fresher-interview-prep/issues/53) | `[V2-07]` Backend `GET /api/sessions/:id/report` (thang 100 + đáp án chuẩn) & Lifecycle song ngữ | `v2`, `feat`, `security` | `#52` | `AC-V2-10, 12, 13, 14, 20` (RF #1) |
| **T08** | [#54](https://github.com/VectorNguyen/fresher-interview-prep/issues/54) | `[V2-08]` Frontend Auth & Setup V2 (Swiss Editorial Slate + kết nối API thật) | `v2`, `ui`, `feat` | `#51` | `AC-01, 02, AC-V2-01..03, 05, 16, 24` (RF #3) |
| **T09** | [#55](https://github.com/VectorNguyen/fresher-interview-prep/issues/55) | `[V2-09]` Frontend Phòng phỏng vấn V2: Ôn tập (Gợi ý + Đáp án) / Thi thật + Song ngữ + F5 Restore | `v2`, `ui`, `feat` | `#52`, `#54` | `AC-09, 13, 15..18, 29..33, AC-V2-05..11, 14, 16, 24` |
| **T10** | [#56](https://github.com/VectorNguyen/fresher-interview-prep/issues/56) | `[V2-10]` Frontend Avatar 3D Lazy-load (TalkingHead + HeadAudio + Piper TTS Web Worker) | `v2`, `avatar`, `ui`, `feat` | `#55` | `AC-V2-16..19` (RF #5) |
| **T11** | [#57](https://github.com/VectorNguyen/fresher-interview-prep/issues/57) | `[V2-11]` Frontend Báo cáo thang 100 (đáp án chuẩn) & Lịch sử lọc chế độ + Biểu đồ Thi thật | `v2`, `ui`, `feat` | `#53`, `#54` | `AC-V2-12, 13, 20..24` |
| **T12** | [#58](https://github.com/VectorNguyen/fresher-interview-prep/issues/58) | `[V2-12]` Kiểm thử E2E toàn luồng V2 (Playwright) & Đối chiếu 24 `AC-V2` | `v2`, `e2e`, `security` | `#56`, `#57` | Toàn bộ `AC-V2-01`…`AC-V2-24` |

---

## 2. Sơ đồ phụ thuộc (Thứ tự thực thi Phase 5 & Phase 6)

```mermaid
flowchart LR
    I39["#39 Phase 4"] --> I47["#47 V2-01 DB Migration"]
    I47 --> I48["#48 V2-02 RLS Tests"]
    I47 --> I49["#49 V2-03 240Q Bank"]
    I47 --> I50["#50 V2-04 Shared Core"]
    I49 --> I51["#51 V2-05 POST /sessions"]
    I50 --> I51
    I51 --> I52["#52 V2-06 Practice/Exam API"]
    I51 --> I54["#54 V2-08 Auth & Setup UI"]
    I52 --> I53["#53 V2-07 Report API"]
    I52 --> I55["#55 V2-09 Interview UI"]
    I54 --> I55
    I54 --> I57["#57 V2-11 Report & History UI"]
    I53 --> I57
    I55 --> I56["#56 V2-10 Avatar 3D Lazy"]
    I56 --> I58["#58 V2-12 Full V2 E2E"]
    I57 --> I58
```

---

## 3. Quy chuẩn chung gắn trên mọi Issue V2

1. **Nhánh:** `feat/<số-issue>-<mô-tả-ngắn>` → PR vào `main` (tuyệt đối không push thẳng `main`).
2. **Commit:** Conventional Commits, tác giả `VectorNguyen <giathang2k3@gmail.com>`, **không thêm `Co-Authored-By` hay trailer nào**.
3. **Cổng chất lượng bắt buộc trước khi merge mỗi PR:**
   - `npm run lint` PASS
   - `npm test` PASS (gồm `esmImports.test.ts` & `vercelConfig.test.ts`)
   - `npm run typecheck:api` PASS
   - `npm run build` PASS
   - `npm run test:rls` PASS trên Supabase thật *(với mọi issue có migration/RLS: `#47`, `#48`, `#58`)*
   - Playwright E2E + ảnh chụp 375px & 1440px *(với mọi issue có UI: `#54`–`#58`)*
   - **Vercel Preview = Ready**
4. **Thứ tự thực thi vòng lặp tự chạy (Phase 5 + Phase 6):** Bắt đầu từ issue `Todo` có số nhỏ nhất đã mở khóa (`#47` → `#48` → `#49` → `#50` → `#51` → `#52` → `#53` → `#54` → `#55` → `#56` → `#57` → `#58`), sau khi mọi issue V2 `Done` mới đóng `#40` và `#41` rồi sang `#42` (Phase 7).
