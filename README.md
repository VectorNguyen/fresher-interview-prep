<div align="center">

# DevMock — Ứng dụng luyện phỏng vấn cho Intern & Fresher IT

**Một sản phẩm giải bài toán ôn phỏng vấn cho sinh viên IT, được xây dựng theo quy trình Human-in-the-Loop SDLC: con người đóng vai người điều phối (Orchestrator), AI thực thi từng phần việc có kiểm soát.**

*Spec là bản đồ tổng. Tiêu chí nghiệm thu là thước đo. Con người là người ra quyết định ở mọi ngã rẽ.*

[![Live Demo](https://img.shields.io/badge/Trải_nghiệm_Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)

[Bài toán & Sản phẩm](#vì-sao-mình-làm-devmock) · [Chức năng & Giao diện](#chức-năng-chính--giao-diện) · [Cách mình làm việc với AI (Human-in-the-Loop SDLC)](#cách-mình-làm-việc-với-ai-human-in-the-loop-sdlc) · [Các giai đoạn & Bộ prompt](#các-giai-đoạn-thiết-kế-và-vận-hành) · [Nhật ký AI](docs/ai-log.md)

</div>

---

## Vì sao mình làm DevMock?

Sinh viên IT mới ra trường hoặc chuẩn bị đi thực tập (Intern/Fresher) thường vấp đúng ba khó khăn khi ôn phỏng vấn kỹ thuật:

1. **Không biết mình sẽ bị hỏi gì** — tài liệu trên mạng rời rạc, khó tự chọn bộ câu hỏi sát với vị trí và kỹ năng mình đang ứng tuyển.
2. **Tự luyện một mình nhưng không ai góp ý** — tự đọc câu hỏi rồi tự nghĩ trong đầu rất dễ chủ quan; đến lúc phải diễn đạt thành lời dưới áp lực thời gian thì lại lúng túng.
3. **Không biết mình đang tiến bộ hay hổng chỗ nào** — ôn nhiều nhưng không có chỗ lưu lại bài làm, không thấy rõ ý nào đã nói được, ý nào còn thiếu.

**DevMock** ra đời để giải đúng ba nỗi đau đó: tạo một không gian để các bạn Intern/Fresher **tự chọn đúng bộ kỹ năng mình cần, tập trả lời dưới đồng hồ đếm ngược như đi phỏng vấn thật, xem lại nhận xét chi tiết kèm đáp án chuẩn để ôn tập, và theo dõi sự tiến bộ qua từng buổi.**

---

## Chức năng chính & Giao diện

Giao diện được thiết kế theo hướng **tối giản, sáng sủa, ít nhiễu** để người học tập trung hoàn toàn vào câu hỏi và lời giải, hiển thị gọn gàng trên cả máy tính lẫn điện thoại:

- **Thiết lập buổi phỏng vấn linh hoạt:** chọn 5 vị trí (*Frontend, Backend, Fullstack, Mobile, DevOps*), 2 mức độ (*Intern / Fresher*), 12 kỹ năng chuẩn (hoặc tự gõ kỹ năng ngoài danh sách như `Flutter`, `Kotlin`, `GraphQL`), ngôn ngữ (*Tiếng Việt / English*) và giới hạn thời gian mỗi câu (`30 / 45 / 60 giây`).
- **Tập trả lời như phỏng vấn thật:** bấm bắt đầu là vào thẳng câu hỏi, đếm chuẩn bị **`3 – 2 – 1`** rồi tự bật micro ghi âm trong thời gian đã chọn (không có micro thì tự chuyển sang gõ chữ), kèm nút **nghe đọc câu hỏi thành tiếng 🔊**.
- **Tách rõ 2 chế độ học và thi:**
  - **Ôn tập:** học nhanh, không áp lực — có sẵn **2 nút cạnh nhau ngay trước khi trả lời**: **Hiện gợi ý** và **Hiện câu trả lời chi tiết**, hỗ trợ tạm dừng đồng hồ khi cần suy nghĩ.
  - **Thi thật:** mô phỏng phòng phỏng vấn nghiêm túc — ẩn toàn bộ gợi ý và đáp án suốt buổi, tính giờ chuẩn để đo năng lực khách quan.
- **Báo cáo chi tiết để ôn lại:** chấm điểm thang `/100`, phân tách rõ ý nào **✔ Làm được** và ý nào **✘ Chưa được**, trích dẫn trực tiếp từ chính câu trả lời của bạn kèm **đáp án chuẩn** cho từng câu.
- **Lịch sử & theo dõi tiến bộ:** lưu lại toàn bộ buổi đã luyện và vẽ biểu đồ tiến bộ riêng cho các buổi **Thi thật**.

<table>
  <tr>
    <td width="33%" align="center">
      <b>Chọn vị trí, kỹ năng &amp; thời gian</b><br/>
      <img src="reviews/v3-issue-80/setup-1440.png" width="100%" alt="Màn thiết lập buổi phỏng vấn" />
    </td>
    <td width="33%" align="center">
      <b>Ôn tập: Gợi ý &amp; Đáp án chi tiết song song</b><br/>
      <img src="reviews/v3-issue-79/practice-recording-1440.png" width="100%" alt="Màn phòng ôn tập DevMock" />
    </td>
    <td width="33%" align="center">
      <b>Báo cáo `/100` &amp; đối chiếu ý chính</b><br/>
      <img src="reviews/v3-issue-80/report-1440.png" width="100%" alt="Màn báo cáo kết quả" />
    </td>
  </tr>
</table>

---

## Cách mình làm việc với AI (Human-in-the-Loop SDLC)

Thứ quan trọng nhất mình muốn thể hiện trong dự án này không chỉ là bản thân ứng dụng, mà là **cách một người thiết kế, điều phối và kiểm soát AI xuyên suốt vòng đời phát triển phần mềm (SDLC)**.

### Vì sao không "chat một mạch với AI để làm app"?

Khi để AI làm tự do trong một cuộc hội thoại dài, ba vấn đề rất nhanh xảy ra: AI **quên mất các quyết định trước đó**, **tự đoán khi đề bài còn mơ hồ**, và **làm thừa những thứ người dùng không cần**.

Cách mình giải quyết là **đổi vai**: mình đóng vai **Orchestrator (người điều phối)** — giữ toàn bộ bản đồ sản phẩm bằng tài liệu rõ ràng, còn AI thực thi từng phần việc nhỏ theo đúng luật đã định.

```mermaid
flowchart TB
  subgraph H["👤 Con người (Orchestrator)"]
    SPEC[("Bản đồ tổng<br/>Quy ước · Spec · Kế hoạch")]
    GATE{"Duyệt & Trải nghiệm thật<br/>Đạt yêu cầu chưa?"}
  end
  SPEC -- "chia thành từng đầu việc<br/>rõ phạm vi & tiêu chí" --> TASK["Đầu việc #N<br/>(tự đủ ngữ cảnh)"]
  TASK -- "mở phiên sạch giao việc" --> AI1["🤖 AI thực thi<br/>làm đúng phạm vi được giao"]
  AI1 -- "mở phiên mới độc lập" --> AI2["🔍 AI review chéo<br/>soi lỗi & ca biên"]
  AI2 -- "kết quả + ảnh thực tế" --> GATE
  GATE -- "đạt → ghi nhật ký,<br/>đi tiếp việc sau" --> SPEC
  GATE -- "chưa đạt → sửa lại" --> AI1
  FB["Tự dùng thử thực tế<br/>như một ứng viên"] -- "điều chỉnh spec<br/>& tinh giản" --> SPEC
```

### Ba nguyên tắc mình giữ xuyên suốt dự án

| Nguyên tắc | Cách mình áp dụng thực tế |
|---|---|
| **Chốt tài liệu trước, làm sản phẩm sau** | Không bao giờ để AI nhảy thẳng vào làm tính năng khi chưa chốt rõ: làm cho ai, giải nỗi đau gì, phạm vi tới đâu và *không làm gì*. Mọi thay đổi sau này đều quay lại cập nhật tài liệu trước. |
| **Mỗi đầu việc một phiên sạch, tách người làm và người soát** | Không dồn tất cả vào một khung chat dài. Mỗi phần việc được giao trong một phiên mới đọc lại tài liệu gốc; xong thì mở **một phiên AI khác** đóng vai reviewer khó tính để soi lại, tránh việc AI tự chấm bài của mình. |
| **Con người là cổng kiểm soát cuối cùng** | Không chấp nhận câu *"xong rồi"* bằng lời. Mình tự mở ứng dụng chạy thử luồng thật, kiểm tra các điểm quan trọng, ghi lại những gì mình sửa hoặc từ chối vào [`docs/ai-log.md`](docs/ai-log.md) rồi mới cho đi tiếp. |

### Phân vai rõ ràng: Con người quyết gì, AI làm gì?

| Con người (Orchestrator) quyết định | AI hỗ trợ thực thi |
|---|---|
| Xác định đối tượng người dùng, nỗi đau thật và ranh giới *làm / không làm* | Đặt câu hỏi gợi mở, đề xuất 2–3 phương án kèm ưu/nhược điểm |
| Chọn phương án phù hợp nhất khi có đánh đổi (độ phức tạp vs trải nghiệm) | Triển khai gọn đúng trong phạm vi đầu việc đã chốt |
| Duyệt từng giai đoạn: Spec → Giao diện → Kế hoạch → Danh sách việc | Đóng vai reviewer độc lập để phát hiện điểm sơ hở, ca biên |
| Trực tiếp trải nghiệm sản phẩm thật và **dám cắt bỏ** những thứ rườm rà | Ghi chép lại thay đổi và chuẩn bị bằng chứng để con người đối chiếu |

---

## Các giai đoạn thiết kế và vận hành

Toàn bộ dự án đi theo **bộ prompt chia giai đoạn** ([`Bộ prompt SPEC-13 – Ứng dụng luyện phỏng vấn.md`](Bộ%20prompt%20SPEC-13%20–%20Ứng%20dụng%20luyện%20phỏng%20vấn.md)), mỗi giai đoạn đều có **đầu ra rõ ràng** và **cổng duyệt của con người** trước khi bước tiếp:

| Giai đoạn | Mình làm gì ở bước này | Kết quả đầu ra |
|---|---|---|
| **1. Đặt luật làm việc chung** | Thiết lập bộ quy ước ngay từ ngày đầu để mọi phiên AI về sau đều tuân theo chung một kỷ luật (không tự thêm tính năng ngoài yêu cầu, không dùng dữ liệu giả, mọi thay đổi phải có nhật ký). | [`AGENTS.md`](AGENTS.md), [`docs/ai-log.md`](docs/ai-log.md) |
| **2. Brainstorming & Thiết kế Spec** | Yêu cầu AI đóng vai người phân tích, hỏi **từng câu một** kèm 2–3 lựa chọn có ưu/nhược. Mình tự chốt từng luật: cách chọn câu hỏi, chế độ Ôn tập vs Thi thật, tiêu chí chấm điểm rõ mốc, quy tắc trích dẫn nguyên văn và danh sách *Out of scope*. | [`docs/specs/spec-13-interview-mvp.md`](docs/specs/spec-13-interview-mvp.md), [`docs/specs/spec-13-v2.md`](docs/specs/spec-13-v2.md) |
| **3. Phác thảo giao diện & Rà sai lệch** | Dựng nhanh các màn hình theo danh sách trong spec, sau đó yêu cầu đối chiếu ngược lại từng màn hình để liệt kê **phần thừa** (AI tự thêm ngoài yêu cầu) và **phần thiếu** → mình duyệt cắt sạch phần thừa trước khi đi tiếp. | [`docs/stitch-gap-report.md`](docs/stitch-gap-report.md), hệ thống giao diện thống nhất |
| **4. Lập kế hoạch & Chia nhỏ đầu việc** | Từ spec đã chốt, chia toàn bộ dự án thành lộ trình **làm chạy được luồng cốt lõi trước rồi mới mở rộng**, cắt thành từng đầu việc độc lập có thứ tự phụ thuộc và tiêu chí hoàn thành rõ ràng. | [`docs/plans/`](docs/plans/spec-13-v2-implementation-plan.md), backlog GitHub Issues |
| **5. Vòng lặp Thực thi → Review chéo → Nghiệm thu** | Giao từng đầu việc một cho phiên AI sạch; yêu cầu AI chỉ ra những chỗ quan trọng nhất để mình đọc hiểu; mở phiên thứ hai review độc lập; cuối cùng mình chạy thử thật, ghi lại điểm đã chỉnh vào nhật ký rồi mới chốt. | Từng Pull Request nhỏ, [`reviews/`](reviews/v3-final.md), [`docs/ai-log.md`](docs/ai-log.md) |
| **6. Tiến hóa theo trải nghiệm thật (V1 → V2 → bản hiện tại)** | Mỗi lần tự đóng vai sinh viên luyện thử trên bản thật, mình gom phản hồi quay lại chỉnh spec trước: mở rộng ngân hàng câu hỏi song ngữ, tách hẳn Ôn tập / Thi thật, thêm nút **Hiện câu trả lời chi tiết** song song với **Hiện gợi ý**, và tinh giản mọi chi tiết rườm rà. | Sản phẩm hoàn thiện tại [Live Demo](https://fresher-interview-prep.vercel.app) |

---

## Bài học lớn nhất: Spec đúng chưa chắc đã là sản phẩm dễ dùng

Trong quá trình phát triển, có những ý tưởng nghe rất hấp dẫn lúc mới lên kế hoạch và AI đã dựng xong đúng từng tiêu chí. Nhưng khi **chính mình tự mở lên luyện thử như một sinh viên sắp đi phỏng vấn**, mình mới thấy những yếu tố cầu kỳ lại gây phân tâm và làm chậm nhịp ôn tập.

Nhờ giữ quy trình **Human-in-the-Loop**, mình chủ động cắt bỏ các phần rườm rà và quay về đúng giá trị cốt lõi nhất cho người học: **vào bài nhanh, thấy câu hỏi rõ ràng, tập nói có đồng hồ đếm ngược, bí ở chế độ Ôn tập thì mở ngay Gợi ý hoặc Câu trả lời chi tiết đặt cạnh nhau, xong buổi có báo cáo chỉ rõ chỗ làm được và chỗ cần cải thiện.**

AI giúp đi rất nhanh, nhưng **chính sự chủ động thiết kế spec, kiểm soát từng vòng lặp và dám lược bỏ của con người** mới tạo ra một sản phẩm thực sự gọn và có ích.

---

### Tài liệu lưu vết trong repo

- [`AGENTS.md`](AGENTS.md) — Bộ quy ước làm việc với AI trong toàn bộ dự án
- [`Bộ prompt SPEC-13 – Ứng dụng luyện phỏng vấn.md`](Bộ%20prompt%20SPEC-13%20–%20Ứng%20dụng%20luyện%20phỏng%20vấn.md) — Bộ prompt chuẩn cho từng giai đoạn
- [`docs/specs/`](docs/specs/spec-13-v2.md) — Tài liệu đặc tả sản phẩm qua các phiên bản
- [`docs/ai-log.md`](docs/ai-log.md) — Nhật ký cộng tác AI: ghi lại mọi quyết định, chỉnh sửa và lý do qua từng bước

---

**Tác giả:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · xây dựng cho sinh viên IT luyện phỏng vấn Intern/Fresher.
