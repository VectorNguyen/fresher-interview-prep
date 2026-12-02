Đọc `docs/plans/spec-13-implementation-plan.md` đã duyệt. Tạo 10–12 GitHub issues bằng `gh` CLI trên repo `VectorNguyen/fresher-interview-prep` (lệnh `gh` nào cũng thêm `--repo VectorNguyen/fresher-interview-prep`).

Mỗi issue gồm:
- Tiêu đề dạng `[số thứ tự] <động từ> <kết quả>`, ví dụ `[05] Tạo API chấm điểm có kiểm tra trích dẫn`.
- Mục tiêu, các AC liên quan (AC-xx), phạm vi làm và không làm.
- Danh sách file dự kiến tạo/sửa.
- Checklist Definition of Done: code xong; test pass; tự kiểm tra trên trình duyệt nếu có UI; cập nhật `docs/ai-log.md`.
- Dòng "Phụ thuộc: #…".
- Label: `skeleton` cho issue thuộc walking skeleton; các issue còn lại dùng `feature`, `test`, `docs` hoặc `infra`.
Tạo 3 milestone "M1 Walking skeleton", "M2 Hoàn thiện MVP", "M3 Nghiệm thu" và gán issue vào.

Trước khi tạo, in bảng danh sách issue (số, tiêu đề, label, milestone, phụ thuộc) để tôi duyệt. Chỉ tạo sau khi tôi trả lời "OK".

---

## Ngữ cảnh bổ sung (ưu tiên hơn phần trên khi mâu thuẫn)

- Lượt này CHỈ lập bản nháp, TUYỆT ĐỐI chưa chạy bất kỳ lệnh `gh` nào có ghi (không `gh issue create`, `gh label create`, `gh api` POST, không tạo milestone). Được phép chạy `gh` chỉ đọc nếu cần (vd `gh label list`).
- Ghi toàn bộ nội dung nháp (bảng tổng + thân đầy đủ từng issue bằng Markdown) vào `docs/plans/issues-draft.md` để reviewer kiểm tra. Lượt sau, khi khách hàng trả lời "OK", bạn sẽ tạo issue đúng theo file này.
- Bảng tổng có cột: Số | Tiêu đề | Label | Milestone | Phụ thuộc | AC phủ | Task plan tương ứng.
- Mỗi issue đúng 1 label trong `skeleton|feature|test|docs|infra`. Mọi `AC-01`…`AC-29` phải nằm trong ít nhất 1 issue; cuối file thêm bảng truy vết AC → issue.
- Thứ tự theo walking skeleton của plan: các issue M1 (Task 1–6 của plan) phải kết thúc bằng bản deploy Vercel của luồng mỏng. Task 6 của plan quá lớn — tách thành ít nhất 2 issue (ví dụ Auth Supabase + bảo vệ route; nối luồng mỏng Setup → Phỏng vấn → Báo cáo + deploy).
- Có 1 issue M3 "Đóng gói bàn giao" (Prompt 7: README, hướng dẫn chạy, ai-log, demo) bên cạnh issue E2E + eval.
- Dòng "Phụ thuộc" ghi theo số thứ tự `[NN]` (số GitHub `#` sẽ biết sau khi tạo; khi tạo thật sẽ thay bằng `#số`).
- DoD của mỗi issue thêm: `npm run lint`, `npm test`, `npm run build` pass; không commit secret; không gọi Gemini từ frontend.
- KHÔNG chạy `git add`/`commit`/`push`. KHÔNG sửa `CLAUDE.md`, `spec/`, `scripts/`, `reviews/`, `.claude/`, `src/`, `docs/specs/`, `docs/plans/spec-13-implementation-plan.md`.
- Khi xong, in bảng tổng và bảng truy vết AC → issue, rồi dừng.
