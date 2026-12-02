// Exported from Google Stitch — Project 3543941789277537486
// Screen: Lịch sử phỏng vấn - DevMock (06385046a4b041ac86157464b200f71b)
// Source HTML: ../screens/05-history/code.html

export function HistoryScreen() {
  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased">
<header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)]"><div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"><div className="flex items-center gap-3 shrink-0"><img alt="DevMock Technical Interview Logo" className="h-8 w-auto object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAMxd0IjlKEVioEhqHk9FBqH9V98g1KMCTuI7woS857eIDlz9Ys2IXm-eDaRYNeGCyHjq5YbQHxZEngnfVR46b7IuNtXv9N-yVmSxhmuC3GWfYQgcPIZOCmRaWxDjxPbhvld_SeCOg99TLYOVB6E3jrXYgZ0pn48S41FCzQzEdmKa83GN8tTCZmmjOUXidlKY5jsHMbFBgzKF30SaMbu8SXNQEIfWpByeP8LmPe9YljxWEJAFr2BOPZWM0E6ytf2A"/><span className="font-headline-md text-headline-md text-primary tracking-tight">DevMock</span><span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full font-label-badge text-label-badge bg-surface-container text-on-surface-variant">Phỏng vấn kỹ thuật Intern &amp; Fresher</span></div><nav className="flex items-center gap-1 sm:gap-2" data-active-classes="bg-primary-container text-on-primary font-headline-sm rounded-lg"><a className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors" data-path="luyen-tap" href="#">Luyện tập</a><a className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors" data-path="lich-su" href="#">Lịch sử</a></nav><div className="flex items-center gap-3 shrink-0"><div className="flex items-center gap-2"><img alt="Profile" className="w-8 h-8 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCy5X9ZJwBVRgMsrgOzgdgbThuLb6nfR3HiB3OZQ7TK8Aqfei-kBVACd-7kFSNbdN3YRO_sx2FmejfT5jaQqkeriP97dhoylQMRBtbOlcth6a-nH_zG4EZ18kcKhL-AroQqP4_LwNBjlMmFqTYcbieegZNOT9zxwdzTaA-KlQBi8oaHfe3Hsm6izBrCyEHdW7Bf2vH_104AM00JouDt6YwrS7OX4D8w5EeRGXQCPu7zIf4ZtAnPnw8DYRlVqV4okA"/><span className="hidden md:inline font-headline-sm text-headline-sm text-on-surface">Nguyễn Hải Đăng (Intern)</span></div><a className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container transition-colors font-body-sm text-body-sm" data-path="dang-nhap" href="#"><span className="material-symbols-outlined text-[18px]">logout</span><span className="hidden sm:inline">Đăng xuất</span></a></div></div></header><main className="w-full pt-16 bg-surface min-h-[calc(100vh-4rem)]"><div className="flex flex-col w-full">
<div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
{/* Top Bar: Breadcrumb, Heading Meta & Time Period */}
<div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
<div className="space-y-1">
<div className="flex items-center gap-2 text-on-surface-variant font-label-badge text-label-badge uppercase tracking-wider">
<span>DevMock Insights</span>
<span className="text-outline-variant">•</span>
<span className="text-primary font-semibold">Theo dõi lộ trình năng lực</span>
</div>
<h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Lịch sử &amp; Phân tích phỏng vấn</h1>
<p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
          Đánh giá định lượng từ hệ thống AI Mock Examiner qua 6 buổi thực hành thuật toán, kiến trúc backend và giao diện thực chiến.
        </p>
</div>
<div className="flex items-center gap-3 shrink-0">
<div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-lowest shadow-sm text-on-surface font-body-sm text-body-sm">
<span className="material-symbols-outlined text-[18px] text-primary">calendar_month</span>
<span className="font-medium">15/10/2025 – 24/10/2025</span>
</div>
<button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface font-body-sm text-body-sm hover:bg-surface-dim transition-colors">
<span className="material-symbols-outlined text-[18px]">download</span>
<span className="hidden sm:inline">Xuất báo cáo PDF</span>
</button>
</div>
</div>
{/* Section 1: Filters Bar (Role & Level) */}
<div className="w-full bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
<div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
{/* Role filter buttons */}
<div className="flex flex-wrap items-center gap-2">
<span className="font-body-sm text-body-sm font-semibold text-on-surface-variant uppercase tracking-wider mr-2 flex items-center gap-1">
<span className="material-symbols-outlined text-[16px]">work</span>
            Vị trí:
          </span>
<button className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm transition-all shadow-sm">
            Tất cả
          </button>
<button className="px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all">
            Frontend
          </button>
<button className="px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all">
            Backend
          </button>
<button className="px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all">
            Fullstack
          </button>
</div>
{/* Level filter buttons */}
<div className="flex flex-wrap items-center gap-2">
<span className="font-body-sm text-body-sm font-semibold text-on-surface-variant uppercase tracking-wider mr-2 flex items-center gap-1">
<span className="material-symbols-outlined text-[16px]">school</span>
            Mức độ:
          </span>
<button className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm transition-all shadow-sm">
            Tất cả
          </button>
<button className="px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all">
            Intern
          </button>
<button className="px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all">
            Fresher
          </button>
</div>
</div>
</div>
{/* Section 2: 3 Summary Cards */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-5">
{/* Card 1: Latest score */}
<div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
<div className="space-y-2">
<div className="flex items-center justify-between">
<span className="font-label-badge text-label-badge uppercase tracking-wider text-on-surface-variant font-medium">Buổi gần nhất (24/10)</span>
<span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary">
<span className="material-symbols-outlined text-[20px]">military_tech</span>
</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant">Điểm số mới nhất</p>
<div className="flex items-baseline gap-2 pt-1">
<span className="font-display text-display text-on-surface font-bold">3.8</span>
<span className="font-headline-md text-headline-md text-outline font-semibold">/ 5.0</span>
</div>
</div>
<div className="mt-4 pt-4 bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center gap-2">
<span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-secondary-container text-secondary font-label-badge text-label-badge font-bold">
<span className="material-symbols-outlined text-[16px] leading-none">arrow_drop_up</span>
            +0.4
          </span>
<span className="font-body-sm text-body-sm text-on-surface-variant">so với buổi trước (3.4)</span>
</div>
</div>
{/* Card 2: Criteria Average & Weakest Area */}
<div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
<div className="space-y-2">
<div className="flex items-center justify-between">
<span className="font-label-badge text-label-badge uppercase tracking-wider text-on-surface-variant font-medium">Trung bình 3 tiêu chí</span>
<span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-tertiary-fixed text-tertiary">
<span className="material-symbols-outlined text-[20px]">troubleshoot</span>
</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant">Độ chuẩn xác, Cấu trúc, Ví dụ</p>
<div className="flex items-baseline gap-2 pt-1">
<span className="font-display text-display text-on-surface font-bold">3.6</span>
<span className="font-headline-md text-headline-md text-outline font-semibold">/ 5.0</span>
</div>
</div>
<div className="mt-4 pt-4 bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center gap-2">
<span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed text-tertiary-container font-label-badge text-label-badge font-semibold">
<span className="material-symbols-outlined text-[14px]">warning</span>
            Cần cải thiện: Cấu trúc &amp; Diễn đạt (3.2/5.0)
          </span>
</div>
</div>
{/* Card 3: Sessions & Completion Rate */}
<div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
<div className="space-y-2">
<div className="flex items-center justify-between">
<span className="font-label-badge text-label-badge uppercase tracking-wider text-on-surface-variant font-medium">Tần suất &amp; Nỗ lực</span>
<span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-secondary-fixed text-secondary">
<span className="material-symbols-outlined text-[20px]">fact_check</span>
</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant">Tổng số buổi đã thực hiện</p>
<div className="flex items-baseline gap-2 pt-1">
<span className="font-display text-display text-on-surface font-bold">6</span>
<span className="font-headline-md text-headline-md text-on-surface font-medium">buổi đã luyện tập</span>
</div>
</div>
<div className="mt-4 pt-4 bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center justify-between">
<span className="font-body-sm text-body-sm text-on-surface-variant">Hoàn thành TB: <strong className="text-on-surface font-semibold">4.5 / 5.0 câu/buổi</strong></span>
<span className="inline-flex items-center px-2 py-0.5 rounded-full bg-secondary-container text-secondary font-label-badge text-label-badge font-bold">90%</span>
</div>
</div>
</div>
{/* Section 3: Interactive Progress Trend Line Chart */}
<div className="w-full bg-surface-container-lowest rounded-xl p-6 shadow-sm space-y-6">
<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
<div>
<div className="flex items-center gap-2">
<span className="material-symbols-outlined text-primary text-[22px]">ssid_chart</span>
<h2 className="font-headline-md text-headline-md text-on-surface">Xu hướng tiến bộ qua 6 buổi luyện tập</h2>
</div>
<p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Biểu diễn chi tiết điểm trung bình và 3 trục tiêu chí chấm chuẩn theo thang 5.0</p>
</div>
{/* Chart Legends */}
<div className="flex flex-wrap items-center gap-3 text-body-sm font-body-sm">
<div className="flex items-center gap-1.5">
<span className="w-3.5 h-3.5 rounded-full bg-primary-container ring-4 ring-primary-fixed"></span>
<span className="text-on-surface font-medium">Điểm tổng quan</span>
</div>
<div className="flex items-center gap-1.5">
<span className="w-3 h-3 rounded-full bg-secondary"></span>
<span className="text-on-surface-variant">Độ đúng kỹ thuật</span>
</div>
<div className="flex items-center gap-1.5">
<span className="w-3 h-3 rounded-full bg-tertiary-fixed-dim"></span>
<span className="text-on-surface-variant">Cấu trúc &amp; Diễn đạt</span>
</div>
<div className="flex items-center gap-1.5">
<span className="w-3 h-3 rounded-full bg-[#38bdf8]"></span>
<span className="text-on-surface-variant">Ví dụ &amp; Liên hệ thực tế</span>
</div>
</div>
</div>
{/* Line Chart Graphic (Custom Vector) */}
<div className="relative w-full overflow-x-auto pt-4 pb-2">
<div className="min-w-[680px] h-72 relative">
{/* Background Grid lines */}
<div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-outline-variant font-label-code text-body-sm">
<div className="flex items-center w-full">
<span className="w-8 text-right pr-2">5.0</span>
<div className="flex-1 h-px bg-surface-container"></div>
</div>
<div className="flex items-center w-full">
<span className="w-8 text-right pr-2">4.0</span>
<div className="flex-1 h-px bg-surface-container"></div>
</div>
<div className="flex items-center w-full">
<span className="w-8 text-right pr-2">3.0</span>
<div className="flex-1 h-px bg-surface-container"></div>
</div>
<div className="flex items-center w-full">
<span className="w-8 text-right pr-2">2.0</span>
<div className="flex-1 h-px bg-surface-container"></div>
</div>
<div className="flex items-center w-full">
<span className="w-8 text-right pr-2">1.0</span>
<div className="flex-1 h-px bg-surface-container"></div>
</div>
<div className="flex items-center w-full">
<span className="w-8 text-right pr-2">0.0</span>
<div className="flex-1 h-px bg-surface-container-high"></div>
</div>
</div>
{/* SVG Lines Layer */}
{/* Coordinates: X: 60px padding, remaining ~600px divided by 5 steps = 116px per step */}
{/* Points Buổi 1..6: x=[80, 196, 312, 428, 544, 660] */}
{/* Scale 5.0 -> y=12px, 0.0 -> y=260px (Range 248px => ~49.6px per 1.0 score) */}
<svg className="absolute inset-0 w-full h-full overflow-visible" preserveaspectratio="none" viewBox="0 0 720 288">
{/* Area Gradient under Overall Score */}
<defs>
<lineargradient id="scoreAreaGrad" x1="0%" x2="0%" y1="0%" y2="100%">
<stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25"></stop>
<stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0"></stop>
</lineargradient>
</defs>
{/* 1. Technical Accuracy (Emerald #006c4a) */}
{/* Buổi 1: 2.8, B2: 3.1, B3: 3.4, B4: 3.5, B5: 3.9, B6: 4.1 */}
<path d="M 80,149 L 196,134 L 312,119 L 428,114 L 544,94 L 660,84" fill="none" stroke="#006c4a" strokeDasharray="4 2" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path>
{/* 2. Structure (Amber #ffb77d) */}
{/* Buổi 1: 2.4, B2: 2.6, B3: 2.9, B4: 3.0, B5: 3.1, B6: 3.2 */}
<path d="M 80,169 L 196,159 L 312,144 L 428,139 L 544,134 L 660,129" fill="none" stroke="#d97706" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path>
{/* 3. Practical Example (Sky Blue #0284c7) */}
{/* Buổi 1: 2.2, B2: 2.9, B3: 3.2, B4: 3.4, B5: 3.8, B6: 4.0 */}
<path d="M 80,179 L 196,144 L 312,129 L 428,119 L 544,99 L 660,89" fill="none" stroke="#0284c7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path>
{/* Area fill for Overall */}
<path d="M 80,164 L 196,144 L 312,134 L 428,124 L 544,119 L 660,99 L 660,260 L 80,260 Z" fill="url(#scoreAreaGrad)"></path>
{/* 4. Overall Score (Indigo #4f46e5) - Solid bold */}
{/* Buổi 1: 2.5 (y=164), B2: 2.9 (y=144), B3: 3.1 (y=134), B4: 3.3 (y=124), B5: 3.4 (y=119), B6: 3.8 (y=99) */}
<path d="M 80,164 L 196,144 L 312,134 L 428,124 L 544,119 L 660,99" fill="none" stroke="#4f46e5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"></path>
{/* Data Points (Overall) */}
<circle className="stroke-white stroke-2" cx="80" cy="164" fill="#4f46e5" r="5"></circle>
<circle className="stroke-white stroke-2" cx="196" cy="144" fill="#4f46e5" r="5"></circle>
<circle className="stroke-white stroke-2" cx="312" cy="134" fill="#4f46e5" r="5"></circle>
<circle className="stroke-white stroke-2" cx="428" cy="124" fill="#4f46e5" r="5"></circle>
<circle className="stroke-white stroke-2" cx="544" cy="119" fill="#4f46e5" r="5"></circle>
<circle className="stroke-white stroke-2 shadow-lg" cx="660" cy="99" fill="#3525cd" r="6"></circle>
{/* Technical Accuracy dots */}
<circle className="stroke-white stroke-2" cx="660" cy="84" fill="#006c4a" r="4"></circle>
{/* Structure dot */}
<circle className="stroke-white stroke-2" cx="660" cy="129" fill="#d97706" r="4"></circle>
{/* Example dot */}
<circle className="stroke-white stroke-2" cx="660" cy="89" fill="#0284c7" r="4"></circle>
</svg>
{/* Interactive Simulated Tooltip over Buổi 6 */}
<div className="absolute left-[540px] top-[14px] z-10 w-44 bg-inverse-surface text-inverse-on-surface rounded-xl p-3 shadow-xl pointer-events-none transform -translate-x-1/2">
<div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-surface-variant/20">
<span className="font-label-code text-body-sm font-bold">Buổi 6 (24/10)</span>
<span className="px-1.5 py-0.2 rounded bg-primary text-on-primary font-label-badge text-[10px]">Mới nhất</span>
</div>
<div className="space-y-1 font-body-sm text-body-sm">
<div className="flex justify-between items-center text-primary-fixed">
<span>Tổng quan:</span>
<span className="font-bold">3.8 / 5.0</span>
</div>
<div className="flex justify-between items-center text-secondary-fixed">
<span>Độ chính xác:</span>
<span>4.1</span>
</div>
<div className="flex justify-between items-center text-tertiary-fixed-dim">
<span>Cấu trúc:</span>
<span>3.2</span>
</div>
<div className="flex justify-between items-center text-sky-300">
<span>Ví dụ:</span>
<span>4.0</span>
</div>
</div>
<div className="w-2 h-2 bg-inverse-surface transform rotate-45 absolute -bottom-1 left-1/2 -translate-x-1/2"></div>
</div>
</div>
{/* X-Axis Labels */}
<div className="min-w-[680px] grid grid-cols-6 pl-16 pr-6 pt-2 text-center font-body-sm text-body-sm text-on-surface-variant">
<div>Buổi 1 <span className="block text-[11px] text-outline">15/10</span></div>
<div>Buổi 2 <span className="block text-[11px] text-outline">17/10</span></div>
<div>Buổi 3 <span className="block text-[11px] text-outline">19/10</span></div>
<div>Buổi 4 <span className="block text-[11px] text-outline">21/10</span></div>
<div>Buổi 5 <span className="block text-[11px] text-outline">23/10</span></div>
<div className="font-bold text-primary">Buổi 6 (Mới) <span className="block text-[11px] text-primary">24/10</span></div>
</div>
</div>
</div>
{/* Section 4: Past Sessions Table with 4 Core States */}
<div className="w-full bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden space-y-4 p-6">
<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
<div>
<h2 className="font-headline-md text-headline-md text-on-surface">Danh sách phiên phỏng vấn chi tiết</h2>
<p className="font-body-sm text-body-sm text-on-surface-variant">Ghi nhận tiến độ giải quyết câu hỏi, điểm đánh giá và bản ghi âm/chữ phỏng vấn</p>
</div>
<div className="flex items-center gap-2">
<div className="relative">
<span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">search</span>
<input className="pl-9 pr-4 py-1.5 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline text-body-sm font-body-sm focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all" placeholder="Tìm theo câu hỏi, chủ đề..." type="text"/>
</div>
</div>
</div>
{/* Responsive Table View */}
<div className="overflow-x-auto">
<table className="w-full text-left border-collapse">
<thead>
<tr className="bg-surface-container-low text-on-surface-variant font-label-badge text-label-badge uppercase tracking-wider">
<th className="py-3 px-4 rounded-l-lg">Ngày phỏng vấn</th>
<th className="py-3 px-4">Vị trí &amp; Mức độ</th>
<th className="py-3 px-4">Số câu M/N</th>
<th className="py-3 px-4">Điểm đánh giá</th>
<th className="py-3 px-4">Trạng thái</th>
<th className="py-3 px-4 text-right rounded-r-lg">Hành động</th>
</tr>
</thead>
<tbody className="divide-y divide-surface-container text-body-sm font-body-sm">
{/* Row 1: Hoàn thành */}
<tr className="hover:bg-surface-container-lowest transition-colors group">
<td className="py-4 px-4 font-headline-sm text-headline-sm text-on-surface">
<div className="flex items-center gap-2">
<span className="w-2 h-2 rounded-full bg-secondary"></span>
                  24/10/2025
                </div>
<span className="block font-body-sm text-body-sm text-outline pl-4">14:30 - 15:15</span>
</td>
<td className="py-4 px-4">
<div className="font-medium text-on-surface">Backend Developer</div>
<span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-badge text-[11px]">Intern</span>
</td>
<td className="py-4 px-4">
<div className="flex items-center gap-2">
<div className="w-16 bg-surface-container rounded-full h-1.5 overflow-hidden">
<div className="bg-secondary h-1.5 rounded-full" style={{ width: "80%" }}></div>
</div>
<span className="font-semibold text-on-surface">4 / 5 câu</span>
</div>
</td>
<td className="py-4 px-4">
<div className="flex items-center gap-1.5">
<span className="font-headline-sm text-headline-sm text-on-surface font-bold">3.8</span>
<span className="text-outline">/ 5.0</span>
</div>
</td>
<td className="py-4 px-4">
{/* Badge Xanh lá: Hoàn thành */}
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-secondary font-label-badge text-label-badge font-semibold">
<span className="material-symbols-outlined text-[14px]">check_circle</span>
                  Hoàn thành
                </span>
</td>
<td className="py-4 px-4 text-right">
<button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high text-primary hover:bg-primary-container hover:text-on-primary font-headline-sm text-headline-sm transition-all shadow-sm">
<span className="material-symbols-outlined text-[16px]">visibility</span>
<span>Xem báo cáo</span>
</button>
</td>
</tr>
{/* Row 2: Kết thúc sớm */}
<tr className="hover:bg-surface-container-lowest transition-colors group">
<td className="py-4 px-4 font-headline-sm text-headline-sm text-on-surface">
<div className="flex items-center gap-2">
<span className="w-2 h-2 rounded-full bg-tertiary"></span>
                  23/10/2025
                </div>
<span className="block font-body-sm text-body-sm text-outline pl-4">09:10 - 09:35</span>
</td>
<td className="py-4 px-4">
<div className="font-medium text-on-surface">Frontend Developer</div>
<span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-badge text-[11px]">Intern</span>
</td>
<td className="py-4 px-4">
<div className="flex items-center gap-2">
<div className="w-16 bg-surface-container rounded-full h-1.5 overflow-hidden">
<div className="bg-tertiary-fixed-dim h-1.5 rounded-full" style={{ width: "60%" }}></div>
</div>
<span className="font-semibold text-on-surface">3 / 5 câu</span>
</div>
</td>
<td className="py-4 px-4">
<div className="flex items-center gap-1.5">
<span className="font-headline-sm text-headline-sm text-on-surface font-bold">3.2</span>
<span className="text-outline">/ 5.0</span>
</div>
</td>
<td className="py-4 px-4">
{/* Badge Cam/Amber: Kết thúc sớm */}
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-tertiary-container font-label-badge text-label-badge font-semibold">
<span className="material-symbols-outlined text-[14px]">timer_off</span>
                  Kết thúc sớm
                </span>
</td>
<td className="py-4 px-4 text-right">
<button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-dim font-headline-sm text-headline-sm transition-all shadow-sm">
<span className="material-symbols-outlined text-[16px]">visibility</span>
<span>Xem báo cáo</span>
</button>
</td>
</tr>
{/* Row 3: Đang làm dở */}
<tr className="bg-primary/5 hover:bg-primary/10 transition-colors group">
<td className="py-4 px-4 font-headline-sm text-headline-sm text-on-surface">
<div className="flex items-center gap-2">
<span className="w-2 h-2 rounded-full bg-primary-container animate-ping"></span>
                  22/10/2025
                </div>
<span className="block font-body-sm text-body-sm text-outline pl-4">16:45 - Hiện tại</span>
</td>
<td className="py-4 px-4">
<div className="font-medium text-on-surface">Backend Developer</div>
<span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-badge text-[11px]">Intern</span>
</td>
<td className="py-4 px-4">
<div className="flex items-center gap-2">
<div className="w-16 bg-surface-container rounded-full h-1.5 overflow-hidden">
<div className="bg-primary-container h-1.5 rounded-full" style={{ width: "40%" }}></div>
</div>
<span className="font-semibold text-primary">2 / 5 câu</span>
</div>
</td>
<td className="py-4 px-4">
<span className="font-label-code text-body-sm text-outline">— —</span>
</td>
<td className="py-4 px-4">
{/* Badge Tím/Indigo: Đang làm dở */}
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-badge text-label-badge font-semibold">
<span className="material-symbols-outlined text-[14px]">pause_circle</span>
                  Đang làm dở
                </span>
</td>
<td className="py-4 px-4 text-right">
<button className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary font-headline-sm text-headline-sm shadow-md transition-all">
<span className="material-symbols-outlined text-[16px]">play_arrow</span>
<span>Làm tiếp</span>
</button>
</td>
</tr>
{/* Row 4: Chờ chấm */}
<tr className="hover:bg-surface-container-lowest transition-colors group">
<td className="py-4 px-4 font-headline-sm text-headline-sm text-on-surface">
<div className="flex items-center gap-2">
<span className="w-2 h-2 rounded-full bg-outline"></span>
                  21/10/2025
                </div>
<span className="block font-body-sm text-body-sm text-outline pl-4">20:00 - 20:50</span>
</td>
<td className="py-4 px-4">
<div className="font-medium text-on-surface">Fullstack Developer</div>
<span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-container-high text-primary font-label-badge text-[11px]">Fresher</span>
</td>
<td className="py-4 px-4">
<div className="flex items-center gap-2">
<div className="w-16 bg-surface-container rounded-full h-1.5 overflow-hidden">
<div className="bg-primary h-1.5 rounded-full" style={{ width: "100%" }}></div>
</div>
<span className="font-semibold text-on-surface">5 / 5 câu</span>
</div>
</td>
<td className="py-4 px-4">
<span className="inline-flex items-center gap-1 text-on-surface-variant font-body-sm text-body-sm">
<span className="material-symbols-outlined text-[16px] text-primary animate-spin">sync</span>
                  Đang xử lý
                </span>
</td>
<td className="py-4 px-4">
{/* Badge Xanh dương/Slate: Chờ chấm */}
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-badge text-label-badge font-semibold">
<span className="material-symbols-outlined text-[14px]">pending</span>
                  Chờ chấm
                </span>
</td>
<td className="py-4 px-4 text-right">
<button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all">
<span className="material-symbols-outlined text-[16px]">refresh</span>
<span>Tạo lại báo cáo</span>
</button>
</td>
</tr>
</tbody>
</table>
</div>
{/* Pagination / Footer meta */}
<div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm text-on-surface-variant">
<span>Hiển thị 4 trong tổng số 6 buổi phỏng vấn</span>
<div className="flex items-center gap-2">
<button className="px-2.5 py-1 rounded bg-surface-container-low text-outline cursor-not-allowed">Trang trước</button>
<button className="px-2.5 py-1 rounded bg-primary-container text-on-primary font-bold">1</button>
<button className="px-2.5 py-1 rounded bg-surface-container-low hover:bg-surface-container text-on-surface">2</button>
<button className="px-2.5 py-1 rounded bg-surface-container-low hover:bg-surface-container text-on-surface">Trang sau</button>
</div>
</div>
</div>
{/* Section 5: Specific Interface States Showcase (Empty state & 1-session state) */}
<div className="space-y-6 pt-6">
{/* Showcase Divider */}
<div className="flex items-center gap-3">
<span className="h-px bg-surface-container-high flex-1"></span>
<span className="font-label-badge text-label-badge uppercase tracking-wider text-outline px-2">
          Mô phỏng các trạng thái giao diện đặc thù
        </span>
<span className="h-px bg-surface-container-high flex-1"></span>
</div>
{/* State B: State with only 1 session (Informative Alert) */}
<div className="space-y-2">
<p className="font-body-sm text-body-sm font-semibold text-on-surface-variant">Trạng thái: Tài khoản mới hoàn thành 1 buổi phỏng vấn (Chưa đủ điều kiện vẽ biểu đồ)</p>
<div className="w-full bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-start sm:items-center gap-3 bg-gradient-to-r from-surface-container-lowest via-surface-container-low to-surface-container-lowest">
<div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center shrink-0 text-primary">
<span className="material-symbols-outlined text-[20px]">info</span>
</div>
<div className="flex-1 min-w-0">
<p className="font-headline-sm text-headline-sm text-on-surface">Cần thêm dữ liệu phân tích xu hướng</p>
<p className="font-body-sm text-body-sm text-on-surface-variant">
              Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ và so sánh điểm số giữa các phiên.
            </p>
</div>
<a className="shrink-0 px-3 py-1.5 rounded-lg bg-surface-container-high text-primary hover:bg-primary-container hover:text-on-primary text-body-sm font-medium transition-colors hidden sm:inline-flex items-center gap-1" href="#">
<span>Luyện tập ngay</span>
<span className="material-symbols-outlined text-[16px]">chevron_right</span>
</a>
</div>
</div>
{/* State A: Empty State for New Users */}
<div className="space-y-2 pt-4">
<p className="font-body-sm text-body-sm font-semibold text-on-surface-variant">Trạng thái: Người dùng mới (Chưa có bất kỳ buổi phỏng vấn nào)</p>
<div className="w-full bg-surface-container-lowest rounded-xl p-10 shadow-sm text-center flex flex-col items-center justify-center relative overflow-hidden">
{/* Subtle decorative graphic */}
<div className="w-20 h-20 rounded-2xl bg-surface-container-low flex items-center justify-center mb-5 text-primary">
<span className="material-symbols-outlined text-[42px]">psychology</span>
</div>
{/* Empty State Text Content */}
<h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">
            Chưa có buổi phỏng vấn nào được ghi nhận
          </h3>
<p className="font-body-md text-body-md text-on-surface-variant max-w-lg mb-6">
            Bắt đầu buổi thử sức đầu tiên để AI phân tích năng lực và lộ trình cải thiện kỹ năng kỹ thuật của bạn theo tiêu chuẩn vòng kỹ thuật Intern &amp; Fresher.
          </p>
{/* Primary CTA Button */}
<button className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm shadow-md hover:bg-primary hover:shadow-lg transition-all scale-100 hover:scale-[1.02] active:scale-[0.98]">
<span className="material-symbols-outlined text-[20px]">play_circle</span>
<span>Bắt đầu buổi phỏng vấn đầu tiên</span>
</button>
{/* Quick perks */}
<div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8 pt-8 max-w-2xl w-full text-left">
<div className="flex items-start gap-3">
<span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">verified</span>
<div>
<p className="font-headline-sm text-body-sm text-on-surface font-semibold">Chấm điểm tự động</p>
<p className="font-body-sm text-body-sm text-on-surface-variant">Nhận rubric điểm chi tiết ngay sau khi nộp bài</p>
</div>
</div>
<div className="flex items-start gap-3">
<span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">query_stats</span>
<div>
<p className="font-headline-sm text-body-sm text-on-surface font-semibold">Phát hiện lỗ hổng</p>
<p className="font-body-sm text-body-sm text-on-surface-variant">Chỉ ra các concept lập trình còn thiếu sót</p>
</div>
</div>
<div className="flex items-start gap-3">
<span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">code</span>
<div>
<p className="font-headline-sm text-body-sm text-on-surface font-semibold">Đề thi sát thực tế</p>
<p className="font-body-sm text-body-sm text-on-surface-variant">Mô phỏng tiêu chuẩn các tech startup &amp; tập đoàn</p>
</div>
</div>
</div>
</div>
</div>
</div>
</div>
</div></main><footer className="w-full bg-surface-container-low"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left"><div className="space-y-1"><p className="font-headline-sm text-headline-sm text-on-surface">DevMock Vietnam</p><p className="font-body-sm text-body-sm text-on-surface-variant">© 2024 DevMock. Nền tảng luyện tập phỏng vấn thuật toán &amp; hệ thống dành cho kỹ sư phần mềm trẻ.</p></div><p className="font-body-sm text-body-sm text-on-surface-variant max-w-md text-right sm:block hidden">Hệ thống tự động đánh giá mô phỏng theo tiêu chuẩn vòng kỹ thuật Coding &amp; System Design.</p></div></footer>
    </div>
  );
}

export default HistoryScreen;
