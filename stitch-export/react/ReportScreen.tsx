// Exported from Google Stitch — Project 3543941789277537486
// Screen: Báo cáo kết quả phỏng vấn - DevMock (c5e53d10920b4367990769c4067ba6d4)
// Source HTML: ../screens/04-report/code.html

export function ReportScreen() {
  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased">
<header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)]"><div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"><div className="flex items-center gap-3 shrink-0"><img alt="DevMock Technical Interview Logo" className="h-8 w-auto object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAMxd0IjlKEVioEhqHk9FBqH9V98g1KMCTuI7woS857eIDlz9Ys2IXm-eDaRYNeGCyHjq5YbQHxZEngnfVR46b7IuNtXv9N-yVmSxhmuC3GWfYQgcPIZOCmRaWxDjxPbhvld_SeCOg99TLYOVB6E3jrXYgZ0pn48S41FCzQzEdmKa83GN8tTCZmmjOUXidlKY5jsHMbFBgzKF30SaMbu8SXNQEIfWpByeP8LmPe9YljxWEJAFr2BOPZWM0E6ytf2A"/><span className="font-headline-md text-headline-md text-primary tracking-tight">DevMock</span><span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full font-label-badge text-label-badge bg-surface-container text-on-surface-variant">Phỏng vấn kỹ thuật Intern &amp; Fresher</span></div><nav className="flex items-center gap-1 sm:gap-2" data-active-classes="bg-primary-container text-on-primary font-headline-sm rounded-lg"><a className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors" data-path="luyen-tap" href="#">Luyện tập</a><a className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors" data-path="lich-su" href="#">Lịch sử</a></nav><div className="flex items-center gap-3 shrink-0"><div className="flex items-center gap-2"><img alt="Profile" className="w-8 h-8 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCy5X9ZJwBVRgMsrgOzgdgbThuLb6nfR3HiB3OZQ7TK8Aqfei-kBVACd-7kFSNbdN3YRO_sx2FmejfT5jaQqkeriP97dhoylQMRBtbOlcth6a-nH_zG4EZ18kcKhL-AroQqP4_LwNBjlMmFqTYcbieegZNOT9zxwdzTaA-KlQBi8oaHfe3Hsm6izBrCyEHdW7Bf2vH_104AM00JouDt6YwrS7OX4D8w5EeRGXQCPu7zIf4ZtAnPnw8DYRlVqV4okA"/><span className="hidden md:inline font-headline-sm text-headline-sm text-on-surface">Nguyễn Hải Đăng (Intern)</span></div><a className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container transition-colors font-body-sm text-body-sm" data-path="dang-nhap" href="#"><span className="material-symbols-outlined text-[18px]">logout</span><span className="hidden sm:inline">Đăng xuất</span></a></div></div></header><main className="w-full pt-16 bg-surface min-h-[calc(100vh-4rem)]"><div className="flex flex-col w-full">
<div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
{/* Top Metadata & Disclaimer Line */}
<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest px-4 py-3 rounded-xl shadow-sm">
<div className="flex items-center gap-2.5">
<span className="material-symbols-outlined text-outline text-[18px]">verified_user</span>
<span className="font-body-sm text-body-sm text-on-surface-variant">
          Báo cáo phiên phỏng vấn kỹ thuật #DEV-8492 • Ứng viên: Nguyễn Hải Đăng (Intern Backend)
        </span>
</div>
<div className="flex items-center gap-1.5 self-start sm:self-auto bg-surface-container-low px-3 py-1 rounded-full">
<span className="material-symbols-outlined text-outline text-[16px]">info</span>
<span className="font-body-sm text-body-sm text-on-surface-variant font-medium">
          Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo
        </span>
</div>
</div>
{/* Citation Confidence Warning Banner */}
<div className="bg-amber-50 p-4 sm:p-4.5 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
<div className="flex items-start sm:items-center gap-3">
<div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
<span className="material-symbols-outlined text-[22px]">warning</span>
</div>
<div>
<h4 className="font-headline-sm text-headline-sm text-amber-900">Độ tin cậy trích dẫn cần đối soát</h4>
<p className="font-body-sm text-body-sm text-amber-800">
            Độ tin cậy trích dẫn ở một số câu trả lời còn thấp hoặc cần kiểm tra lại đối soát văn bản gốc.
          </p>
</div>
</div>
<button className="bg-surface-container-lowest text-amber-900 font-headline-sm text-headline-sm px-4 py-2 rounded-lg shadow-sm hover:bg-amber-100 transition-colors flex items-center justify-center gap-2 shrink-0" id="btn-re-evaluate">
<span className="material-symbols-outlined text-[18px]">sync</span>
<span>Chấm lại báo cáo</span>
</button>
</div>
{/* Pending / Evaluating State Preview Drawer / Callout */}
<div className="bg-surface-container-low p-4 sm:p-5 rounded-xl shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4" id="pending-state-card">
<div className="flex items-start sm:items-center gap-3.5">
<div className="relative w-9 h-9 rounded-lg bg-primary-fixed flex items-center justify-center shrink-0">
<span className="material-symbols-outlined text-primary text-[20px] animate-spin">autorenew</span>
</div>
<div>
<div className="flex items-center gap-2">
<span className="font-headline-sm text-headline-sm text-on-surface">Tiến trình chấm tự động bổ sung</span>
<span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-highest text-primary">Chờ chấm</span>
</div>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            Hệ thống AI đang phân tích toàn bộ câu trả lời và trích xuất bằng chứng theo ngữ cảnh dự án thực tế...
          </p>
</div>
</div>
<button className="w-full sm:w-auto bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors font-headline-sm text-headline-sm px-4 py-2 rounded-lg shadow-sm flex items-center justify-center gap-2 shrink-0">
<span className="material-symbols-outlined text-primary text-[18px]">restart_alt</span>
<span>Tạo lại báo cáo</span>
</button>
</div>
{/* Bento Grid: Overall Score & 3 Rubric Cards */}
<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
{/* Overall Score Badge Card (Col 1-5) */}
<div className="lg:col-span-5 bg-surface-container-lowest p-6 sm:p-7 rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden">
<div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary/5 rounded-full blur-2xl pointer-events-none"></div>
<div>
<div className="flex items-center justify-between gap-2">
<span className="font-label-badge text-label-badge text-on-surface-variant tracking-wider uppercase font-semibold">
              Điểm tổng quan phiên phỏng vấn
            </span>
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-badge text-label-badge bg-secondary-fixed text-on-secondary-fixed">
<span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
              Hoàn thành
            </span>
</div>
<div className="mt-5 flex items-baseline gap-4">
<div className="font-display text-display text-primary font-bold tracking-tight">
              3.8 <span className="font-headline-md text-headline-md text-on-surface-variant font-normal">/ 5.0</span>
</div>
<div className="px-2.5 py-1 rounded-lg bg-surface-container font-label-badge text-label-badge text-on-surface font-semibold">
              Tỷ lệ: 4/5 câu hỏi
            </div>
</div>
{/* Circular Metric / Visual Progress Bar */}
<div className="mt-4 pt-4 bg-surface-container-low p-4 rounded-xl">
<div className="flex items-center justify-between font-body-sm text-body-sm mb-1.5">
<span className="text-on-surface-variant font-medium">Tiêu chuẩn vòng kỹ thuật Intern/Fresher</span>
<span className="text-secondary font-semibold">76% Chuẩn đầu ra</span>
</div>
<div className="w-full h-2.5 bg-surface-container-highest rounded-full overflow-hidden">
<div className="h-full bg-primary-container rounded-full transition-all duration-700" style={{ width: "76%" }}></div>
</div>
</div>
<div className="mt-5 space-y-2">
<h4 className="font-headline-sm text-headline-sm text-on-surface">Nhận định tổng quan năng lực</h4>
<p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Ứng viên Nguyễn Hải Đăng thể hiện tư duy kiến trúc cơ sở dữ liệu quan hệ tốt, hiểu sâu về chuẩn hóa bảng và liên kết đa-đa. Cần rèn luyện cách giải thích gãy gọn hơn dưới áp lực thời gian thực và chú ý hoàn thành đủ toàn bộ câu hỏi mô phỏng.
            </p>
</div>
</div>
<div className="mt-6 pt-4 flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant bg-surface-container-lowest">
<span className="flex items-center gap-1.5">
<span className="material-symbols-outlined text-[16px] text-secondary">timer</span>
            Thời gian: 42 phút 15 giây
          </span>
<span className="flex items-center gap-1.5">
<span className="material-symbols-outlined text-[16px] text-outline">data_object</span>
            Chủ đề: RDBMS &amp; REST API
          </span>
</div>
</div>
{/* 3 Rubric Cards (Col 6-12) */}
<div className="lg:col-span-7 flex flex-col justify-between gap-4">
{/* Rubric 1: Độ đúng kỹ thuật */}
<div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm hover:shadow-md transition-shadow">
<div className="flex items-center justify-between gap-3">
<div className="flex items-center gap-3">
<div className="w-9 h-9 rounded-lg bg-primary-fixed flex items-center justify-center text-primary shrink-0">
<span className="material-symbols-outlined text-[20px]">terminal</span>
</div>
<div>
<h4 className="font-headline-sm text-headline-sm text-on-surface">Độ đúng kỹ thuật</h4>
<p className="font-body-sm text-body-sm text-on-surface-variant">Technical Accuracy</p>
</div>
</div>
<div className="text-right">
<span className="font-headline-md text-headline-md text-primary font-bold">4.0</span>
<span className="font-body-sm text-body-sm text-on-surface-variant">/ 5.0</span>
</div>
</div>
<div className="mt-3 w-full bg-surface-container rounded-full h-2 overflow-hidden">
<div className="bg-primary-container h-full rounded-full transition-all duration-700" style={{ width: "80%" }}></div>
</div>
<p className="mt-3 font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low p-2.5 rounded-lg">
            Nắm vững bản chất quan hệ bảng và khóa ngoại, giải thích chính xác cơ chế Junction table.
          </p>
</div>
{/* Rubric 2: Cấu trúc */}
<div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm hover:shadow-md transition-shadow">
<div className="flex items-center justify-between gap-3">
<div className="flex items-center gap-3">
<div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
<span className="material-symbols-outlined text-[20px]">account_tree</span>
</div>
<div>
<h4 className="font-headline-sm text-headline-sm text-on-surface">Cấu trúc</h4>
<p className="font-body-sm text-body-sm text-on-surface-variant">Structure &amp; Clarity</p>
</div>
</div>
<div className="text-right">
<span className="font-headline-md text-headline-md text-primary font-bold">3.5</span>
<span className="font-body-sm text-body-sm text-on-surface-variant">/ 5.0</span>
</div>
</div>
<div className="mt-3 w-full bg-surface-container rounded-full h-2 overflow-hidden">
<div className="bg-surface-tint h-full rounded-full transition-all duration-700" style={{ width: "70%" }}></div>
</div>
<p className="mt-3 font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low p-2.5 rounded-lg">
            Trình bày có mở đầu và kết luận rõ ràng, tuy nhiên các bước giải thích cần tách bullet points mạch lạc hơn.
          </p>
</div>
{/* Rubric 3: Ví dụ cụ thể */}
<div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm hover:shadow-md transition-shadow">
<div className="flex items-center justify-between gap-3">
<div className="flex items-center gap-3">
<div className="w-9 h-9 rounded-lg bg-secondary-fixed flex items-center justify-center text-secondary shrink-0">
<span className="material-symbols-outlined text-[20px]">schema</span>
</div>
<div>
<h4 className="font-headline-sm text-headline-sm text-on-surface">Ví dụ cụ thể</h4>
<p className="font-body-sm text-body-sm text-on-surface-variant">Real-world Examples &amp; Application</p>
</div>
</div>
<div className="text-right">
<span className="font-headline-md text-headline-md text-primary font-bold">3.9</span>
<span className="font-body-sm text-body-sm text-on-surface-variant">/ 5.0</span>
</div>
</div>
<div className="mt-3 w-full bg-surface-container rounded-full h-2 overflow-hidden">
<div className="bg-primary-container h-full rounded-full transition-all duration-700" style={{ width: "78%" }}></div>
</div>
<p className="mt-3 font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low p-2.5 rounded-lg">
            Đưa ra ví dụ bảng Student và Course trực quan, chỉ định đúng vị trí lưu trữ cột Grade.
          </p>
</div>
</div>
</div>
{/* Per-Question Evaluation Accordion List */}
<div className="space-y-4 pt-2">
<div className="flex items-center justify-between">
<div>
<h3 className="font-headline-lg text-headline-lg text-on-surface">Phân tích chi tiết từng câu hỏi</h3>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            Bằng chứng trích dẫn trực tiếp từ bản ghi lời nói (Speech-to-Text) và đánh giá đối chuẩn rubric
          </p>
</div>
<span className="hidden sm:inline-block font-label-badge text-label-badge px-3 py-1 bg-surface-container-high text-on-surface-variant rounded-full">
          5 câu hỏi phỏng vấn
        </span>
</div>
{/* Accordion Item 1: Đã hoàn thành (Expanded) */}
<div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
<button className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors">
<div className="flex items-center gap-3.5 min-w-0">
<span className="w-8 h-8 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
              1
            </span>
<div className="min-w-0">
<div className="flex flex-wrap items-center gap-2">
<span className="font-headline-sm text-headline-sm text-on-surface">Thiết kế bảng quan hệ Many-to-Many trong RDBMS</span>
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed">
                  Đã hoàn thành • 4.2 / 5.0
                </span>
</div>
<p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                Chủ đề: Database Design, Foreign Keys, Junction Table
              </p>
</div>
</div>
<span className="material-symbols-outlined text-outline text-[24px] transition-transform duration-200 rotate-180" id="acc-1-icon">
            keyboard_arrow_down
          </span>
</button>
<div className="px-5 sm:px-6 pb-6 pt-2 space-y-5" id="acc-1">
{/* Question Prompt */}
<div className="bg-surface-container-low p-4 rounded-xl">
<span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
              Câu hỏi từ người phỏng vấn
            </span>
<p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
              "Trong cơ sở dữ liệu quan hệ, làm thế nào để bạn biểu diễn và quản lý mối quan hệ Nhiều - Nhiều (Many-to-Many) giữa thực thể Sinh viên (Student) và Khóa học (Course)? Cột điểm số (Grade) nên được lưu trữ ở đâu?"
            </p>
</div>
{/* Candidate Answer with Highlighted Excerpts */}
<div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-sm space-y-3">
<div className="flex items-center justify-between">
<span className="font-label-badge text-label-badge text-on-surface-variant uppercase font-bold tracking-wider">
                Câu trả lời của ứng viên &amp; Trích dẫn bằng chứng
              </span>
<span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
<span className="material-symbols-outlined text-[16px] text-secondary">mic</span>
                Ghi âm chuyển đổi văn bản
              </span>
</div>
<div className="font-body-md text-body-md text-on-surface leading-loose">
              "Dạ thưa anh/chị,
              <mark className="bg-amber-100 text-amber-950 px-2 py-1 rounded font-medium inline">
                để lưu mối quan hệ Many-to-Many giữa Sinh viên và Khóa học, ta cần một bảng trung gian Enrollment [Đoạn trích 1: Độ đúng kỹ thuật], bảng này chứa hai khóa ngoại student_id và course_id
              </mark>
              liên kết tới khóa chính của hai bảng ban đầu. Cặp khóa ngoại này có thể kết hợp tạo thành Composite Primary Key để tránh trùng lặp. Về câu hỏi điểm số,
              <mark className="bg-secondary-container text-on-secondary-container px-2 py-1 rounded font-medium inline">
                cột điểm số Grade nên được đặt trực tiếp trong bảng Enrollment này [Đoạn trích 2: Ví dụ cụ thể]
              </mark>
              bởi vì điểm số thuộc tính mô tả hành động một sinh viên cụ thể tham gia một khóa học cụ thể, không thể đặt riêng ở Student hay Course."
            </div>
</div>
{/* Evidence Citations & Rubric Feedback Mapping */}
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
<div className="bg-amber-50/80 p-4 rounded-xl flex items-start gap-3">
<span className="material-symbols-outlined text-amber-800 text-[20px] shrink-0 mt-0.5">format_quote</span>
<div className="space-y-1">
<div className="flex items-center gap-2">
<span className="font-label-badge text-label-badge bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-semibold">
                    Đoạn trích 1 • Độ đúng kỹ thuật
                  </span>
<span className="font-label-code text-label-code text-amber-800">4.5 / 5.0</span>
</div>
<p className="font-body-sm text-body-sm text-amber-950">
<strong>Đánh giá của hệ thống:</strong> Ứng viên giải thích chuẩn xác định nghĩa bảng trung gian (Junction table / Associative table) và cơ chế khóa ngoại.
                </p>
</div>
</div>
<div className="bg-secondary-fixed/30 p-4 rounded-xl flex items-start gap-3">
<span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">verified</span>
<div className="space-y-1">
<div className="flex items-center gap-2">
<span className="font-label-badge text-label-badge bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full font-semibold">
                    Đoạn trích 2 • Ví dụ cụ thể
                  </span>
<span className="font-label-code text-label-code text-secondary font-semibold">4.8 / 5.0</span>
</div>
<p className="font-body-sm text-body-sm text-on-surface">
<strong>Đánh giá của hệ thống:</strong> Định vị đúng thuộc tính phụ thuộc vào mối quan hệ (relationship attribute). Ví dụ trực quan, dễ hiểu.
                </p>
</div>
</div>
</div>
</div>
</div>
{/* Accordion Item 2: Chưa có trích dẫn hợp lệ */}
<div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
<button className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors">
<div className="flex items-center gap-3.5 min-w-0">
<span className="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
              2
            </span>
<div className="min-w-0">
<div className="flex flex-wrap items-center gap-2">
<span className="font-headline-sm text-headline-sm text-on-surface">Sự khác biệt giữa REST API và GraphQL</span>
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-medium">
                  Chưa có trích dẫn hợp lệ
                </span>
<span className="font-label-code text-label-code text-on-surface-variant">3.2 / 5.0</span>
</div>
<p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                Chủ đề: API Architecture, Over-fetching, Under-fetching
              </p>
</div>
</div>
<span className="material-symbols-outlined text-outline text-[24px] transition-transform duration-200" id="acc-2-icon">
            keyboard_arrow_down
          </span>
</button>
<div className="hidden px-5 sm:px-6 pb-6 pt-2 space-y-4" id="acc-2">
<div className="bg-surface-container-low p-4 rounded-xl">
<span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
              Câu hỏi từ người phỏng vấn
            </span>
<p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
              "Khi nào bạn nên chọn GraphQL thay vì RESTful truyền thống? Hãy phân tích bài toán over-fetching."
            </p>
</div>
<div className="p-4 rounded-xl bg-amber-50 text-amber-900 flex items-start gap-3">
<span className="material-symbols-outlined text-[20px] text-amber-700 shrink-0">info</span>
<div className="space-y-1">
<span className="font-headline-sm text-headline-sm">Không thể trích xuất đoạn đối soát</span>
<p className="font-body-sm text-body-sm text-amber-800 leading-relaxed">
                Ứng viên trả lời có ý nhưng câu từ ngắn rời rạc, bộ lọc AI không trích được đoạn liên tục đủ ngưỡng tin cậy (Confidence score &lt; 0.60). Cần nghe lại audio ở mốc 14:20 hoặc bấm "Chấm lại báo cáo".
              </p>
</div>
</div>
</div>
</div>
{/* Accordion Item 3: Không có nội dung tương ứng */}
<div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
<button className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors">
<div className="flex items-center gap-3.5 min-w-0">
<span className="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
              3
            </span>
<div className="min-w-0">
<div className="flex flex-wrap items-center gap-2">
<span className="font-headline-sm text-headline-sm text-on-surface">Cơ chế Transaction ACID và bài toán Deadlock</span>
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-medium">
                  Không có nội dung tương ứng
                </span>
<span className="font-label-code text-label-code text-error font-medium">2.0 / 5.0</span>
</div>
<p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                Chủ đề: Database Concurrency &amp; Locks
              </p>
</div>
</div>
<span className="material-symbols-outlined text-outline text-[24px] transition-transform duration-200" id="acc-3-icon">
            keyboard_arrow_down
          </span>
</button>
<div className="hidden px-5 sm:px-6 pb-6 pt-2 space-y-4" id="acc-3">
<div className="bg-surface-container-low p-4 rounded-xl">
<span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
              Câu hỏi từ người phỏng vấn
            </span>
<p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
              "Hãy định nghĩa tính chất Isolation trong ACID và cách khắc phục khi xảy ra hiện tượng Deadlock giữa 2 transactions?"
            </p>
</div>
<div className="p-4 rounded-xl bg-surface-container-high text-on-surface-variant flex items-start gap-3">
<span className="material-symbols-outlined text-[20px] text-error shrink-0">highlight_off</span>
<div>
<span className="font-headline-sm text-headline-sm text-on-surface">Ứng viên bỏ trống luận điểm Deadlock</span>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-1 leading-relaxed">
                Ứng viên chỉ nhắc sơ qua về Isolation level (Read Committed) nhưng không trả lời giải pháp xử lý Deadlock (Retry, Lock Ordering). Do đó phần tiêu chí "Độ đúng kỹ thuật" và "Ví dụ" cho câu này bị trừ điểm nặng.
              </p>
</div>
</div>
</div>
</div>
{/* Accordion Item 4: Hoàn thành tốt */}
<div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
<button className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors">
<div className="flex items-center gap-3.5 min-w-0">
<span className="w-8 h-8 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
              4
            </span>
<div className="min-w-0">
<div className="flex flex-wrap items-center gap-2">
<span className="font-headline-sm text-headline-sm text-on-surface">Xử lý N+1 Query Problem trong ORM</span>
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed">
                  Đã hoàn thành • 4.5 / 5.0
                </span>
</div>
<p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                Chủ đề: Hibernate/JPA, Eager vs Lazy Loading, Eager Joins
              </p>
</div>
</div>
<span className="material-symbols-outlined text-outline text-[24px] transition-transform duration-200" id="acc-4-icon">
            keyboard_arrow_down
          </span>
</button>
<div className="hidden px-5 sm:px-6 pb-6 pt-2 space-y-4" id="acc-4">
<div className="bg-surface-container-low p-4 rounded-xl">
<span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
              Câu hỏi từ người phỏng vấn
            </span>
<p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
              "Vấn đề N+1 query trong các ORM là gì và bạn giải quyết nó bằng kỹ thuật nào trong môi trường production?"
            </p>
</div>
<div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm space-y-2">
<p className="font-body-md text-body-md text-on-surface">
              "Ứng viên đã trả lời đầy đủ cách sử dụng JOIN FETCH hoặc kỹ thuật Batch Fetching để giảm số lượng query xuống còn 1-2 lần gọi cơ sở dữ liệu."
            </p>
</div>
</div>
</div>
{/* Accordion Item 5: Bị bỏ qua (Skipped) */}
<div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden opacity-80 hover:opacity-100 transition-opacity">
<button className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors">
<div className="flex items-center gap-3.5 min-w-0">
<span className="w-8 h-8 rounded-full bg-surface-container text-outline flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
              5
            </span>
<div className="min-w-0">
<div className="flex flex-wrap items-center gap-2">
<span className="font-headline-sm text-headline-sm text-outline">Thiết kế hệ thống Rate Limiter đơn giản (Token Bucket)</span>
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-surface-container text-outline font-medium">
                  Câu hỏi bị bỏ qua
                </span>
<span className="font-label-code text-label-code text-outline">-- / 5.0</span>
</div>
<p className="font-body-sm text-body-sm text-outline truncate mt-0.5">
                Chủ đề: System Design, Redis, Token Bucket Algorithm
              </p>
</div>
</div>
<span className="material-symbols-outlined text-outline text-[24px] transition-transform duration-200" id="acc-5-icon">
            keyboard_arrow_down
          </span>
</button>
<div className="hidden px-5 sm:px-6 pb-6 pt-2 space-y-3" id="acc-5">
<div className="bg-surface-container-low p-4 rounded-xl text-outline">
<span className="font-label-badge text-label-badge text-outline uppercase font-bold tracking-wider">
              Câu hỏi phỏng vấn
            </span>
<p className="font-body-md text-body-md text-on-surface-variant mt-1.5 font-medium">
              "Làm thế nào để xây dựng một Middleware Rate Limiting hạn chế 100 requests/phút cho từng User IP sử dụng Redis?"
            </p>
</div>
<p className="font-body-sm text-body-sm text-outline italic">
            Phiên phỏng vấn kết thúc trước khi ứng viên tiến hành trả lời câu hỏi này. Không ghi nhận dữ liệu đánh giá.
          </p>
</div>
</div>
</div>
{/* Action Navigation Footer */}
<div className="pt-6 pb-12 flex flex-col sm:flex-row items-center justify-between gap-4">
<a className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shadow-sm flex items-center justify-center gap-2 font-headline-sm text-headline-sm" data-path="lich-su" href="#">
<span className="material-symbols-outlined text-[18px]">arrow_back</span>
<span>Về Lịch sử phỏng vấn</span>
</a>
<div className="flex items-center gap-3 w-full sm:w-auto">
<button className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors font-headline-sm text-headline-sm flex items-center justify-center gap-2">
<span className="material-symbols-outlined text-[18px]">download</span>
<span>Xuất PDF</span>
</button>
<a className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary-container text-on-primary hover:opacity-95 transition-opacity font-headline-sm text-headline-sm shadow-md flex items-center justify-center gap-2" data-path="luyen-tap" href="#">
<span className="material-symbols-outlined text-[18px]">add_circle</span>
<span>Luyện buổi mới</span>
</a>
</div>
</div>
</div>
</div>
</main><footer className="w-full bg-surface-container-low"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left"><div className="space-y-1"><p className="font-headline-sm text-headline-sm text-on-surface">DevMock Vietnam</p><p className="font-body-sm text-body-sm text-on-surface-variant">© 2024 DevMock. Nền tảng luyện tập phỏng vấn thuật toán &amp; hệ thống dành cho kỹ sư phần mềm trẻ.</p></div><p className="font-body-sm text-body-sm text-on-surface-variant max-w-md text-right sm:block hidden">Hệ thống tự động đánh giá mô phỏng theo tiêu chuẩn vòng kỹ thuật Coding &amp; System Design.</p></div></footer>
    </div>
  );
}

export default ReportScreen;
