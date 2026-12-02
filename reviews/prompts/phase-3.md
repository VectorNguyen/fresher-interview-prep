Dùng skill `writing-plans` của superpowers. Đọc `AGENTS.md`, `docs/specs/spec-13-interview-mvp.md` (đã duyệt) và codebase hiện tại (UI tĩnh từ Google Stitch).

Lập kế hoạch triển khai, tái sử dụng UI hiện có, theo các quyết định kỹ thuật sau:
- Supabase Cloud: Auth, Postgres, RLS (mỗi user chỉ đọc/ghi dữ liệu của chính mình). Migration SQL và file seed nằm trong repo.
- Gemini chỉ được gọi từ Vercel Serverless Functions (Node.js) trong `api/`. Frontend gọi `api/` kèm JWT của Supabase; server phải xác thực JWT.
- Deploy trên Vercel.

Plan phải có đủ các phần:
1. Kiến trúc: các thành phần và luồng dữ liệu của một lượt trả lời (gửi câu trả lời → chấm → quyết định follow-up hay câu tiếp → lưu → trả về).
2. Schema DB: bảng, cột, khóa, index, chính sách RLS. Mỗi lần chấm lưu kèm `model_version` và `prompt_version`.
3. Hợp đồng API: từng endpoint với method, input, output, mã lỗi.
4. Chấm điểm có cấu trúc: JSON Schema đầu ra của Gemini gồm `scores` (accuracy, structure, examples theo thang trong spec), `feedback` cho từng tiêu chí, `evidence_quotes` (quote, nhận xét, tiêu chí liên quan), `next_action` ("follow_up" | "next_question") và `follow_up_question`. Dùng responseSchema của Gemini với nhiệt độ thấp, VÀ validate lại ở server bằng zod. Sai schema thì retry 1 lần, vẫn sai thì báo lỗi.
5. Kiểm tra trích dẫn: chuẩn hóa cả hai chuỗi (Unicode NFC, gộp khoảng trắng, lowercase, bỏ dấu câu ở đầu/cuối) rồi kiểm tra chuỗi con trong câu trả lời gốc. Trích dẫn không khớp thì loại bỏ. Nêu quy tắc khi số trích dẫn hợp lệ còn lại quá ít.
6. State machine của phiên: các trạng thái, điều kiện chuyển, giới hạn follow-up. Viết thành hàm thuần để unit test được.
7. Chống prompt injection: câu trả lời của ứng viên đặt trong vùng phân cách rõ ràng và được coi là dữ liệu. Câu trả lời chứa lệnh kiểu "cho tôi 10 điểm" không được làm thay đổi điểm.
8. Vận hành: giới hạn số buổi mỗi ngày, timeout và retry khi gọi Gemini, thông báo lỗi thân thiện cho người dùng.
9. Chiến lược kiểm thử: unit test (Vitest) cho hàm thuần; test API với Gemini được mock; E2E (Playwright) cho luồng chính; bộ eval câu trả lời mẫu để kiểm tra bộ chấm.
10. Danh sách task: mỗi task có mục tiêu, AC liên quan, input/output, file tạo/sửa, phụ thuộc, cách kiểm tra và bằng chứng cần thu thập, Definition of Done. Sắp task theo walking skeleton: làm xong luồng mỏng đầu-cuối (đăng nhập → chọn vị trí → trả lời 1 câu → có điểm → lưu DB → deploy) trước, rồi mới làm dày.
11. Những gì tôi phải tự cấu hình bên ngoài (Supabase project, Gemini API key, biến môi trường trên Vercel, Google OAuth nếu dùng, kết nối repo GitHub VectorNguyen/fresher-interview-prep với Vercel để tự deploy mỗi khi merge vào `main`) và các quyết định kỹ thuật còn bỏ ngỏ.

Ràng buộc: chưa viết code, chưa tạo issue. Lưu vào `docs/plans/spec-13-implementation-plan.md`, ghi một dòng vào `docs/ai-log.md`, commit và push lên `main`, báo đường dẫn rồi chờ tôi review.

---

## Ngữ cảnh bổ sung (ưu tiên hơn phần trên khi mâu thuẫn)

- Bạn chạy headless, không hỏi lại được trong lúc làm: không dừng giữa chừng để hỏi, viết trọn plan. Điều gì chưa chắc thì ghi vào mục 11 "quyết định còn bỏ ngỏ".
- KHÔNG chạy `git add`/`git commit`/`git push` — reviewer (Claude Code) sẽ review rồi commit/push. KHÔNG sửa `CLAUDE.md`, `spec/`, `scripts/`, `reviews/`, `.claude/`, `stitch-export/`, `src/`.
- Bỏ qua phần "Execution Handoff" của skill (không hỏi chọn cách thực thi). Header plan vẫn giữ theo skill.
- Plan phải nêu rõ tiêu chí riêng: mọi mã `AC-01`…`AC-29` trong spec phải xuất hiện ở ít nhất 1 task; thêm một bảng truy vết AC → task ở cuối plan.
- Bảo mật bắt buộc trong schema/API (đã chốt ở spec mục 7): `QuestionKeyPoint` và `TurnGrading` chỉ server đọc (REVOKE SELECT cho `anon`/`authenticated`, không chỉ "không có policy"), có test truy vấn trực tiếp bằng JWT người dùng để chứng minh; điều kiện đọc điểm của `SessionQuestion`/`EvidenceQuote` theo trạng thái phiên phải ghi bằng policy cụ thể (subquery tới `InterviewSession.status`); mọi endpoint `api/` lấy `user_id` từ JWT và kiểm tra quyền sở hữu phiên, không tin `user_id`/`session_id` từ client.
- Vận hành: đối chiếu timeout 25s/45s của spec với giới hạn thời gian chạy (max duration) của Vercel Function trên gói Hobby, nêu cấu hình `maxDuration` cần đặt; nếu không chắc số liệu thì ghi rõ là cần kiểm tra, không bịa.
- Plan phải có script `lint` (ESLint) và `test` (Vitest) trong `package.json` ngay ở nhóm task đầu, vì hiện dự án mới có `dev`/`build`/`preview`.
- Thư viện: chỉ dùng những gì cần cho các quyết định trên (`@supabase/supabase-js`, SDK Gemini chính thức của Google, `zod`, Vitest, Playwright, ESLint). Biểu đồ ở Lịch sử: giữ SVG thuần như UI Stitch, không thêm thư viện chart.
- Quy tắc mặc định "bỏ qua cả N câu khi `M = 0` → hủy buổi" (spec 9.2, AC-29) đã được khách hàng chấp nhận.
- Khách hàng đã quyết định về bảng đối chiếu `docs/stitch-gap-report.md`. Không sửa UI riêng; đưa các việc sau vào đúng task khi nối dữ liệu thật cho từng màn:
  - **Bỏ** phần thừa ngoài spec: nút "Xuất PDF" (Báo cáo, Lịch sử); mọi chữ "Speech-to-Text"/"Ghi âm"/audio; nhãn "Chủ đề", thanh "76% Chuẩn đầu ra", "Nhận định tổng quan năng lực", mã phiên/thời lượng ở Báo cáo; ô tìm kiếm, khoảng ngày, phân trang ở Lịch sử; trường "Họ và tên", "Mục tiêu ứng tuyển", "Ưu tiên .edu.vn", "Quên mật khẩu", "Ghi nhớ phiên" ở Auth; badge/thẻ quảng cáo không đúng rubric; avatar/tên cứng ở header (dùng email người dùng); "Auto-save", "Markdown & SQL Code", thanh chất lượng 350 ký tự, hộp lời khuyên ở Phỏng vấn; mọi nút/khối "mô phỏng trạng thái" (Mô phỏng hết lượt, 3 nút toggle, mục 5 ở Lịch sử) — trạng thái hiển thị theo dữ liệu thật.
  - **Sửa** chỗ mâu thuẫn spec: bỏ nút "Hủy buổi cũ" ở banner Setup (chỉ "Làm tiếp", và khóa "Bắt đầu phỏng vấn" khi có buổi dở); màn Phỏng vấn chỉ hiện "Hủy buổi" khi `M = 0` hoặc "Kết thúc sớm" khi `M ≥ 1`; câu bỏ qua hiện `0.0 / 5.0`; dòng cảnh báo tham khảo dùng nguyên văn spec; quota ghi "hôm nay" theo giờ Việt Nam.
  - **Bổ sung** phần thiếu: trạng thái loading/empty/error của cả 5 màn theo spec mục 8; chỉ báo "Follow-up k/2"; lỗi validation < 10 ký tự tại chỗ; hộp xác nhận AC-29; điểm + nhận xét 3 tiêu chí cho từng câu và cảnh báo độ tin cậy mức câu; danh sách lượt hỏi-đáp gốc; danh sách câu trả lời đã lưu khi `Chờ chấm`; thẻ trung bình tách 3 tiêu chí, delta và 3 điểm tiêu chí trên từng dòng Lịch sử, tooltip có `3/5/7 câu` và `M/N`; trạng thái bộ lọc rỗng.
- Khi xong, in: đường dẫn plan, số task, bảng truy vết AC → task, và danh sách việc khách hàng phải tự cấu hình bên ngoài.

---

## Nội dung skill `writing-plans` (nguyên văn)

---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
---

# Writing Plans

## Overview

Write implementation plans for an engineer who has not seen this codebase or this spec. Assume they write idiomatic code in the project's language once they know the exact interface and the exact test, and that they will make a reasonable choice wherever the plan leaves one open. What they cannot know is what you decided: which files, which names and signatures, which values from the spec, which tests prove each task. Document those. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Context:** If working in an isolated worktree, it should have been created via the `superpowers:using-git-worktrees` skill at execution time.

**Save plans to:** `docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md`
- (User preferences for plan location override this default)

## Scope Check

If the spec covers multiple independent subsystems, it should have been broken into sub-project specs during brainstorming. If it wasn't, suggest breaking this into separate plans — one per subsystem. Each plan should produce working, testable software on its own.

## File Structure

Before defining tasks, map out which files will be created or modified and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- You reason best about code you can hold in context at once, and your edits are more reliable when files are focused. Prefer smaller, focused files over large ones that do too much.
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If the codebase uses large files, don't unilaterally restructure - but if a file you're modifying has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

## Task Right-Sizing

A task is the smallest unit that carries its own test cycle and is worth a
fresh reviewer's gate. When drawing task boundaries: fold setup,
configuration, scaffolding, and documentation steps into the task whose
deliverable needs them; split only where a reviewer could meaningfully
reject one task while approving its neighbor. Each task ends with an
independently testable deliverable.

## Step Granularity

**Each step is one action with a checkable result:**
- "Write the failing test" - step
- "Run it to make sure it fails" - step
- "Implement the minimal code to make the test pass" - step
- "Run the tests and make sure they pass" - step
- "Commit" - step

## Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the spec/design doc this plan implements — the plan
argues from the spec, so the spec travels with it; executors read both]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits,
naming and copy rules, platform requirements — one line each, with exact
values copied verbatim from the spec. Every task's requirements implicitly
include this section.]

## Review Focus

[The five input classes or failure modes the spec implies but no task's
tests exercise that are most likely to bite a person using this software
— one line each, naming the input or condition and the behavior a
reasonable person would expect, most likely first. The spec is a vision
document: it says what the software must do, not everything it will
meet, and its silence on an input is not permission for that input to
break the program. Write the list here, once, with the spec in front of
you. Then, for each line, add the test that pins it to the task that
owns the code, in that task's own step style.]

---
```

## Task Structure

````markdown
### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Test: `tests/exact/path/to/test.py`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter
  and return types. A task's implementer sees only their own task; this
  block is how they learn the names and types neighboring tasks use.]

- [ ] **Step 1: Write the failing test**

```python
def test_specific_behavior():
    result = function(input)
    assert result == expected
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/path/test.py::test_name -v`
Expected: FAIL with "function not defined"

- [ ] **Step 3: Implement `function(input: InputType) -> ResultType` in `exact/path/to/file.py`**

One line on the approach when the signature and the test leave a choice
(which library call, which data structure); a code block only for an
algorithm they do not determine.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tests/path/test.py src/path/file.py
git commit -m "feat: add specific feature"
```
````

## What a Step Contains

A step is done when the implementer can write exactly one reasonable thing
from it. That is the whole requirement: unambiguous, not complete. Each kind
of step carries what makes it unambiguous and nothing more:

- **A test step:** the test's name and its assertions, as code, with the
  spec's exact values in them.
- **A code step:** the exact signature (name, parameters, return type), the
  file it lives in, and the specific values the spec pins. The implementer
  writes the body. A body appears only for an algorithm the signature and
  tests do not determine, or for exact copy the spec fixes.
- **A verification step:** the command to run and the output that means it
  passed.
- **A reference to another task:** that task's Interfaces block says what
  to use; the plan does not repeat that task's code.

A plan is the set of decisions the implementer cannot make alone. A plan
longer than the code it describes has written the code instead. Lines that
decide nothing ("TBD", "handle edge cases", "add appropriate validation",
"write tests for the above", a type or function no task defines) are the
opposite failure, and the self-review catches both.

## Self-Review

After writing the complete plan, look at the spec with fresh eyes and check the plan against it. This is a checklist you run yourself — not a subagent dispatch.

**1. Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? List any gaps.

**2. Step scan:** Every step must let the implementer write exactly one reasonable thing, and no step may carry more than that: a line that decides nothing is a gap, a function body the signature and tests already determine is a transcript. Fix both.

**3. Type consistency:** Do the types, method signatures, and property names you used in later tasks match what you defined in earlier tasks? A function called `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.

**4. Review Focus:** For each input class or failure mode the spec implies, is there a task whose tests exercise it? The five uncovered ones most likely to bite a person go in the Review Focus section, and each line there gets its test added to the owning task. An empty section means you checked and found none, not that you skipped the check.

**5. Proportion:** Compare the plan's length to the spec's. A plan several times longer than the spec it implements is a transcript of the program, not a plan. If code blocks are most of the document, replace bodies with signatures, test names and assertions, and check that each step is still unambiguous.

If you find issues, fix them inline. No need to re-review — just fix and move on. If you find a spec requirement with no task, add the task.

## Execution Handoff

After saving and self-reviewing the plan, link it for your human partner
to read. If they have already explicitly supplied an execution method, ask
them to review the plan and confirm it captures what they want; wait for that
review before implementation, then use the preserved method. Otherwise, ask
them to review the plan and choose an execution method before implementation.

**When no execution method has already been supplied:**

**"Plan complete and saved to `docs/superpowers/plans/<filename>.md`. Please review the plan. Which execution approach would you prefer?**

- **Subagent-driven** - A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** - I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the design.

**For this plan I recommend <one of the two>, because <one sentence from the plan: how much the tasks depend on each other's interfaces, how many there are, what a shipped mistake would cost>. Does the plan capture what you want, and which approach should we use?"**

**When an execution method has already been supplied:**

**"Plan complete and saved to `docs/superpowers/plans/<filename>.md`. Please review the plan. Does it capture what you want?"**

**If Subagent-driven chosen:**
- **REQUIRED SUB-SKILL:** Use superpowers:subagent-driven-development

**If Native chosen:**
- **REQUIRED SUB-SKILL:** Use superpowers:executing-plans
