# SPEC-13 — Ứng dụng Web Luyện Phỏng vấn Kỹ thuật bằng Văn bản (MVP)

- **Phiên bản:** 1.0 (Chốt MVP)
- **Ngày cập nhật:** 2026-12-02
- **Trạng thái:** Đã chốt yêu cầu sản phẩm & kiến trúc — sẵn sàng cho bước lập kế hoạch kỹ thuật (Plan)
- **Tài liệu ràng buộc liên quan:** `AGENTS.md`

---

## 1. Bối cảnh, Người dùng, Nỗi đau, Mục tiêu & Phạm vi

### 1.1 Bối cảnh & Ràng buộc nền tảng
SPEC-13 là ứng dụng web luyện trả lời câu hỏi phỏng vấn kỹ thuật bằng văn bản dành cho vị trí Intern/Fresher ngành Software. Theo `AGENTS.md`, toàn bộ giải pháp tuân thủ kiến trúc cố định:
- **Frontend:** React + Vite + TypeScript + Tailwind CSS.
- **Backend / Database / Auth:** Supabase Cloud (Authentication, Postgres, Row Level Security – RLS).
- **AI Integration:** Gemini API **chỉ được gọi từ Vercel Serverless Functions (Node.js)** trong thư mục `api/`; tuyệt đối không gọi trực tiếp từ frontend và không để lộ secret ở client.
- **Dữ liệu thật:** Không dùng mock data hay `localStorage` thay cho lưu trữ thật trên Supabase Postgres (chỉ được mock Gemini API trong bộ test tự động).
- **Deploy:** Vercel.

### 1.2 Nhóm người dùng cụ thể & Nỗi đau chính
- **Nhóm người dùng mục tiêu:** Sinh viên IT năm 3–4 hoặc mới ra trường chuẩn bị vòng phỏng vấn kỹ thuật (technical) cho vị trí Intern/Fresher ngành Software.
- **Nỗi đau chính (1 câu):**
  > *"Sinh viên IT sắp phỏng vấn Intern/Fresher thường có kiến thức nền nhưng khi bị hỏi trực diện và hỏi đào sâu thì trả lời rời rạc, thiếu ví dụ thực tế và không biết rõ mình yếu ở điểm nào để cải thiện qua từng lần luyện."*

### 1.3 Mục tiêu & Anti-goals
- **Mục tiêu:**
  - Cung cấp không gian luyện phỏng vấn kỹ thuật bằng văn bản có AI hỏi tiếp nối (follow-up) sát với thực tế phỏng vấn Intern/Fresher.
  - Đánh giá minh bạch theo rubric 3 tiêu chí (Độ đúng kỹ thuật, Cấu trúc, Ví dụ cụ thể), mọi nhận xét đều gắn trích dẫn nguyên văn từ câu trả lời của chính người học.
  - Lưu trữ toàn bộ lịch sử để người học xem lại bài làm cũ và đo lường sự tiến bộ qua từng buổi theo từng tiêu chí.
- **Anti-goals (điều không được để xảy ra dù app chạy được):**
  - Hiển thị trích dẫn bị AI bịa hoặc tự ý diễn giải sai lệch thành lời của người học.
  - Làm mất câu trả lời của người học khi mạng hoặc Gemini API gặp lỗi/chậm.
  - Khiến người học hiểu nhầm điểm AI là kết quả tuyển dụng chính thức.
  - Cho phép client đọc lộ `key_points` (đáp án chuẩn) của câu hỏi.

### 1.4 Phạm vi sản phẩm (In scope — 5 chức năng xương sống)
1. **Tài khoản cá nhân (Auth):** Đăng ký / Đăng nhập bằng **Email + Mật khẩu** và **Google OAuth** qua Supabase Auth; dữ liệu từng người dùng được cô lập bằng RLS.
2. **Thiết lập buổi phỏng vấn (Setup):** Chọn vị trí (`Frontend` / `Backend` / `Fullstack`), mức độ (`Intern` / `Fresher`), số câu chính (`3`, `5` hoặc `7`, mặc định `5`); hiển thị lượt còn lại trong ngày và cảnh báo tham khảo.
3. **Phiên phỏng vấn văn bản với AI follow-up:** Trả lời từng câu chính và tối đa 2 câu follow-up; hỗ trợ bỏ qua câu, kết thúc sớm (sau ≥ 1 câu) hoặc hủy buổi (khi chưa làm câu nào); lưu dữ liệu từng lượt vào Postgres.
4. **Báo cáo đánh giá kèm dẫn chứng nguyên văn:** Hiển thị điểm tổng và điểm 3 tiêu chí theo rubric, nhận xét chi tiết từng câu kèm đoạn trích nguyên văn từ câu trả lời gốc và cơ chế xử lý/chấm lại khi thiếu trích dẫn hợp lệ.
5. **Lịch sử & Theo dõi tiến bộ:** Danh sách buổi kèm bộ lọc Vị trí/Mức độ, trạng thái phiên, thẻ tổng quan, biểu đồ đường xu hướng qua các buổi và khả năng mở lại báo cáo cũ, làm tiếp buổi dở hoặc tạo lại báo cáo bị lỗi.

### 1.5 Ngoài phạm vi (Out of scope)
- Các nhà cung cấp OAuth / mạng xã hội khác ngoài Google (GitHub, Facebook, Apple, v.v.).
- Phỏng vấn bằng video, ghi âm/lưu trữ tệp âm thanh hoặc chuyển đổi giọng nói (STT/TTS) ở phía server. *(Lưu ý: Tính năng đọc câu hỏi và nhập trả lời bằng giọng nói **chỉ chạy trên trình duyệt bằng Web Speech API** đã được duyệt bổ sung cho **giai đoạn sau M1**, không thay đổi backend/schema/prompt Gemini và không gửi audio lên server — xem AC-30…AC-33.)*
- Live coding, trình biên dịch hoặc chạy code trực tiếp.
- Tải lên CV hoặc dán mô tả công việc (JD) để sinh câu hỏi động.
- Giao diện quản trị ngân hàng câu hỏi (Admin CMS) hoặc cho người dùng tự tạo/sửa câu hỏi.
- Chọn lọc theo từng chủ đề lẻ (topic filter) ở màn Setup.
- Lưu và làm song song nhiều phiên đang dở (`in_progress`) cùng lúc.
- Chia sẻ công khai báo cáo qua link, xuất PDF, thanh toán/gói trả phí, gamification/bảng xếp hạng.

---

## 2. Kiến trúc thực thi (Approaches)

Trên nền stack cố định ở `AGENTS.md`, nhóm đã phân tích 3 phương án kiến trúc thực thi cho luồng điều phối phiên, chấm điểm và xác thực trích dẫn:

### 2.1 Các phương án đã cân nhắc

| Tiêu chí | Phương án 1: Đọc RLS + Chấm song song từng câu lúc kết thúc | Phương án 2: Toàn bộ qua `api/` + Chấm gộp 1 prompt cuối buổi | Phương án 3 (Đã chọn — có điều chỉnh): Đọc RLS + Chấm cuốn chiếu mỗi lượt trong buổi |
| --- | --- | --- | --- |
| **Cách vận hành** | Frontend đọc dữ liệu qua Supabase RLS; `api/` xử lý ghi và gọi Gemini follow-up. Khi kết thúc buổi, gọi Gemini song song từng câu (giới hạn 3–4 luồng), xác thực trích dẫn và chỉ retry câu lỗi. | Frontend chỉ gọi `api/` cho cả đọc và ghi. Khi kết thúc buổi, gom toàn bộ 3–7 câu vào 1 lời gọi Gemini duy nhất để chấm cả buổi. | Frontend đọc dữ liệu không nhạy cảm qua Supabase RLS; `key_points` tách riêng chỉ server đọc được. `api/` xử lý ghi & AI. Mỗi lượt trả lời gọi Gemini **đúng 1 lần** trả về cả điểm, nhận xét, trích dẫn lẫn quyết định `follow_up`/`next_question`. |
| **Ưu điểm** | Chấm cuối buổi nhanh (~8–15s), retry khoanh gọn đúng câu lỗi, tận dụng RLS cho thao tác đọc. | Chỉ tốn 1 lượt gọi Gemini lúc kết thúc buổi, ít nguy cơ đụng RPM rate limit. | Kết thúc buổi tổng hợp báo cáo gần như tức thì (backend chỉ chạy công thức toán học); không bị dồn tải/timeout cuối buổi dù làm 7 câu; tiết kiệm 1 vòng gọi Gemini riêng cho bước chấm cuối buổi. |
| **Nhược điểm** | Cần kiểm soát concurrency khi chấm song song để tránh rate limit RPM; vẫn phải chờ lúc kết thúc buổi. | Prompt & JSON output cho buổi 7 câu quá dài, dễ chạm timeout và giảm độ chính xác trích dẫn; phải viết thêm nhiều endpoint đọc trùng lặp với RLS. | Payload trả về mỗi lượt lớn hơn nên cần kiểm soát thời gian xử lý mỗi lượt; nếu bỏ dở giữa chừng thì đã chấm các lượt trước đó. |

### 2.2 Phương án đã chọn & Thiết kế chi tiết (Phương án 3 điều chỉnh)
1. **Phân ranh giới đọc/ghi & bảo mật `key_points`:**
   - Frontend đọc trực tiếp Supabase Postgres (bảo vệ bằng RLS theo `auth.uid() = user_id`) cho: danh sách câu hỏi/bộ câu hỏi (không bao gồm `key_points`), lịch sử buổi và báo cáo đã chấm.
   - `key_points` của câu hỏi **chỉ server đọc được** (tách bảng riêng hoặc thu hồi hoàn toàn quyền `SELECT` đối với client/role `anon` và `authenticated`); client không bao giờ nhận `key_points`.
   - Mọi thao tác thay đổi trạng thái phiên và gọi Gemini đều đi qua Vercel Serverless Functions trong `api/` với xác thực Supabase JWT từ header.
2. **Luồng xử lý 1 lượt trả lời (1 lời gọi Gemini duy nhất):**
   - Luồng chuẩn: `Người dùng gửi câu trả lời` → `Validate độ dài` → `Lưu câu trả lời vào Postgres` → `Gọi Gemini 1 lần` → `Xác thực trích dẫn (nếu chốt câu)` → `Lưu kết quả chấm & quyết định` → `Trả kết quả điều hướng về UI`.
   - Kết quả JSON có cấu trúc (Structured Output) từ Gemini cho mỗi lượt gồm cùng lúc:
     - `scores`: `{ accuracy, structure, examples }` (số nguyên `0–5`).
     - `feedback`: nhận xét riêng cho từng tiêu chí (`accuracy`, `structure`, `examples`).
     - `evidence_quotes`: danh sách trích dẫn kèm nhận xét và tiêu chí tương ứng (hỗ trợ cờ `missing_content` cho mức `0–1`).
     - `next_action`: `"follow_up"` hoặc `"next_question"`.
     - `follow_up_question`: chuỗi câu hỏi follow-up (chỉ có giá trị khi `next_action = "follow_up"` và chưa chạm giới hạn 2 follow-up).
3. **Quy tắc chốt điểm từng câu & tổng hợp cuối buổi:**
   - Điểm chính thức của một câu chính là điểm ở **lượt chấm cuối cùng** của câu đó (lượt chấm này luôn đánh giá gộp toàn bộ câu trả lời gốc + các câu trả lời follow-up của câu đó). Trích dẫn hợp lệ có thể trích từ bất kỳ lượt trả lời nào thuộc câu đó.
   - Trong suốt buổi phỏng vấn, UI **ẩn toàn bộ điểm số và nhận xét** (chỉ hiển thị follow-up hoặc câu chính tiếp theo). Vì vậy, xác thực trích dẫn nguyên văn và retry 1 lần chỉ chạy tại **lượt cuối chốt câu** (khi `next_action = "next_question"`, chạm tối đa 2 follow-up, hoặc khi người dùng bấm "Kết thúc sớm" trên câu đang dở).
   - Khi kết thúc buổi, backend chỉ tổng hợp điểm đã lưu theo công thức `50/25/25` và chia `N`, **không gọi lại Gemini** — trừ 3 trường hợp ngoại lệ: (a) chấm bù câu có lượt trả lời chưa được chấm do người dùng bấm *"Bỏ qua follow-up & sang câu tiếp"* lúc gặp lỗi LLM; (b) người dùng bấm **"Chấm lại báo cáo"** khi tỷ lệ trích dẫn hợp lệ `< 70%` (chỉ chấm lại các câu có tiêu chí `unverified`); (c) người dùng bấm **"Tạo lại báo cáo"** cho buổi ở trạng thái `grading_failed`.
4. **Phân định quyết định để lại cho bước Plan kỹ thuật:**
   - Thiết kế chi tiết schema SQL, index, chính sách RLS cụ thể và migration scripts.
   - Cấu trúc route `api/`, định dạng request/response chi tiết, chọn model Gemini cụ thể và cấu hình timeout/retry khớp với giới hạn thực tế của gói Vercel đang dùng.
   - Lựa chọn thư viện biểu đồ nhẹ (hoặc SVG thuần) cho màn Lịch sử.

---

## 3. Các luồng chính & User Stories

### 3.1 4 luồng chính đầu-cuối

#### Luồng 1: Đăng ký & Đăng nhập tài khoản
1. Người dùng truy cập ứng dụng khi chưa đăng nhập → hệ thống điều hướng tới màn **Đăng nhập / Đăng ký**.
2. Người dùng chọn một trong hai cách:
   - Nhập **Email + Mật khẩu** để đăng ký tài khoản mới hoặc đăng nhập.
   - Bấm **"Tiếp tục với Google"** để đăng nhập qua Supabase Auth Google OAuth.
3. Supabase Auth xác thực thành công → phiên đăng nhập được thiết lập → hệ thống điều hướng tới màn **Setup** (hoặc màn mục tiêu trước đó).
4. Mọi truy vấn dữ liệu cá nhân sau đó đều gắn phiên đăng nhập và bị giới hạn bởi RLS.

#### Luồng 2: Thiết lập & Khởi tạo buổi phỏng vấn
1. Tại màn **Setup**, hệ thống tải lượt còn lại trong ngày (`Còn X/3 buổi hôm nay` theo UTC+7), dòng cảnh báo tham khảo, và kiểm tra xem người dùng có đang có 1 buổi ở trạng thái `Đang làm dở` (`in_progress`) hay không.
   - *Nhánh đang có buổi dở:* Hiển thị thông báo kèm nút **"Làm tiếp buổi đang dở"** và vô hiệu hóa nút tạo buổi mới (lưu ý: buổi `Chờ chấm` / `grading_failed` **không** chặn tạo buổi mới).
   - *Nhánh hết lượt ngày (`0/3`):* Thông báo đã dùng hết 3 buổi hôm nay và hiển thị thời điểm reset `00:00` giờ Việt Nam (UTC+7); vô hiệu hóa nút bắt đầu (API cũng chặn bằng `429`).
2. Người dùng chọn **Vị trí** (`Frontend` / `Backend` / `Fullstack`), **Mức độ** (`Intern` / `Fresher`) và **Số câu chính** (`3` / `5` / `7`, mặc định `5`) — không có ô chọn chủ đề.
3. Người dùng bấm **"Bắt đầu phỏng vấn"** → Frontend gọi `POST /api/sessions`.
4. Backend xác thực JWT, kiểm tra lại không có phiên `in_progress`, kiểm tra quota `< 3` buổi trong ngày hiện tại (UTC+7), chọn ngẫu nhiên không trùng `N` câu trong ngân hàng tương ứng từ các câu người dùng chưa từng gặp trong các buổi trước của cùng Vị trí–Mức độ (chỉ bổ sung câu đã gặp nếu số câu chưa gặp ít hơn `N`), tạo bản ghi phiên & danh sách câu, rồi trả về câu hỏi chính đầu tiên (không kèm `key_points`).
5. Hệ thống điều hướng sang màn **Phỏng vấn**.

#### Luồng 3: Phỏng vấn văn bản, AI follow-up & Báo cáo kết thúc buổi
1. Tại màn **Phỏng vấn**, người dùng xem câu hỏi hiện tại (`Câu k/N`) và nhập câu trả lời bằng văn bản.
2. Khi người dùng bấm **Gửi**:
   - Nếu câu trả lời trống, chỉ có khoảng trắng hoặc `< 10` ký tự → chặn ở UI (và kiểm tra lại ở API), nhắc nhập chi tiết hơn hoặc bấm **"Bỏ qua câu"**, không gọi Gemini.
   - Nếu hợp lệ (≥ 10 ký tự) → UI hiện trạng thái loading (sau `> 8 giây` hiện thêm thông báo *"AI đang xử lý lâu hơn bình thường..."*). Backend lưu câu trả lời vào Postgres **trước**, sau đó gọi Gemini 1 lần (timeout tự đặt `25s`, server tự retry 1 lần với lỗi `429/503`).
   - *Nhánh lạc đề/vô nghĩa:* Gemini nhắc ngắn gọn 1 lần về trọng tâm câu hỏi (tính là 1 follow-up); nếu lượt tiếp theo vẫn lạc đề thì chốt câu (`next_action = "next_question"`).
   - *Nhánh tiếp tục câu:* Nếu `next_action = "follow_up"` và chưa đạt tối đa `2` follow-up → lưu kết quả lượt và hiển thị câu hỏi follow-up (ẩn điểm/nhận xét).
   - *Nhánh chốt câu:* Nếu `next_action = "next_question"` hoặc đã đủ `2` follow-up → backend xác thực trích dẫn nguyên văn (retry Gemini tối đa 1 lần cho câu đó nếu trích dẫn sai), lưu điểm chốt của câu và chuyển sang câu chính tiếp theo (ẩn điểm/nhận xét).
   - *Nhánh lỗi LLM ở lượt trả lời:* Câu trả lời đã lưu vẫn an toàn; UI hiện lỗi thân thiện kèm 2 nút: **"Thử lại"** và **"Bỏ qua follow-up & sang câu tiếp"** (đánh dấu câu này là *chưa chấm* để chấm bù lúc kết thúc buổi).
3. *Nhánh Bỏ qua câu:* Người dùng bấm **"Bỏ qua câu"** → không gọi Gemini, đánh dấu câu `skipped` (`0/0/0`), chuyển sang câu chính tiếp theo.
4. *Nhánh Hủy buổi / Kết thúc sớm:*
   - Nếu chưa trả lời câu chính nào → chỉ hiển thị nút **"Hủy buổi"** (`cancelled`, không tạo báo cáo, không hiện trong Lịch sử, không trừ quota ngày) và quay về Setup.
   - Nếu đã trả lời ≥ 1 câu chính → hiển thị nút **"Kết thúc sớm"**. Câu đang dở đã có ≥ 1 lượt chấm được tính là đã trả lời theo lượt chấm gần nhất (chạy xác thực trích dẫn nếu chưa chốt); các câu chưa mở phía sau đánh dấu `skipped` (`0/0/0`).
5. Khi hoàn tất câu thứ `N` hoặc bấm **"Kết thúc sớm"**:
   - Backend chấm bù (chỉ những câu chưa có điểm do trước đó bỏ qua lỗi LLM), sau đó tính điểm 3 tiêu chí, điểm từng câu và điểm tổng buổi bằng công thức `50/25/25` chia `N` → lưu báo cáo và cập nhật trạng thái `Hoàn thành` (`completed`) hoặc `Kết thúc sớm` (`ended_early`).
   - Nếu bước chấm bù gặp lỗi → chuyển buổi sang trạng thái **`Chờ chấm` (`grading_failed`)**, giữ nguyên toàn bộ bài làm và hiển thị nút **"Tạo lại báo cáo"**.
6. Người dùng xem **Báo cáo buổi phỏng vấn** (dòng cảnh báo tham khảo, điểm tổng + `M/N câu`, 3 tiêu chí, nhận xét từng câu kèm đoạn trích nguyên văn gốc). Nếu tỷ lệ trích dẫn hợp lệ `< 70%`, banner cảnh báo hiện nút **"Chấm lại báo cáo"** (tối đa 1 lần thủ công, chỉ chấm lại các câu có tiêu chí `unverified`).

#### Luồng 4: Xem Lịch sử, So sánh Tiến bộ & Phục hồi buổi
1. Người dùng mở màn **Lịch sử & Tiến bộ** → hệ thống tải danh sách buổi (loại trừ buổi `cancelled`) và chỉ số tổng hợp của người dùng từ Supabase (RLS).
2. Người dùng có thể lọc theo **Vị trí** và **Mức độ**.
3. Hệ thống hiển thị:
   - **Thẻ tổng quan** (chỉ tính trên các buổi `Hoàn thành` và `Kết thúc sớm` thuộc bộ lọc): điểm tổng buổi gần nhất + delta so với buổi liền trước cùng vị trí–mức độ, trung bình 3 tiêu chí + chỉ rõ tiêu chí yếu nhất, tổng số buổi đã kết thúc và tỷ lệ trả lời trung bình (`M/N`).
   - **Biểu đồ đường xu hướng** (hiện từ buổi đã kết thúc thứ 2 trở lên): Điểm tổng và 3 tiêu chí theo thời gian, tooltip hiện ngày, độ dài buổi (`3/5/7 câu`) và số câu đã trả lời (`M/N`).
   - **Danh sách buổi** có cột **Trạng thái** gồm 4 giá trị: `Hoàn thành`, `Kết thúc sớm`, `Đang làm dở`, `Chờ chấm`.
4. Hành động từ từng dòng:
   - `Hoàn thành` / `Kết thúc sớm` → bấm **"Xem báo cáo"** để mở lại báo cáo đầy đủ.
   - `Đang làm dở` → bấm **"Làm tiếp"** để quay lại đúng câu đang làm trên màn Phỏng vấn (không tính vào điểm/biểu đồ/thẻ tổng quan).
   - `Chờ chấm` → bấm **"Tạo lại báo cáo"** để kích hoạt chấm bù và hoàn thiện báo cáo (không tính vào điểm/biểu đồ/thẻ tổng quan cho tới khi chấm xong).

### 3.2 User Stories

| Mã | User Story | Luồng | AC liên quan |
| --- | --- | --- | --- |
| **US-01** | Là sinh viên IT, tôi muốn đăng ký/đăng nhập bằng Email + Mật khẩu hoặc Google để lưu riêng lịch sử luyện phỏng vấn của mình. | Luồng 1 | AC-01, AC-02, AC-03 |
| **US-02** | Là ứng viên Intern/Fresher, tôi muốn chọn vị trí (Frontend/Backend/Fullstack), mức độ (Intern/Fresher) và số câu (3/5/7) đồng thời thấy rõ số lượt còn lại trong ngày để bắt đầu buổi luyện phù hợp quỹ thời gian. | Luồng 2 | AC-04, AC-05, AC-06, AC-07, AC-08 |
| **US-03** | Là người luyện phỏng vấn, tôi muốn trả lời bằng văn bản và nhận câu hỏi follow-up đào sâu mà không bị lộ điểm giữa buổi để trải nghiệm sát phỏng vấn thật. | Luồng 3 | AC-09, AC-10, AC-11, AC-12, AC-13 |
| **US-04** | Là người luyện phỏng vấn, tôi muốn có thể bỏ qua câu không biết, kết thúc sớm khi bận, hoặc hủy nếu lỡ mở nhầm mà không bị mất lượt ngày oan. | Luồng 3 | AC-14, AC-15, AC-16, AC-29 |
| **US-05** | Là người luyện phỏng vấn, tôi muốn câu trả lời không bị mất khi AI chậm/lỗi và luôn có cách thử lại hoặc đi tiếp mà không bị treo buổi. | Luồng 3, Luồng 4 | AC-17, AC-18, AC-19 |
| **US-06** | Là người học, tôi muốn xem báo cáo cuối buổi với điểm rubric minh bạch và mọi nhận xét đều kèm đoạn trích nguyên văn từ chính câu trả lời của tôi để tin tưởng và biết rõ cần sửa gì. | Luồng 3 | AC-20, AC-21, AC-22, AC-23, AC-24 |
| **US-07** | Là người học luyện nhiều buổi, tôi muốn xem lịch sử theo vị trí/mức độ, theo dõi xu hướng điểm 3 tiêu chí, nhận ra tiêu chí yếu nhất và tiếp tục buổi dở hoặc chấm lại buổi lỗi. | Luồng 4 | AC-25, AC-26, AC-27, AC-28 |

---

## 4. Luật phiên, Ngân hàng câu hỏi & Quy tắc vận hành

### 4.1 Luật phiên phỏng vấn
- **Số câu chính mỗi buổi (`N`):** Người dùng chọn `3`, `5` hoặc `7` ở màn Setup; mặc định `5`.
- **Số follow-up tối đa:** Tối đa `2` follow-up cho mỗi câu chính. AI có quyền dừng sớm (0 hoặc 1 follow-up) nếu câu trả lời đã đầy đủ ý kỹ thuật và có ví dụ rõ ràng.
- **Hiển thị điểm & nhận xét trong buổi:** Ẩn hoàn toàn trong suốt phiên phỏng vấn; chỉ hiển thị đầy đủ ở Báo cáo cuối buổi.
- **Bỏ qua câu (`skipped`):** Được phép bỏ qua ở bất kỳ câu chính nào; câu bị bỏ qua không sinh follow-up, nhận điểm cố định `0 / 0 / 0`, và chuyển ngay sang câu chính tiếp theo.
- **Điều kiện kết thúc buổi:**
  - *Hoàn thành (`completed`):* Tự động chuyển sang bước tổng hợp báo cáo ngay sau khi hoàn tất câu chính thứ `N` với ít nhất `1` câu đã trả lời (`M ≥ 1`). Nếu người dùng bấm **"Bỏ qua câu"** ở câu thứ `N` trong khi chưa trả lời câu chính nào (`M = 0`), UI hiện hộp thoại xác nhận *"Bạn chưa trả lời câu nào — buổi sẽ bị hủy"*; khi xác nhận thì buổi chuyển sang `cancelled` (không tạo báo cáo, không hiện trong Lịch sử, không trừ quota ngày), giống hệt nút **"Hủy buổi"**. Như vậy mọi buổi `completed` luôn có `M ≥ 1`.
  - *Kết thúc sớm (`ended_early`):* Chỉ khả dụng sau khi người dùng đã trả lời ít nhất `1` câu chính. Nếu đang đứng ở giữa 1 câu đã có ≥ 1 lượt chấm (đang chờ trả lời follow-up), câu đó được tính là **đã trả lời** theo điểm lượt chấm gần nhất; toàn bộ các câu chưa mở phía sau được đánh dấu `skipped` (`0/0/0`).
  - *Hủy buổi (`cancelled`):* Chỉ khả dụng khi người dùng chưa trả lời câu nào; đóng phiên ngay, không tạo báo cáo, không xuất hiện trong lịch sử và **không trừ quota ngày**.
- **Xử lý câu trả lời trống / quá ngắn:** Trống, chỉ chứa khoảng trắng hoặc sau khi trim có độ dài `< 10` ký tự bị chặn gửi ngay ở UI và kiểm tra lại ở API (`400 Bad Request`), không gọi Gemini, đồng thời nhắc nhập rõ hơn hoặc bấm **"Bỏ qua câu"**.
- **Xử lý câu trả lời lạc đề / vô nghĩa:** AI nhận diện trong lượt phản hồi và nhắc ngắn gọn đúng **1 lần** về trọng tâm câu hỏi (tính là 1 lượt follow-up). Nếu lượt trả lời sau vẫn lạc đề/vô nghĩa, AI chốt câu đó (`next_action = "next_question"`) và chuyển câu kế tiếp.
- **Ngôn ngữ:** Giao diện, câu hỏi và nhận xét bằng tiếng Việt (giữ nguyên thuật ngữ IT tiếng Anh như REST API, Index, Transaction, Hook...). Người học trả lời tiếng Việt, tiếng Anh hoặc kết hợp cả hai đều hợp lệ.

### 4.2 Ngân hàng câu hỏi
- **Vị trí & Chủ đề nội bộ (dùng để biên soạn/phân loại câu hỏi, không mở ô chọn chủ đề ở Setup):**
  - **Frontend:** HTML/CSS & Responsive; JavaScript/TypeScript cốt lõi; React (State, Lifecycle, Hooks); Hiệu năng & Bảo mật web cơ bản.
  - **Backend:** HTTP/REST API & Authentication/Authorization; Cơ sở dữ liệu (SQL, Indexing, Transaction); Kiến trúc & Bất đồng bộ cơ bản; Xử lý lỗi & Bảo mật API.
  - **Fullstack:** Luồng dữ liệu FE–BE & REST/Auth; Cơ sở dữ liệu & tích hợp API; State & Caching cơ bản; Debug & Deploy thực tế.
- **Mức độ (2 mức):**
  - **Intern:** Kiến thức nền tảng, giải thích khái niệm cốt lõi, ví dụ gắn với bài tập/đồ án môn học.
  - **Fresher:** Cơ chế vận hành sâu hơn, phân tích trade-off, xử lý lỗi và tình huống thực tế trong dự án.
- **Người soạn & kiểm duyệt:** Đội ngũ dự án tự biên soạn và kiểm duyệt, mỗi câu đi kèm `key_points` đáp án chuẩn (chỉ server đọc được) để Gemini bám sát khi đánh giá Độ đúng kỹ thuật. Seed trực tiếp vào Supabase Postgres.
- **Số lượng seed tối thiểu:** **60 câu** (3 vị trí × 2 mức độ × **tối thiểu 10 câu/bộ**), đảm bảo mọi bộ đều dư cho buổi 7 câu và giảm trùng lặp giữa các buổi liên tiếp.
- **Cơ chế chọn câu khi tạo phiên:** Chọn ngẫu nhiên không trùng `N` câu (`3/5/7`) từ đúng cặp Vị trí–Mức độ đã chọn, ưu tiên các câu người dùng chưa gặp trong các buổi gần đây (chỉ lấy lại câu cũ nếu số câu chưa gặp ít hơn `N`).

### 4.3 Quy tắc vận hành
- **Giới hạn số buổi mỗi ngày:** Tối đa **3 buổi / ngày / người dùng**, reset lúc `00:00` theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7).
  - Các trạng thái tính vào quota ngày: `in_progress`, `completed`, `ended_early`, `grading_failed`.
  - Trạng thái **không** tính vào quota ngày: `cancelled` (hủy khi chưa trả lời câu nào).
  - Hiển thị rõ `Còn X/3 buổi hôm nay` tại màn Setup và kiểm tra bắt buộc ở API (`429 Too Many Requests`).
- **Giới hạn phiên đang mở:** Tối đa **1 buổi `Đang làm dở` (`in_progress`)** tại một thời điểm. Buổi ở trạng thái **`Chờ chấm` (`grading_failed`) KHÔNG tính là buổi đang mở** và không chặn việc tạo buổi mới.
- **Xử lý khi LLM chậm hoặc lỗi:**
  - Câu trả lời của người dùng luôn được lưu vào Supabase Postgres **trước** khi gọi Gemini → tuyệt đối không mất dữ liệu.
  - Hiển thị trạng thái loading ngay khi bấm gửi; nếu vượt quá **8 giây** hiển thị thêm thông báo *"AI đang xử lý lâu hơn bình thường, vui lòng chờ thêm..."*.
  - Timeout tự đặt ở backend: **25 giây** cho lượt trả lời/follow-up và **45 giây** cho lượt chấm lại báo cáo (server tự retry 1 lần với lỗi tạm thời `429`/`503` trước khi trả lỗi về UI).
  - Nếu lượt trả lời vẫn lỗi: UI hiển thị thông báo lỗi thân thiện kèm nút **"Thử lại"** (gọi lại trên câu trả lời đã lưu, không ghi trùng) và nút phụ **"Bỏ qua follow-up & sang câu tiếp"** (đánh dấu câu ở trạng thái *chưa chấm* để backend chấm bù khi kết thúc buổi).
  - Nếu chấm bù hoặc chấm lại thất bại: giữ toàn bộ bài làm và chuyển phiên sang trạng thái **`Chờ chấm` (`grading_failed`)**, hiển thị nút **"Tạo lại báo cáo"** ở cả màn Báo cáo và màn Lịch sử.
- **Dòng cảnh báo tham khảo (AI Disclaimer):**
  - Nội dung cố định: *"Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức."*
  - Vị trí bắt buộc: hiển thị rõ ở **màn Setup** (trước khi bắt đầu buổi) và **đầu trang Báo cáo** (cả khi xem ngay sau buổi lẫn khi mở lại từ Lịch sử).

---

## 5. Rubric đầy đủ (18 mốc chấm), Công thức điểm & Quy tắc dẫn chứng

### 5.1 Rubric 3 tiêu chí — Thang điểm nguyên 0–5 (18 mốc chấm tách biệt)

#### Tiêu chí 1: Độ đúng kỹ thuật (Trọng số: 50%)
| Điểm | Nhãn | Mô tả mốc chấm (Anchor) |
| --- | --- | --- |
| **0** | Không đạt / Bỏ qua | Câu bị bỏ qua (`skipped`), lạc đề hoàn toàn, hoặc trả lời sai bản chất kỹ thuật hoàn toàn (không có ý đúng nào khớp với `key_points`). |
| **1** | Rất yếu | Chỉ nhắc tên thuật ngữ hoặc nêu ý rất mơ hồ nhưng hiểu sai cơ chế cốt lõi; chứa ít nhất một nhầm lẫn nghiêm trọng về mặt kỹ thuật. |
| **2** | Yếu | Đúng một phần nhỏ khái niệm (nắm được < 50% `key_points`), còn thiếu các ý cốt lõi hoặc vẫn còn nhận định sai/chưa chính xác ở chi tiết quan trọng. |
| **3** | Đạt cơ bản | Trả lời đúng các ý cốt lõi ở mức Intern/Fresher (nắm đa số `key_points`), không có lỗi sai bản chất, nhưng giải thích mới dừng ở mức bề mặt, chưa làm rõ "tại sao" hoặc thiếu edge case/trade-off. |
| **4** | Tốt | Chính xác toàn bộ ý cốt lõi, giải thích rõ cơ chế hoạt động ("tại sao" và "như thế nào"), nêu được ít nhất một giới hạn, edge case hoặc trade-off phù hợp mức độ. |
| **5** | Xuất sắc | Chính xác sâu sắc và đầy đủ `key_points`, phân tích rõ trade-off/tình huống biên, đồng thời bảo vệ vững lập luận kỹ thuật khi bị AI hỏi đào sâu (follow-up) mà không mâu thuẫn hay lúng túng. |

#### Tiêu chí 2: Cấu trúc trình bày (Trọng số: 25%)
| Điểm | Nhãn | Mô tả mốc chấm (Anchor) |
| --- | --- | --- |
| **0** | Không đạt / Bỏ qua | Câu bị bỏ qua (`skipped`), lạc đề, hoặc chỉ gồm vài từ rời rạc không tạo thành một câu trả lời có ý nghĩa. |
| **1** | Rất yếu | Viết một khối câu lộn xộn, nhảy ý liên tục, không phân biệt được đâu là kết luận chính và đâu là phần giải thích. |
| **2** | Yếu | Có diễn đạt được vài ý riêng lẻ nhưng thiếu thứ tự logic (ví dụ đi thẳng vào chi tiết vụn mà không định nghĩa khái niệm), còn lặp ý hoặc lan man. |
| **3** | Đạt cơ bản | Có mở ý chính và triển khai các ý phụ dễ hiểu theo mạch cơ bản, tuy nhiên cách chia đoạn/liên kết còn dài dòng hoặc thiếu phần tóm lại/so sánh ngắn. |
| **4** | Tốt | Bố cục rõ ràng theo trình tự logic (định nghĩa/khái niệm → cơ chế/các bước → lưu ý hoặc so sánh), súc tích, không lan man, người đọc nắm ngay ý chính. |
| **5** | Xuất sắc | Cấu trúc sắc nét, mạch lạc xuyên suốt cả câu trả lời gốc lẫn các lượt follow-up; biết dẫn dắt từ tổng quan xuống chi tiết, chủ động phân tách ý/so sánh rõ ràng và chốt lại trọng tâm ngắn gọn. |

#### Tiêu chí 3: Ví dụ cụ thể (Trọng số: 25%)
| Điểm | Nhãn | Mô tả mốc chấm (Anchor) |
| --- | --- | --- |
| **0** | Không đạt / Bỏ qua | Câu bị bỏ qua (`skipped`), hoặc hoàn toàn không đưa ra bất kỳ ví dụ, tình huống hay minh họa nào (trình bày thuần lý thuyết). |
| **1** | Rất yếu | Có nhắc tới từ khóa "ví dụ" nhưng nội dung sai ngữ cảnh, không liên quan đến câu hỏi hoặc chỉ là ví dụ giả định mơ hồ không giải thích được ý kỹ thuật. |
| **2** | Yếu | Nêu ví dụ rất chung chung kiểu sách giáo khoa (ví dụ: "như trang web bán hàng" hoặc "như lưu user vào database") mà không chỉ rõ cơ chế áp dụng như thế nào. |
| **3** | Đạt cơ bản | Đưa được một ví dụ cụ thể, đúng ngữ cảnh câu hỏi (tình huống code, luồng API hoặc giao diện rõ ràng), nhưng chưa phân tích sâu kết quả hay lý do chọn cách làm đó. |
| **4** | Tốt | Ví dụ thực tế sát với đồ án/dự án hoặc đoạn xử lý cụ thể, gắn trực tiếp với ý kỹ thuật vừa giải thích và chỉ ra được vấn đề cần giải quyết cùng kết quả đạt được. |
| **5** | Xuất sắc | Ví dụ thực tế sinh động, chi tiết (bối cảnh → vấn đề/lỗi gặp phải → cách xử lý kỹ thuật → kết quả hoặc bài học/trade-off), làm sáng tỏ trực tiếp lập luận kể cả khi AI hỏi đào sâu follow-up. |

### 5.2 Công thức tính điểm (tính hoàn toàn ở backend)
Với một buổi gồm `N` câu chính (`N ∈ {3, 5, 7}`):
- **Câu bỏ qua (`skipped`)** (gồm cả câu chưa kịp mở khi bấm "Kết thúc sớm"):
  - `accuracy_i = 0`, `structure_i = 0`, `examples_i = 0`, `score_i = 0.0`.
- **Câu đã trả lời:** lấy bộ điểm `(accuracy_i, structure_i, examples_i)` từ **lượt chấm cuối cùng** của câu đó.
  - Điểm câu `i`: `score_i = 0.50 × accuracy_i + 0.25 × structure_i + 0.25 × examples_i` (thang `0.0–5.0`).
- **Điểm từng tiêu chí cả buổi:**
  - `avg_accuracy = round((∑ accuracy_i) / N, 1)`
  - `avg_structure = round((∑ structure_i) / N, 1)`
  - `avg_examples = round((∑ examples_i) / N, 1)`
- **Điểm tổng buổi:**
  - `total_score = round((∑ score_i) / N, 1)` (thang **`0.0–5.0`**, làm tròn 1 chữ số thập phân).
- **Xử lý chênh lệch số câu & câu bỏ qua:** Nhờ chia cho tổng `N` câu đã chọn, mọi buổi `3/5/7` câu đều quy chuẩn về cùng thang `0.0–5.0` và câu bỏ qua kéo giảm điểm tổng phản ánh đúng mức độ hoàn thành. Báo cáo và Lịch sử luôn hiển thị song song **tỷ lệ hoàn thành `M/N câu`** (trong đó `M` là số câu đã trả lời).

### 5.3 Quy tắc dẫn chứng nguyên văn & Xử lý trích dẫn không hợp lệ
1. **Yêu cầu mặc định:** Mỗi nhận xét theo từng tiêu chí của câu đã trả lời phải kèm ít nhất 1 đoạn trích nguyên văn (`quote`) lấy từ câu trả lời chính hoặc bất kỳ câu trả lời follow-up nào của câu đó.
2. **Ngoại lệ hợp lệ (không bị coi là lỗi trích dẫn):**
   - Câu bị bỏ qua (`skipped`): hiển thị nhãn cố định *"Câu hỏi bị bỏ qua — không có nội dung trả lời"*.
   - Tiêu chí có điểm **`0` hoặc `1`** do **thiếu hoàn toàn nội dung** (ví dụ không hề đưa ví dụ ở tiêu chí Ví dụ cụ thể) và AI gắn cờ `missing_content`: không bắt buộc có trích dẫn, hiển thị *"Không có nội dung tương ứng trong câu trả lời"*.
3. **Thuật toán chuẩn hóa trước khi kiểm tra chuỗi con** (áp dụng cho **cả** trích dẫn ứng viên lẫn toàn bộ văn bản câu trả lời gốc của câu đó):
   - Bước 1: Chuẩn hóa **Unicode NFC**.
   - Bước 2: Gộp mọi khoảng trắng và ký tự xuống dòng liên tiếp thành **1 dấu cách** (`\s+` → `' '`).
   - Bước 3: Chuyển toàn bộ sang **chữ thường** (lowercase).
   - Bước 4: **Bỏ dấu câu ở đầu và cuối** chuỗi trích dẫn (và trim khoảng trắng đầu/cuối).
   - **Quy tắc hiển thị:** Khi chuỗi đã chuẩn hóa khớp là chuỗi con của câu trả lời gốc đã chuẩn hóa, backend ánh xạ vị trí khớp về văn bản gốc để lưu và **hiển thị đúng đoạn nguyên văn trong câu trả lời gốc của người dùng** (không hiển thị chuỗi đã chuẩn hóa).
4. **Quy trình xử lý khi trích dẫn không khớp nguyên văn:**
   - Chạy xác thực ở lượt chốt câu chính (hoặc khi kết thúc sớm trên câu đang dở).
   - Nếu có ít nhất 1 tiêu chí bắt buộc trích dẫn không khớp: backend tự động **retry Gemini tối đa 1 lần** cho câu đó kèm danh sách lỗi, yêu cầu trích lại chính xác từng chữ từ câu trả lời gốc.
   - Nếu sau retry vẫn không khớp: **loại bỏ hoàn toàn chuỗi trích dẫn sai** (tuyệt đối không hiển thị trích dẫn bịa/sai), giữ lại phần nhận xét, đánh dấu cờ `citation_status = 'unverified'` trong DB và hiển thị cảnh báo công khai: *"Chưa có trích dẫn nguyên văn hợp lệ — hãy đối chiếu lại câu trả lời gốc"*.
5. **Ngưỡng khi số trích dẫn hợp lệ còn lại quá ít:**
   - **Mức câu chính:** Nếu một câu đã trả lời có **`≥ 2/3` tiêu chí** mang trạng thái `unverified` → hiển thị cảnh báo độ tin cậy dẫn chứng thấp ngay tại thẻ câu đó trong báo cáo.
   - **Mức cả buổi:** Tính trên tổng số nhận xét *bắt buộc có dẫn chứng* của buổi (loại trừ câu `skipped` và ngoại lệ `missing_content` mức `0–1`): nếu tỷ lệ trích dẫn hợp lệ **`< 70%`** → hiển thị **banner cảnh báo nổi bật ở đầu báo cáo** kèm nút **"Chấm lại báo cáo"** (giới hạn tối đa **1 lần** bấm thủ công cho mỗi buổi; khi bấm chỉ gọi Gemini chấm lại các câu có tiêu chí `unverified`, giữ nguyên các câu đã xác thực đủ).

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)

| Mã AC | Luồng | Tiêu chí (Given / When / Then) |
| --- | --- | --- |
| **AC-01** | Luồng 1 | **Given** người dùng chưa đăng nhập truy cập bất kỳ đường dẫn bảo vệ nào (`/setup`, `/sessions/:id`, `/reports/:id`, `/history`), **When** trang tải xong, **Then** hệ thống điều hướng về màn Đăng nhập/Đăng ký và không hiển thị dữ liệu cá nhân nào. |
| **AC-02** | Luồng 1 | **Given** người dùng ở màn Đăng nhập/Đăng ký, **When** đăng ký hoặc đăng nhập hợp lệ bằng Email + Mật khẩu hoặc Google OAuth (Supabase Auth), **Then** phiên đăng nhập được tạo và người dùng được chuyển đến màn Setup. |
| **AC-03** | Luồng 1, 2, 3, 4 | **Given** người dùng A đã đăng nhập, **When** client thực hiện truy vấn Supabase trực tiếp vào dữ liệu phiên/báo cáo của người dùng B, bảng `key_points`/`TurnGrading`, hoặc điểm/nhận xét của buổi đang `in_progress` (kể cả của chính mình), **Then** Supabase RLS từ chối trả về dữ liệu (0 bản ghi hoặc lỗi phân quyền); client không bao giờ nhận được `key_points` hay điểm/nhận xét của buổi đang `in_progress`. |
| **AC-04** | Luồng 2 | **Given** người dùng đã đăng nhập mở màn Setup, **When** trang tải thành công, **Then** màn hình hiển thị đủ 3 vị trí (`Frontend`, `Backend`, `Fullstack`), 2 mức độ (`Intern`, `Fresher`), 3 lựa chọn số câu (`3`, `5`, `7` với mặc định `5`), lượt còn lại `Còn X/3 buổi hôm nay`, dòng cảnh báo tham khảo, và không có ô chọn chủ đề. |
| **AC-05** | Luồng 2 | **Given** người dùng đã tạo đủ 3 buổi tính quota (`in_progress`, `completed`, `ended_early`, `grading_failed`) trong ngày hiện tại theo UTC+7, **When** mở Setup hoặc gửi `POST /api/sessions`, **Then** nút bắt đầu bị vô hiệu hóa kèm thông báo giờ reset `00:00` (UTC+7) và API trả mã `429`. |
| **AC-06** | Luồng 2 | **Given** người dùng đang có 1 buổi ở trạng thái `Đang làm dở` (`in_progress`), **When** mở Setup hoặc gọi `POST /api/sessions`, **Then** hệ thống không cho tạo buổi mới mà hiển thị nút "Làm tiếp buổi đang dở"; API từ chối tạo phiên mới (`409`). |
| **AC-07** | Luồng 2 | **Given** người dùng có buổi ở trạng thái `Chờ chấm` (`grading_failed`) và không có buổi `in_progress`, đồng thời còn lượt ngày (`< 3`), **When** chọn cấu hình ở Setup và bấm bắt đầu, **Then** hệ thống vẫn cho phép tạo buổi mới thành công. |
| **AC-08** | Luồng 2 | **Given** ngân hàng câu hỏi có tối thiểu 60 câu (≥ 10 câu cho mỗi cặp Vị trí–Mức độ), **When** tạo buổi với `N ∈ {3, 5, 7}`, **Then** phiên được gán đúng `N` câu hỏi không trùng nhau thuộc đúng Vị trí–Mức độ đã chọn, lấy từ các câu người dùng chưa từng gặp trong các buổi trước của cùng Vị trí–Mức độ; chỉ khi số câu chưa gặp ít hơn `N` mới bổ sung câu đã gặp. |
| **AC-09** | Luồng 3 | **Given** người dùng đang ở màn Phỏng vấn, **When** bấm Gửi với nội dung trống, chỉ chứa khoảng trắng hoặc `< 10` ký tự sau khi trim, **Then** UI chặn gửi kèm nhắc nhở nhập thêm hoặc bấm "Bỏ qua câu", API trả `400` nếu gọi trực tiếp, và không có lời gọi Gemini nào xảy ra. |
| **AC-10** | Luồng 3 | **Given** người dùng gửi câu trả lời hợp lệ (`≥ 10` ký tự), **When** `api/` xử lý lượt trả lời, **Then** câu trả lời được lưu vào Postgres trước khi gọi Gemini, Gemini chỉ được gọi 1 lần trả về JSON gồm `scores`, `feedback`, `evidence_quotes`, `next_action`, `follow_up_question`, và màn Phỏng vấn không hiển thị điểm số hay nhận xét. |
| **AC-11** | Luồng 3 | **Given** một câu chính đang diễn ra, **When** AI trả `next_action = "follow_up"`, **Then** số câu hỏi follow-up cho mỗi câu chính không bao giờ vượt quá `2`; nếu câu trả lời đã đầy đủ ở lượt 1 hoặc 2 thì AI được phép chốt sớm sang câu tiếp theo. |
| **AC-12** | Luồng 3 | **Given** người dùng gửi câu trả lời lạc đề hoặc vô nghĩa (`≥ 10` ký tự), **When** hệ thống xử lý, **Then** AI nhắc ngắn gọn đúng 1 lần về trọng tâm câu hỏi (tính là 1 lượt follow-up); nếu lượt tiếp theo vẫn lạc đề thì chốt câu và chuyển sang câu chính tiếp theo. |
| **AC-13** | Luồng 3 | **Given** người dùng đang phỏng vấn ở câu thứ `k` (hoặc đang trả lời follow-up) và tải lại trang (F5), **When** trang tải lại, **Then** toàn bộ câu hỏi và lượt trả lời đã lưu từ Supabase Postgres được khôi phục nguyên vẹn đúng vị trí đang dở. |
| **AC-14** | Luồng 3 | **Given** người dùng đang ở một câu chính chưa hoàn tất, **When** bấm "Bỏ qua câu", **Then** không gọi Gemini, câu đó được đánh dấu `skipped` với điểm `0/0/0` và hệ thống chuyển sang câu chính tiếp theo (hoặc kết thúc buổi nếu là câu thứ `N`). |
| **AC-15** | Luồng 3 | **Given** người dùng chưa trả lời câu chính nào trong phiên, **When** xem thanh hành động và bấm "Hủy buổi", **Then** phiên chuyển sang `cancelled`, không tạo báo cáo, không hiển thị trong Lịch sử và không bị trừ vào quota 3 buổi/ngày. |
| **AC-16** | Luồng 3 | **Given** người dùng đã trả lời ít nhất `1` câu chính, **When** bấm "Kết thúc sớm", **Then** câu đang dở đã có ≥ 1 lượt chấm được giữ làm câu đã trả lời theo điểm lượt chấm gần nhất, các câu chưa mở phía sau chuyển thành `skipped` (`0/0/0`), và buổi chuyển sang trạng thái `Kết thúc sớm` (`ended_early`) kèm báo cáo. |
| **AC-17** | Luồng 3 | **Given** người dùng gửi câu trả lời hợp lệ và Gemini mất hơn `8` giây để phản hồi, **When** đang chờ kết quả, **Then** UI hiển thị thông báo đang xử lý lâu hơn bình thường; nếu vượt timeout `25` giây hoặc gặp lỗi sau 1 lần server tự retry (với 429/503), câu trả lời đã lưu không bị mất và UI hiện cả nút "Thử lại" lẫn "Bỏ qua follow-up & sang câu tiếp". |
| **AC-18** | Luồng 3 | **Given** người dùng bấm "Bỏ qua follow-up & sang câu tiếp" sau khi lượt trả lời bị lỗi LLM, **When** hoàn tất các câu còn lại và kết thúc buổi, **Then** backend chỉ gọi Gemini chấm bù cho những câu chưa có điểm đó rồi tổng hợp báo cáo; không gọi lại Gemini cho các câu đã chấm xong. |
| **AC-19** | Luồng 3, 4 | **Given** bước chấm bù cuối buổi thất bại (timeout/lỗi API), **When** kết thúc buổi, **Then** toàn bộ bài làm vẫn được giữ trong DB, buổi mang trạng thái `Chờ chấm` (`grading_failed`), và nút "Tạo lại báo cáo" hiển thị ở cả màn Báo cáo và màn Lịch sử để người dùng kích hoạt chấm lại. |
| **AC-20** | Luồng 3 | **Given** tất cả câu đã trả lời có điểm cuối cùng hợp lệ và câu bỏ qua có điểm `0/0/0`, **When** backend tổng hợp báo cáo cho buổi `N` câu (`3/5/7`), **Then** điểm mỗi câu tính đúng `0.50 × Kỹ_thuật + 0.25 × Cấu_trúc + 0.25 × Ví_dụ`, điểm 3 tiêu chí và điểm tổng buổi đều chia `N` và làm tròn 1 chữ số thập phân (`0.0–5.0`), hiển thị kèm `M/N câu` và dòng cảnh báo tham khảo ở đầu trang. |
| **AC-21** | Luồng 3 | **Given** một câu chính chốt ở lượt cuối có trích dẫn từ AI, **When** backend xác thực trích dẫn bằng thuật toán chuẩn hóa (Unicode NFC, gộp whitespace/newline thành 1 dấu cách, lowercase, bỏ dấu câu đầu/cuối trích dẫn) trên toàn bộ các lượt trả lời của câu đó, **Then** trích dẫn khớp được lưu và hiển thị bằng đúng đoạn nguyên văn trong câu trả lời gốc của người dùng. |
| **AC-22** | Luồng 3 | **Given** AI trả về trích dẫn không khớp nguyên văn cho tiêu chí bắt buộc (không thuộc câu `skipped` hay ngoại lệ `missing_content` điểm `0–1`), **When** backend xử lý, **Then** server tự động retry Gemini tối đa 1 lần cho câu đó; nếu vẫn không khớp thì loại bỏ chuỗi trích dẫn sai, lưu `citation_status = 'unverified'` và hiển thị nhãn cảnh báo đối chiếu câu trả lời gốc. |
| **AC-23** | Luồng 3 | **Given** báo cáo có câu đã trả lời mang `≥ 2/3` tiêu chí `unverified`, **When** hiển thị báo cáo, **Then** câu đó hiện cảnh báo độ tin cậy dẫn chứng thấp; và nếu tỷ lệ trích dẫn hợp lệ toàn buổi `< 70%` (trên các tiêu chí bắt buộc có trích dẫn), banner cảnh báo đầu trang hiện nút "Chấm lại báo cáo". |
| **AC-24** | Luồng 3 | **Given** báo cáo đang hiển thị nút "Chấm lại báo cáo" (do tỷ lệ hợp lệ `< 70%`), **When** người dùng bấm nút này, **Then** backend chỉ gọi Gemini chấm lại các câu có tiêu chí `unverified` (timeout tự đặt `45` giây), cập nhật lại điểm và trích dẫn, và không cho bấm chấm lại thủ công lần thứ 2 cho cùng buổi đó. |
| **AC-25** | Luồng 4 | **Given** người dùng có các buổi ở nhiều trạng thái khác nhau, **When** mở màn Lịch sử, **Then** cột Trạng thái hiển thị đúng 4 giá trị `Hoàn thành` / `Kết thúc sớm` / `Đang làm dở` / `Chờ chấm`; buổi `cancelled` không xuất hiện; buổi `Đang làm dở` có nút "Làm tiếp" và buổi `Chờ chấm` có nút "Tạo lại báo cáo". |
| **AC-26** | Luồng 4 | **Given** người dùng có buổi `Đang làm dở` hoặc `Chờ chấm` lẫn với các buổi đã kết thúc, **When** hệ thống tính thẻ tổng quan, delta và biểu đồ đường xu hướng ở màn Lịch sử, **Then** các buổi `Đang làm dở` và `Chờ chấm` bị loại trừ hoàn toàn cho tới khi chấm xong. |
| **AC-27** | Luồng 4 | **Given** người dùng có ít nhất 2 buổi đã kết thúc (`Hoàn thành` hoặc `Kết thúc sớm`), **When** mở Lịch sử hoặc lọc theo Vị trí/Mức độ, **Then** màn hình hiển thị điểm buổi gần nhất kèm delta so với buổi liền trước cùng vị trí–mức độ, trung bình 3 tiêu chí kèm chỉ báo tiêu chí thấp nhất, tổng số buổi và tỷ lệ trả lời trung bình `M/N`, cùng biểu đồ đường xu hướng có tooltip ghi ngày, `3/5/7 câu` và `M/N`. |
| **AC-28** | Luồng 4 | **Given** người dùng mới có `0` hoặc `1` buổi đã kết thúc trong bộ lọc hiện tại, **When** mở màn Lịch sử, **Then** không hiển thị biểu đồ xu hướng rỗng/lỗi hay delta giả; với `0` buổi hiện trạng thái trống kèm nút tới Setup, với `1` buổi hiện chỉ số buổi đầu và ghi chú cần từ 2 buổi để xem biểu đồ tiến bộ. |
| **AC-29** | Luồng 3 | **Given** người dùng đang ở câu chính thứ `N` và chưa trả lời câu chính nào trước đó (`M = 0`), **When** bấm "Bỏ qua câu" và xác nhận hộp thoại *"Bạn chưa trả lời câu nào — buổi sẽ bị hủy"*, **Then** không gọi Gemini, phiên chuyển sang `cancelled`, không tạo báo cáo, không xuất hiện trong Lịch sử và không bị trừ vào quota 3 buổi/ngày. |
| **AC-30** | Luồng 3 *(Sau M1)* | **Given** người dùng đang ở màn Phỏng vấn (`/sessions/:id`) trên trình duyệt hỗ trợ `window.speechSynthesis`, **When** bấm nút 🔊 đọc câu hỏi trên câu hỏi chính hoặc câu hỏi tiếp nối, **Then** trình duyệt đọc nội dung câu hỏi bằng `window.speechSynthesis` với ngôn ngữ `vi-VN` (hỗ trợ dừng đọc khi bấm lại) và không gửi bất kỳ dữ liệu âm thanh nào lên server. |
| **AC-31** | Luồng 3 *(Sau M1)* | **Given** người dùng đang ở màn Phỏng vấn trên trình duyệt hỗ trợ `SpeechRecognition` / `webkitSpeechRecognition` và đã cấp quyền micro, **When** bấm nút 🎤 ghi âm và nói câu trả lời, **Then** trình duyệt nhận diện tiếng Việt (`lang = 'vi-VN'`, bật `interimResults`) và đổ transcript trực tiếp vào ô trả lời văn bản; người dùng chỉnh sửa được nội dung trước khi bấm **"Gửi câu trả lời"** và hệ thống vẫn áp dụng đầy đủ luật tối thiểu `10` ký tự sau khi trim (`AC-09`). |
| **AC-32** | Luồng 3 *(Sau M1)* | **Given** người dùng mở màn Phỏng vấn trên trình duyệt không hỗ trợ `SpeechRecognition` / `webkitSpeechRecognition` hoặc từ chối quyền truy cập micro, **When** màn hình tải xong hoặc khi người dùng bấm nút 🎤 và bị từ chối quyền, **Then** hệ thống ẩn nút 🎤, hiển thị thông báo rõ ràng bằng tiếng Việt, và người dùng vẫn nhập văn bản và gửi câu trả lời bình thường. |
| **AC-33** | Luồng 3 *(Sau M1)* | **Given** người dùng sử dụng tính năng 🔊 đọc câu hỏi hoặc 🎤 nhập giọng nói trên màn Phỏng vấn, **When** câu trả lời được gửi đi, **Then** backend API (`api/`), schema cơ sở dữ liệu và prompt Gemini không thay đổi (chỉ nhận chuỗi văn bản `answerText`), tuyệt đối không gửi hoặc lưu dữ liệu audio lên server. |

---

## 7. Mô hình dữ liệu mức khái niệm (Conceptual Data Model)

### 7.1 Sơ đồ quan hệ thực thể

```mermaid
erDiagram
    User ||--o{ InterviewSession : "owns"
    Question ||--|| QuestionKeyPoint : "has_server_only"
    InterviewSession ||--|{ SessionQuestion : "contains"
    Question ||--o{ SessionQuestion : "used_in"
    SessionQuestion ||--o{ Turn : "records"
    Turn ||--o| TurnGrading : "graded_server_only"
    SessionQuestion ||--o{ EvidenceQuote : "has_evidence"
    Turn ||--o{ EvidenceQuote : "quoted_from"
```

### 7.2 Mô tả thực thể & nguyên tắc phân quyền (RLS)

| Thực thể | Vai trò & Thuộc tính khái niệm chính | Quyền truy cập & RLS |
| --- | --- | --- |
| **User** | Tài khoản người dùng do Supabase Auth quản lý (`id`, `email`, phương thức đăng nhập Email/Google). | Quản lý bởi Supabase Auth; làm gốc cho `auth.uid()`. |
| **Question** | Ngân hàng câu hỏi seed sẵn (`id`, `role`, `level`, `topic`, `prompt_text`, `is_active`). | Người dùng đã đăng nhập được đọc (`SELECT`); không cho client ghi/sửa/xóa. |
| **QuestionKeyPoint** | Đáp án chuẩn cho AI đối chiếu (`question_id`, `key_points`). | **Chỉ server (`api/`) đọc được** qua service role; thu hồi hoàn toàn quyền `SELECT` ở client/RLS. |
| **InterviewSession** | Một buổi phỏng vấn (`id`, `user_id`, `role`, `level`, `target_question_count` `3/5/7`, `status` `in_progress/completed/ended_early/grading_failed/cancelled`, `answered_count`, `total_score`, `avg_accuracy`, `avg_structure`, `avg_examples`, `valid_citation_ratio`, `manual_regrade_count` `0/1`, `started_at`, `completed_at`). | RLS: user chỉ đọc buổi của chính mình (`user_id = auth.uid()`); mọi thao tác tạo/cập nhật trạng thái & điểm thực hiện qua `api/`. |
| **SessionQuestion** | Từng câu chính trong 1 buổi (`id`, `session_id`, `question_id`, `order_index` `1..N`, `status` `pending/in_progress/answered/skipped/ungraded`, `followup_count` `0..2`, `final_accuracy`, `final_structure`, `final_examples`, `final_score`, `low_citation_confidence`). | RLS: user chỉ đọc các câu thuộc phiên của mình; các trường điểm (`final_*`, `low_citation_confidence`) chỉ được server ghi và chỉ được client đọc sau khi phiên đã ở trạng thái `completed` hoặc `ended_early` (khi đang `in_progress` giữ `NULL` để không lộ điểm giữa buổi); ghi qua `api/`. |
| **Turn** | Từng lượt hỏi-đáp trong 1 câu chính (`id`, `session_question_id`, `turn_index`, `prompt_type` `main/follow_up`, `prompt_text`, `user_answer`, `ai_follow_up_question`, `grading_status` `pending/graded/failed`, `created_at`). | RLS: user chỉ đọc các lượt thuộc phiên của mình (`user_id = auth.uid()`); không chứa điểm hay nhận xét; ghi qua `api/`. |
| **TurnGrading** | Kết quả chấm thô của từng lượt (`turn_id`, `raw_scores`, `raw_feedback`, `raw_evidence_quotes`, `ai_next_action`, `created_at`). | **Chỉ server (`api/`) đọc/ghi được** qua service role; thu hồi hoàn toàn quyền `SELECT` ở client/RLS để đảm bảo client không thể truy vấn điểm/nhận xét khi buổi đang `in_progress`. |
| **EvidenceQuote** | Nhận xét tiêu chí & trích dẫn nguyên văn đã xác thực cho câu chính (`id`, `session_question_id`, `source_turn_id`, `criterion` `accuracy/structure/examples`, `feedback_text`, `original_quote`, `citation_status` `verified/unverified/missing_content/skipped`). | RLS: user chỉ đọc các bản ghi thuộc phiên của mình **và** phiên đã ở trạng thái `completed` hoặc `ended_early`; ghi và xác thực trích dẫn chỉ thực hiện ở `api/`. |

---

## 8. Danh sách màn hình UI

### 8.1 Màn hình 1: Đăng nhập / Đăng ký (`/auth`)
- **Mục đích:** Xác thực người dùng bằng Email + Mật khẩu hoặc Google OAuth để bảo vệ và lưu trữ lịch sử luyện tập cá nhân.
- **Thành phần chính:** Tab chuyển đổi Đăng nhập / Đăng ký; form Email + Mật khẩu; nút **"Tiếp tục với Google"** (Supabase Auth Google OAuth); mô tả ngắn gọn mục đích ứng dụng.
- **Trạng thái:**
  - *Loading:* Vô hiệu hóa nút gửi/Google và hiển thị spinner khi đang xác thực hoặc chờ callback OAuth.
  - *Empty:* Không áp dụng (mặc định hiển thị form trống sẵn sàng nhập).
  - *Error:* Hiển thị thông báo lỗi rõ ràng khi sai email/mật khẩu, email đã tồn tại, mật khẩu không hợp lệ hoặc hủy/lỗi Google OAuth.
- **AC liên quan:** AC-01, AC-02, AC-03.

### 8.2 Màn hình 2: Thiết lập buổi phỏng vấn (`/setup`)
- **Mục đích:** Cho người dùng chọn cấu hình buổi phỏng vấn, kiểm tra lượt còn lại trong ngày và khởi tạo phiên mới.
- **Thành phần chính:**
  - 3 thẻ chọn **Vị trí**: `Frontend`, `Backend`, `Fullstack`.
  - Chọn **Mức độ**: `Intern`, `Fresher`.
  - Chọn **Số câu chính**: `3`, `5` (mặc định), `7`. *(Tuyệt đối không có ô chọn chủ đề.)*
  - Chỉ báo quota ngày: `Còn X/3 buổi hôm nay` (theo UTC+7).
  - Banner nhắc tiếp tục nếu đang có 1 buổi `Đang làm dở` (`in_progress`) kèm nút **"Làm tiếp"**.
  - Dòng cảnh báo tham khảo cố định (*"Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo..."*).
  - Nút **"Bắt đầu phỏng vấn"** và thanh điều hướng sang **Lịch sử** / Đăng xuất.
- **Trạng thái:**
  - *Loading:* Skeleton cho chỉ báo quota & trạng thái phiên đang mở; trạng thái loading trên nút khi đang gọi `POST /api/sessions`.
  - *Empty:* Khi hết lượt trong ngày (`0/3`) hiển thị thông báo hết lượt kèm mốc reset `00:00` giờ Việt Nam và khóa nút bắt đầu.
  - *Error:* Thông báo lỗi + nút thử lại khi tải thông tin quota/khởi tạo phiên thất bại (hoặc trả về thông báo cụ thể khi API báo `429`/`409`).
- **AC liên quan:** AC-03, AC-04, AC-05, AC-06, AC-07, AC-08.

### 8.3 Màn hình 3: Phiên phỏng vấn (`/sessions/:id`)
- **Mục đích:** Cung cấp không gian trả lời câu hỏi phỏng vấn bằng văn bản và tương tác follow-up với AI (ẩn hoàn toàn điểm số và nhận xét trong lúc làm).
- **Thành phần chính:**
  - Thanh tiêu đề hiển thị Vị trí, Mức độ, tiến độ `Câu k/N` và số lượt follow-up hiện tại.
  - Khung hội thoại hiển thị câu hỏi chính, câu trả lời đã gửi và câu hỏi follow-up (nếu có) của câu hiện tại.
  - Ô nhập văn bản kèm bộ đếm/gợi ý tối thiểu 10 ký tự và nút **"Gửi câu trả lời"**.
  - *(Bổ sung sau M1 — Web Speech API phía trình duyệt):* Nút 🔊 đọc câu hỏi (`window.speechSynthesis`, `vi-VN`) trên câu hỏi chính/tiếp nối và nút 🎤 ghi âm (`SpeechRecognition` / `webkitSpeechRecognition`, `lang: 'vi-VN'`, `interimResults`) đổ transcript vào ô trả lời cho phép chỉnh sửa trước khi gửi; nếu trình duyệt không hỗ trợ hoặc bị từ chối quyền micro thì ẩn nút 🎤, hiện thông báo và vẫn nhập chữ bình thường. Không gửi audio lên server.
  - Nút **"Bỏ qua câu"**, nút **"Hủy buổi"** (chỉ hiện khi chưa trả lời câu nào) hoặc **"Kết thúc sớm"** (chỉ hiện sau khi đã trả lời ≥ 1 câu chính, kèm hộp thoại xác nhận).
- **Trạng thái:**
  - *Loading:* Tải lại phiên từ DB khi mở/F5; khi gửi trả lời hiện trạng thái *"AI đang đọc câu trả lời..."* và sau `> 8 giây` hiện thêm *"AI đang xử lý lâu hơn bình thường, vui lòng chờ thêm..."*.
  - *Empty:* Không áp dụng cho phiên hợp lệ; nếu đường dẫn phiên không tồn tại hoặc không thuộc quyền sở hữu thì hiển thị thông báo kèm nút quay về Setup/Lịch sử.
  - *Error:* Lỗi validation tại chỗ khi câu trả lời `< 10` ký tự; khi Gemini lỗi/timeout (`25s`), giữ nguyên câu trả lời đã lưu và hiện thông báo lỗi kèm 2 nút **"Thử lại"** và **"Bỏ qua follow-up & sang câu tiếp"**.
- **AC liên quan:** AC-03, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-29, AC-30, AC-31, AC-32, AC-33 *(AC-30…AC-33 triển khai sau M1)*.

### 8.4 Màn hình 4: Báo cáo buổi phỏng vấn (`/reports/:id`)
- **Mục đích:** Trình bày kết quả đánh giá theo rubric 3 tiêu chí, nhận xét kèm dẫn chứng nguyên văn từng câu và hỗ trợ chấm lại khi cần.
- **Thành phần chính:**
  - Dòng cảnh báo tham khảo cố định ở đầu trang.
  - Banner cảnh báo độ tin cậy dẫn chứng kèm nút **"Chấm lại báo cáo"** (chỉ hiện khi tỷ lệ trích dẫn hợp lệ `< 70%` và chưa dùng lượt chấm lại thủ công).
  - Khu vực tổng quan buổi: Vị trí/Mức độ, Trạng thái (`Hoàn thành` / `Kết thúc sớm`), Điểm tổng (`X.X / 5.0`), Tỷ lệ hoàn thành (`M/N câu`), Điểm trung bình 3 tiêu chí (Độ đúng kỹ thuật, Cấu trúc, Ví dụ cụ thể).
  - Danh sách chi tiết `N` câu chính: đề bài, điểm từng câu và 3 tiêu chí, cảnh báo mức câu (nếu `≥ 2/3` tiêu chí `unverified`), nhận xét từng tiêu chí kèm **đoạn trích nguyên văn từ câu trả lời gốc** (hoặc nhãn `unverified` / `missing_content` / `skipped`), và mục mở rộng xem đầy đủ các lượt trả lời gốc của câu đó.
  - Nút điều hướng về **Lịch sử** và **Luyện buổi mới**.
- **Trạng thái:**
  - *Loading:* Skeleton khi tải báo cáo từ Supabase hoặc trạng thái đang chấm lại (timeout tự đặt `45s`).
  - *Empty:* Khi mở đường dẫn báo cáo không tồn tại hoặc của buổi chưa kết thúc (điều hướng đúng sang màn Phỏng vấn nếu `in_progress`).
  - *Error:* Với buổi ở trạng thái `Chờ chấm` (`grading_failed`), hiển thị thông báo lỗi chấm điểm cùng danh sách câu trả lời đã lưu và nút **"Tạo lại báo cáo"**; nếu bấm chấm lại tiếp tục lỗi thì giữ trạng thái và thông báo rõ ràng.
- **AC liên quan:** AC-19, AC-20, AC-21, AC-22, AC-23, AC-24.

### 8.5 Màn hình 5: Lịch sử & Tiến bộ (`/history`)
- **Mục đích:** Giúp người học xem lại toàn bộ buổi đã luyện và so sánh sự tiến bộ theo từng tiêu chí qua thời gian.
- **Thành phần chính:**
  - Bộ lọc **Vị trí** (`Tất cả` / `Frontend` / `Backend` / `Fullstack`) và **Mức độ** (`Tất cả` / `Intern` / `Fresher`).
  - 3 thẻ tổng quan (chỉ tính trên buổi `Hoàn thành` và `Kết thúc sớm` thuộc bộ lọc):
    1. Điểm tổng buổi gần nhất (`X.X/5.0`) + delta so với buổi liền trước cùng vị trí–mức độ.
    2. Điểm trung bình 3 tiêu chí + nhãn chỉ rõ **tiêu chí đang thấp nhất**.
    3. Tổng số buổi đã kết thúc & tỷ lệ trả lời trung bình (`M/N`).
  - Biểu đồ đường xu hướng (Điểm tổng + 3 tiêu chí theo thời gian, hiện từ buổi đã kết thúc thứ 2 trở lên; tooltip ghi ngày, độ dài buổi `3/5/7 câu` và `M/N`).
  - Bảng/danh sách lịch sử (loại trừ `cancelled`) với các cột: Ngày/giờ, Vị trí & Mức độ, Tiến độ (`M/N câu`), Điểm tổng + delta, 3 điểm tiêu chí, **Trạng thái** (`Hoàn thành` / `Kết thúc sớm` / `Đang làm dở` / `Chờ chấm`), và nút hành động (**Xem báo cáo** / **Làm tiếp** / **Tạo lại báo cáo**).
- **Trạng thái:**
  - *Loading:* Skeleton cho thẻ tổng quan, khu vực biểu đồ và danh sách dòng lịch sử.
  - *Empty:* Khi chưa có buổi nào (hoặc bộ lọc không có kết quả) hiển thị thông điệp gợi ý kèm nút **"Bắt đầu buổi phỏng vấn đầu tiên"** (hoặc xóa bộ lọc); khi mới có 1 buổi đã kết thúc thì ẩn biểu đồ đường và ghi chú *"Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ"*.
  - *Error:* Thông báo không tải được lịch sử kèm nút **"Thử lại"**.
- **AC liên quan:** AC-03, AC-19, AC-25, AC-26, AC-27, AC-28.

---

## 9. Câu hỏi còn mở và Các giả định

### 9.1 Câu hỏi còn mở (cần giải quyết ở bước lập kế hoạch kỹ thuật — Plan)
1. **Thời gian chạy tối đa (Max Duration) của Vercel Serverless Function theo gói đang dùng:** Các mốc timeout `25s` (lượt trả lời) và `45s` (chấm lại báo cáo) trong spec là mức tự đặt của ứng dụng, **không phải** giới hạn mặc định của nền tảng Vercel. Ở bước Plan, cần đối chiếu giới hạn thực tế của gói Vercel đang dùng (Hobby vs Pro, cấu hình `maxDuration` / Fluid Compute) để điều chỉnh timeout hoặc chia nhỏ thao tác chấm lại cho phù hợp.
2. **Model Gemini cụ thể & cấu hình Structured Output:** Chọn phiên bản Gemini API cụ thể đáp ứng đồng thời tốc độ phản hồi tốt cho 1 lượt hỏi-đáp + chấm điểm, hỗ trợ JSON Schema chặt chẽ và phù hợp giới hạn RPM/TPM miễn phí hoặc ngân sách dự án.
3. **Cấu hình xác nhận email trên Supabase Auth:** Quyết định bật hay tắt bước gửi email xác nhận (Confirm Email) cho đăng ký Email + Mật khẩu trên môi trường Supabase Cloud để khớp trải nghiệm đăng ký nhanh ở MVP.
4. **Cài đặt Google OAuth redirect URLs:** Xác định đầy đủ danh sách domain (localhost, Vercel preview, Vercel production) cần khai báo trên Google Cloud Console và Supabase Auth.
5. **Thư viện biểu đồ cho màn Lịch sử:** Chọn dùng SVG thuần hay thư viện chart nhẹ tương thích React + Tailwind để giữ bundle gọn.

### 9.2 Các giả định
- Người dùng luyện tập trên trình duyệt hiện đại (desktop/mobile web) có kết nối internet ổn định; ứng dụng không hỗ trợ chế độ offline.
- Múi giờ chuẩn để tính giới hạn `3 buổi/ngày` là cố định `Asia/Ho_Chi_Minh` (UTC+7) cho toàn bộ người dùng MVP (sinh viên IT tại Việt Nam).
- Bộ ngân hàng tối thiểu 60 câu hỏi kèm `key_points` sẽ được biên soạn và kiểm duyệt kỹ về mặt chuyên môn trước khi seed vào Supabase Postgres.
- Gemini API key có hạn mức đủ cho quá trình phát triển, kiểm thử và số lượng người dùng thử nghiệm MVP trong giới hạn 3 buổi/ngày/người dùng.
- Quy tắc bỏ qua toàn bộ `N` câu → hủy buổi là mặc định do reviewer đề xuất, chờ khách hàng xác nhận.
