# SPEC-13 V2 — Thiết kế nâng cấp (bản chốt sau brainstorming)

> Ngày chốt: 2026-12-04. Nguồn: phiên brainstorming với người dùng (skill `brainstorming`).
> Tài liệu này là **đầu vào bắt buộc** cho Phase 1 của bộ prompt `docs/prompts/v2-sdlc-prompts.md`.
> Spec gốc `docs/specs/spec-13-interview-mvp.md` vẫn có hiệu lực cho mọi điểm không bị thay đổi ở đây.
> Ký hiệu: **[Chốt]** = người dùng quyết định; **[Đề xuất-đã duyệt]** = Claude đề xuất, người dùng đồng ý chốt chung.

## 1. Mục đích & lý do

- Tham khảo bài tương tự `Smart-OJT-FPT/smart-ojt-fpt`: điểm hay là có nhân vật phỏng vấn biết nói và phỏng vấn sát nội dung, nhưng giao diện cơ bản.
- Người dùng **không** muốn phỏng vấn theo CV. Muốn **hỏi thuần kiến thức** theo vai trò + kỹ năng do người học tự chọn, có chế độ ôn tập và chế độ thi thật, phỏng vấn được bằng tiếng Việt hoặc tiếng Anh, giao diện chuyên nghiệp hơn.

## 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
1. Setup mới: chọn Vị trí → gợi ý Kỹ năng → chọn 1–4 kỹ năng, Mức độ, Số câu, Chế độ, Ngôn ngữ.
2. Hai chế độ Ôn tập / Thi thật với luật khác nhau rõ ràng.
3. Điểm hiển thị trên **thang 100**.
4. Phỏng vấn bằng Tiếng Việt hoặc English.
5. Avatar 3D người phỏng vấn biết nói, nhép môi theo âm thanh, **không cần API key nào**.
6. Vẽ lại toàn bộ UI theo phong cách **chuyên nghiệp, tối giản** (skill `ui-ux-pro-max`).

**Không làm (Out of scope V2)** **[Chốt]**
- Phân tích CV / JD / GitHub, che PII.
- Đo độ trôi chảy giọng nói (WPM, từ ngập ngừng).
- Avatar video người thật (HeyGen, D-ID…), TTS trả phí (Azure, ElevenLabs, Google Cloud).
- Xoay vòng nhiều Gemini key / fallback Groq.
- Dịch giao diện (i18n UI) — UI vẫn tiếng Việt.

**Thất bại nếu (anti-goals)**
- Lộ `key_points` / đáp án ra client trong chế độ Thi thật hoặc trước khi câu được nộp.
- Câu AI sinh được trình bày như câu do đội ngũ kiểm duyệt (thiếu nhãn).
- Avatar làm app chậm khi người dùng tắt nó (phải lazy-load).
- Mất dữ liệu buổi cũ (điểm 0–5) khi chuyển thang 100.

## 3. Quyết định chi tiết

### 3.1 Màn Setup
| Mục | Quyết định |
|---|---|
| Vị trí | Frontend, Backend, Fullstack, Mobile, DevOps. Vị trí **chỉ gợi ý sẵn kỹ năng**, không khóa danh sách. [Đề xuất-đã duyệt] |
| Kỹ năng | Chọn **1–4**. Số câu chia đều giữa các kỹ năng (phần dư ưu tiên kỹ năng chọn trước). [Đề xuất-đã duyệt] |
| Mức độ | Giữ Intern / Fresher. |
| Số câu | Giữ 3 / 5 / 7. |
| Chế độ | Ôn tập / Thi thật. [Chốt] |
| Ngôn ngữ | Tiếng Việt / English. [Chốt] |
| Avatar & giọng | Công tắc bật/tắt, mặc định bật. [Đề xuất-đã duyệt] |

### 3.2 Nguồn câu hỏi — phương án C (kết hợp) [Chốt]
- **12 kỹ năng có ngân hàng soạn sẵn** [Chốt]: JavaScript/TypeScript, React, HTML/CSS, Java, C#/.NET, Python, C++, SQL & CSDL, Node.js/REST API, Git, Docker & CI/CD, OOP & Cấu trúc dữ liệu.
- Mỗi kỹ năng × 2 mức × **≥ 10 câu** ⇒ ~240 câu, mỗi câu có **bản Việt + bản Anh** và `key_points` (cũng 2 ngôn ngữ). Agent soạn **nháp**, người dùng duyệt trước khi seed. [Chốt]
- Ngân hàng hiện có (120 câu theo role FE/BE/Fullstack) được ánh xạ sang kỹ năng nếu khớp; không xóa để giữ tham chiếu buổi cũ.
- **Kỹ năng ngoài danh sách**: người dùng gõ thêm (tối đa trong giới hạn 4 kỹ năng). Gemini sinh câu hỏi + `key_points` ở server, **lưu vào DB** (tái sử dụng cho lần sau, chấm nhất quán), hiển thị nhãn **"Câu do AI tạo"** ở phiên và báo cáo.
- Câu AI sinh không bao giờ được trộn lẫn mà không gắn cờ `source = 'ai_generated'`.

### 3.3 Hai chế độ [Chốt]
| | Ôn tập | Thi thật |
|---|---|---|
| Trong buổi | Nút **Gợi ý** trước khi trả lời (gợi ý ngắn, không lộ trọn đáp án). Sau khi nộp: hiện ngay **nhận xét + đáp án chuẩn (key_points/câu trả lời mẫu)** của câu đó. | Chỉ trả lời. Không hiện điểm, nhận xét, đáp án trong buổi (giữ luật spec gốc). |
| Follow-up | Không có. [Đề xuất-đã duyệt] | Tối đa 2 như spec gốc. |
| Điểm | Mỗi câu /100; câu đã mở gợi ý được đánh dấu "đã dùng gợi ý". | Điểm buổi /100. |
| Báo cáo cuối | Tổng hợp các câu đã ôn. | **Hiện đủ điểm + nhận xét + đáp án từng câu**. [Chốt] |
| Lịch sử & biểu đồ | Lưu, có bộ lọc chế độ; **không** đưa vào biểu đồ tiến bộ. | Đưa vào biểu đồ tiến bộ. |
| Quota/ngày | 5 buổi. [Đề xuất-đã duyệt] | 3 buổi (giữ nguyên). |

**Bảo mật đáp án (bắt buộc):** `question_key_points` vẫn REVOKE với client. Đáp án chỉ trả qua `api/` khi: buổi là **Ôn tập** + câu đó **đã nộp** + buổi thuộc **chính người gọi** (JWT). Thi thật chỉ trả đáp án khi buổi đã `completed`/`ended_early`. Phải có test RLS/API cho cả 3 điều kiện.

### 3.4 Chấm điểm thang 100 [Đề xuất-đã duyệt]
- Giữ rubric 3 tiêu chí 0–5 (Đúng 50% / Cấu trúc 25% / Ví dụ 25%), giữ citation verification, giữ lưu turn trước khi gọi AI.
- Điểm hiển thị = điểm trọng số 0–5 × 20, làm tròn số nguyên. Buổi cũ quy đổi khi hiển thị — **không** sửa dữ liệu cũ.
- Quyết định lưu thêm cột điểm /100 hay chỉ quy đổi ở tầng hiển thị: để Phase 3 (plan) chọn, ưu tiên phương án ít migration nhất.

### 3.5 Ngôn ngữ phỏng vấn [Đề xuất-đã duyệt]
- Ngôn ngữ áp cho: câu hỏi, gợi ý, nhận xét AI, đáp án, giọng đọc avatar. UI giữ tiếng Việt.
- Prompt Gemini nhận tham số ngôn ngữ; citation verification phải đúng cho cả tiếng Anh.
- Người học vẫn được trả lời bằng bất kỳ ngôn ngữ nào.

### 3.6 Avatar & giọng đọc — phương án B [Chốt]
- **TalkingHead.js** (`@met4citizen/talkinghead`, mã nguồn mở) dựng avatar 3D GLB có blend shape khẩu hình (dùng avatar mẫu của dự án TalkingHead).
- **Piper TTS chạy trong trình duyệt** (ONNX Runtime Web, ví dụ `@mintplex-labs/piper-tts-web` hoặc fork) với mô hình giọng `vi_VN` và `en_US` — **không key, không server**.
- **HeadAudio** (`@met4citizen/headaudio`) phân tích âm thanh ra viseme để nhép môi — độc lập ngôn ngữ.
- 4 trạng thái avatar: `idle / speaking / listening / thinking`.
- Lazy-load toàn bộ (three.js, mô hình Piper 20–60MB, GLB) chỉ khi bật avatar; hiện tiến trình tải lần đầu; cache trình duyệt cho lần sau.
- **Rủi ro đã biết:** chưa có thư viện ráp sẵn Piper `vi_VN` vào web; giọng `x_low` có thể "robot". ⇒ Phase 2 phải có **spike throwaway** chứng minh: (1) Piper vi_VN phát được trong trình duyệt, (2) HeadAudio nhép môi theo audio đó trên TalkingHead. **Nếu spike thất bại** → fallback phương án A (Web Speech API + nhép môi ước lượng theo nhịp chữ) và **dừng hỏi người dùng** trước khi đổi.
- Khi tắt avatar: giữ tính năng 🔊/🎤 hiện có (AC-30..33).

### 3.7 Giao diện [Chốt]
- Phong cách **chuyên nghiệp, tối giản**; tránh gradient tím/hồng mặc định của AI.
- Vẽ lại: Auth, Setup (mới: chọn vị trí/kỹ năng/chế độ/ngôn ngữ), Phòng phỏng vấn (có khung avatar), Màn đáp án ôn tập, Báo cáo, Lịch sử.
- Mỗi màn đủ 5 trạng thái: Default, Loading (skeleton), Empty, Error, Hover/Focus. Đạt WCAG AA tương phản, dùng được trên mobile.
- Dùng skill `ui-ux-pro-max` + `design-system` + `ui-styling`; tokens đặt trong Tailwind config. Người dùng duyệt giao diện trước khi nối logic.

## 4. Các phương án đã cân nhắc

**Nguồn câu hỏi:** A — chỉ ngân hàng soạn sẵn (chính xác, tốn công soạn); B — Gemini sinh toàn bộ (mở rộng vô hạn, đáp án dễ sai); **C — kết hợp (chọn)**: giữ độ tin cậy cho 12 kỹ năng chính, mở rộng có nhãn.

**Giọng & avatar:** Azure/Google Cloud TTS (khớp môi tốt, cần key → loại vì người dùng không muốn key); A — Web Speech API + nhép môi ước lượng (nhẹ, rủi ro thấp, môi không khớp âm); **B — Piper web + HeadAudio + TalkingHead (chọn)**: khớp môi thật, không key, nặng lần tải đầu, cần spike.

## 5. Ràng buộc giữ nguyên từ spec gốc & AGENTS.md
- Gemini chỉ gọi từ `api/`; không secret ở frontend; không mock/localStorage thay Supabase.
- RLS mọi bảng mới; test RLS chạy trên Supabase thật cho mọi migration.
- Mỗi issue một nhánh `feat/<số>-<mô-tả>`, PR vào `main`, Vercel Preview Ready trước khi merge.
- AI disclaimer giữ nguyên văn tại Setup và đầu Báo cáo.

## 6. Để lại cho người lập plan (Phase 3)
- Schema cụ thể cho `skills`, quan hệ câu hỏi–kỹ năng, bản dịch câu hỏi, cột `mode`/`language`/`source`.
- Cách nới CHECK constraint `role` mà không phá buổi cũ.
- API cho gợi ý / đáp án ôn tập / sinh câu AI; giới hạn số câu AI sinh mỗi buổi để kiểm soát chi phí Gemini.
- Lưu điểm /100 hay quy đổi ở hiển thị (mục 3.4).
- Cách đóng gói và cache mô hình Piper (thư mục `public/` hay CDN), kích thước bundle chấp nhận được.
