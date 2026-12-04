# Bộ prompt SDD — Nâng cấp SPEC-13 lên V2

> Dựa trên quy trình *Vibe Coding có kỷ luật (Human-in-the-Loop SDLC)* — 7 giai đoạn.
> Đầu vào đã chốt: `docs/specs/2026-12-04-v2-upgrade-design.md` (kết quả brainstorming 2026-12-04).
> Cách dùng: mỗi phase (và mỗi issue ở Phase 5–6) mở **một phiên chat mới**, dán **Khối luật chung** + prompt của phase đó.

---

## Khối luật chung (dán ở đầu MỌI prompt)

```text
BẮT BUỘC ÁP DỤNG SKILL: Trước khi làm bất cứ việc gì, nạp đúng các skill được nêu trong prompt này:
- Agent có công cụ Skill (Claude Code): gọi Skill theo tên.
- Agent không có công cụ Skill (Antigravity/agy…): ĐỌC TOÀN BỘ file C:\Users\Admin\.claude\skills\<tên-skill>\SKILL.md
  (và các file tham chiếu nó trỏ tới trong cùng thư mục) rồi làm theo đúng quy trình trong đó.
Mở đầu câu trả lời bằng dòng "Skill đang áp dụng: ..." và cuối mỗi bước ghi đã thực hiện bước nào của skill.
Không nạp/đọc được skill thì DỪNG và báo tôi.

Luật dự án (đọc trước): AGENTS.md, CLAUDE.md, docs/specs/spec-13-interview-mvp.md,
docs/specs/2026-12-04-v2-upgrade-design.md, docs/plans/ (nếu có plan V2).
- Không mở lại các quyết định đã [Chốt] trong design V2. Thấy mâu thuẫn → DỪNG hỏi tôi.
- Gemini chỉ gọi từ api/. Không secret ở frontend, không commit .env.
- Không mock data / localStorage thay Supabase (ngoại lệ: mock Gemini trong test).
- Không thêm tính năng ngoài spec, không thêm thư viện lớn ngoài plan khi chưa hỏi tôi.
- Commit theo Conventional Commits, KHÔNG thêm Co-Authored-By hay trailer nào.
- Bằng chứng thay lời hứa: chỉ báo xong khi có output test/build/trình duyệt thật.
```

---

## Phase 1 — Spec chính thức V2 (`brainstorming`)

```text
[Khối luật chung]
Dùng skill brainstorming.
Brainstorming đã xong ở docs/specs/2026-12-04-v2-upgrade-design.md — KHÔNG brainstorm lại từ đầu.
Nhiệm vụ:
1. Đọc design V2 + spec gốc + codebase (src/, api/, supabase/migrations/, shared/) để hiểu hiện trạng.
2. Liệt kê những chỗ design V2 còn bỏ ngỏ mà sẽ làm thay đổi thứ được xây (không hỏi điều code/tài liệu đã trả lời).
   Hỏi tôi TỪNG CÂU MỘT, kèm 2–3 lựa chọn + trade-off + lựa chọn bạn đề xuất.
3. Sau khi tôi trả lời hết, viết docs/specs/spec-13-v2.md theo cấu trúc của spec gốc:
   bối cảnh, phạm vi/ngoài phạm vi, luồng chính (Setup mới, Ôn tập, Thi thật, Báo cáo, Lịch sử),
   luật hai chế độ, ngân hàng câu hỏi 12 kỹ năng + câu AI sinh, chấm điểm /100, ngôn ngữ VI/EN,
   avatar TalkingHead + Piper web + HeadAudio (kèm điều kiện fallback), danh sách màn hình,
   mô hình dữ liệu mức khái niệm, và bảng tiêu chí nghiệm thu đánh mã AC-V2-01, AC-V2-02...
   (Given/When/Then, đo được). Phải có AC riêng cho: không lộ đáp án ở Thi thật; đáp án Ôn tập chỉ trả sau khi nộp;
   nhãn "Câu do AI tạo"; buổi cũ 0–5 hiển thị đúng thang 100; tắt avatar thì không tải three.js/mô hình.
4. Đánh dấu rõ AC nào của spec gốc bị thay đổi/thay thế.
Chưa viết code, chưa tạo file nguồn, chưa tạo issue. Xong thì báo đường dẫn và DỪNG chờ tôi duyệt.
```

---

## Phase 2 — Thiết kế UI/UX + Spike avatar (`ui-ux-pro-max`, `design-system`, `ui-styling`)

### 2a. Spike avatar (làm trước, throwaway)

```text
[Khối luật chung]
Dùng skill brainstorming (mục Spike) và systematic-debugging nếu gặp lỗi.
Làm SPIKE THROWAWAY trên nhánh spike/v2-avatar (không merge, không viết test) để chứng minh phương án B trong design V2 mục 3.6:
1. Piper TTS chạy trong trình duyệt (ONNX Runtime Web) phát được câu tiếng Việt (mô hình vi_VN) và tiếng Anh (en_US).
2. TalkingHead.js hiển thị avatar GLB mẫu, HeadAudio nhép môi theo chính audio Piper đó.
3. Đo: dung lượng tải lần đầu, thời gian từ lúc bấm đến lúc nói, FPS trên laptop thường, chất lượng giọng (tự đánh giá + ghi âm/ảnh chụp).
Ghi kết quả vào docs/spikes/v2-avatar.md: hoạt động/không, số đo, thư viện + phiên bản, giấy phép mô hình/avatar, rủi ro.
Nếu (1) hoặc (2) không đạt sau 3 lần thử: DỪNG, đề xuất fallback phương án A (Web Speech API + nhép môi ước lượng) và chờ tôi quyết.
```

### 2b. Thiết kế giao diện

```text
[Khối luật chung]
Dùng skill ui-ux-pro-max, design-system và ui-styling.
Dựa trên docs/specs/spec-13-v2.md đã duyệt và kết quả spike docs/spikes/v2-avatar.md:
1. Dùng ui-ux-pro-max tra cứu phong cách, bảng màu, cặp font phù hợp sản phẩm "luyện phỏng vấn kỹ thuật" với hướng
   CHUYÊN NGHIỆP – TỐI GIẢN; đưa tôi 2 phương án (ảnh chụp hoặc mô tả + bảng màu) để chọn. Tránh gradient tím/hồng.
2. Sau khi tôi chọn: lập design tokens 3 lớp (primitive → semantic → component) bằng design-system, đưa vào Tailwind config/CSS variables.
3. Dựng khung UI React/Tailwind (chưa nối logic backend phức tạp) cho: Auth, Setup mới (vị trí → kỹ năng gợi ý, 1–4 kỹ năng,
   mức, số câu, chế độ, ngôn ngữ, công tắc avatar), Phòng phỏng vấn (khung avatar 4 trạng thái + khung chat), Thẻ đáp án/gợi ý
   chế độ Ôn tập, Báo cáo thang 100 có nhãn "Câu do AI tạo", Lịch sử có bộ lọc chế độ.
4. Mỗi màn đủ 5 trạng thái: Default, Loading (skeleton), Empty, Error, Hover/Focus; đạt WCAG AA; kiểm tra 375px và 1440px.
5. Chạy app, chụp ảnh từng màn bằng Playwright MCP, lưu docs/design/v2/ và DỪNG để tôi duyệt trước khi nối logic.
Tái sử dụng component hiện có trong src/components khi được; không xóa logic đang chạy.
```

---

## Phase 3 — Kế hoạch kỹ thuật (`writing-plans`, `ponytail-audit`)

```text
[Khối luật chung]
Dùng skill writing-plans và ponytail-audit.
Dựa trên docs/specs/spec-13-v2.md, docs/spikes/v2-avatar.md và giao diện Phase 2 đã duyệt, lập kế hoạch triển khai
cho stack React/Vite + Supabase (Postgres, Auth, RLS) + Vercel api/ + Gemini:
- Chạy ponytail-audit trên src/, api/, shared/, supabase/ trước: chỉ ra cái tái sử dụng/mở rộng được, cái nên gộp hoặc xóa.
- Quyết các mục design V2 mục 6 để lại: schema skills + quan hệ câu hỏi–kỹ năng + bản dịch, cột mode/language/source,
  nới CHECK role không phá buổi cũ, API gợi ý / đáp án Ôn tập / sinh câu AI (giới hạn số câu AI/buổi),
  lưu điểm /100 hay quy đổi hiển thị, đóng gói + cache mô hình Piper và ngân sách bundle.
- Chia task nhỏ; mỗi task ghi: Mục tiêu, AC-V2 liên quan, Input/Output, File tạo/sửa, Phụ thuộc, Test cần viết (TDD),
  Cách kiểm tra, Evidence. Cấm task chung chung kiểu "làm backend".
- Có task riêng: soạn NHÁP ngân hàng ~240 câu (12 kỹ năng × 2 mức × ≥10, VI+EN, kèm key_points) → tôi duyệt → mới seed.
- Có task test RLS/API trên Supabase thật cho mọi migration và cho luật lộ đáp án.
- Liệt kê biến môi trường mới (nếu có), cấu hình Supabase/Vercel cần tôi làm, và quyết định còn thiếu.
Lưu vào docs/plans/spec-13-v2-implementation-plan.md, báo đường dẫn và DỪNG chờ tôi duyệt (chưa code, chưa tạo issue).
```

---

## Phase 4 — Backlog GitHub (`gh` CLI)

```text
[Khối luật chung]
Dùng skill writing-plans (để giữ đúng cấu trúc task của plan).
Kiểm tra `gh auth status`, đọc issue đang mở của VectorNguyen/fresher-interview-prep để tránh trùng.
Chuyển docs/plans/spec-13-v2-implementation-plan.md thành 10–14 GitHub Issues độc lập, đề xuất labels
(v2, feat, db, ui, security, ai, avatar, e2e) và milestone "V2".
Mỗi issue có: Objective & Scope; AC-V2 liên quan; File dự kiến; Dependency (Blocked by #...);
Checklist Verify & Evidence (lint + test + typecheck:api + build, Vercel Preview Ready, test:rls nếu có migration,
ảnh Playwright nếu có UI). Thứ tự gợi ý: DB & RLS → ngân hàng câu hỏi → API → UI → avatar → E2E.
Lưu bản nháp vào docs/plans/v2-issues-draft.md, hiển thị cho tôi duyệt. CHƯA tạo issue thật cho đến khi tôi đồng ý.
```

---

## Phase 5 — Thực thi từng issue (`executing-plans`, `ponytail`, `test-driven-development`)

```text
[Khối luật chung]
Dùng skill executing-plans, ponytail và test-driven-development.
Triển khai Issue #[SỐ] bám sát docs/plans/spec-13-v2-implementation-plan.md và docs/specs/spec-13-v2.md.
1. Tạo nhánh feat/[SỐ]-[mô-tả-ngắn] từ main mới nhất.
2. Audit trước khi tạo: tìm file/hook/service/schema có sẵn để mở rộng, không đẻ file trùng.
3. TDD: viết test thất bại trước (kể cả edge case: lộ đáp án, sai chủ sở hữu, buổi cũ thang 5, câu AI sinh, ngôn ngữ EN),
   chạy thấy đỏ, rồi mới code cho xanh. Thay đổi giao diện phải giữ design tokens Phase 2.
4. Migration mới: kèm RLS + test RLS; chạy `npm run test:rls` trên Supabase thật.
5. Chạy lint + test + typecheck:api + build, dán output. Push, mở PR vào main (không trailer), chờ Vercel Preview Ready.
Dừng hỏi tôi khi: cần key/cấu hình ngoài, 3 vòng sửa vẫn lỗi, cần thư viện/kiến trúc ngoài plan, spec mâu thuẫn.
```

---

## Phase 6 — Kiểm thử E2E (`verification-before-completion`, `systematic-debugging`, Playwright MCP)

```text
[Khối luật chung]
Dùng skill verification-before-completion và systematic-debugging, công cụ Playwright MCP.
Chạy app (localhost hoặc Vercel Preview của PR #[SỐ]) và kiểm thử thật luồng của Issue #[SỐ] theo các AC-V2 đã cam kết:
- Happy path + lỗi + người dùng khác (không xem được buổi/đáp án của nhau) + dữ liệu thật trên Supabase.
- Bắt buộc kiểm (khi liên quan): Thi thật không lộ điểm/đáp án trong buổi (kiểm cả network response);
  Ôn tập chỉ hiện đáp án sau khi nộp; buổi EN có câu hỏi/nhận xét/giọng tiếng Anh; avatar tắt thì không tải three.js/mô hình
  (kiểm network); avatar bật thì nhép môi và đổi 4 trạng thái.
- Có lỗi hoặc console error → systematic-debugging tìm gốc rễ trước khi sửa.
Xuất reviews/v2-issue-[SỐ].md: bảng AC-V2 (Pass/Fail + bằng chứng), log test/build, ảnh chụp. Chưa đủ bằng chứng thì không báo xong.
```

---

## Phase 7 — Rà soát & Ship (`requesting-code-review`, `ponytail-review`)

```text
[Khối luật chung]
Dùng skill requesting-code-review và ponytail-review.
Rà soát toàn bộ thay đổi V2 so với main trước khi phát hành:
1. Code trùng lặp, component dư, dead code (gồm code spike còn sót), bundle: avatar phải là chunk lazy riêng.
2. Bảo mật: RLS mọi bảng mới; question_key_points vẫn REVOKE; không secret ở client; validate input api/
   (kỹ năng tự gõ, ngôn ngữ, chế độ); giới hạn sinh câu AI chống lạm dụng Gemini.
3. Giấy phép: mô hình Piper, avatar GLB, TalkingHead/HeadAudio — ghi vào README.
4. `npm run build` sạch; đối chiếu lần cuối toàn bộ bảng AC-V2 trong docs/specs/spec-13-v2.md;
   cập nhật README, docs/demo-guide.md cho V2; liệt kê cấu hình Vercel/Supabase cần làm.
Ghi reviews/v2-final.md và DỪNG để tôi nghiệm thu link Production.
```
