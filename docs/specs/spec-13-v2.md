# SPEC-13 V2 — Ứng dụng Web Luyện Phỏng vấn Kỹ thuật IT (Ôn tập & Thi thật, Song ngữ VI/EN, Avatar 3D Giọng nói)

- **Phiên bản:** 2.0 (Đặc tả chính thức V2 — chờ duyệt Phase 1)
- **Ngày cập nhật:** 2026-12-04
- **Trạng thái:** Chờ người dùng duyệt trước khi sang Phase 2 (Spike Avatar & Thiết kế UI/UX)
- **Tài liệu nguồn & ràng buộc liên quan:**
  - `AGENTS.md`, `CLAUDE.md`
  - Spec gốc V1: `docs/specs/spec-13-interview-mvp.md` (vẫn có hiệu lực cho mọi điểm không bị thay đổi ở tài liệu này)
  - Thiết kế nâng cấp đã chốt: `docs/specs/2026-12-04-v2-upgrade-design.md`
  - Issue theo dõi: `#35` (Phase 1 — Project 13)

> **Ký hiệu nguồn quyết định:**
> - **[Chốt]** — Người dùng chốt trực tiếp trong Design V2 hoặc phiên hỏi-đáp Phase 1.
> - **[Đề xuất-đã duyệt]** — Đề xuất trong Design V2 đã được người dùng duyệt.
> - **[Đề xuất mặc định]** — Đề xuất chi tiết bổ sung hợp lý để bản đặc tả đầy đủ, người dùng có thể chỉnh sửa khi duyệt.

---

## 1. Bối cảnh, Mục tiêu, Phạm vi & Anti-goals V2

### 1.1 Bối cảnh & Ràng buộc nền tảng (kế thừa V1)
SPEC-13 V1 đã hoàn thiện luồng luyện phỏng vấn kỹ thuật bằng văn bản (kèm Web Speech API 🔊/🎤), 120 câu hỏi theo 3 vị trí (`Frontend`, `Backend`, `Fullstack`), thang điểm `0–5`, xác thực trích dẫn nguyên văn và bảo mật RLS chặt chẽ.

SPEC-13 V2 nâng cấp trải nghiệm luyện tập **thuần kiến thức kỹ thuật** (không phân tích CV/JD) sát nhu cầu tự luyện của sinh viên IT Intern/Fresher:
- Chủ động chọn **1–4 kỹ năng** cụ thể (gợi ý theo 5 vị trí) và có thể mở rộng kỹ năng ngoài danh sách bằng AI.
- Tách bạch 2 chế độ **Ôn tập** (có gợi ý & xem ngay đáp án sau mỗi câu) và **Thi thật** (mô phỏng áp lực thật, ẩn toàn bộ điểm/đáp án tới cuối buổi).
- Quy đổi hiển thị sang **thang điểm 100** trực quan, giữ nguyên dữ liệu lịch sử V1.
- Hỗ trợ ngôn ngữ phỏng vấn **Tiếng Việt** hoặc **English** (trong khi giao diện vẫn tiếng Việt).
- Bổ sung **Avatar 3D biết nói & nhép môi theo âm thanh thực** chạy hoàn toàn trên trình duyệt (không cần API key ngoài, lazy-load khi bật).
- Thiết kế lại toàn bộ giao diện theo phong cách **chuyên nghiệp, tối giản**.

**Kiến trúc cố định giữ nguyên theo `AGENTS.md`:**
- **Frontend:** React + Vite + TypeScript + Tailwind CSS.
- **Backend / Database / Auth:** Supabase Cloud (Authentication, Postgres, Row Level Security — RLS).
- **AI Integration:** Gemini API **chỉ được gọi từ Vercel Serverless Functions (Node.js)** trong `api/`; tuyệt đối không gọi Gemini trực tiếp từ frontend và không để lộ secret ở client.
- **Dữ liệu thật:** Không dùng mock data hay `localStorage` thay cho Supabase Postgres (chỉ mock Gemini trong test tự động; cache trình duyệt chỉ dùng cho tệp tĩnh mô hình Piper/GLB).
- **Deploy:** Vercel.

### 1.2 Mục tiêu V2
1. **Setup mới theo kỹ năng:** Chọn Vị trí (`Frontend`, `Backend`, `Fullstack`, `Mobile`, `DevOps`) chỉ để gợi ý sẵn kỹ năng → chọn **1–4 kỹ năng** (từ 12 kỹ năng có sẵn và/hoặc tự gõ kỹ năng ngoài danh sách) + Mức độ (`Intern`/`Fresher`) + Số câu (`3`/`5`/`7`, mặc định `5`) + Chế độ (`Ôn tập`/`Thi thật`) + Ngôn ngữ (`Tiếng Việt`/`English`) + Công tắc bật/tắt Avatar 3D.
2. **Hai chế độ Ôn tập / Thi thật rõ luật:** Khác biệt rành mạch về Gợi ý, Follow-up, thời điểm xem đáp án chuẩn, cách lưu lịch sử và biểu đồ tiến bộ.
3. **Thang điểm 100 đồng nhất:** Điểm tổng buổi, điểm từng câu và cả 3 tiêu chí rubric hiển thị trên thang nguyên `0–100`; buổi V1 cũ tự quy đổi khi hiển thị mà không sửa bản ghi gốc.
4. **Phỏng vấn song ngữ VI / EN:** Câu hỏi, gợi ý, nhận xét AI, đáp án chuẩn và giọng đọc tuân theo ngôn ngữ buổi đã chọn; ứng viên trả lời bằng ngôn ngữ bất kỳ đều hợp lệ.
5. **Avatar 3D nhép môi không cần API key:** TalkingHead.js + Piper TTS Web (ONNX) + HeadAudio chạy phía trình duyệt, 4 trạng thái (`idle`, `speaking`, `listening`, `thinking`), lazy-load hoàn toàn khi bật, có phương án fallback rõ ràng.
6. **Giao diện chuyên nghiệp, tối giản:** Tái thiết kế 6 màn hình/khối chính đạt WCAG AA, đủ 5 trạng thái (`Default`, `Loading`, `Empty`, `Error`, `Hover/Focus`), responsive từ `375px` đến `1440px`.

### 1.3 Ngoài phạm vi V2 (Out of scope) **[Chốt]**
- Phân tích CV (PDF), dán JD, kiểm chứng GitHub, hoặc pipeline che PII.
- Đo độ trôi chảy giọng nói (WPM, từ ngập ngừng, tỷ lệ khoảng lặng).
- Avatar video người thật (HeyGen, D-ID…) hoặc dịch vụ TTS trả phí / cần API key (Azure, ElevenLabs, Google Cloud TTS).
- Xoay vòng nhiều Gemini API key hoặc fallback sang nhà cung cấp LLM khác (Groq, OpenAI…).
- Dịch giao diện ứng dụng sang tiếng Anh (i18n UI) — toàn bộ nhãn nút, điều hướng, tiêu đề UI giữ nguyên tiếng Việt.
- Live coding, trình biên dịch, Admin CMS quản lý câu hỏi, xuất PDF, chia sẻ báo cáo công khai, thanh toán/gamification.

### 1.4 Anti-goals (Thất bại nếu xảy ra dù app chạy được) **[Chốt]**
- Lộ `key_points` hoặc đáp án chuẩn ra client trong chế độ **Thi thật** trước khi buổi kết thúc, hoặc trong chế độ **Ôn tập** trước khi câu đó được nộp (kể cả qua Supabase RLS trực tiếp hay network response của `api/`).
- Câu hỏi do AI sinh (`source = 'ai_generated'`) hiển thị lẫn với câu ngân hàng kiểm duyệt mà thiếu nhãn **"Câu do AI tạo"**.
- Khi người dùng tắt Avatar, trình duyệt vẫn tải `three.js`, file avatar GLB hoặc mô hình Piper ONNX làm chậm ứng dụng.
- Mất hoặc làm sai lệch dữ liệu buổi V1 cũ (thang `0–5`) khi nâng cấp lên hiển thị thang `0–100`.
- Hiển thị trích dẫn bị AI bịa hoặc làm mất câu trả lời của người học khi AI lỗi/chậm.

### 1.5 Ghi nhận các điều chỉnh chốt thêm so với bản nháp Design V2
Trong phiên chốt chi tiết Phase 1, người dùng đã quyết định bổ sung/điều chỉnh 5 điểm so với bản nháp `2026-12-04-v2-upgrade-design.md`:
1. **Bỏ giới hạn quota buổi/ngày** cho cả Ôn tập và Thi thật (ghi đè mục 3.3 Design V2 & thay thế `AC-05`), vẫn giữ tối đa `1` buổi `in_progress` toàn hệ thống **[Chốt]**.
2. **Bỏ qua câu ở chế độ Ôn tập** đi thẳng sang câu kế tiếp (nhận `0/100`, xem đáp án ở báo cáo cuối; mỗi câu Ôn tập nộp 1 lần) **[Chốt]**.
3. **Nút Gợi ý ở chế độ Ôn tập** chỉ gắn nhãn `"Đã dùng gợi ý"`, không trừ điểm; nội dung gợi ý lưu sẵn (`hint_vi`/`hint_en` cùng câu hỏi, câu AI sinh cũng tạo sẵn gợi ý lúc sinh câu) **[Chốt]**.
4. **Câu do AI sinh cho kỹ năng tự gõ** vẫn lưu vào DB gắn với phiên/người dùng (để giữ F5, chấm nhất quán và lưu báo cáo/lịch sử) nhưng **không tái sử dụng sang buổi sau** — buổi mới chọn kỹ năng tự gõ sẽ sinh câu mới (tinh chỉnh mục 3.2 Design V2) **[Chốt]**.
5. **Thang 100 đồng nhất** cho điểm tổng, điểm từng câu và cả 3 tiêu chí rubric; **Delta Lịch sử** so với buổi Thi thật liền trước **cùng Vị trí – Mức độ** **[Chốt]**.

---

## 2. Kiến trúc thực thi & Các phương án đã cân nhắc (Approaches)

### 2.1 Nguồn câu hỏi (Ngân hàng 12 kỹ năng + Kỹ năng mở rộng)
| Phương án | Cách vận hành | Ưu / Nhược | Quyết định |
| --- | --- | --- | --- |
| **A — Chỉ ngân hàng soạn sẵn** | Toàn bộ câu hỏi lấy từ DB seed cố định. | Độ chính xác cao, kiểm duyệt trước, nhưng cứng nhắc khi người học muốn ôn công nghệ ngoài danh sách. | Loại |
| **B — Gemini sinh 100%** | Mỗi buổi gọi Gemini sinh toàn bộ đề & đáp án. | Mở rộng vô hạn nhưng đáp án dễ thiếu ổn định, tốn latency/chi phí và dễ trùng lặp. | Loại |
| **C — Kết hợp (Hybrid)** | 12 kỹ năng cốt lõi dùng ngân hàng soạn sẵn & kiểm duyệt (~240 câu song ngữ VI/EN + `key_points` + `hint`). Kỹ năng tự gõ ngoài danh sách do server gọi Gemini sinh riêng cho buổi đó, lưu DB gắn `source = 'ai_generated'` và hiện nhãn **"Câu do AI tạo"**. | Giữ độ tin cậy cao cho 12 kỹ năng trọng tâm, vẫn mở rộng linh hoạt có minh bạch nguồn gốc. | **[Chốt]** |

### 2.2 Giọng đọc & Avatar 3D nhép môi
| Phương án | Cách vận hành | Ưu / Nhược | Quyết định |
| --- | --- | --- | --- |
| **Cloud TTS (Azure / Google Cloud / ElevenLabs)** | Server/client gọi dịch vụ TTS trả phí có viseme. | Giọng tự nhiên, khớp môi tốt nhưng bắt buộc API key & phát sinh chi phí. | Loại **[Chốt]** |
| **A — Web Speech API + nhép môi ước lượng** | Dùng `window.speechSynthesis` kết hợp hoạt ảnh mở miệng theo nhịp chữ/thời gian. | Nhẹ, rủi ro kỹ thuật thấp, nhưng khẩu hình không khớp âm thanh thực. | **Phương án Fallback** |
| **B — TalkingHead.js + Piper TTS Web (ONNX) + HeadAudio** | Chạy hoàn toàn trên trình duyệt: Piper ONNX tổng hợp âm thanh `vi_VN`/`en_US`, HeadAudio phân tích audio thành viseme thực, TalkingHead.js dựng avatar GLB nhép môi. Toàn bộ được lazy-load chỉ khi bật Avatar. | Khớp môi theo âm thanh thực, 0 API key, không gửi audio lên server; nhược điểm là lần tải đầu ~20–60MB (cần cache trình duyệt) và cần **spike throwaway ở Phase 2a** chứng minh hoạt động với `vi_VN`. | **[Chốt] (kèm cổng Fallback → A nếu spike thất bại sau 3 lần thử & người dùng duyệt)** |

### 2.3 Phân ranh giới đọc/ghi & bảo mật dữ liệu (kế thừa + siết chặt cho V2)
- `question_key_points` (gồm đáp án chuẩn / `key_points` / câu trả lời mẫu song ngữ) và `turn_gradings` tiếp tục bị **`REVOKE ALL`** với `anon` và `authenticated`.
- Mọi thao tác tạo phiên, lấy gợi ý Ôn tập, nộp câu trả lời, nhận đáp án Ôn tập sau khi nộp, bỏ qua, hủy/kết thúc buổi, chấm lại và sinh câu AI đều đi qua Vercel Serverless Functions trong `api/` xác thực Supabase Bearer JWT.
- **Luật mở khóa đáp án (`key_points` / câu trả lời mẫu):**
  - Chế độ **Ôn tập (`practice`)**: chỉ trả đáp án chuẩn qua `api/` cho **đúng câu hỏi đó** khi đồng thời thỏa 3 điều kiện: `(1) session.user_id === jwt.userId`, `(2) session.mode === 'practice'`, `(3) session_question.status === 'answered'` (đã nộp). Các câu chưa nộp (`pending`/`in_progress`) hoặc bị bỏ qua (`skipped`) không trả đáp án giữa buổi; khi buổi kết thúc (`completed`/`ended_early`), báo cáo cuối buổi trả đủ đáp án của cả `N` câu.
  - Chế độ **Thi thật (`exam`)**: tuyệt đối không trả điểm, nhận xét hay đáp án trong suốt lúc `session.status === 'in_progress'`. Chỉ trả đáp án cùng báo cáo khi `session.status IN ('completed', 'ended_early')` và `session.user_id === jwt.userId`.

---

## 3. Các luồng chính & User Stories V2

### 3.1 5 luồng chính đầu-cuối

#### Luồng 1: Đăng nhập / Đăng ký (`/auth`)
Giữ nguyên cơ chế V1 (Email + Mật khẩu và Google OAuth khi provider được bật qua Supabase Auth; điều hướng bảo vệ route như `AC-01`–`AC-03`), cập nhật giao diện theo phong cách tối giản chuyên nghiệp V2.

#### Luồng 2: Thiết lập buổi phỏng vấn mới (`/setup`)
1. Người dùng đã đăng nhập vào `/setup`: hệ thống tải kiểm tra xem có buổi `in_progress` nào không (tối đa 1 buổi toàn hệ thống; `grading_failed` không chặn). Không hiển thị hay chặn theo quota ngày.
   - *Nếu đang có buổi `in_progress`:* hiển thị banner nêu rõ chế độ (Ôn tập/Thi thật), vị trí/kỹ năng, tiến độ và nút **"Làm tiếp buổi đang dở"**, đồng thời vô hiệu hóa nút bắt đầu buổi mới.
2. Người dùng cấu hình buổi:
   - Chọn **Vị trí** (`Frontend` / `Backend` / `Fullstack` / `Mobile` / `DevOps`): hệ thống tự **gợi ý chọn sẵn** nhóm kỹ năng tương ứng nhưng **không khóa** — người dùng được bỏ chọn, chọn kỹ năng bất kỳ trong 12 kỹ năng hoặc gõ thêm kỹ năng ngoài danh sách.
   - Chọn **1 đến `min(4, N)` kỹ năng** (tối đa 4 kỹ năng cho buổi 5/7 câu, tối đa 3 kỹ năng cho buổi 3 câu để mọi kỹ năng đã chọn đều có ít nhất 1 câu — nếu đổi sang 3 câu khi đang chọn 4 kỹ năng, UI báo nhắc bỏ bớt 1 kỹ năng và khóa nút bắt đầu; `POST /api/sessions` chặn `400` khi `K < 1` hoặc `K > min(4, N)`) **[Đề xuất mặc định]**.
   - Chọn **Mức độ** (`Intern` / `Fresher`), **Số câu chính** (`3` / `5` mặc định / `7`), **Chế độ** (`Ôn tập` / `Thi thật`), **Ngôn ngữ phỏng vấn** (`Tiếng Việt` / `English`), và công tắc **Avatar & giọng đọc 3D** (mặc định bật).
   - Xem dòng cảnh báo tham khảo cố định (AI Disclaimer nguyên văn Spec V1).
3. Bấm **"Bắt đầu phỏng vấn"** → gọi `POST /api/sessions`:
   - Backend xác thực JWT, kiểm tra không có phiên `in_progress` (`409`), validate `1..4` kỹ năng, chia đều `N` câu cho các kỹ năng đã chọn (phần dư ưu tiên kỹ năng chọn trước).
   - Với kỹ năng thuộc 12 kỹ năng chuẩn: chọn ngẫu nhiên không trùng ưu tiên câu người dùng chưa gặp (theo cặp kỹ năng–mức độ, có bản nội dung đúng ngôn ngữ `vi`/`en`).
   - Với kỹ năng tự gõ ngoài danh sách: gọi Gemini sinh đủ số câu được phân bổ (đúng ngôn ngữ buổi, kèm `key_points` và `hint`), lưu vào DB gắn `source = 'ai_generated'` và `created_by = userId`, không tái sử dụng sang buổi sau.
   - Trả về phiên `in_progress` cùng câu hỏi đầu tiên (chưa kèm `hint`, chưa kèm `key_points`, có cờ nguồn để UI hiện nhãn **"Câu do AI tạo"** nếu là câu AI sinh) → chuyển tới `/sessions/:id`.

#### Luồng 3A: Phiên phỏng vấn — Chế độ Ôn tập (`/sessions/:id`, `mode = 'practice'`)
1. Tại màn Phỏng vấn, hiển thị header gồm Chế độ (`Ôn tập`), Ngôn ngữ (`VI`/`EN`), Kỹ năng của câu hiện tại, Mức độ, tiến độ `Câu k/N`, công tắc bật/tắt Avatar, và nhãn **"Câu do AI tạo"** (nếu câu có `source = 'ai_generated'`). Không có chỉ báo follow-up vì Ôn tập không có follow-up.
2. Nếu Avatar đang bật: lazy-load module Avatar 3D + Piper TTS + HeadAudio (hiển thị tiến trình tải lần đầu), Avatar chuyển trạng thái `speaking` và đọc câu hỏi bằng ngôn ngữ buổi (`vi_VN` hoặc `en_US`) kèm nhép môi. Nếu Avatar tắt: giữ nút 🔊/🎤 Web Speech API (`AC-30`–`AC-33`) và không tải tài nguyên 3D/Piper.
3. **Trước khi nộp câu hiện tại:**
   - Người học có thể bấm nút **"Gợi ý"** → gọi `api/` lấy gợi ý ngắn đã lưu sẵn (đúng ngôn ngữ buổi), backend đánh dấu `hint_used = true` cho câu đó (không trừ điểm), UI hiển thị hộp gợi ý và gắn nhãn **"Đã dùng gợi ý"**.
   - Người học nhập câu trả lời (văn bản hoặc 🎤) và bấm **"Gửi câu trả lời"** (vẫn chặn nếu `< 10` ký tự sau khi trim).
   - Backend lưu `turn` vào Postgres trước, gọi Gemini chấm 1 lần theo ngôn ngữ buổi (không sinh follow-up), xác thực trích dẫn nguyên văn (retry 1 lần nếu sai trích dẫn trong ngân sách), chốt câu đó ngay.
4. **Ngay sau khi nộp thành công:**
   - UI hiển thị **Thẻ kết quả Ôn tập** ngay trong phiên gồm: điểm câu `/100`, điểm 3 tiêu chí `/100`, nhãn **"Đã dùng gợi ý"** (nếu có), nhận xét kèm trích dẫn nguyên văn, và **Đáp án chuẩn (`key_points` / câu trả lời mẫu)** đúng ngôn ngữ buổi.
   - Câu này đã khóa (chỉ nộp 1 lần); người học đọc xong bấm nút **"Câu tiếp theo"** (hoặc **"Xem báo cáo tổng hợp"** nếu là câu thứ `N`).
5. **Nhánh Bỏ qua câu / Hủy buổi / Kết thúc sớm / Lỗi AI:**
   - Bấm **"Bỏ qua câu"**: không gọi Gemini, đánh dấu câu `skipped` (`0/100`), **đi thẳng sang câu kế tiếp** (không hiện đáp án giữa buổi; nếu bỏ qua câu `N` khi `M = 0` vẫn áp dụng hộp thoại xác nhận hủy `AC-29`).
   - Lỗi/chậm AI (`> 8s` hiện thông báo chờ; timeout `25s`): giữ nguyên câu trả lời đã lưu, hiện 2 nút **"Thử lại"** (idempotent qua `retryTurnId`) và **"Bỏ qua chấm ngay & sang câu tiếp"** (đánh dấu `ungraded` để chấm bù cuối buổi).
   - Chưa trả lời câu nào (`M = 0`) → chỉ hiện **"Hủy buổi"** (`cancelled`, không hiện Lịch sử). Đã trả lời `≥ 1` câu → chỉ hiện **"Kết thúc sớm"** (`ended_early` + mở báo cáo tổng hợp).

#### Luồng 3B: Phiên phỏng vấn — Chế độ Thi thật (`/sessions/:id`, `mode = 'exam'`)
1. Giữ trọn vẹn kỷ luật phỏng vấn thật từ Spec V1:
   - **Ẩn hoàn toàn** điểm số, nhận xét, gợi ý và đáp án chuẩn trong suốt phiên (không có nút Gợi ý).
   - Tối đa `2` câu hỏi tiếp nối (follow-up) cho mỗi câu chính (theo đúng ngôn ngữ buổi `vi`/`en`), hiển thị chỉ báo `Follow-up k/2` và phân biệt **"Câu hỏi chính"** vs **"Câu hỏi tiếp nối"**.
   - Câu hỏi do AI sinh hiển thị nhãn **"Câu do AI tạo"**.
   - Tích hợp Avatar 3D (4 trạng thái `idle`/`speaking`/`listening`/`thinking`) hoặc 🔊/🎤 khi tắt Avatar.
2. Toàn bộ luật `< 10` ký tự, lạc đề nhắc 1 lần, F5 khôi phục từ Postgres, bỏ qua câu, Hủy buổi (`M = 0`), Kết thúc sớm (`M ≥ 1`), xác nhận `AC-29`, lỗi AI (`Thử lại` / `Bỏ qua follow-up & sang câu tiếp`), chấm bù `ungraded` và fallback `grading_failed` giữ nguyên như V1, với ngôn ngữ câu hỏi/follow-up tuân theo ngôn ngữ buổi.
3. Khi hoàn tất câu `N` hoặc Kết thúc sớm → tổng hợp điểm theo công thức `50/25/25`, chuyển sang `/reports/:id`.

#### Luồng 4: Xem Báo cáo buổi phỏng vấn (`/reports/:id`)
1. Hiển thị AI Disclaimer nguyên văn ở đầu trang; badge **Chế độ** (`Ôn tập` / `Thi thật`), **Ngôn ngữ** (`VI` / `EN`), **Vị trí & Kỹ năng đã chọn**, **Trạng thái** (`Hoàn thành` / `Kết thúc sớm`).
2. **Điểm số thang 100:** Điểm tổng `XX / 100`, tỷ lệ hoàn thành `M/N câu`, và 3 thẻ tiêu chí rubric (`Độ đúng kỹ thuật`, `Cấu trúc`, `Ví dụ cụ thể`) hiển thị đồng nhất trên thang `0–100` (với buổi V1 cũ tự quy đổi `× 20` làm tròn nguyên khi hiển thị).
3. **Danh sách chi tiết `N` câu chính:**
   - Hiển thị kỹ năng của câu, nhãn **"Câu do AI tạo"** (nếu `source = 'ai_generated'`), nhãn **"Đã dùng gợi ý"** (nếu buổi Ôn tập có mở gợi ý), điểm câu `/100`, điểm 3 tiêu chí `/100`, nhận xét + trích dẫn nguyên văn gốc (hoặc nhãn `unverified` / `missing_content` / `skipped`), và mục mở rộng xem toàn bộ các lượt trả lời gốc.
   - **Điểm mới quan trọng ở V2:** hiển thị **Đáp án chuẩn (`key_points` / câu trả lời mẫu)** cho **từng câu** trên màn Báo cáo của **cả Thi thật lẫn Ôn tập** (chỉ tải qua `api/` sau khi buổi đã `completed`/`ended_early`).
4. Giữ nguyên cảnh báo độ tin cậy trích dẫn mức câu (`≥ 2/3` `unverified`), banner `< 70%` kèm nút **"Chấm lại báo cáo"** (tối đa 1 lần thủ công), và trạng thái `Chờ chấm` (`grading_failed`) kèm nút **"Tạo lại báo cáo"**.

#### Luồng 5: Lịch sử & Theo dõi tiến bộ (`/history`)
1. Bộ lọc mở rộng thêm **Chế độ** (`Tất cả` / `Thi thật` / `Ôn tập`) bên cạnh **Vị trí** (`Tất cả` / `Frontend` / `Backend` / `Fullstack` / `Mobile` / `DevOps`) và **Mức độ** (`Tất cả` / `Intern` / `Fresher`).
2. **Biểu đồ xu hướng tiến bộ & Thẻ tổng quan:**
   - **Chỉ tính trên các buổi chế độ `Thi thật` đã kết thúc (`completed`/`ended_early`)** thuộc bộ lọc (các buổi `Ôn tập`, `Đang làm dở`, `Chờ chấm`, `cancelled` bị loại trừ hoàn toàn khỏi biểu đồ tiến bộ và thẻ thống kê điểm thi).
   - Trục Y biểu đồ đường là thang **`0–100`** (gồm Điểm tổng + 3 tiêu chí; buổi V1 cũ tự quy đổi `× 20` làm tròn nguyên).
   - **Delta** so với buổi **Thi thật** liền trước **cùng Vị trí – Mức độ** (hiển thị dạng `+8` / `-4` / `±0` trên thang 100).
   - Tooltip hiển thị ngày, độ dài buổi (`3/5/7 câu`), `M/N`, danh sách kỹ năng và điểm `/100`.
   - Khi có `0` hoặc `1` buổi Thi thật đã kết thúc trong bộ lọc → áp dụng đúng empty state / ghi chú cần ít nhất 2 buổi Thi thật để xem biểu đồ tiến bộ.
3. **Bảng lịch sử buổi:** hiển thị tất cả buổi (loại trừ `cancelled`) gồm cả `Thi thật` và `Ôn tập` (có cột/nhãn phân biệt Chế độ, Ngôn ngữ, Vị trí & Kỹ năng, `M/N`, Điểm `/100` + Delta cho Thi thật, Trạng thái 4 giá trị, và nút hành động `Xem báo cáo` / `Làm tiếp` / `Tạo lại báo cáo`).

### 3.2 User Stories V2

| Mã | User Story | Luồng | AC-V2 liên quan |
| --- | --- | --- | --- |
| **US-V2-01** | Là sinh viên IT, tôi muốn chọn vị trí để được gợi ý kỹ năng và tự tùy chỉnh 1–4 kỹ năng (kể cả kỹ năng ngoài danh sách), chế độ và ngôn ngữ buổi luyện để ôn đúng trọng tâm vị trí ứng tuyển. | Luồng 2 | AC-V2-01, AC-V2-02, AC-V2-03, AC-V2-04, AC-V2-05 |
| **US-V2-02** | Là người tự học, tôi muốn có chế độ Ôn tập có nút Gợi ý (không bị trừ điểm) và thấy ngay nhận xét + đáp án chuẩn sau khi nộp từng câu để sửa lỗ hổng kiến thức ngay lập tức. | Luồng 3A | AC-V2-06, AC-V2-07, AC-V2-08, AC-V2-09 |
| **US-V2-03** | Là ứng viên chuẩn bị thi tuyển, tôi muốn chế độ Thi thật ẩn hoàn toàn điểm/gợi ý/đáp án trong buổi, hỏi follow-up tối đa 2 lượt, rồi cuối buổi mới mở toàn bộ điểm `/100` + đáp án chuẩn để đánh giá năng lực thật. | Luồng 3B, 4 | AC-V2-10, AC-V2-11, AC-V2-12, AC-V2-13 |
| **US-V2-04** | Là người học muốn luyện phỏng vấn bằng tiếng Anh hoặc tiếng Việt, tôi muốn câu hỏi, gợi ý, nhận xét, đáp án và giọng đọc đổi theo ngôn ngữ đã chọn trong khi giao diện vẫn tiếng Việt dễ dùng. | Luồng 2–4 | AC-V2-14, AC-V2-15 |
| **US-V2-05** | Là người học muốn cảm giác đối thoại thực tế mà không cần cấu hình API key TTS, tôi muốn có Avatar 3D biết nói & nhép môi theo âm thanh, và khi tắt Avatar thì ứng dụng không tải thư viện 3D/mô hình giọng nói. | Luồng 2, 3A, 3B | AC-V2-16, AC-V2-17, AC-V2-18, AC-V2-19 |
| **US-V2-06** | Là người học đã có dữ liệu từ V1 và luyện nhiều buổi ở V2, tôi muốn mọi điểm số hiển thị đồng nhất trên thang 100 không làm mất dữ liệu cũ, và Lịch sử tách rõ buổi Ôn tập khỏi biểu đồ tiến bộ Thi thật. | Luồng 4, 5 | AC-V2-20, AC-V2-21, AC-V2-22, AC-V2-23 |
| **US-V2-07** | Là người dùng trên cả máy tính lẫn điện thoại, tôi muốn giao diện tối giản, chuyên nghiệp, rõ ràng mọi trạng thái tải/trống/lỗi và dễ đọc theo chuẩn tương phản WCAG AA. | Toàn bộ | AC-V2-24 |

---

## 4. Luật hai chế độ, Ngân hàng câu hỏi, Thang điểm 100, Ngôn ngữ & Avatar

### 4.1 Bảng so sánh luật hai chế độ **[Chốt]**

| Quy tắc | Chế độ Ôn tập (`practice`) | Chế độ Thi thật (`exam`) |
| --- | --- | --- |
| **Mục tiêu** | Học kiến thức & luyện diễn đạt có phản hồi tức thì. | Mô phỏng phỏng vấn thực chiến & đo tiến bộ. |
| **Nút Gợi ý (`Hint`)** | Có (trước khi nộp câu). Lấy gợi ý lưu sẵn đúng ngôn ngữ qua `api/`. Gắn nhãn `"Đã dùng gợi ý"`, **không trừ điểm**. | Không có. |
| **Follow-up** | Không có (`0` follow-up). | Tối đa `2` follow-up/câu (giữ nguyên luật V1). |
| **Lần nộp mỗi câu** | `1` lần nộp/câu; sau khi nộp hiện ngay điểm `/100`, nhận xét, trích dẫn và **đáp án chuẩn**, rồi bấm **"Câu tiếp theo"**. | `1` câu chính + tối đa `2` lượt trả lời follow-up; ẩn hoàn toàn điểm/nhận xét/đáp án trong suốt buổi. |
| **Bỏ qua câu (`skipped`)** | Nhận `0/100`, đi thẳng sang câu kế tiếp (không hiện đáp án giữa buổi; xem đáp án ở báo cáo cuối). Bỏ qua câu `N` khi `M = 0` kích hoạt modal hủy `AC-29`. | Nhận `0/100`, đi thẳng sang câu kế tiếp. Bỏ qua câu `N` khi `M = 0` kích hoạt modal hủy `AC-29`. |
| **Hủy buổi / Kết thúc sớm** | `M = 0` → chỉ *"Hủy buổi"* (`cancelled`); `M ≥ 1` → chỉ *"Kết thúc sớm"* (`ended_early` + báo cáo). | Giống hệt (`M = 0` → Hủy buổi; `M ≥ 1` → Kết thúc sớm). |
| **Báo cáo cuối buổi** | Tổng hợp điểm `/100`, nhận xét, trích dẫn, nhãn `"Đã dùng gợi ý"` và đáp án chuẩn từng câu. | Đầy đủ điểm `/100`, 3 tiêu chí `/100`, nhận xét, trích dẫn và **đáp án chuẩn từng câu**. |
| **Lịch sử & Biểu đồ** | Lưu trong bảng Lịch sử (có lọc chế độ); **KHÔNG** tính vào biểu đồ tiến bộ, thẻ tổng quan Thi thật hay Delta. | Lưu trong bảng Lịch sử và **ĐƯA VÀO** biểu đồ tiến bộ, thẻ tổng quan và Delta. |
| **Quota buổi/ngày** | **Không giới hạn** **[Chốt]**. | **Không giới hạn** **[Chốt]**. |
| **Phiên `in_progress` đồng thời** | Tối đa **1 buổi `in_progress` toàn hệ thống** tại một thời điểm (chung cho cả 2 chế độ; `grading_failed` không chặn) **[Đề xuất mặc định]**. | Tối đa **1 buổi `in_progress` toàn hệ thống** tại một thời điểm. |

### 4.2 Ngân hàng câu hỏi 12 kỹ năng + Câu hỏi do AI sinh

#### Danh sách 12 kỹ năng chuẩn **[Chốt]**
1. `JavaScript/TypeScript`
2. `React`
3. `HTML/CSS`
4. `Java`
5. `C#/.NET`
6. `Python`
7. `C++`
8. `SQL & CSDL`
9. `Node.js/REST API`
10. `Git`
11. `Docker & CI/CD`
12. `OOP & Cấu trúc dữ liệu`

#### Gợi ý kỹ năng mặc định theo 5 Vị trí **[Đề xuất mặc định]**
*(Vị trí chỉ tự động chọn sẵn tập gợi ý bên dưới để tiện thao tác, **không khóa** — người dùng được chọn/bỏ chọn tự do trong giới hạn 1–4 kỹ năng.)*
- **Frontend:** `JavaScript/TypeScript`, `React`, `HTML/CSS`
- **Backend:** `Node.js/REST API`, `SQL & CSDL`, `OOP & Cấu trúc dữ liệu`
- **Fullstack:** `JavaScript/TypeScript`, `React`, `Node.js/REST API`, `SQL & CSDL`
- **Mobile:** `JavaScript/TypeScript`, `OOP & Cấu trúc dữ liệu`, `Git` *(người dùng có thể gõ thêm `Flutter`, `React Native`, `Kotlin`, `Swift`)*
- **DevOps:** `Docker & CI/CD`, `Git`, `Python`, `SQL & CSDL`

#### Quy mô & Quy trình kiểm duyệt ngân hàng chuẩn **[Chốt]**
- **Tối thiểu ~240 câu chuẩn:** 12 kỹ năng × 2 mức (`Intern`, `Fresher`) × **≥ 10 câu/cặp**.
- Mỗi câu chuẩn gồm đủ **2 ngôn ngữ (`vi` & `en`)** cho: nội dung câu hỏi (`prompt`), gợi ý ngắn (`hint` — không lộ trọn đáp án), và đáp án chuẩn (`key_points` + câu trả lời mẫu ngắn gọn — lưu server-only).
- **Quy trình duyệt:** Agent soạn bản nháp → người dùng rà soát & duyệt chuyên môn trước khi seed vào Supabase Postgres.
- **Bảo toàn dữ liệu V1:** 120 câu hỏi hiện có của V1 được ánh xạ sang 12 kỹ năng tương ứng nếu khớp nội dung; **tuyệt đối không xóa** bất kỳ câu hỏi V1 nào để bảo toàn toàn vẹn khóa ngoại của các buổi lịch sử cũ.

#### Thuật toán phân bổ `N` câu cho `K` kỹ năng đã chọn (`1 ≤ K ≤ min(4, N)`, `N ∈ {3, 5, 7}`) **[Đề xuất-đã duyệt]**
- Ràng buộc chọn kỹ năng: người dùng chọn từ `1` đến `min(4, N)` kỹ năng (tối đa `3` kỹ năng khi `N = 3`, tối đa `4` kỹ năng khi `N ∈ {5, 7}`) để bảo đảm **mọi kỹ năng đã chọn đều nhận tối thiểu `1` câu**. Nếu đang chọn `4` kỹ năng (ví dụ mặc định của `Fullstack`/`DevOps`) rồi chuyển `Số câu` sang `3`, UI giữ nguyên danh sách đang chọn, hiển thị nhắc tại chỗ *"Buổi 3 câu chỉ chọn tối đa 3 kỹ năng — hãy bỏ bớt 1 kỹ năng"* và vô hiệu hóa nút bắt đầu cho tới khi `K ≤ 3` (`POST /api/sessions` trả `400` nếu `K > min(4, N)`) **[Đề xuất mặc định]**.
- Phân bổ câu: mỗi kỹ năng nhận cơ bản `base = floor(N / K)` câu; `rem = N % K` câu dư được cộng thêm `+1` lần lượt cho `rem` kỹ năng được chọn **sớm nhất** theo thứ tự người dùng chọn.
  - Ví dụ: `N = 5`, chọn 3 kỹ năng `[React, SQL, Git]` → phân bổ `[2, 2, 1]`.
  - Ví dụ: `N = 7`, chọn 4 kỹ năng `[A, B, C, D]` → phân bổ `[2, 2, 2, 1]`.
- Trong từng kỹ năng chuẩn: chọn ngẫu nhiên không trùng từ câu người dùng chưa gặp trước, chỉ lấy lại câu đã gặp khi số câu chưa gặp không đủ.

#### Kỹ năng tự gõ ngoài danh sách (AI-generated) **[Chốt]**
- Người dùng có thể gõ kỹ năng ngoài 12 kỹ năng chuẩn (nằm trong tổng giới hạn `1..min(4, N)` kỹ năng; validate độ dài chuỗi hợp lệ `1..40` ký tự ở cả UI và `api/`, tránh chuỗi trống/rác).
- **Trần số câu AI sinh mỗi buổi:** Cho phép tối đa toàn bộ **`N` câu (tối đa `7` câu/buổi)** đều là câu AI sinh để các vai trò như Mobile (`Flutter`, `Kotlin`, `Swift`) có thể luyện trọn buổi bằng kỹ năng tự gõ; backend gom sinh các câu AI theo batch để kiểm soát số lần gọi Gemini & timeout (chi tiết kỹ thuật ở Phase 3) **[Đề xuất mặc định]**.
- Backend (`api/`) gọi Gemini sinh đúng số câu được phân bổ theo kỹ năng + mức độ + ngôn ngữ buổi, mỗi câu gồm `prompt`, `hint`, `key_points` (server-only).
- Lưu vào DB với cờ bắt buộc `source = 'ai_generated'` và `created_by = userId`, gắn với phiên để đảm bảo F5, chấm điểm nhất quán và hiển thị báo cáo/lịch sử.
- **Không tái sử dụng sang buổi sau:** buổi mới chọn lại kỹ năng tự gõ sẽ sinh câu mới **[Chốt]**.
- **Nhãn minh bạch bắt buộc:** Mọi câu `source = 'ai_generated'` phải hiển thị rõ nhãn **"Câu do AI tạo"** ở cả màn Phỏng vấn và màn Báo cáo.

### 4.3 Ngôn ngữ phỏng vấn (VI / EN) **[Đề xuất-đã duyệt]**
- Hai giá trị hợp lệ: `vi` (Tiếng Việt — mặc định) và `en` (English).
- **Áp dụng cho:** nội dung câu hỏi chính, câu hỏi follow-up, gợi ý Ôn tập, nhận xét AI, đáp án chuẩn hiển thị và giọng đọc Avatar / Web Speech API (`vi-VN` hoặc `en-US`).
- **Không áp dụng cho UI:** toàn bộ nhãn nút, tiêu đề, thông báo hệ thống, điều hướng vẫn bằng tiếng Việt.
- **Ngôn ngữ bài làm của ứng viên:** Người học được phép trả lời bằng tiếng Việt, tiếng Anh hoặc kết hợp cả hai trong cả buổi `vi` và buổi `en`; AI chấm dựa trên độ đúng kỹ thuật, cấu trúc và ví dụ mà không phạt việc pha thuật ngữ hay ngôn ngữ.
- **Xác thực trích dẫn song ngữ:** Thuật toán chuẩn hóa (Unicode NFC, gộp `\s+`, lowercase, bỏ dấu câu/ký hiệu đầu-cuối, ánh xạ vị trí nguyên văn) áp dụng thống nhất cho cả tiếng Việt (kể cả NFD) và tiếng Anh (dấu nháy đơn/kép, dấu gạch nối, cú pháp code).

### 4.4 Avatar 3D & Giọng đọc phía trình duyệt **[Chốt]**
- **Ngăn xếp mục tiêu (Phương án B):**
  - **TalkingHead.js** (`@met4citizen/talkinghead`): dựng avatar 3D định dạng GLB (sử dụng mô hình mẫu mã nguồn mở của TalkingHead có blend shapes khẩu hình).
  - **Piper TTS Web** (ONNX Runtime Web): chạy trực tiếp trong trình duyệt với mô hình giọng `vi_VN` (buổi Tiếng Việt) và `en_US` (buổi English) — **0 API key, 0 audio gửi lên server**.
  - **HeadAudio** (`@met4citizen/headaudio`): phân tích luồng âm thanh đầu ra từ Piper thành viseme để nhép môi đồng bộ theo thời gian thực.
- **4 trạng thái Avatar bắt buộc:**
  1. `idle` — Chờ người học đọc/suy nghĩ.
  2. `speaking` — Đang phát âm thanh câu hỏi chính hoặc follow-up kèm nhép môi.
  3. `listening` — Khi người học bật mic 🎤 để trả lời bằng giọng nói.
  4. `thinking` — Khi hệ thống đang gửi câu trả lời và chờ AI xử lý.
- **Lazy-loading & Cache:**
  - Khi công tắc Avatar ở trạng thái **TẮT** (từ Setup hoặc tắt trong buổi): ứng dụng **tuyệt đối không tải** `three.js`, `@met4citizen/talkinghead`, `@met4citizen/headaudio`, file `.glb`, hay mô hình ONNX của Piper (0 network request tới các tài nguyên này). Màn Phỏng vấn tự động dùng lại nút 🔊/🎤 Web Speech API của V1 (`AC-30`–`AC-33`).
  - Khi công tắc Avatar ở trạng thái **BẬT**: chỉ tải lười (dynamic import / chunk riêng) khi vào màn Phỏng vấn; hiển thị thanh/trạng thái tiến trình tải ở lần đầu và lưu cache trình duyệt (Cache Storage / IndexedDB) để các buổi sau không phải tải lại 20–60MB.
  - Nếu thiết bị không hỗ trợ WebGL hoặc tải mô hình lỗi → hiển thị thông báo nhẹ, tự chuyển về chế độ không Avatar (giữ 🔊/🎤 hoạt động bình thường) mà không làm gián đoạn buổi phỏng vấn.
- **Điều kiện Fallback từ Phương án B → Phương án A (cổng Phase 2a Spike):**
  - Trước khi triển khai chính thức, Phase 2a thực hiện spike throwaway kiểm chứng: (1) Piper `vi_VN` & `en_US` phát âm được trong trình duyệt, (2) HeadAudio nhép môi khớp audio Piper trên TalkingHead.
  - Nếu (1) hoặc (2) thất bại sau 3 lần thử → **DỪNG và hỏi người dùng** để chuyển sang Phương án A (Web Speech API + nhép môi ước lượng theo nhịp chữ) và cập nhật mục này của spec.

---

## 5. Rubric 18 mốc, Quy đổi thang 100 & Dẫn chứng nguyên văn

### 5.1 Rubric chấm điểm cốt lõi (giữ nguyên 18 mốc 0–5 từ Spec V1)
Backend tiếp tục chấm bằng rubric 3 tiêu chí nguyên `0–5` (giữ nguyên toàn bộ 18 mốc anchor tại mục 5.1 của `docs/specs/spec-13-interview-mvp.md`) với trọng số:
- **Độ đúng kỹ thuật (`accuracy`):** 50%
- **Cấu trúc trình bày (`structure`):** 25%
- **Ví dụ cụ thể (`examples`):** 25%

### 5.2 Công thức tính & quy đổi hiển thị thang 100 **[Chốt]**
Với buổi gồm `N` câu chính (`N ∈ {3, 5, 7}`):
- **Điểm gốc 0–5 ở từng câu `i`:**
  - Câu `skipped`: `accuracy_i = 0, structure_i = 0, examples_i = 0, score_i = 0.0`.
  - Câu `answered`: `score_i = 0.50 × accuracy_i + 0.25 × structure_i + 0.25 × examples_i`.
- **Điểm gốc 0–5 cấp buổi:**
  - `avg_accuracy_5 = (∑ accuracy_i) / N`
  - `avg_structure_5 = (∑ structure_i) / N`
  - `avg_examples_5 = (∑ examples_i) / N`
  - `total_score_5 = (∑ score_i) / N`
- **Quy đổi hiển thị đồng nhất sang thang 100 (số nguyên `0–100`):**
  - `display_score_100(x_on_5) = Math.round(x_on_5 * 20)`
  - Áp dụng đồng nhất cho: **Điểm tổng buổi**, **Điểm từng câu**, **3 điểm tiêu chí cấp buổi**, và **3 điểm tiêu chí từng câu** (`0, 20, 40, 60, 80, 100`).
  - Ví dụ: buổi V1 cũ có `total_score = 3.8` → hiển thị **`76 / 100`**; câu có `(4, 3, 2)` → `score_i = 3.25` → hiển thị **`65 / 100`** (với 3 tiêu chí hiển thị `80`, `60`, `40`).
  - **Không sửa dữ liệu cũ:** Các bản ghi V1 đã lưu trong Supabase Postgres giữ nguyên giá trị `0–5` gốc, chỉ quy đổi bằng hàm thuần `toScore100` khi hiển thị ở Báo cáo, Lịch sử và Biểu đồ.
  - **Lưu ý dùng gợi ý ở Ôn tập:** `hint_used = true` **không** làm thay đổi công thức điểm, chỉ gắn nhãn `"Đã dùng gợi ý"`.

### 5.3 Quy tắc dẫn chứng nguyên văn & Xử lý lỗi AI (kế thừa V1)
- Giữ nguyên 100% quy tắc trích dẫn nguyên văn ở Spec V1 mục 5.3 (bắt buộc trích nguyên văn từ lượt trả lời của câu đó; ngoại lệ `skipped` và `missing_content` mức điểm gốc `0–1`; thuật toán chuẩn hóa Unicode NFC → gộp `\s+` → lowercase → bỏ dấu câu đầu/cuối → ánh xạ span về chuỗi gốc; retry tối đa 1 lần trong ngân sách gọi; loại bỏ trích dẫn sai và gắn `unverified`; cảnh báo mức câu khi `≥ 2/3` `unverified`; banner `< 70%` + nút *"Chấm lại báo cáo"* tối đa 1 lần thủ công).
- Giữ nguyên quy tắc bảo vệ bài làm khi AI chậm/lỗi (lưu `turns` trước khi gọi Gemini, thông báo chờ sau `> 8s`, timeout `25s` lượt trả lời / `45s` chấm lại, retry 1 lần với `429`/`503`, `retryTurnId` idempotent, fallback `grading_failed`).

---

## 6. Tiêu chí nghiệm thu V2 (Acceptance Criteria — `AC-V2`)

| Mã AC | Luồng | Tiêu chí (Given / When / Then) |
| --- | --- | --- |
| **AC-V2-01** | Luồng 2 (Setup) | **Given** người dùng đã đăng nhập mở `/setup`, **When** chọn một trong 5 vị trí (`Frontend`, `Backend`, `Fullstack`, `Mobile`, `DevOps`), **Then** hệ thống tự động gợi ý chọn sẵn nhóm kỹ năng tương ứng mà không khóa danh sách, cho phép người dùng tự do thêm/bỏ để chọn từ `1` đến `min(4, N)` kỹ năng (chặn bắt đầu ở UI & `400` ở API khi `< 1` hoặc `> min(4, N)`, gồm cả khi đổi sang `N = 3` lúc đang chọn `4` kỹ năng), cùng đầy đủ lựa chọn Mức độ (`Intern`/`Fresher`), Số câu (`3`/`5` mặc định/`7`), Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`Tiếng Việt`/`English`), công tắc Avatar (mặc định bật) và AI Disclaimer nguyên văn. |
| **AC-V2-02** | Luồng 2 (Setup) | **Given** người dùng đã tạo nhiều buổi trong cùng ngày UTC+7 (kể cả `≥ 5` buổi), **When** không có buổi nào đang `in_progress` và bấm *"Bắt đầu phỏng vấn"* ở chế độ Ôn tập hoặc Thi thật, **Then** màn Setup không hiển thị chỉ báo giới hạn lượt ngày, nút bắt đầu không bị khóa vì quota và `POST /api/sessions` tạo phiên mới thành công (không trả `429 DAILY_QUOTA_EXCEEDED`). |
| **AC-V2-03** | Luồng 2 (Setup) | **Given** người dùng đang có 1 buổi `in_progress` (ở chế độ Ôn tập hoặc Thi thật), **When** mở `/setup` hoặc gọi `POST /api/sessions`, **Then** màn Setup hiện banner buổi đang dở (ghi rõ chế độ, vị trí/kỹ năng, tiến độ) kèm nút *"Làm tiếp buổi đang dở"*, vô hiệu hóa nút tạo buổi mới và API trả `409`; buổi `grading_failed` vẫn không chặn tạo buổi mới. |
| **AC-V2-04** | Luồng 2 (Câu hỏi) | **Given** ngân hàng chuẩn có đủ `12 kỹ năng × 2 mức × ≥ 10 câu` (song ngữ VI+EN kèm `key_points` & `hint`) và người dùng chọn `K` kỹ năng (`1 ≤ K ≤ min(4, N)`) với `N ∈ {3, 5, 7}` câu, **When** `POST /api/sessions` khởi tạo phiên, **Then** phiên nhận đúng `N` câu không trùng được chia đều theo công thức `floor(N/K)` (phần dư `+1` ưu tiên kỹ năng chọn trước, mọi kỹ năng đều nhận `≥ 1` câu), ưu tiên câu người dùng chưa từng gặp trong cùng kỹ năng–mức độ, và không trả `key_points` hay `hint` trong payload khởi tạo. |
| **AC-V2-05** | Luồng 2, 3, 4 (AI-generated) | **Given** người dùng gõ thêm kỹ năng ngoài danh sách 12 kỹ năng chuẩn (trong giới hạn tổng `1..min(4, N)` kỹ năng, kể cả chọn 100% kỹ năng tự gõ với tối đa `N ≤ 7` câu), **When** tạo phiên phỏng vấn, **Then** backend gọi Gemini sinh đúng số câu được phân bổ (kèm `hint` và `key_points` server-only), lưu vào DB với `source = 'ai_generated'` và `created_by = user_id`, hiển thị rõ nhãn **"Câu do AI tạo"** ở cả màn Phỏng vấn và Báo cáo; khi người dùng tạo buổi mới khác cùng kỹ năng tự gõ đó, hệ thống sinh câu mới thay vì tái sử dụng câu AI của buổi trước. |
| **AC-V2-06** | Luồng 3A (Ôn tập — Gợi ý) | **Given** người dùng đang ở một câu chưa nộp (`in_progress`) trong buổi chế độ **Ôn tập**, **When** bấm nút **"Gợi ý"**, **Then** `api/` xác thực JWT + sở hữu + chế độ `practice`, trả về gợi ý ngắn đã lưu sẵn đúng ngôn ngữ buổi (không gọi Gemini thêm và không lộ toàn bộ `key_points`), lưu `hint_used = true`, UI hiển thị hộp gợi ý và nhãn **"Đã dùng gợi ý"**; điểm của câu sau khi nộp không bị trừ. |
| **AC-V2-07** | Luồng 3A (Ôn tập — Đáp án sau khi nộp) | **Given** người dùng đang làm buổi chế độ **Ôn tập**, **When** truy vấn trực tiếp Supabase hoặc gọi endpoint đáp án trước khi nộp câu (hoặc với câu thuộc người dùng khác), **Then** `question_key_points` bị từ chối quyền `SELECT` (`42501`) và API từ chối (`403`/`404`/`409`) không trả đáp án; **When** người dùng nộp câu trả lời hợp lệ (`≥ 10` ký tự) cho câu đó, **Then** backend lưu `turn`, chấm 1 lần không sinh follow-up, khóa câu (1 lần nộp) và trả ngay điểm `/100`, nhận xét + trích dẫn nguyên văn và **đáp án chuẩn** kèm nút **"Câu tiếp theo"**. |
| **AC-V2-08** | Luồng 3A (Ôn tập — Bỏ qua) | **Given** người dùng đang ở câu chưa nộp trong buổi chế độ **Ôn tập**, **When** bấm **"Bỏ qua câu"**, **Then** không gọi Gemini, câu được đánh dấu `skipped` (`0/100`), không hiển thị đáp án ngay mà chuyển thẳng sang câu kế tiếp (hoặc hỏi xác nhận hủy `AC-29` nếu là câu `N` khi `M = 0`); đáp án của câu bỏ qua vẫn xem được ở Báo cáo cuối buổi. |
| **AC-V2-09** | Luồng 3A (Ôn tập — Không follow-up) | **Given** người dùng nộp câu trả lời trong buổi chế độ **Ôn tập**, **When** backend chấm điểm câu đó, **Then** hệ thống luôn chốt câu ngay sau lượt nộp đầu tiên (`followup_count = 0`), không bao giờ sinh câu hỏi tiếp nối. |
| **AC-V2-10** | Luồng 3B (Thi thật — Không lộ đáp án/điểm) | **Given** người dùng đang ở buổi chế độ **Thi thật** (`status = 'in_progress'`), **When** tải phiên, trả lời câu chính hoặc follow-up, hoặc kiểm tra toàn bộ network response từ `api/` và truy vấn trực tiếp Supabase bằng JWT người dùng, **Then** không có nút Gợi ý, không có bất kỳ điểm số, nhận xét, `key_points` hay đáp án chuẩn nào được trả về hoặc hiển thị trong suốt buổi. |
| **AC-V2-11** | Luồng 3B (Thi thật — Follow-up) | **Given** người dùng đang làm buổi chế độ **Thi thật**, **When** nộp câu trả lời hợp lệ (`≥ 10` ký tự), **Then** AI được hỏi tiếp nối tối đa `2` lượt/câu chính (đúng ngôn ngữ buổi), giữ nguyên luật lạc đề nhắc 1 lần (`AC-12`), F5 khôi phục nguyên vẹn (`AC-13`) và khôi phục lỗi AI 2 nút (`AC-17`, `AC-18`). |
| **AC-V2-12** | Luồng 4 (Báo cáo — Đáp án chuẩn sau khi kết thúc) | **Given** buổi **Thi thật** hoặc **Ôn tập** đã chuyển sang trạng thái `completed` hoặc `ended_early`, **When** chủ sở hữu mở `/reports/:id`, **Then** màn Báo cáo hiển thị AI Disclaimer nguyên văn, điểm tổng `/100`, 3 tiêu chí `/100`, tỷ lệ `M/N câu`, điểm & nhận xét + trích dẫn nguyên văn từng câu, nhãn **"Câu do AI tạo"** (nếu có), nhãn **"Đã dùng gợi ý"** (nếu có ở Ôn tập), và **đáp án chuẩn (`key_points` / câu trả lời mẫu)** cho từng câu; người dùng khác gọi endpoint báo cáo/đáp án bị từ chối (`404`/0 bản ghi RLS). |
| **AC-V2-13** | Luồng 4 (Báo cáo — Độ tin cậy trích dẫn & Chờ chấm) | **Given** buổi đã kết thúc có câu `≥ 2/3` tiêu chí `unverified`, hoặc tỷ lệ trích dẫn hợp lệ `< 70%`, hoặc buổi rơi vào trạng thái `grading_failed`, **When** mở `/reports/:id`, **Then** giữ nguyên hành vi cảnh báo mức câu, banner `< 70%` + nút *"Chấm lại báo cáo"* (tối đa 1 lần thủ công) và trạng thái `Chờ chấm` + nút *"Tạo lại báo cáo"* giống V1 (`AC-19`, `AC-23`, `AC-24`). |
| **AC-V2-14** | Luồng 2–4 (Ngôn ngữ EN/VI) | **Given** người dùng chọn ngôn ngữ **`English`** ở Setup, **When** bắt đầu buổi và hoàn thành phỏng vấn, **Then** giao diện (nút, tiêu đề, menu) vẫn bằng tiếng Việt, còn toàn bộ câu hỏi chính, câu hỏi follow-up (Thi thật), gợi ý (Ôn tập), nhận xét AI, đáp án chuẩn và giọng đọc là **tiếng Anh**; người học trả lời bằng tiếng Anh, tiếng Việt hoặc kết hợp đều được chấm hợp lệ. |
| **AC-V2-15** | Luồng 3–4 (Trích dẫn song ngữ) | **Given** câu trả lời của ứng viên bằng tiếng Anh hoặc tiếng Việt (có chứa dấu NFD, xuống dòng, dấu câu đầu/cuối hoặc cú pháp code), **When** backend xác thực trích dẫn nguyên văn, **Then** thuật toán chuẩn hóa NFC/whitespace/lowercase/edge-punctuation khớp đúng chuỗi con và trích lại chính xác đoạn nguyên văn gốc; trích dẫn bịa vẫn bị loại bỏ và đánh dấu `unverified`. |
| **AC-V2-16** | Luồng 2–3 (Avatar — Lazy-load khi TẮT) | **Given** người dùng để công tắc Avatar ở trạng thái **TẮT**, **When** mở `/setup` và vào phòng phỏng vấn `/sessions/:id`, **Then** kiểm tra tab Network xác nhận có **0 request** tải `three.js`, `@met4citizen/talkinghead`, `@met4citizen/headaudio`, tệp `.glb` hay mô hình ONNX Piper; các nút 🔊/🎤 Web Speech API (`AC-30`–`AC-33`) vẫn hoạt động bình thường. |
| **AC-V2-17** | Luồng 3 (Avatar — Bật, tải & cache) | **Given** người dùng bật công tắc Avatar và thiết bị hỗ trợ WebGL, **When** vào phòng phỏng vấn lần đầu, **Then** ứng dụng lazy-load TalkingHead + HeadAudio + Piper TTS (`vi_VN` cho buổi VI hoặc `en_US` cho buổi EN), hiển thị trạng thái/tiến trình tải rõ ràng, không gửi audio lên server và không cần API key ngoài; các lần mở sau tận dụng cache trình duyệt để không tải lại toàn bộ mô hình. |
| **AC-V2-18** | Luồng 3 (Avatar — 4 trạng thái & nhép môi) | **Given** Avatar 3D đã tải xong trên màn Phỏng vấn, **When** câu hỏi được đọc → người học bật mic 🎤 → người học bấm Gửi chờ AI → AI trả kết quả xong, **Then** Avatar chuyển đúng 4 trạng thái `speaking` (phát âm thanh đúng ngôn ngữ kèm nhép môi theo audio) → `listening` → `thinking` → `idle`. |
| **AC-V2-19** | Luồng 3 (Avatar — Graceful degradation & Fallback) | **Given** trình duyệt không hỗ trợ WebGL hoặc tải mô hình Piper/GLB gặp lỗi mạng, **When** vào màn Phỏng vấn với Avatar đang bật, **Then** hệ thống hiển thị thông báo ngắn bằng tiếng Việt, tự chuyển mượt sang giao diện không Avatar (vẫn giữ 🔊/🎤 và nhập văn bản) mà không treo hay mất dữ liệu phiên. *(Nếu Phase 2a spike thất bại sau 3 lần thử, sau khi người dùng duyệt chuyển Phương án A, Avatar dùng Web Speech API + nhép môi ước lượng.)* |
| **AC-V2-20** | Luồng 4, 5 (Thang 100 & Tương thích buổi V1 cũ) | **Given** trong DB có buổi V1 cũ lưu điểm gốc thang `0–5` (vd `total_score = 3.8`, `avg_accuracy = 4.0`, `avg_structure = 3.5`, `avg_examples = 3.5`) và buổi V2 mới, **When** mở `/reports/:id` hoặc `/history`, **Then** toàn bộ điểm tổng, điểm từng câu và 3 tiêu chí đều hiển thị đồng nhất trên thang nguyên `0–100` (`Math.round(score_5 * 20)`, vd `3.8 → 76 / 100`) mà **không sửa đổi** các bản ghi V1 cũ trong DB. |
| **AC-V2-21** | Luồng 5 (Lịch sử — Lọc chế độ & Tách biểu đồ) | **Given** người dùng có cả buổi **Ôn tập** đã hoàn thành và buổi **Thi thật** đã hoàn thành (cùng buổi `in_progress`/`grading_failed`), **When** mở `/history`, **Then** bộ lọc có đủ **Chế độ** (`Tất cả`/`Thi thật`/`Ôn tập`), **Vị trí** (5 vị trí + `Tất cả`), **Mức độ** (`Tất cả`/`Intern`/`Fresher`); bảng lịch sử hiện cả Ôn tập và Thi thật (loại `cancelled`) kèm badge Chế độ & Ngôn ngữ; riêng **Thẻ tổng quan, Delta và Biểu đồ xu hướng tiến bộ (trục Y `0–100`)** chỉ tính trên các buổi **Thi thật** đã kết thúc (`completed`/`ended_early`), loại trừ hoàn toàn buổi Ôn tập, `in_progress` và `grading_failed`. |
| **AC-V2-22** | Luồng 5 (Lịch sử — Delta cùng Vị trí–Mức độ) | **Given** người dùng có ít nhất 2 buổi **Thi thật** đã kết thúc cùng một cặp Vị trí–Mức độ (kể cả 1 buổi V1 cũ và 1 buổi V2 mới chọn kỹ năng khác nhau), **When** mở `/history`, **Then** Delta của buổi mới hơn được tính theo thang 100 so với buổi Thi thật liền trước **cùng Vị trí – Mức độ** (vd `76 - 68 = +8`), và tooltip biểu đồ hiển thị ngày, độ dài buổi (`3/5/7 câu`), `M/N`, danh sách kỹ năng (nếu có) và 4 điểm `/100`. |
| **AC-V2-23** | Luồng 5 (Lịch sử — Trạng thái 0/1 buổi Thi thật & Lọc Ôn tập) | **Given** người dùng mở `/history`, **When** lọc `Chế độ = Ôn tập`, **Then** ẩn khối Thẻ tổng quan & Biểu đồ tiến bộ Thi thật và hiện dòng ghi chú trung tính *"Các buổi Ôn tập không tính vào biểu đồ tiến bộ — chọn 'Tất cả' hoặc 'Thi thật' để xem biểu đồ"* trong khi vẫn hiện bảng danh sách các buổi Ôn tập **[Đề xuất mặc định]**; **When** lọc `Chế độ ∈ {Tất cả, Thi thật}` nhưng có `0` hoặc `1` buổi Thi thật đã kết thúc trong bộ lọc, **Then** không vẽ biểu đồ đường rỗng/lỗi hay delta giả mà hiện ghi chú cần hoàn thành ít nhất `2` buổi Thi thật để xem biểu đồ xu hướng tiến bộ (hoặc empty state nếu không có buổi nào). |
| **AC-V2-24** | Toàn bộ UI V2 | **Given** người dùng truy cập 5 tuyến chính (`/auth`, `/setup`, `/sessions/:id`, `/reports/:id`, `/history`) trên màn hình desktop (`1440px`) và mobile (`375px`), **When** tương tác qua các trạng thái dữ liệu, **Then** giao diện tuân thủ phong cách tối giản chuyên nghiệp (không dùng gradient tím/hồng mặc định), đủ 5 trạng thái (`Default`, `Loading` skeleton, `Empty`, `Error`, `Hover/Focus`), không tràn ngang ở `375px`, và văn bản/nút chính đạt độ tương phản WCAG AA (`≥ 4.5:1` chữ thường, `≥ 3:1` chữ lớn/thành phần UI). |

---

## 7. Bảng đối chiếu AC của Spec gốc V1 (`AC-01`…`AC-33`)

| Mã AC V1 | Trạng thái ở V2 | Chi tiết thay đổi / AC-V2 thay thế |
| --- | --- | --- |
| **AC-01, AC-02** | **Giữ nguyên** | Đăng nhập/đăng ký Email + Google OAuth (khi bật) và bảo vệ route giữ nguyên, cập nhật UI tối giản (`AC-V2-24`). |
| **AC-03** | **Mở rộng** | Giữ nguyên cô lập user & `REVOKE ALL` `question_key_points`/`turn_gradings`; mở rộng thêm điều kiện RLS/API bảo vệ đáp án Ôn tập/Thi thật (`AC-V2-07`, `AC-V2-10`, `AC-V2-12`) và `created_by` cho câu AI sinh (`AC-V2-05`). |
| **AC-04** | **Thay thế** | Thay bằng **`AC-V2-01`**: 5 vị trí gợi ý kỹ năng, chọn 1–4 kỹ năng, thêm Chế độ, Ngôn ngữ, công tắc Avatar; giữ nguyên Mức độ, 3/5/7 câu và AI Disclaimer. |
| **AC-05** | **Thay thế (Gỡ bỏ)** | Thay bằng **`AC-V2-02`**: bỏ giới hạn quota buổi/ngày cho cả 2 chế độ (không trả `429 DAILY_QUOTA_EXCEEDED`). |
| **AC-06, AC-07** | **Cập nhật nhẹ** | Cập nhật thành **`AC-V2-03`**: giữ luật tối đa 1 buổi `in_progress` toàn hệ thống (dù Ôn tập hay Thi thật), `grading_failed` vẫn không chặn. |
| **AC-08** | **Thay thế** | Thay bằng **`AC-V2-04`** & **`AC-V2-05`**: ngân hàng 12 kỹ năng × 2 mức × ≥10 câu song ngữ VI/EN (chia đều theo 1–4 kỹ năng) + sinh câu AI có nhãn `"Câu do AI tạo"` cho kỹ năng ngoài danh sách. |
| **AC-09** | **Giữ nguyên** | Câu trả lời trống / `< 10` ký tự sau trim vẫn bị chặn ở UI & API (`400`), 0 lần gọi Gemini, áp dụng cho cả 2 chế độ và cả 2 ngôn ngữ. |
| **AC-10** | **Tách theo chế độ** | Thi thật giữ nguyên ẩn điểm/nhận xét/đáp án (**`AC-V2-10`**); Ôn tập trả ngay điểm `/100`, nhận xét & đáp án chuẩn sau khi nộp (**`AC-V2-07`**). |
| **AC-11, AC-12** | **Áp dụng cho Thi thật** | Giữ nguyên tối đa 2 follow-up và lạc đề nhắc 1 lần cho chế độ Thi thật (**`AC-V2-11`**); chế độ Ôn tập không có follow-up (**`AC-V2-09`**). |
| **AC-13** | **Giữ nguyên** | F5 khôi phục nguyên vẹn câu & lượt đã lưu từ Supabase Postgres cho cả Ôn tập (gồm cả trạng thái `hint_used` và câu đã nộp) và Thi thật. |
| **AC-14, AC-29** | **Giữ nguyên + rõ luật Ôn tập** | Bỏ qua câu không gọi Gemini, nhận `0/100`, đi thẳng sang câu tiếp (**`AC-V2-08`**); bỏ qua câu `N` khi `M = 0` vẫn mở modal hủy `AC-29`. |
| **AC-15, AC-16** | **Giữ nguyên** | `M = 0` chỉ hiện *"Hủy buổi"* (`cancelled`); `M ≥ 1` chỉ hiện *"Kết thúc sớm"* (`ended_early`) cho cả 2 chế độ. |
| **AC-17, AC-18, AC-19** | **Giữ nguyên** | Lưu `turns` trước khi gọi AI, chậm `> 8s`, timeout `25s`/`45s`, `retryTurnId` idempotent, chấm bù `ungraded`, trạng thái `grading_failed` + *"Tạo lại báo cáo"* (**`AC-V2-11`**, **`AC-V2-13`**). |
| **AC-20** | **Cập nhật thang điểm** | Giữ nguyên công thức `50/25/25` chia `N`, cập nhật hiển thị đồng nhất thang nguyên `0–100` và bổ sung đáp án chuẩn từng câu (**`AC-V2-12`**, **`AC-V2-20`**). |
| **AC-21, AC-22** | **Mở rộng song ngữ** | Giữ nguyên chuẩn hóa trích dẫn nguyên văn, retry 1 lần và gắn `unverified`; mở rộng kiểm chứng cho cả bài làm tiếng Anh (**`AC-V2-15`**). |
| **AC-23, AC-24** | **Giữ nguyên** | Cảnh báo `≥ 2/3` `unverified` mức câu và banner `< 70%` + nút *"Chấm lại báo cáo"* tối đa 1 lần thủ công (**`AC-V2-13`**). |
| **AC-25, AC-26, AC-27, AC-28** | **Thay thế / Mở rộng** | Thay bằng **`AC-V2-20`**, **`AC-V2-21`**, **`AC-V2-22`**, **`AC-V2-23`**: thêm lọc chế độ, biểu đồ trục Y `0–100` chỉ tính Thi thật, Delta thang 100 cùng Vị trí–Mức độ, quy đổi buổi V1 cũ không sửa DB. |
| **AC-30, AC-31, AC-32, AC-33** | **Giữ nguyên khi tắt Avatar + mở rộng EN** | Khi tắt Avatar, giữ nguyên 🔊/🎤 Web Speech API (không tải tài nguyên 3D/Piper — **`AC-V2-16`**), mở rộng `lang = 'en-US'` khi buổi chọn English (**`AC-V2-14`**); khi bật Avatar thì dùng Piper TTS + HeadAudio + TalkingHead (**`AC-V2-17`–`AC-V2-19`**), vẫn giữ 🎤 Web Speech API để nhập giọng nói và không gửi audio lên server. |

---

## 8. Mô hình dữ liệu mức khái niệm V2 (Conceptual Data Model)

*(Chi tiết SQL migration, đặt tên cột cụ thể, chỉ mục và cách nới CHECK constraint `role` được để lại cho Phase 3 — Plan.)*

```mermaid
erDiagram
    User ||--o{ InterviewSession : "owns"
    User ||--o{ Question : "generates_ai_optional"
    Skill ||--o{ QuestionSkill : "categorizes"
    Question ||--o{ QuestionSkill : "tagged_with"
    Question ||--|| QuestionKeyPoint : "has_server_only"
    InterviewSession ||--|{ SessionQuestion : "contains"
    Question ||--o{ SessionQuestion : "used_in"
    SessionQuestion ||--o{ Turn : "records"
    Turn ||--o| TurnGrading : "graded_server_only"
    SessionQuestion ||--o{ EvidenceQuote : "has_evidence"
    Turn ||--o{ EvidenceQuote : "quoted_from"
```

### Các thực thể mới & mở rộng so với V1

| Thực thể | Thuộc tính khái niệm mới / mở rộng ở V2 | Nguyên tắc phân quyền & RLS |
| --- | --- | --- |
| **Skill** *(mới)* | Danh mục 12 kỹ năng chuẩn (`slug`, `name`, `default_roles`, `display_order`, `is_active`). | `authenticated` được `SELECT`; không cho client ghi. |
| **Question** *(mở rộng)* | Giữ nguyên câu V1; bổ sung: nội dung song ngữ (`prompt_vi`, `prompt_en`), gợi ý ngắn song ngữ (`hint_vi`, `hint_en` — không lộ trước khi bấm Gợi ý), nguồn câu hỏi (`source`: `'curated' | 'ai_generated'`), nhãn kỹ năng tự gõ (`custom_skill_name`), chủ sở hữu câu AI (`created_by` — `NULL` với câu chuẩn, `user_id` với câu AI sinh). | `authenticated` chỉ được đọc câu chuẩn `is_active = true` (hoặc câu AI do chính mình tạo trong các phiên đã kết thúc); **không** để client đọc trước `hint` hay đề câu `pending` — màn Phỏng vấn nhận đề/gợi ý qua `api/`. |
| **QuestionSkill** *(mới)* | Liên kết nhiều–nhiều (hoặc 1–nhiều) giữa `Question` và `Skill` (hỗ trợ ánh xạ 120 câu V1 sang 12 kỹ năng mà không xóa câu cũ). | `authenticated` được `SELECT`; chỉ server/migration ghi. |
| **QuestionKeyPoint** *(mở rộng)* | Đáp án chuẩn song ngữ (`key_points_vi`, `key_points_en`, và tùy chọn `sample_answer_vi` / `sample_answer_en`). | **Tiếp tục `REVOKE ALL` với `anon` và `authenticated` (chỉ server `api/` đọc được).** Chỉ trả về qua `api/` khi thỏa luật mở khóa đáp án (Mục 2.3). |
| **InterviewSession** *(mở rộng)* | Mở rộng `role` (`frontend`, `backend`, `fullstack`, `mobile`, `devops`); bổ sung `mode` (`'practice' | 'exam'`, buổi V1 cũ mặc định `'exam'`), `language` (`'vi' | 'en'`, buổi V1 cũ mặc định `'vi'`), `selected_skills` (danh sách 1–4 kỹ năng đã chọn, gồm cả kỹ năng tự gõ). Điểm gốc `0–5` giữ nguyên để tương thích V1. | RLS `user_id = auth.uid()` cho `SELECT`; mọi ghi qua `api/`. Giữ unique index tối đa 1 `in_progress`/user. |
| **SessionQuestion** *(mở rộng)* | Bổ sung `skill_label` (kỹ năng đại diện của câu trong buổi), `hint_used` (`boolean`, mặc định `false`, chỉ bật ở chế độ Ôn tập khi bấm Gợi ý). | RLS `SELECT` chỉ mở khi `session.status IN ('completed', 'ended_early')`; khi `in_progress` client đọc qua `GET /api/sessions/:id` (không lộ điểm/đáp án Thi thật; ở Ôn tập chỉ trả kết quả/đáp án cho câu có `status = 'answered'`). |
| **Turn, TurnGrading, EvidenceQuote** | Giữ nguyên cấu trúc bảo mật V1 (`TurnGrading` tiếp tục `REVOKE ALL` với client; `EvidenceQuote` hỗ trợ trích dẫn song ngữ VI/EN). | Giữ nguyên 100% chính sách RLS & trigger chống lộ điểm V1. |

---

## 9. Danh sách màn hình UI V2

Toàn bộ giao diện được thiết kế lại theo phong cách **chuyên nghiệp, tối giản** (tránh gradient tím/hồng mặc định của AI), đạt **WCAG AA**, responsive **`375px` – `1440px`**, mỗi màn đủ **5 trạng thái**: `Default`, `Loading` (skeleton), `Empty`, `Error`, `Hover/Focus`.

### 9.1 Màn hình 1: Đăng nhập / Đăng ký (`/auth`)
- **Mục đích:** Xác thực bằng Email + Mật khẩu hoặc Google OAuth (ẩn nút Google khi provider chưa bật).
- **Thành phần chính:** Tab Đăng nhập / Đăng ký, form Email + Mật khẩu, nút Google OAuth (nếu bật), mô tả 1 dòng rõ giá trị sản phẩm.
- **5 trạng thái:** Default (form sạch); Loading (khóa nút + spinner); Empty (không áp dụng); Error (thông báo tiếng Việt rõ ràng); Hover/Focus (vòng focus rõ chuẩn WCAG AA).
- **AC liên quan:** `AC-01`, `AC-02`, `AC-03`, `AC-V2-24`.

### 9.2 Màn hình 2: Thiết lập buổi phỏng vấn (`/setup`)
- **Mục đích:** Cấu hình nhanh buổi luyện theo Vị trí gợi ý, 1–4 Kỹ năng, Mức độ, Số câu, Chế độ, Ngôn ngữ và Avatar.
- **Thành phần chính:**
  - Banner buổi `in_progress` (khi tồn tại) ghi rõ chế độ, vị trí/kỹ năng, tiến độ + nút **"Làm tiếp buổi đang dở"** (khóa nút bắt đầu buổi mới).
  - Bộ chọn **Vị trí** (5 thẻ: `Frontend`, `Backend`, `Fullstack`, `Mobile`, `DevOps`) chỉ gợi ý sẵn kỹ năng.
  - Bộ chọn **Kỹ năng** (12 chip kỹ năng chuẩn + ô gõ thêm kỹ năng tùy chỉnh, hiển thị đếm `k/4 kỹ năng`, chú thích nhãn *"Câu do AI tạo"* khi có kỹ năng tự gõ).
  - Bộ chọn **Chế độ** (`Ôn tập` / `Thi thật` kèm mô tả ngắn khác biệt luật), **Ngôn ngữ** (`Tiếng Việt` / `English`), **Mức độ** (`Intern` / `Fresher`), **Số câu** (`3` / `5` / `7`), công tắc **Avatar & giọng đọc 3D** (mặc định bật).
  - Không hiển thị chỉ báo giới hạn lượt ngày.
  - Dòng AI Disclaimer nguyên văn và nút **"Bắt đầu phỏng vấn"**.
- **5 trạng thái:** Default; Loading (skeleton kiểm tra buổi dở + loading trên nút khi tạo buổi / đang sinh câu AI); Empty (khi chưa chọn kỹ năng nào → thông báo nhắc chọn ít nhất 1 kỹ năng); Error (thông báo lỗi + nút *"Thử lại"*, hoặc điều hướng buổi dở khi `409`); Hover/Focus.
- **AC liên quan:** `AC-V2-01`, `AC-V2-02`, `AC-V2-03`, `AC-V2-04`, `AC-V2-05`, `AC-V2-14`, `AC-V2-16`, `AC-V2-24`.

### 9.3 Màn hình 3: Phòng phỏng vấn (`/sessions/:id` — gồm biến thể Ôn tập & Thi thật)
- **Mục đích:** Không gian trả lời phỏng vấn trực quan có khung Avatar 3D (khi bật) và hỗ trợ riêng biệt cho 2 chế độ.
- **Thành phần chính:**
  - Thanh tiêu đề: Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`VI`/`EN`), Kỹ năng của câu hiện tại, Mức độ, tiến độ `Câu k/N`, chỉ báo `Follow-up k/2` (chỉ ở Thi thật), công tắc bật/tắt Avatar, nút **"Hủy buổi"** (`M = 0`) hoặc **"Kết thúc sớm"** (`M ≥ 1`, kèm hộp thoại xác nhận).
  - **Khung Avatar 3D** (chỉ render & lazy-load khi bật Avatar): hiển thị avatar TalkingHead + chỉ báo 4 trạng thái (`Đang chờ` / `Đang nói` / `Đang nghe` / `Đang suy nghĩ`) + thanh tiến trình tải lần đầu. Khi tắt Avatar: không hiện khung 3D, giữ nút 🔊 đọc câu hỏi.
  - Khung hội thoại: câu hỏi chính (có nhãn **"Câu do AI tạo"** nếu `source = 'ai_generated'`), câu hỏi tiếp nối (Thi thật), câu trả lời đã gửi.
  - **Khu vực đặc thù chế độ Ôn tập:**
    - Nút **"Gợi ý"** trước khi nộp câu + hộp hiển thị gợi ý ngắn & nhãn **"Đã dùng gợi ý"**.
    - **Thẻ kết quả & đáp án Ôn tập** (chỉ xuất hiện ngay sau khi nộp câu): điểm câu `/100`, 3 tiêu chí `/100`, nhận xét kèm trích dẫn nguyên văn, khối **Đáp án chuẩn**, và nút **"Câu tiếp theo"** / **"Xem báo cáo tổng hợp"**.
  - Ô nhập văn bản kèm bộ đếm ký tự (tối thiểu 10 ký tự), nút 🎤 nhập giọng nói (`vi-VN` hoặc `en-US`, tự ẩn kèm thông báo nếu không hỗ trợ/từ chối quyền micro), nút **"Gửi câu trả lời"** và **"Bỏ qua câu"**.
- **5 trạng thái:** Default; Loading (skeleton tải phiên/F5, tiến trình tải Avatar lần đầu, loading chấm AI + dòng cảnh báo sau `> 8s`); Empty (phiên không tồn tại / không thuộc quyền sở hữu kèm nút về Setup/Lịch sử); Error (validation `< 10` ký tự tại chỗ, lỗi tải Avatar tự fallback không gián đoạn phiên, lỗi AI 2 nút *"Thử lại"* & *"Bỏ qua..."*); Hover/Focus.
- **AC liên quan:** `AC-09`, `AC-13`, `AC-15`, `AC-16`, `AC-17`, `AC-29`, `AC-30`–`AC-33`, `AC-V2-05`–`AC-V2-11`, `AC-V2-14`–`AC-V2-19`, `AC-V2-24`.

### 9.4 Màn hình 4: Báo cáo buổi phỏng vấn (`/reports/:id`)
- **Mục đích:** Trình bày kết quả đánh giá thang 100 minh bạch kèm dẫn chứng nguyên văn và đáp án chuẩn cho từng câu.
- **Thành phần chính:**
  - AI Disclaimer nguyên văn ở đầu trang.
  - Banner cảnh báo độ tin cậy dẫn chứng `< 70%` kèm nút **"Chấm lại báo cáo"** (tối đa 1 lần thủ công).
  - Khối tổng quan: Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`VI`/`EN`), Vị trí & Kỹ năng, Trạng thái (`Hoàn thành`/`Kết thúc sớm`), **Điểm tổng `XX / 100`**, tỷ lệ `M/N câu`, và 3 thẻ tiêu chí rubric (`0–100`).
  - Accordion `N` câu chính: kỹ năng, nhãn **"Câu do AI tạo"** (nếu có), nhãn **"Đã dùng gợi ý"** (nếu có ở Ôn tập), điểm câu `/100`, 3 điểm tiêu chí `/100`, cảnh báo mức câu (`≥ 2/3` `unverified`), nhận xét kèm trích dẫn nguyên văn (hoặc `unverified`/`missing_content`/`skipped`), khối **Đáp án chuẩn (`key_points` / câu trả lời mẫu)**, và mục mở rộng xem toàn bộ lượt trả lời gốc.
  - Nút **"Về Lịch sử"** và **"Luyện buổi mới"**.
- **5 trạng thái:** Default; Loading (skeleton tải báo cáo / đang chấm lại `45s`); Empty (báo cáo không tồn tại, hoặc chuyển về `/sessions/:id` nếu còn `in_progress`); Error (trạng thái `Chờ chấm` / `grading_failed` giữ toàn bộ câu trả lời đã lưu + nút *"Tạo lại báo cáo"*); Hover/Focus.
- **AC liên quan:** `AC-V2-05`, `AC-V2-12`, `AC-V2-13`, `AC-V2-14`, `AC-V2-15`, `AC-V2-20`, `AC-V2-24`.

### 9.5 Màn hình 5: Lịch sử & Tiến bộ (`/history`)
- **Mục đích:** Quản lý toàn bộ buổi Ôn tập & Thi thật và đo lường sự tiến bộ thực chất qua các buổi Thi thật trên thang 100.
- **Thành phần chính:**
  - Bộ lọc **Chế độ** (`Tất cả` / `Thi thật` / `Ôn tập`), **Vị trí** (5 vị trí + `Tất cả`), **Mức độ** (`Tất cả` / `Intern` / `Fresher`).
  - 3 thẻ tổng quan (chỉ tính trên buổi **Thi thật** đã kết thúc trong bộ lọc): (1) Điểm Thi thật gần nhất `/100` + Delta cùng Vị trí–Mức độ; (2) Trung bình 3 tiêu chí `/100` chỉ rõ tiêu chí yếu nhất; (3) Tổng số buổi Thi thật & `M/N` trung bình.
  - Biểu đồ đường SVG thuần (trục Y `0–100`, 4 đường: Điểm tổng + 3 tiêu chí, chỉ tính buổi **Thi thật** đã kết thúc từ buổi thứ 2 trở lên; tooltip ghi ngày, độ dài `3/5/7 câu`, `M/N`, kỹ năng và 4 điểm `/100`).
  - Bảng lịch sử (loại trừ `cancelled`, hiển thị cả Ôn tập và Thi thật): Ngày/giờ, Chế độ & Ngôn ngữ, Vị trí & Kỹ năng, `M/N`, Điểm `/100` + Delta (cho Thi thật), 3 tiêu chí `/100`, Trạng thái 4 giá trị (`Hoàn thành`, `Kết thúc sớm`, `Đang làm dở`, `Chờ chấm`), nút hành động (`Xem báo cáo` / `Làm tiếp` / `Tạo lại báo cáo`).
- **5 trạng thái:** Default; Loading (skeleton thẻ, biểu đồ, bảng); Empty (`0` buổi kèm nút *"Bắt đầu buổi phỏng vấn đầu tiên"*; bộ lọc rỗng kèm nút *"Xóa bộ lọc"*; `< 2` buổi Thi thật ẩn biểu đồ kèm ghi chú cần tối thiểu 2 buổi Thi thật); Error (thông báo + nút *"Thử lại"*); Hover/Focus.
- **AC liên quan:** `AC-V2-20`, `AC-V2-21`, `AC-V2-22`, `AC-V2-23`, `AC-V2-24`.

---

## 10. Các quyết định để lại cho Phase 2 & Phase 3 + Các giả định

### 10.1 Để lại cho Phase 2a (Spike Avatar) & Phase 2b (Thiết kế UI)
- Kiểm chứng kỹ thuật thực tế của Piper `vi_VN` + `en_US` trên ONNX Runtime Web và tích hợp `HeadAudio` + `TalkingHead.js` (dung lượng tải đầu, độ trễ phát âm, FPS trên laptop phổ thông, chất lượng giọng, giấy phép thư viện/mô hình).
- Phương án bảng màu tối giản chuyên nghiệp, cặp font, và hệ thống 3 lớp design tokens trong Tailwind CSS.

### 10.2 Để lại cho Phase 3 (Kế hoạch triển khai kỹ thuật — Plan)
- Thiết kế SQL migration cụ thể cho `skills`, `question_skills`, song ngữ VI/EN, `hint`, `source`, `created_by`, `mode`, `language`, `selected_skills`, `hint_used`, và cách nới CHECK constraint `role` không làm hỏng buổi V1 cũ.
- Hợp đồng API chi tiết cho: lấy gợi ý Ôn tập (`POST /api/sessions/:id/hint` hoặc tương đương), trả đáp án chuẩn sau khi nộp câu Ôn tập / sau khi kết thúc buổi, và sinh câu hỏi AI cho kỹ năng tự gõ (bao gồm validate tên kỹ năng `1..40` ký tự, chiến lược gom batch tối đa `N ≤ 7` câu AI trong 1 lời gọi Gemini để kiểm soát chi phí & ngân sách timeout/retry).
- Quyết định chỉ quy đổi thang `0–100` ở tầng hiển thị hay lưu thêm cột phụ (ưu tiên phương án ít migration và không sửa dữ liệu cũ).
- Cách lưu trữ/đóng gói và cache mô hình Piper + GLB (`public/` hay CDN mã nguồn mở) và ngân sách kích thước chunk lazy.

### 10.3 Các giả định
- Ứng dụng chủ yếu phục vụ người dùng cá nhân (và nhóm nhỏ dùng thử) nên việc bỏ giới hạn quota buổi/ngày không gây rủi ro lạm dụng đại trà; tuy nhiên API vẫn áp dụng validate kích thước input (tên kỹ năng tự gõ, tối đa 4 kỹ năng, độ dài câu trả lời tối đa `10.000` ký tự) và timeout/retry chuẩn để kiểm soát chi phí Gemini.
- Người dùng luyện tập trên trình duyệt hiện đại (Chrome/Edge desktop hoặc mobile) có kết nối internet ổn định; tính năng Avatar 3D yêu cầu WebGL và WebAssembly/ONNX Runtime Web (có graceful degradation nếu thiết bị không đáp ứng).
- Bộ ngân hàng ~240 câu song ngữ VI/EN (kèm `hint` và `key_points`) sẽ được agent soạn bản nháp và người dùng rà soát chuyên môn trước khi seed vào Supabase Postgres.
