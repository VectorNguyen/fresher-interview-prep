// Exported from Google Stitch — Project 3543941789277537486
// Screen: Thiết lập buổi phỏng vấn - DevMock (dc66cff3f1c041f0a6edf036fa591f96)
// Source HTML: ../screens/02-setup/code.html

export function SetupScreen() {
  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased">
<header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)]"><div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"><div className="flex items-center gap-3 shrink-0"><img alt="DevMock Technical Interview Logo" className="h-8 w-auto object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAMxd0IjlKEVioEhqHk9FBqH9V98g1KMCTuI7woS857eIDlz9Ys2IXm-eDaRYNeGCyHjq5YbQHxZEngnfVR46b7IuNtXv9N-yVmSxhmuC3GWfYQgcPIZOCmRaWxDjxPbhvld_SeCOg99TLYOVB6E3jrXYgZ0pn48S41FCzQzEdmKa83GN8tTCZmmjOUXidlKY5jsHMbFBgzKF30SaMbu8SXNQEIfWpByeP8LmPe9YljxWEJAFr2BOPZWM0E6ytf2A"/><span className="font-headline-md text-headline-md text-primary tracking-tight">DevMock</span><span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full font-label-badge text-label-badge bg-surface-container text-on-surface-variant">Phỏng vấn kỹ thuật Intern &amp; Fresher</span></div><nav className="flex items-center gap-1 sm:gap-2" data-active-classes="bg-primary-container text-on-primary font-headline-sm rounded-lg"><a className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors" data-path="luyen-tap" href="#">Luyện tập</a><a className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors" data-path="lich-su" href="#">Lịch sử</a></nav><div className="flex items-center gap-3 shrink-0"><div className="flex items-center gap-2"><img alt="Profile" className="w-8 h-8 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCy5X9ZJwBVRgMsrgOzgdgbThuLb6nfR3HiB3OZQ7TK8Aqfei-kBVACd-7kFSNbdN3YRO_sx2FmejfT5jaQqkeriP97dhoylQMRBtbOlcth6a-nH_zG4EZ18kcKhL-AroQqP4_LwNBjlMmFqTYcbieegZNOT9zxwdzTaA-KlQBi8oaHfe3Hsm6izBrCyEHdW7Bf2vH_104AM00JouDt6YwrS7OX4D8w5EeRGXQCPu7zIf4ZtAnPnw8DYRlVqV4okA"/><span className="hidden md:inline font-headline-sm text-headline-sm text-on-surface">Nguyễn Hải Đăng (Intern)</span></div><a className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container transition-colors font-body-sm text-body-sm" data-path="dang-nhap" href="#"><span className="material-symbols-outlined text-[18px]">logout</span><span className="hidden sm:inline">Đăng xuất</span></a></div></div></header><main className="w-full pt-16 bg-surface min-h-[calc(100vh-4rem)]"><div className="flex flex-col w-full">
<div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
{/* Top Meta Strip: Title, Quota & Interactive States preview */}
<div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
<div className="space-y-1.5">
<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-badge text-label-badge">
<span className="inline-block w-2 h-2 rounded-full bg-secondary"></span>
<span>Hệ thống tạo đề phỏng vấn tự động</span>
</div>
<h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Thiết lập phòng phỏng vấn kỹ thuật</h1>
<p className="font-body-md text-body-md text-on-surface-variant">Lựa chọn vị trí chuyên môn, trình độ ứng tuyển và độ sâu của bộ câu hỏi trước khi bắt đầu.</p>
</div>
{/* Daily Quota Indicator Component */}
<div className="flex items-center gap-4 bg-surface-container-lowest p-4 rounded-xl shadow-sm shrink-0 border border-transparent">
<div className="flex flex-col gap-1.5 min-w-[210px]">
<div className="flex items-center justify-between">
<span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5">
<span className="material-symbols-outlined text-[18px] text-primary">event_available</span>
              Lượt hôm nay
            </span>
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-semibold" id="quota-badge">
              Còn 2/3 buổi
            </span>
</div>
{/* Progress bar */}
<div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
<div className="bg-primary-container h-full rounded-full transition-all duration-300" id="quota-progress-bar" style={{ width: "66.6%" }}></div>
</div>
<div className="flex items-center justify-between text-on-surface-variant">
<span className="font-body-sm text-body-sm">Đã dùng: 1 buổi</span>
<span className="font-body-sm text-body-sm">Tối đa: 3 buổi</span>
</div>
</div>
<div className="h-10 w-px bg-surface-container"></div>
{/* Interactive preview switcher button for demo states */}
<button className="group flex flex-col items-center justify-center p-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer text-center" id="toggle-quota-btn" title="Xem thử giao diện khi hết lượt" type="button">
<span className="material-symbols-outlined text-[20px] text-tertiary">swap_horiz</span>
<span className="font-body-sm text-body-sm font-medium mt-0.5">Mô phỏng hết lượt</span>
</button>
</div>
</div>
{/* 2. Unfinished Session Banner (Indigo toned notification) */}
<div className="w-full bg-surface-container-low rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm relative overflow-hidden" id="unfinished-session-banner">
<div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary-container"></div>
<div className="flex items-start sm:items-center gap-3.5 pl-2">
<div className="w-10 h-10 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary-container shrink-0 shadow-sm">
<span className="material-symbols-outlined text-[24px]">hourglass_top</span>
</div>
<div className="space-y-0.5">
<div className="flex items-center gap-2">
<span className="font-headline-sm text-headline-sm text-on-surface">Buổi phỏng vấn chưa hoàn thành</span>
<span className="inline-flex items-center px-2 py-0.5 rounded-full font-label-badge text-label-badge bg-surface-container-high text-primary font-medium">Đang lưu dở</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant">
            Bạn có 1 buổi phỏng vấn <strong className="text-on-surface font-semibold">Backend Developer (Intern)</strong> đang làm dở (đã hoàn thành 2/5 câu).
          </p>
</div>
</div>
<div className="flex items-center gap-2.5 sm:self-center shrink-0 pl-2 sm:pl-0">
<button className="px-3.5 py-2 rounded-lg font-body-md text-body-md text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors" type="button">
          Hủy buổi cũ
        </button>
<a className="inline-flex items-center gap-2 bg-primary-container hover:bg-primary text-on-primary font-body-md text-body-md font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm" href="#">
<span className="material-symbols-outlined text-[18px]">play_arrow</span>
          Làm tiếp
        </a>
</div>
</div>
{/* Quota Exhausted Warning State Box (Toggleable / Visual Mockup) */}
<div className="hidden w-full bg-surface-container-highest rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm" id="quota-exhausted-state-box">
<div className="flex items-center gap-3">
<div className="w-9 h-9 rounded-lg bg-surface-container-lowest flex items-center justify-center text-tertiary shrink-0">
<span className="material-symbols-outlined text-[22px]">lock_clock</span>
</div>
<div className="space-y-0.5">
<p className="font-headline-sm text-headline-sm text-on-surface">Bạn đã sử dụng hết hạn mức trong ngày</p>
<p className="font-body-md text-body-md text-on-surface-variant">
            Còn <strong>0/3 buổi hôm nay</strong>. Lượt luyện tập sẽ được làm mới tự động vào <strong>00:00</strong>.
          </p>
</div>
</div>
<span className="font-label-badge text-label-badge px-3 py-1 rounded-full bg-surface-container-lowest text-tertiary font-semibold shrink-0">
        Khóa tạo đề mới
      </span>
</div>
{/* Form Section Grid */}
<form className="space-y-10" id="setup-form">
{/* Section 1: Role Selection (3 Cards, NO topic selection) */}
<section className="space-y-4">
<div className="flex items-center justify-between">
<div>
<h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
<span className="w-6 h-6 rounded-md bg-surface-container-high text-primary flex items-center justify-center font-label-code text-label-code">1</span>
              Chọn vị trí phỏng vấn
            </h2>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Các đề bài và câu hỏi tình huống sẽ được điều chỉnh sát với yêu cầu thực tế của từng định hướng.</p>
</div>
<span className="font-body-sm text-body-sm text-on-surface-variant hidden sm:inline">Bắt buộc chọn 1 vị trí</span>
</div>
<div className="grid grid-cols-1 md:grid-cols-3 gap-5" id="role-cards-container">
{/* Card 1: Frontend Developer */}
<div className="role-card group relative p-6 rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between" data-role="frontend">
<div className="space-y-4">
<div className="flex items-center justify-between">
<div className="w-12 h-12 rounded-xl bg-surface-container-low text-primary flex items-center justify-center group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
<span className="material-symbols-outlined text-[28px]">code</span>
</div>
<span className="role-badge hidden font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary font-semibold">
                  Đang chọn
                </span>
</div>
<div>
<h3 className="font-headline-md text-headline-md text-on-surface">Frontend Developer</h3>
<p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                  HTML/CSS, JavaScript/TypeScript, React/Vue, State Management, Web Performance, DOM &amp; Browser APIs.
                </p>
</div>
</div>
<div className="mt-6 pt-4 flex items-center gap-1.5 text-on-surface-variant font-body-sm text-body-sm">
<span className="material-symbols-outlined text-[16px] text-secondary">check_circle</span>
              Phù hợp Web Client &amp; UI Logic
            </div>
</div>
{/* Card 2: Backend Developer (Default Active) */}
<div className="role-card active group relative p-6 rounded-xl bg-surface-container-low shadow-md transition-all cursor-pointer flex flex-col justify-between" data-role="backend">
<div className="space-y-4">
<div className="flex items-center justify-between">
<div className="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-sm">
<span className="material-symbols-outlined text-[28px]">database</span>
</div>
<span className="role-badge font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary font-semibold">
                  Đang chọn
                </span>
</div>
<div>
<h3 className="font-headline-md text-headline-md text-on-surface">Backend Developer</h3>
<p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                  RESTful API, SQL/NoSQL Database, Caching (Redis), OOP/Design Patterns, Authen/Author, System Basics.
                </p>
</div>
</div>
<div className="mt-6 pt-4 flex items-center gap-1.5 text-on-surface font-body-sm text-body-sm font-medium">
<span className="material-symbols-outlined text-[16px] text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              Đầy đủ kiến trúc server &amp; tối ưu truy vấn
            </div>
</div>
{/* Card 3: Fullstack Developer */}
<div className="role-card group relative p-6 rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between" data-role="fullstack">
<div className="space-y-4">
<div className="flex items-center justify-between">
<div className="w-12 h-12 rounded-xl bg-surface-container-low text-primary flex items-center justify-center group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
<span className="material-symbols-outlined text-[28px]">layers</span>
</div>
<span className="role-badge hidden font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary font-semibold">
                  Đang chọn
                </span>
</div>
<div>
<h3 className="font-headline-md text-headline-md text-on-surface">Fullstack Developer</h3>
<p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                  Kết hợp luồng end-to-end từ giao diện đến API, cơ sở dữ liệu và quy trình tích hợp, triển khai ứng dụng cơ bản.
                </p>
</div>
</div>
<div className="mt-6 pt-4 flex items-center gap-1.5 text-on-surface-variant font-body-sm text-body-sm">
<span className="material-symbols-outlined text-[16px] text-secondary">check_circle</span>
              Kiểm tra luồng tương tác trọn vẹn
            </div>
</div>
</div>
</section>
{/* Section 2: Level Toggle (Segmented control) & Section 3: Question Quantity Selector */}
<div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
{/* Left: Level Toggle (5 cols on desktop) */}
<section className="lg:col-span-5 space-y-4">
<div>
<h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
<span className="w-6 h-6 rounded-md bg-surface-container-high text-primary flex items-center justify-center font-label-code text-label-code">2</span>
              Lựa chọn mức độ
            </h2>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Định hình độ sâu yêu cầu và phong cách phản hồi của AI phỏng vấn viên.</p>
</div>
{/* Segmented Control Box */}
<div className="bg-surface-container-lowest p-2 rounded-xl shadow-sm flex flex-col gap-2">
<div className="grid grid-cols-2 p-1 bg-surface-container-low rounded-lg gap-1" id="level-segmented-container">
<button className="level-tab-btn active py-2.5 px-4 rounded-lg font-headline-sm text-headline-sm text-center transition-all bg-surface-container-lowest text-primary shadow-sm font-semibold" data-level="intern" type="button">
                Intern
              </button>
<button className="level-tab-btn py-2.5 px-4 rounded-lg font-headline-sm text-headline-sm text-center transition-all text-on-surface-variant hover:text-on-surface font-medium" data-level="fresher" type="button">
                Fresher
              </button>
</div>
{/* Dynamic explanation panel for level */}
<div className="level-description p-4 rounded-lg bg-surface-container transition-all" id="level-desc-intern">
<div className="flex items-center gap-2 text-primary font-headline-sm text-headline-sm">
<span className="material-symbols-outlined text-[18px]">school</span>
<span>Mức độ: Thực tập sinh (Intern)</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                Nhấn mạnh kiến thức nền tảng (Computer Science fundamentals), cú pháp ngôn ngữ, tư duy thuật toán và logic giải quyết vấn đề cơ bản.
              </p>
<div className="flex flex-wrap gap-2 mt-3">
<span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface">Độ phức tạp: Cơ bản</span>
<span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface">Code review gợi ý nhiều bước</span>
</div>
</div>
<div className="level-description hidden p-4 rounded-lg bg-surface-container transition-all" id="level-desc-fresher">
<div className="flex items-center gap-2 text-primary font-headline-sm text-headline-sm">
<span className="material-symbols-outlined text-[18px]">workspace_premium</span>
<span>Mức độ: Lập trình viên mới tốt nghiệp (Fresher)</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                Đòi hỏi hiểu sâu hơn về luồng thực thi, tối ưu tài nguyên, xử lý exception, clean code và kinh nghiệm dự án thực tế qua các tình huống bug mô phỏng.
              </p>
<div className="flex flex-wrap gap-2 mt-3">
<span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface">Độ phức tạp: Nâng cao &amp; Tình huống</span>
<span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface">Đánh giá chuẩn production</span>
</div>
</div>
</div>
</section>
{/* Right: Number of Questions Selector (7 cols on desktop) */}
<section className="lg:col-span-7 space-y-4">
<div>
<h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
<span className="w-6 h-6 rounded-md bg-surface-container-high text-primary flex items-center justify-center font-label-code text-label-code">3</span>
              Số lượng câu hỏi
            </h2>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Lựa chọn thời lượng phù hợp với quỹ thời gian biểu của bạn hôm nay.</p>
</div>
<div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="questions-container">
{/* Option 1: 3 Questions */}
<button className="question-pill group p-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low text-left shadow-sm transition-all flex flex-col justify-between" data-questions="3" type="button">
<div className="flex items-center justify-between">
<span className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center font-label-code text-label-code text-on-surface font-semibold">3</span>
<span className="font-body-sm text-body-sm text-on-surface-variant">~15 phút</span>
</div>
<div className="mt-4">
<p className="font-headline-sm text-headline-sm text-on-surface">Khởi động</p>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">3 câu hỏi nhanh kiểm tra phản xạ kiến thức cốt lõi.</p>
</div>
</button>
{/* Option 2: 5 Questions (Default Selected with recommended badge) */}
<button className="question-pill active relative p-4 rounded-xl bg-surface-container-low text-left shadow-md transition-all flex flex-col justify-between" data-questions="5" type="button">
<div className="absolute -top-2.5 right-3">
<span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary font-semibold shadow-sm">
                  Khuyên dùng
                </span>
</div>
<div className="flex items-center justify-between">
<span className="w-7 h-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-code text-label-code font-bold">5</span>
<span className="font-body-sm text-body-sm text-primary font-medium">~30 phút</span>
</div>
<div className="mt-4">
<p className="font-headline-sm text-headline-sm text-on-surface">Tiêu chuẩn</p>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Cân bằng hoàn hảo giữa lý thuyết, thuật toán và tình huống.</p>
</div>
</button>
{/* Option 3: 7 Questions */}
<button className="question-pill group p-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low text-left shadow-sm transition-all flex flex-col justify-between" data-questions="7" type="button">
<div className="flex items-center justify-between">
<span className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center font-label-code text-label-code text-on-surface font-semibold">7</span>
<span className="font-body-sm text-body-sm text-on-surface-variant">~45 phút</span>
</div>
<div className="mt-4">
<p className="font-headline-sm text-headline-sm text-on-surface">Chuyên sâu</p>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Mô phỏng áp lực phòng phỏng vấn kỹ thuật thực tế 1:1.</p>
</div>
</button>
</div>
{/* Feature Recap Strip */}
<div className="p-3.5 rounded-xl bg-surface-container-lowest shadow-sm flex items-center gap-3">
<span className="material-symbols-outlined text-[20px] text-secondary">verified</span>
<p className="font-body-sm text-body-sm text-on-surface-variant">
              Mỗi câu hỏi sẽ bao gồm tiêu chí chấm điểm chi tiết (Rubrics) và bộ gợi ý phản hồi từng bước sau khi nộp bài.
            </p>
</div>
</section>
</div>
{/* Action Section: Big Primary Launch Button & Mandatory Disclaimer */}
<section className="pt-4 flex flex-col items-center justify-center space-y-3 pb-8">
<button className="w-full sm:w-auto min-w-[280px] px-8 py-3.5 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-headline-sm text-headline-sm font-semibold tracking-normal shadow-md hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer" id="start-interview-btn" type="submit">
<span>Bắt đầu phỏng vấn</span>
<span className="material-symbols-outlined text-[20px]">arrow_forward</span>
</button>
{/* Mandatory small note */}
<p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 text-center">
<span className="material-symbols-outlined text-[16px] text-outline">info</span>
<span>Kết quả chỉ mang tính tham khảo</span>
</p>
</section>
</form>
</div>
</div>
</main><footer className="w-full bg-surface-container-low"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left"><div className="space-y-1"><p className="font-headline-sm text-headline-sm text-on-surface">DevMock Vietnam</p><p className="font-body-sm text-body-sm text-on-surface-variant">© 2024 DevMock. Nền tảng luyện tập phỏng vấn thuật toán &amp; hệ thống dành cho kỹ sư phần mềm trẻ.</p></div><p className="font-body-sm text-body-sm text-on-surface-variant max-w-md text-right sm:block hidden">Hệ thống tự động đánh giá mô phỏng theo tiêu chuẩn vòng kỹ thuật Coding &amp; System Design.</p></div></footer>
    </div>
  );
}

export default SetupScreen;
