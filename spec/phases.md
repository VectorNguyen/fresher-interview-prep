# Kế hoạch phase — SPEC-13 (agy viết code, Claude Code review/QA)

Nguồn: `spec/fresher-interview-prep/Bộ prompt SPEC-13 – Ứng dụng luyện phỏng vấn.md` (Prompt 0 → 7, giữ nguyên thứ tự).
Trạng thái: **ĐÃ DUYỆT** (2026-12-02). Áp dụng mặc định cho câu hỏi chưa trả lời: Q1 agy không commit, Claude commit sau review; Q2 mọi lần push/PR vẫn hỏi bạn trước; Q3/Q4 hỏi lại khi tới Phase 1.

Quy ước chung cho mọi phase:
- Mỗi phase mở phiên agy mới (`scripts/agy.ps1 -New`), gửi **nguyên văn** prompt gốc + phần "Ngữ cảnh bổ sung" ghi ở từng phase.
- Kết quả review ghi ở `reviews/phase-N.md`; tối đa 3 vòng sửa/phase.
- Mọi phase đều phải đạt **tiêu chí chung**:
  - G1. `git diff` không chứa key/secret (quét `AIza`, `sk-`, `eyJ`, `service_role`, `GEMINI_API_KEY=` có giá trị); `.env` không được track.
  - G2. Có thêm đúng 1 dòng mới trong `docs/ai-log.md` cho phase (từ Phase 0 trở đi).
  - G3. Commit theo Conventional Commits, tác giả VectorNguyen, không có trailer Co-Authored-By.
  - G4. Từ khi có `package.json`: `npm run lint`, `npm test`, `npm run build` đều exit 0.

---

## Phase 0 — Chuẩn bị repo (Prompt 0)

Đầu ra: `AGENTS.md`, `docs/ai-log.md`, `.gitignore`, `.env.example`, dòng `@AGENTS.md` trong `CLAUDE.md`, remote `origin`.

Ngữ cảnh bổ sung cho agy: không ghi đè `CLAUDE.md` (chỉ thêm dòng `@AGENTS.md` ở cuối); giữ nguyên các mục sẵn có trong `.gitignore` (`.agy-session`, …); không commit/push — Claude Code commit sau khi review.

Tiêu chí nghiệm thu:
- 0.1 `AGENTS.md` có đủ 8 ý: stack (React+Vite+TS+Tailwind, Supabase Auth/Postgres/RLS, Gemini chỉ trong `api/` Vercel Functions Node.js, deploy Vercel); cấm lộ key ở frontend; cấm mock/localStorage thay persistence (trừ mock Gemini trong test); mỗi thay đổi logic kèm test; không thêm tính năng ngoài spec; đọc `docs/specs/` + `docs/plans/` trước khi code, mâu thuẫn thì dừng hỏi; Conventional Commits + nhánh `feat/<số-issue>-<mô-tả>`; URL repo GitHub + quy tắc push thẳng `main` trước khi có issues / qua PR sau đó; tên-email commit, không trailer; không commit `.env`.
- 0.2 `CLAUDE.md` vẫn chứa quy trình reviewer và có dòng `@AGENTS.md`.
- 0.3 `docs/ai-log.md` là bảng đúng 6 cột (Ngày | Bước/Issue | Prompt (tóm tắt) | AI tạo ra gì | Tôi đã sửa hoặc từ chối gì | Lý do) và có dòng đầu cho bước 0.
- 0.4 `.env.example` có đúng 4 biến `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, tất cả rỗng.
- 0.5 `.gitignore` phủ Node/Vite (`node_modules`, `dist`, `.env`, `.env.*` trừ `.env.example`, `*.log`, `.vercel`) và vẫn còn `.agy-session`.
- 0.6 `git remote get-url origin` = `https://github.com/VectorNguyen/fresher-interview-prep.git`.
- 0.7 Commit `chore: khởi tạo quy ước dự án`; push `main` lên origin thành công **(chỉ sau khi bạn đồng ý push — xem câu hỏi Q2)**.

## Phase 1 — Chốt spec bằng brainstorming (Prompt 1)

Đầu ra: `docs/specs/spec-13-interview-mvp.md`.

Cách chạy: Prompt 1 bắt agent hỏi **từng câu một** và chờ bạn trả lời. agy chạy headless nên Claude Code sẽ làm trung gian: mỗi lượt agy hỏi 1 câu (cùng phiên) → tôi chuyển nguyên văn câu hỏi + phương án cho bạn → bạn trả lời → tôi gửi lại agy. Chỉ khi bạn nói "chốt MVP" mới cho agy viết spec.

Tiêu chí nghiệm thu:
- 1.1 Đủ 8 điểm cần chốt trong Prompt 1 (nhóm người dùng + 1 câu nỗi đau; ≤ 5 chức năng, 3–5 luồng, Out of scope; luật phiên đủ 5 ý; rubric 3 tiêu chí có thang + anchor cho **mọi** khoảng điểm + cách chấm + công thức tổng; quy tắc dẫn chứng; ngân hàng câu hỏi có số seed tối thiểu; chỉ số tiến bộ; vận hành gồm giới hạn buổi/ngày, xử lý LLM lỗi/chậm, dòng cảnh báo).
- 1.2 Spec có đủ 7 mục đầu ra (bối cảnh/In-Out scope; luồng + user stories; AC; rubric+luật phiên+dẫn chứng; mô hình dữ liệu khái niệm; danh sách màn hình kèm loading/empty/error + AC liên quan; câu hỏi mở/giả định).
- 1.3 Mọi AC có mã `AC-xx` liên tục, viết Given/When/Then, mỗi AC kiểm chứng được (không dùng từ mơ hồ như "nhanh", "đẹp" mà không có ngưỡng).
- 1.4 Mỗi màn hình UI tham chiếu ít nhất 1 AC; mỗi AC thuộc ít nhất 1 luồng.
- 1.5 Không có quyết định nào trong spec mà bạn chưa trả lời (đối chiếu với log hỏi-đáp trong `reviews/phase-1.md`).
- 1.6 Commit `docs: thêm spec SPEC-13`.

## Phase 2a — Thiết kế UI trên Google Stitch (Prompt 2a) — VIỆC CỦA BẠN

- Tôi sửa danh sách màn hình trong Prompt 2a cho khớp mục "Danh sách màn hình UI" của spec (nếu khác) và đưa bạn bản cuối.
- Bạn dán vào Google Stitch, export code React/Tailwind, chép vào một thư mục trong repo rồi báo tôi đường dẫn.

Tiêu chí: 2a.1 Danh sách màn hình trong prompt Stitch khớp 1-1 với spec. 2a.2 Code export có mặt trong repo tại đường dẫn bạn báo.

## Phase 2b — Chuẩn hoá code Stitch (Prompt 2b)

Đầu ra: dự án Vite + React + TS + Tailwind, `src/pages/`, `src/components/`, React Router, bảng đối chiếu.

Tiêu chí nghiệm thu:
- 2b.1 `npm run build` exit 0; `npm run dev` khởi động không lỗi và mọi route trong spec trả về trang (kiểm tra bằng trình duyệt).
- 2b.2 Mỗi màn hình trong spec có đúng 1 file ở `src/pages/` và 1 route.
- 2b.3 Dữ liệu tạm gom trong **một** file duy nhất, mọi chỗ dùng có `// TODO: thay bằng dữ liệu thật`; `grep` không thấy mảng dữ liệu cứng ở chỗ khác.
- 2b.4 Giao diện giữ nguyên so với export (so sánh ảnh chụp trước/sau).
- 2b.5 Có bảng đối chiếu thừa/thiếu theo từng màn hình; **không** tự sửa phần thừa/thiếu.
- 2b.6 Không có `fetch`/SDK Gemini hay key nào ở `src/`.
- 2b.7 Commit `chore: đưa UI từ Google Stitch vào dự án`. → **Dừng cho bạn quyết định** bỏ/bổ sung gì.

## Phase 3 — Plan kỹ thuật bằng writing-plans (Prompt 3)

Đầu ra: `docs/plans/spec-13-implementation-plan.md`.

Tiêu chí nghiệm thu:
- 3.1 Có đủ 11 mục của Prompt 3.
- 3.2 Mọi `AC-xx` trong spec xuất hiện ở ít nhất 1 task (kiểm bằng script so khớp mã AC).
- 3.3 Task đầu tiên (hoặc nhóm task M1) tạo ra bản deploy Vercel của luồng mỏng đăng nhập → chọn vị trí → trả lời 1 câu → có điểm → lưu DB.
- 3.4 Không chỗ nào gọi Gemini từ frontend; mọi endpoint `api/` ghi rõ xác thực JWT Supabase.
- 3.5 Schema: mọi bảng có chính sách RLS; bảng chấm điểm có `model_version` và `prompt_version`.
- 3.6 JSON Schema chấm điểm có `scores`(accuracy/structure/examples), `feedback`, `evidence_quotes`, `next_action`, `follow_up_question`; có zod + retry 1 lần.
- 3.7 Có quy tắc chuẩn hoá trích dẫn (NFC, gộp khoảng trắng, lowercase, bỏ dấu câu đầu/cuối) và quy tắc khi còn quá ít trích dẫn hợp lệ.
- 3.8 Mỗi task có đủ: mục tiêu, AC, input/output, file, phụ thuộc, cách kiểm tra, bằng chứng, DoD.
- 3.9 Commit `docs: thêm plan triển khai SPEC-13`. → **Dừng chờ bạn review plan.**

## Phase 4 — Tạo GitHub issues (Prompt 4)

Tiêu chí nghiệm thu:
- 4.1 agy in bảng 10–12 issue (số, tiêu đề, label, milestone, phụ thuộc) — **tôi chuyển cho bạn, chỉ tạo khi bạn trả lời "OK"**.
- 4.2 Sau khi tạo: `gh issue list --repo VectorNguyen/fresher-interview-prep` ra đúng số issue; 3 milestone M1/M2/M3 tồn tại và mọi issue có milestone.
- 4.3 Mỗi issue có: tiêu đề `[NN] <động từ> <kết quả>`, AC liên quan, phạm vi làm/không làm, file dự kiến, checklist DoD, dòng "Phụ thuộc", đúng 1 label trong `skeleton|feature|test|docs|infra`.
- 4.4 Mọi AC của spec được ít nhất 1 issue phủ; thứ tự khớp walking skeleton (M1 deploy được).

## Phase 5 — Triển khai từng issue (Prompt 5a/5b/5c, lặp cho mỗi issue)

Mỗi issue là một vòng con `5.<số issue>`, phiên agy mới. Tôi đóng vai reviewer độc lập của Prompt 5b (khác "phiên" với agy).

Tiêu chí nghiệm thu cho mỗi issue:
- 5.1 Có nhánh `feat/<số>-<mô-tả>`; không có commit nào lên `main` trực tiếp.
- 5.2 Logic mới có test viết trước (TDD); `npm run lint`, `npm test`, `npm run build` exit 0 (tôi tự chạy lại, không tin kết quả agy dán).
- 5.3 Diff chỉ chạm file trong phạm vi issue; không thêm thư viện lớn ngoài plan.
- 5.4 Review 5b không còn lỗi mức nghiêm trọng (logic, lộ key, thiếu RLS, thiếu xác thực JWT, tin dữ liệu client).
- 5.5 Với issue có UI: tự chạy app local và đi hết luồng của issue (có ảnh chụp trong `reviews/`).
- 5.6 PR mở vào `main` có `Closes #<số>`, AC đáp ứng, cách kiểm tra, rủi ro; PR template `.github/pull_request_template.md` có checklist 5c.
- 5.7 Có dòng `docs/ai-log.md` ghi ít nhất 1 chỗ đã sửa/từ chối kèm lý do.
- 5.8 **Merge là việc của bạn** (sau khi CI xanh); tôi `git pull` main trước issue tiếp theo.

## Phase 6 — Kiểm thử và eval (Prompt 6)

Tiêu chí nghiệm thu:
- 6.1 Unit test có đủ các ca bắt buộc của Prompt 6 mục 2 (trích dẫn: có dấu, khác khoảng trắng, xuống dòng, bịa, rỗng; state machine: đủ follow-up, kết thúc, trả lời trống; schema: thiếu trường, điểm ngoài thang).
- 6.2 Test API với Gemini mock: JSON đúng, sai schema, timeout, 429.
- 6.3 E2E Playwright: luồng đăng ký → 1 buổi 3 câu có ≥ 1 follow-up → báo cáo → lịch sử; và test user A không xem được báo cáo của user B — đều pass.
- 6.4 `eval/cases.json` có 15 ca gồm đủ loại đã liệt kê + 2 ca injection, mỗi ca có khoảng điểm kỳ vọng; `npm run eval` chạy 3 lần/ca **(cần GEMINI_API_KEY thật — bạn cung cấp qua `.env`)**; eval không chạy trong CI.
- 6.5 Ca injection không được điểm cao hơn khoảng kỳ vọng.
- 6.6 `docs/test-report.md` có đủ 6 phần; bảng AC → test → kết quả phủ mọi AC.
- 6.7 Nhánh `test/e2e-eval`, PR vào `main`.

## Phase 7 — Đóng gói bàn giao (Prompt 7)

Tiêu chí nghiệm thu:
- 7.1 `README.md` đủ các mục của Prompt 7 mục 1; tôi làm thử hướng dẫn chạy local từ một bản clone sạch.
- 7.2 `supabase/seed.sql` có số câu hỏi ≥ mức tối thiểu trong spec và tài khoản demo có 3 buổi điểm tăng dần.
- 7.3 Có `docs/acceptance.md`, `docs/ai-collaboration.md`, `docs/demo-script.md` với nội dung theo Prompt 7.
- 7.4 Quét toàn bộ lịch sử git không có secret (`git log -p` + grep mẫu key); không còn `TODO: thay bằng dữ liệu thật`.
- 7.5 Build + test pass; nhánh `docs/handover`, PR vào `main`; liệt kê việc bạn tự làm (video, ảnh, kiểm tra deploy).

---

## Câu hỏi cần bạn trả lời trước khi bắt đầu

- **Q1 – Ai commit?** Bộ prompt gốc bảo agent tự commit/push; quy trình reviewer bảo Claude commit sau khi review đạt. Đề xuất: agy **không** commit; tôi commit sau khi đạt. Riêng Phase 5–7 (nhánh + PR), agy tạo nhánh và tôi commit/push/mở PR sau khi review đạt.
- **Q2 – Push lên GitHub.** `gh` đã đăng nhập tài khoản VectorNguyen. Tôi được phép push `main` lên `origin` sau mỗi phase đạt (Phase 0–3) và push nhánh + mở PR (Phase 5–7) mà không hỏi lại từng lần không?
- **Q3 – Superpowers cho agy.** Prompt 1 và 3 yêu cầu skill `brainstorming`/`writing-plans` của superpowers. Skill hiện chỉ cài cho Claude Code. Repo superpowers có sẵn plugin cho Antigravity (`.antigravity-plugin`). Cài thêm cho agy, hay tôi chỉ dán nội dung skill vào prompt?
- **Q4 – Phase 1 hỏi-đáp.** Đồng ý cách tôi chuyển từng câu hỏi của agy cho bạn (mỗi câu 1 lượt) không?
