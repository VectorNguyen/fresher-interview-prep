# Báo cáo đối chiếu UI Google Stitch với Spec SPEC-13 (MVP)

- **Ngày đối chiếu:** 2026-12-02
- **Tài liệu chuẩn:** `docs/specs/spec-13-interview-mvp.md` (đặc biệt mục 1.5, 4, 5, 6 và 8)
- **Nguồn UI đối chiếu:** `stitch-export/react/*.tsx`, `stitch-export/screens/*/code.html`, `stitch-export/tailwind.config.js`
- **Ghi chú bước hiện tại:** Giữ nguyên giao diện và cách vẽ đồng thời nhiều trạng thái từ Google Stitch; báo cáo này chỉ ghi nhận phần thiếu/lệch và phần thừa ngoài spec để xử lý ở các bước triển khai tiếp theo.

---

## Lưu ý về thư viện & tài nguyên ngoài

- **Không cài thêm thư viện npm ngoài** React, React DOM, React Router (`react-router-dom`), Vite, TypeScript và Tailwind CSS (`tailwindcss`, `postcss`, `autoprefixer`). Không cài Supabase SDK, thư viện icon hay thư viện biểu đồ.
- **Font & Icon qua Google Fonts CDN (`index.html`):** Giữ nguyên thẻ `<link>` tới Google Fonts cho bộ chữ `Inter`, `Plus Jakarta Sans`, `JetBrains Mono` và bộ icon font `Material Symbols Outlined`.
- **Biểu đồ & Icon Google:** Dùng SVG thuần có sẵn trong code Stitch (không cần cài thư viện biểu đồ/icon ở bước này).
- **Ảnh logo & avatar:** Hiện đang tham chiếu URL ảnh từ Google Stitch (`lh3.googleusercontent.com/aida-public/...`) và đã gom vào `src/data/placeholder.ts` (đánh dấu `// TODO: thay bằng dữ liệu thật`).

---

## Màn 1: Đăng nhập / Đăng ký (`/auth` — `src/pages/AuthPage.tsx`)

| Thành phần trong spec | Có trong UI? | Phần thừa ngoài spec |
| --- | --- | --- |
| Tab chuyển đổi **Đăng nhập / Đăng ký** | **Có** | Badge *"Hệ thống AI Mới Nhất 2025"* trên header. |
| Form **Email + Mật khẩu** | **Có** | Trường **Họ và tên** (tab Đăng ký), nhóm chọn **Mục tiêu ứng tuyển** (`Frontend/Backend/Fullstack`) ở tab Đăng ký, nhãn *"Ưu tiên .edu.vn"*. |
| Nút **"Tiếp tục với Google"** (Google OAuth) | **Có** | Link **"Quên mật khẩu?"** và checkbox **"Ghi nhớ phiên đăng nhập trên thiết bị này"**. |
| Mô tả ngắn gọn mục đích ứng dụng | **Có** | 2 thẻ tính năng bên dưới (có nội dung *"thuật toán, cấu trúc dữ liệu"*, *"Khả năng tư duy logic"* chưa khớp 3 tiêu chí rubric của spec) và footer *"Điều khoản dịch vụ / Chính sách bảo mật"* (link giả). |
| Trạng thái **Loading** (vô hiệu hóa nút gửi/Google + spinner khi xác thực/OAuth) | **Thiếu** (chưa có UI state loading trong component) | — |
| Trạng thái **Error** (sai email/mật khẩu, email đã tồn tại, mật khẩu không hợp lệ, hủy/lỗi Google OAuth) | **Thiếu** (chưa có vùng hiển thị thông báo lỗi) | — |

---

## Màn 2: Thiết lập buổi phỏng vấn (`/setup` — `src/pages/SetupPage.tsx`)

| Thành phần trong spec | Có trong UI? | Phần thừa ngoài spec |
| --- | --- | --- |
| 3 thẻ chọn **Vị trí** (`Frontend`, `Backend`, `Fullstack`), **không có ô chọn chủ đề** | **Có** (đúng là không có ô chọn chủ đề) | Mô tả mức Intern ghi *"Code review gợi ý nhiều bước"* và footer chung ghi *"Coding & System Design"* (lệch với phạm vi phỏng vấn văn bản, không live coding). |
| Chọn **Mức độ** (`Intern`, `Fresher`) | **Có** | — |
| Chọn **Số câu chính** (`3`, `5` mặc định, `7`) | **Có** (mặc định đang chọn `5`) | — |
| Chỉ báo quota ngày `Còn X/3 buổi hôm nay` (theo UTC+7) | **Có một phần** (hiển thị `Còn 2/3 buổi`, thiếu *"hôm nay"* và không nêu múi giờ Việt Nam / UTC+7) | Nút **"Mô phỏng hết lượt"** nằm ngay trong khung quota (công cụ demo trạng thái của Stitch). |
| Banner nhắc buổi `Đang làm dở` (`in_progress`) kèm nút **"Làm tiếp"** và vô hiệu hóa nút tạo buổi mới | **Có một phần** (có banner và nút **"Làm tiếp"**, nhưng nút **"Bắt đầu phỏng vấn"** chưa bị vô hiệu hóa khi banner đang hiện) | Nút **"Hủy buổi cũ"** trên banner (spec chỉ đặt nút "Làm tiếp" ở Setup; hủy buổi thực hiện trong phiên khi chưa trả lời câu nào). Đồng thời đang vẽ banner buổi dở song song với form mở sẵn. |
| Dòng cảnh báo tham khảo cố định (*"Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức."*) | **Có một phần** (rút ngắn còn *"Kết quả chỉ mang tính tham khảo"*) | — |
| Nút **"Bắt đầu phỏng vấn"** & thanh điều hướng sang **Lịch sử** / **Đăng xuất** | **Có** | Avatar và tên hồ sơ cứng *"Nguyễn Hải Đăng (Intern)"* ở header (spec chỉ lưu tài khoản Auth, chưa có trường profile/avatar). |
| Trạng thái **Loading** (skeleton quota & phiên đang mở; loading trên nút khi gọi `POST /api/sessions`) | **Thiếu** | — |
| Trạng thái **Empty** khi hết lượt `0/3` (thông báo mốc reset `00:00` UTC+7 & khóa nút bắt đầu) | **Có** (ẩn mặc định, bật qua nút mô phỏng; chưa ghi rõ múi giờ UTC+7) | — |
| Trạng thái **Error** (lỗi tải quota / lỗi khởi tạo phiên `429`/`409` + nút thử lại) | **Thiếu** | — |

---

## Màn 3: Phiên phỏng vấn (`/sessions/:id` — `src/pages/InterviewPage.tsx`)

| Thành phần trong spec | Có trong UI? | Phần thừa ngoài spec |
| --- | --- | --- |
| Thanh tiêu đề: Vị trí, Mức độ, tiến độ `Câu k/N` và **số lượt follow-up hiện tại** | **Có một phần** (có Vị trí, Mức độ, `Câu 2/5`, **thiếu chỉ báo số lượt follow-up hiện tại**, vd `Follow-up 1/2`) | Nhãn *"Intern Cấp Độ 1"* (spec chỉ có `Intern`/`Fresher`), badge *"Đang trực tuyến"*, thanh *"Auto-save: Đã đồng bộ 2 giây trước"* (spec lưu từng lượt khi bấm Gửi, không auto-save bản nháp). |
| Khung hội thoại hiển thị câu hỏi chính, câu trả lời đã gửi, câu follow-up; **ẩn hoàn toàn điểm và nhận xét** | **Có** | Badge chủ đề *"RDBMS & Data Modeling"* (chủ đề là phân loại nội bộ), khối sơ đồ *"Thực thể gợi ý tham chiếu"* trong câu hỏi chính. |
| Ô nhập văn bản kèm bộ đếm/gợi ý tối thiểu 10 ký tự và nút **"Gửi câu trả lời"** | **Có** | Nhãn *"Markdown & SQL Code"*, thanh chất lượng độ dài theo mốc 350 ký tự (*"Độ dài phù hợp"*), hộp *"Lời khuyên phỏng vấn kỹ thuật"*. |
| Nút **"Bỏ qua câu"**, nút **"Hủy buổi"** (chỉ hiện khi `M = 0`) hoặc **"Kết thúc sớm"** (chỉ hiện khi `M ≥ 1`, kèm hộp thoại xác nhận) | **Có một phần** (có đủ nút và 2 modal xác nhận, nhưng hiển thị **đồng thời** cả "Hủy buổi" lẫn "Kết thúc sớm"; thiếu hộp thoại xác nhận hủy khi bỏ qua câu cuối `N` mà `M = 0` theo AC-29) | Hiển thị cả 2 nút *"Hủy buổi phỏng vấn"* và *"Kết thúc sớm"* cùng lúc; nội dung modal hủy nói *"xóa dữ liệu nháp... đánh dấu chưa hoàn tất"* thay vì quy tắc `cancelled` không trừ quota. |
| Trạng thái **Loading** (tải lại phiên khi F5; khi gửi hiện *"AI đang đọc câu trả lời..."* và sau `> 8s` hiện thêm *"AI đang xử lý lâu hơn bình thường..."*) | **Có một phần** (có hộp loading AI gộp sẵn cả 2 dòng thông báo; **thiếu** trạng thái loading khi mở/F5 phiên) | Hộp **"Trạng thái mô phỏng cuộc phỏng vấn"** gồm 3 nút toggle (`Bình thường`, `AI Đang đọc`, `Lỗi kết nối AI`) dùng để preview nhiều trạng thái. |
| Trạng thái **Empty** (phiên không tồn tại / không thuộc quyền sở hữu kèm nút quay về Setup/Lịch sử) | **Thiếu** | — |
| Trạng thái **Error** (validation tại chỗ khi `< 10` ký tự nhắc nhập thêm hoặc bấm Bỏ qua; khi Gemini lỗi/timeout `25s` giữ câu trả lời + 2 nút **"Thử lại"** và **"Bỏ qua follow-up & sang câu tiếp"**) | **Có một phần** (có hộp lỗi AI kèm 2 nút; **thiếu** lỗi validation chặn gửi tại chỗ khi `< 10` ký tự) | — |

---

## Màn 4: Báo cáo buổi phỏng vấn (`/reports/:id` — `src/pages/ReportPage.tsx`)

| Thành phần trong spec | Có trong UI? | Phần thừa ngoài spec |
| --- | --- | --- |
| Dòng cảnh báo tham khảo cố định ở đầu trang | **Có một phần** (rút ngắn còn *"Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo"*, thiếu vế không thay thế đánh giá tuyển dụng chính thức) | Mã phiên `#DEV-8492`, thời lượng *"Thời gian: 42 phút 15 giây"*, thẻ *"Chủ đề: RDBMS & REST API"*. |
| Banner cảnh báo độ tin cậy dẫn chứng kèm nút **"Chấm lại báo cáo"** (khi tỷ lệ hợp lệ `< 70%` và chưa chấm lại thủ công) | **Có** | Đang vẽ đồng thời cả banner cảnh báo `< 70%`, thẻ `Chờ chấm` (`pending-state-card`) và kết quả báo cáo `Hoàn thành` trên cùng một trang. |
| Khu vực tổng quan: Vị trí/Mức độ, Trạng thái (`Hoàn thành`/`Kết thúc sớm`), Điểm tổng (`X.X / 5.0`), Tỷ lệ hoàn thành (`M/N câu`), Điểm trung bình 3 tiêu chí | **Có** | Thanh *"76% Chuẩn đầu ra"*, đoạn *"Nhận định tổng quan năng lực"* tự sinh cấp toàn buổi (spec chỉ quy định nhận xét theo từng câu và 3 tiêu chí). |
| Danh sách `N` câu chính: đề bài, điểm câu & **3 tiêu chí**, cảnh báo mức câu (`≥ 2/3` `unverified`), nhận xét 3 tiêu chí kèm **trích dẫn nguyên văn** (hoặc `unverified`/`missing_content`/`skipped`), mở rộng xem đầy đủ các lượt trả lời gốc | **Có một phần** (có 5 accordion minh họa các trạng thái; **thiếu** điểm & nhận xét đầy đủ cả 3 tiêu chí ở từng câu; **thiếu** cảnh báo độ tin cậy thấp mức câu khi `≥ 2/3` `unverified`; **thiếu** danh sách đầy đủ các lượt hỏi-đáp follow-up gốc; câu bỏ qua đang hiện `-- / 5.0` thay vì `0.0 / 5.0` và thiếu nhãn cố định *"Câu hỏi bị bỏ qua — không có nội dung trả lời"*) | **Speech-to-Text** đã chuyển từ *"ngoài phạm vi"* sang **giai đoạn sau M1** (nhập/đọc bằng Web Speech API phía trình duyệt ở màn Phỏng vấn — AC-30…AC-33, Issue `#13`). Tuy nhiên vì không gửi hay lưu audio lên server, các chi tiết lưu/phát lại audio ở màn Báo cáo (*"Cần nghe lại audio ở mốc 14:20"*, nhãn mic *"Ghi âm chuyển đổi văn bản"*) vẫn bỏ khỏi Báo cáo để phản ánh đúng dữ liệu văn bản thực tế. |
| Nút điều hướng về **Lịch sử** và **Luyện buổi mới** | **Có** | Nút **"Xuất PDF"** (**Out of scope** theo mục 1.5). |
| Trạng thái **Loading** (skeleton khi tải báo cáo / đang chấm lại timeout `45s`) | **Thiếu** (thẻ `Chờ chấm` hiện trộn giữa loading và nút tạo lại báo cáo) | — |
| Trạng thái **Empty** (báo cáo không tồn tại hoặc buổi đang `in_progress`) | **Thiếu** | — |
| Trạng thái **Error** cho buổi `Chờ chấm` (`grading_failed`) kèm danh sách câu trả lời đã lưu và nút **"Tạo lại báo cáo"** | **Có một phần** (có thẻ `Chờ chấm` + nút **"Tạo lại báo cáo"**, nhưng **thiếu** danh sách câu trả lời đã lưu khi báo cáo chưa tạo được) | — |

---

## Màn 5: Lịch sử & Tiến bộ (`/history` — `src/pages/HistoryPage.tsx`)

| Thành phần trong spec | Có trong UI? | Phần thừa ngoài spec |
| --- | --- | --- |
| Bộ lọc **Vị trí** (`Tất cả`/`Frontend`/`Backend`/`Fullstack`) và **Mức độ** (`Tất cả`/`Intern`/`Fresher`) | **Có** | Nút **"Xuất báo cáo PDF"** (**Out of scope** theo mục 1.5), bộ hiển thị khoảng ngày (*"15/10/2025 – 24/10/2025"*), ô tìm kiếm *"Tìm theo câu hỏi, chủ đề..."*, và thanh phân trang (*Trang trước / 1 / 2 / Trang sau*). |
| 3 thẻ tổng quan: (1) Điểm buổi gần nhất + delta cùng vị trí–mức độ; (2) Trung bình **từng tiêu chí trong 3 tiêu chí** + chỉ rõ tiêu chí yếu nhất; (3) Tổng số buổi đã kết thúc & tỷ lệ `M/N` trung bình | **Có một phần** (Thẻ 1 chưa nêu rõ so sánh *"cùng vị trí–mức độ"*; Thẻ 2 chỉ hiện 1 số gộp `3.6 / 5.0` thay vì tách điểm trung bình cho từng tiêu chí trong 3 tiêu chí; Thẻ 3 đầy đủ) | — |
| Biểu đồ đường xu hướng (Điểm tổng + 3 tiêu chí, từ buổi thứ 2 trở lên; tooltip ghi ngày, **độ dài buổi `3/5/7 câu`** và **`M/N`**) | **Có một phần** (có biểu đồ đường 4 trục bằng SVG thuần; tooltip mẫu **thiếu độ dài buổi `3/5/7 câu` và số câu đã trả lời `M/N`** và chưa tương tác theo từng điểm) | — |
| Bảng lịch sử (loại trừ `cancelled`): Ngày/giờ, Vị trí & Mức độ, `M/N câu`, Điểm tổng + **delta**, **3 điểm tiêu chí**, Trạng thái (đủ 4 giá trị), nút hành động (**Xem báo cáo** / **Làm tiếp** / **Tạo lại báo cáo**) | **Có một phần** (đủ 4 trạng thái và 3 hành động; **thiếu** delta trên từng dòng và **thiếu** cột hiển thị **3 điểm tiêu chí** của từng buổi) | Mô tả bảng ghi *"bản ghi âm/chữ phỏng vấn"* (lệch phạm vi văn bản); dòng `Chờ chấm` hiện spinner *"Đang xử lý"* thay vì hiển thị trạng thái lỗi chấm cần bấm tạo lại. |
| Trạng thái **Loading** (skeleton cho thẻ tổng quan, biểu đồ, bảng) | **Thiếu** | — |
| Trạng thái **Empty** (0 buổi kèm nút *"Bắt đầu buổi phỏng vấn đầu tiên"*; bộ lọc rỗng kèm nút xóa bộ lọc; 1 buổi ẩn biểu đồ kèm ghi chú cần ≥ 2 buổi) | **Có một phần** (có khối 0 buổi và 1 buổi nhưng đang vẽ sẵn ở mục 5 bên dưới bảng chính; **thiếu** trạng thái bộ lọc không có kết quả kèm nút xóa bộ lọc) | Mục 5 **"Mô phỏng các trạng thái giao diện đặc thù"** vẽ đồng thời cả danh sách 6 buổi, banner 1 buổi và empty state 0 buổi cùng lúc; 3 khối perk giới thiệu trong empty state. |
| Trạng thái **Error** (không tải được lịch sử kèm nút **"Thử lại"**) | **Thiếu** | — |
