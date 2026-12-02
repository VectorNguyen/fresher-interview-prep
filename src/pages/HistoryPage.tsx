import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
// TODO: thay bằng dữ liệu thật
import {
  PLACEHOLDER_HISTORY,
  type HistorySessionRow,
} from '../data/placeholder';

export function HistoryPage() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<string>('Tất cả');
  const [selectedLevel, setSelectedLevel] = useState<string>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  // TODO: thay bằng dữ liệu thật
  const sessions = PLACEHOLDER_HISTORY.sessions;

  const renderStatusDot = (status: HistorySessionRow['status']) => {
    switch (status) {
      case 'completed':
        return <span className="w-2 h-2 rounded-full bg-secondary"></span>;
      case 'ended_early':
        return <span className="w-2 h-2 rounded-full bg-tertiary"></span>;
      case 'in_progress':
        return (
          <span className="w-2 h-2 rounded-full bg-primary-container animate-ping"></span>
        );
      case 'grading_failed':
        return <span className="w-2 h-2 rounded-full bg-outline"></span>;
    }
  };

  const renderProgressBarColor = (status: HistorySessionRow['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-secondary';
      case 'ended_early':
        return 'bg-tertiary-fixed-dim';
      case 'in_progress':
        return 'bg-primary-container';
      case 'grading_failed':
        return 'bg-primary';
    }
  };

  const renderStatusBadge = (status: HistorySessionRow['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-secondary font-label-badge text-label-badge font-semibold">
            <span className="material-symbols-outlined text-[14px]">
              check_circle
            </span>
            Hoàn thành
          </span>
        );
      case 'ended_early':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-tertiary-container font-label-badge text-label-badge font-semibold">
            <span className="material-symbols-outlined text-[14px]">
              timer_off
            </span>
            Kết thúc sớm
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-badge text-label-badge font-semibold">
            <span className="material-symbols-outlined text-[14px]">
              pause_circle
            </span>
            Đang làm dở
          </span>
        );
      case 'grading_failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-badge text-label-badge font-semibold">
            <span className="material-symbols-outlined text-[14px]">
              pending
            </span>
            Chờ chấm
          </span>
        );
    }
  };

  const renderActionButton = (row: HistorySessionRow) => {
    switch (row.status) {
      case 'completed':
        return (
          <button
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high text-primary hover:bg-primary-container hover:text-on-primary font-headline-sm text-headline-sm transition-all shadow-sm"
            onClick={() => navigate(`/reports/${row.id}`)}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">
              visibility
            </span>
            <span>Xem báo cáo</span>
          </button>
        );
      case 'ended_early':
        return (
          <button
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-dim font-headline-sm text-headline-sm transition-all shadow-sm"
            onClick={() => navigate(`/reports/${row.id}`)}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">
              visibility
            </span>
            <span>Xem báo cáo</span>
          </button>
        );
      case 'in_progress':
        return (
          <button
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary font-headline-sm text-headline-sm shadow-md transition-all"
            onClick={() => navigate(`/sessions/${row.id}`)}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">
              play_arrow
            </span>
            <span>Làm tiếp</span>
          </button>
        );
      case 'grading_failed':
        return (
          <button
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all"
            onClick={() => navigate(`/reports/${row.id}`)}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">
              refresh
            </span>
            <span>Tạo lại báo cáo</span>
          </button>
        );
    }
  };

  return (
    <AppLayout>
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Bar: Breadcrumb, Heading Meta & Time Period */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant font-label-badge text-label-badge uppercase tracking-wider">
              <span>DevMock Insights</span>
              <span className="text-outline-variant">•</span>
              <span className="text-primary font-semibold">
                Theo dõi lộ trình năng lực
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Lịch sử &amp; Phân tích phỏng vấn
            </h1>
            {/* TODO: thay bằng dữ liệu thật */}
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
              {PLACEHOLDER_HISTORY.summarySubtitle}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-lowest shadow-sm text-on-surface font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[18px] text-primary">
                calendar_month
              </span>
              {/* TODO: thay bằng dữ liệu thật */}
              <span className="font-medium">
                {PLACEHOLDER_HISTORY.dateRange}
              </span>
            </div>
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface font-body-sm text-body-sm hover:bg-surface-dim transition-colors"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">
                download
              </span>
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
                <span className="material-symbols-outlined text-[16px]">
                  work
                </span>
                Vị trí:
              </span>
              {/* TODO: thay bằng dữ liệu thật */}
              {PLACEHOLDER_HISTORY.roleFilters.map((role) => (
                <button
                  className={
                    selectedRole === role
                      ? 'px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm transition-all shadow-sm'
                      : 'px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all'
                  }
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  type="button"
                >
                  {role}
                </button>
              ))}
            </div>
            {/* Level filter buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-body-sm text-body-sm font-semibold text-on-surface-variant uppercase tracking-wider mr-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">
                  school
                </span>
                Mức độ:
              </span>
              {/* TODO: thay bằng dữ liệu thật */}
              {PLACEHOLDER_HISTORY.levelFilters.map((level) => (
                <button
                  className={
                    selectedLevel === level
                      ? 'px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm transition-all shadow-sm'
                      : 'px-3.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-headline-sm text-headline-sm transition-all'
                  }
                  key={level}
                  onClick={() => setSelectedLevel(level)}
                  type="button"
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section 2: 3 Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Latest score */}
          <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-label-badge text-label-badge uppercase tracking-wider text-on-surface-variant font-medium">
                  {PLACEHOLDER_HISTORY.latestCard.label}
                </span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary">
                  <span className="material-symbols-outlined text-[20px]">
                    military_tech
                  </span>
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Điểm số mới nhất
              </p>
              <div className="flex items-baseline gap-2 pt-1">
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-display text-display text-on-surface font-bold">
                  {PLACEHOLDER_HISTORY.latestCard.score}
                </span>
                <span className="font-headline-md text-headline-md text-outline font-semibold">
                  / 5.0
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center gap-2">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-secondary-container text-secondary font-label-badge text-label-badge font-bold">
                <span className="material-symbols-outlined text-[16px] leading-none">
                  arrow_drop_up
                </span>
                {PLACEHOLDER_HISTORY.latestCard.delta}
              </span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                {PLACEHOLDER_HISTORY.latestCard.previousText}
              </span>
            </div>
          </div>

          {/* Card 2: Criteria Average & Weakest Area */}
          <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-label-badge text-label-badge uppercase tracking-wider text-on-surface-variant font-medium">
                  Trung bình 3 tiêu chí
                </span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-tertiary-fixed text-tertiary">
                  <span className="material-symbols-outlined text-[20px]">
                    troubleshoot
                  </span>
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Độ chuẩn xác, Cấu trúc, Ví dụ
              </p>
              <div className="flex items-baseline gap-2 pt-1">
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-display text-display text-on-surface font-bold">
                  {PLACEHOLDER_HISTORY.criteriaCard.averageScore}
                </span>
                <span className="font-headline-md text-headline-md text-outline font-semibold">
                  / 5.0
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed text-tertiary-container font-label-badge text-label-badge font-semibold">
                <span className="material-symbols-outlined text-[14px]">
                  warning
                </span>
                {PLACEHOLDER_HISTORY.criteriaCard.weakestText}
              </span>
            </div>
          </div>

          {/* Card 3: Sessions & Completion Rate */}
          <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-label-badge text-label-badge uppercase tracking-wider text-on-surface-variant font-medium">
                  Tần suất &amp; Nỗ lực
                </span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-secondary-fixed text-secondary">
                  <span className="material-symbols-outlined text-[20px]">
                    fact_check
                  </span>
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Tổng số buổi đã thực hiện
              </p>
              <div className="flex items-baseline gap-2 pt-1">
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-display text-display text-on-surface font-bold">
                  {PLACEHOLDER_HISTORY.sessionsCard.totalSessions}
                </span>
                <span className="font-headline-md text-headline-md text-on-surface font-medium">
                  buổi đã luyện tập
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center justify-between">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Hoàn thành TB:{' '}
                <strong className="text-on-surface font-semibold">
                  {PLACEHOLDER_HISTORY.sessionsCard.avgCompletionText}
                </strong>
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-secondary-container text-secondary font-label-badge text-label-badge font-bold">
                {PLACEHOLDER_HISTORY.sessionsCard.completionPercent}
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Interactive Progress Trend Line Chart */}
        <div className="w-full bg-surface-container-lowest rounded-xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">
                  ssid_chart
                </span>
                {/* TODO: thay bằng dữ liệu thật */}
                <h2 className="font-headline-md text-headline-md text-on-surface">
                  {PLACEHOLDER_HISTORY.chartTitle}
                </h2>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Biểu diễn chi tiết điểm trung bình và 3 trục tiêu chí chấm chuẩn
                theo thang 5.0
              </p>
            </div>
            {/* Chart Legends */}
            <div className="flex flex-wrap items-center gap-3 text-body-sm font-body-sm">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-primary-container ring-4 ring-primary-fixed"></span>
                <span className="text-on-surface font-medium">
                  Điểm tổng quan
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-secondary"></span>
                <span className="text-on-surface-variant">
                  Độ đúng kỹ thuật
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-tertiary-fixed-dim"></span>
                <span className="text-on-surface-variant">
                  Cấu trúc &amp; Diễn đạt
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#38bdf8]"></span>
                <span className="text-on-surface-variant">
                  Ví dụ &amp; Liên hệ thực tế
                </span>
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

              {/* TODO: thay bằng dữ liệu thật — SVG vector chart dùng tọa độ tĩnh từ Stitch */}
              <svg
                className="absolute inset-0 w-full h-full overflow-visible"
                preserveAspectRatio="none"
                viewBox="0 0 720 288"
              >
                <defs>
                  <linearGradient
                    id="scoreAreaGrad"
                    x1="0%"
                    x2="0%"
                    y1="0%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor="#4f46e5"
                      stopOpacity="0.25"
                    ></stop>
                    <stop
                      offset="100%"
                      stopColor="#4f46e5"
                      stopOpacity="0.0"
                    ></stop>
                  </linearGradient>
                </defs>
                {/* 1. Technical Accuracy (Emerald #006c4a) */}
                <path
                  d="M 80,149 L 196,134 L 312,119 L 428,114 L 544,94 L 660,84"
                  fill="none"
                  stroke="#006c4a"
                  strokeDasharray="4 2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                ></path>
                {/* 2. Structure (Amber) */}
                <path
                  d="M 80,169 L 196,159 L 312,144 L 428,139 L 544,134 L 660,129"
                  fill="none"
                  stroke="#d97706"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                ></path>
                {/* 3. Practical Example (Sky Blue #0284c7) */}
                <path
                  d="M 80,179 L 196,144 L 312,129 L 428,119 L 544,99 L 660,89"
                  fill="none"
                  stroke="#0284c7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                ></path>
                {/* Area fill for Overall */}
                <path
                  d="M 80,164 L 196,144 L 312,134 L 428,124 L 544,119 L 660,99 L 660,260 L 80,260 Z"
                  fill="url(#scoreAreaGrad)"
                ></path>
                {/* 4. Overall Score (Indigo #4f46e5) - Solid bold */}
                <path
                  d="M 80,164 L 196,144 L 312,134 L 428,124 L 544,119 L 660,99"
                  fill="none"
                  stroke="#4f46e5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3.5"
                ></path>
                {/* Data Points (Overall) */}
                <circle
                  className="stroke-white stroke-2"
                  cx="80"
                  cy="164"
                  fill="#4f46e5"
                  r="5"
                ></circle>
                <circle
                  className="stroke-white stroke-2"
                  cx="196"
                  cy="144"
                  fill="#4f46e5"
                  r="5"
                ></circle>
                <circle
                  className="stroke-white stroke-2"
                  cx="312"
                  cy="134"
                  fill="#4f46e5"
                  r="5"
                ></circle>
                <circle
                  className="stroke-white stroke-2"
                  cx="428"
                  cy="124"
                  fill="#4f46e5"
                  r="5"
                ></circle>
                <circle
                  className="stroke-white stroke-2"
                  cx="544"
                  cy="119"
                  fill="#4f46e5"
                  r="5"
                ></circle>
                <circle
                  className="stroke-white stroke-2 shadow-lg"
                  cx="660"
                  cy="99"
                  fill="#3525cd"
                  r="6"
                ></circle>
                {/* Technical Accuracy dot */}
                <circle
                  className="stroke-white stroke-2"
                  cx="660"
                  cy="84"
                  fill="#006c4a"
                  r="4"
                ></circle>
                {/* Structure dot */}
                <circle
                  className="stroke-white stroke-2"
                  cx="660"
                  cy="129"
                  fill="#d97706"
                  r="4"
                ></circle>
                {/* Example dot */}
                <circle
                  className="stroke-white stroke-2"
                  cx="660"
                  cy="89"
                  fill="#0284c7"
                  r="4"
                ></circle>
              </svg>

              {/* Interactive Simulated Tooltip over Buổi 6 */}
              {/* TODO: thay bằng dữ liệu thật */}
              <div className="absolute left-[540px] top-[14px] z-10 w-44 bg-inverse-surface text-inverse-on-surface rounded-xl p-3 shadow-xl pointer-events-none transform -translate-x-1/2">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-surface-variant/20">
                  <span className="font-label-code text-body-sm font-bold">
                    {PLACEHOLDER_HISTORY.chartTooltip.sessionLabel}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary font-label-badge text-[10px]">
                    Mới nhất
                  </span>
                </div>
                <div className="space-y-1 font-body-sm text-body-sm">
                  <div className="flex justify-between items-center text-primary-fixed">
                    <span>Tổng quan:</span>
                    <span className="font-bold">
                      {PLACEHOLDER_HISTORY.chartTooltip.overall}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-secondary-fixed">
                    <span>Độ chính xác:</span>
                    <span>{PLACEHOLDER_HISTORY.chartTooltip.accuracy}</span>
                  </div>
                  <div className="flex justify-between items-center text-tertiary-fixed-dim">
                    <span>Cấu trúc:</span>
                    <span>{PLACEHOLDER_HISTORY.chartTooltip.structure}</span>
                  </div>
                  <div className="flex justify-between items-center text-sky-300">
                    <span>Ví dụ:</span>
                    <span>{PLACEHOLDER_HISTORY.chartTooltip.examples}</span>
                  </div>
                </div>
                <div className="w-2 h-2 bg-inverse-surface transform rotate-45 absolute -bottom-1 left-1/2 -translate-x-1/2"></div>
              </div>
            </div>

            {/* X-Axis Labels */}
            {/* TODO: thay bằng dữ liệu thật */}
            <div className="min-w-[680px] grid grid-cols-6 pl-16 pr-6 pt-2 text-center font-body-sm text-body-sm text-on-surface-variant">
              {PLACEHOLDER_HISTORY.chartXLabels.map((item) => (
                <div
                  className={item.isLatest ? 'font-bold text-primary' : ''}
                  key={item.label}
                >
                  {item.label}{' '}
                  <span
                    className={`block text-[11px] ${
                      item.isLatest ? 'text-primary' : 'text-outline'
                    }`}
                  >
                    {item.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 4: Past Sessions Table with 4 Core States */}
        <div className="w-full bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden space-y-4 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline-md text-headline-md text-on-surface">
                Danh sách phiên phỏng vấn chi tiết
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Ghi nhận tiến độ giải quyết câu hỏi, điểm đánh giá và bản ghi
                âm/chữ phỏng vấn
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
                  search
                </span>
                <input
                  className="pl-9 pr-4 py-1.5 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline text-body-sm font-body-sm focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all"
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo câu hỏi, chủ đề..."
                  type="text"
                  value={searchQuery}
                />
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
                  <th className="py-3 px-4 text-right rounded-r-lg">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container text-body-sm font-body-sm">
                {/* TODO: thay bằng dữ liệu thật */}
                {sessions.map((row) => (
                  <tr
                    className={
                      row.status === 'in_progress'
                        ? 'bg-primary/5 hover:bg-primary/10 transition-colors group'
                        : 'hover:bg-surface-container-lowest transition-colors group'
                    }
                    key={row.id}
                  >
                    <td className="py-4 px-4 font-headline-sm text-headline-sm text-on-surface">
                      <div className="flex items-center gap-2">
                        {renderStatusDot(row.status)}
                        {row.date}
                      </div>
                      <span className="block font-body-sm text-body-sm text-outline pl-4">
                        {row.timeRange}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium text-on-surface">
                        {row.role}
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded font-label-badge text-[11px] ${
                          row.level === 'Fresher'
                            ? 'bg-surface-container-high text-primary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {row.level}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-surface-container rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`${renderProgressBarColor(
                              row.status
                            )} h-1.5 rounded-full`}
                            style={{ width: `${row.progressPercent}%` }}
                          ></div>
                        </div>
                        <span
                          className={`font-semibold ${
                            row.status === 'in_progress'
                              ? 'text-primary'
                              : 'text-on-surface'
                          }`}
                        >
                          {row.answeredCount} / {row.totalCount} câu
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      {row.score !== null ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-headline-sm text-headline-sm text-on-surface font-bold">
                            {row.score}
                          </span>
                          <span className="text-outline">/ 5.0</span>
                        </div>
                      ) : row.status === 'grading_failed' ? (
                        <span className="inline-flex items-center gap-1 text-on-surface-variant font-body-sm text-body-sm">
                          <span className="material-symbols-outlined text-[16px] text-primary animate-spin">
                            sync
                          </span>
                          Đang xử lý
                        </span>
                      ) : (
                        <span className="font-label-code text-body-sm text-outline">
                          — —
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      {renderStatusBadge(row.status)}
                    </td>
                    <td className="py-4 px-4 text-right">
                      {renderActionButton(row)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination / Footer meta */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm text-on-surface-variant">
            {/* TODO: thay bằng dữ liệu thật */}
            <span>{PLACEHOLDER_HISTORY.paginationSummary}</span>
            <div className="flex items-center gap-2">
              <button
                className="px-2.5 py-1 rounded bg-surface-container-low text-outline cursor-not-allowed"
                type="button"
              >
                Trang trước
              </button>
              <button
                className="px-2.5 py-1 rounded bg-primary-container text-on-primary font-bold"
                type="button"
              >
                1
              </button>
              <button
                className="px-2.5 py-1 rounded bg-surface-container-low hover:bg-surface-container text-on-surface"
                type="button"
              >
                2
              </button>
              <button
                className="px-2.5 py-1 rounded bg-surface-container-low hover:bg-surface-container text-on-surface"
                type="button"
              >
                Trang sau
              </button>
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
            <p className="font-body-sm text-body-sm font-semibold text-on-surface-variant">
              Trạng thái: Tài khoản mới hoàn thành 1 buổi phỏng vấn (Chưa đủ
              điều kiện vẽ biểu đồ)
            </p>
            <div className="w-full bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-start sm:items-center gap-3 bg-gradient-to-r from-surface-container-lowest via-surface-container-low to-surface-container-lowest">
              <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center shrink-0 text-primary">
                <span className="material-symbols-outlined text-[20px]">
                  info
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  Cần thêm dữ liệu phân tích xu hướng
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Hoàn thành ít nhất 2 buổi để xem biểu đồ xu hướng tiến bộ và
                  so sánh điểm số giữa các phiên.
                </p>
              </div>
              <Link
                className="shrink-0 px-3 py-1.5 rounded-lg bg-surface-container-high text-primary hover:bg-primary-container hover:text-on-primary text-body-sm font-medium transition-colors hidden sm:inline-flex items-center gap-1"
                to="/setup"
              >
                <span>Luyện tập ngay</span>
                <span className="material-symbols-outlined text-[16px]">
                  chevron_right
                </span>
              </Link>
            </div>
          </div>

          {/* State A: Empty State for New Users */}
          <div className="space-y-2 pt-4">
            <p className="font-body-sm text-body-sm font-semibold text-on-surface-variant">
              Trạng thái: Người dùng mới (Chưa có bất kỳ buổi phỏng vấn nào)
            </p>
            <div className="w-full bg-surface-container-lowest rounded-xl p-10 shadow-sm text-center flex flex-col items-center justify-center relative overflow-hidden">
              {/* Subtle decorative graphic */}
              <div className="w-20 h-20 rounded-2xl bg-surface-container-low flex items-center justify-center mb-5 text-primary">
                <span className="material-symbols-outlined text-[42px]">
                  psychology
                </span>
              </div>
              {/* Empty State Text Content */}
              <h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">
                Chưa có buổi phỏng vấn nào được ghi nhận
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-lg mb-6">
                Bắt đầu buổi thử sức đầu tiên để AI phân tích năng lực và lộ
                trình cải thiện kỹ năng kỹ thuật của bạn theo tiêu chuẩn vòng kỹ
                thuật Intern &amp; Fresher.
              </p>
              {/* Primary CTA Button */}
              <Link
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm shadow-md hover:bg-primary hover:shadow-lg transition-all scale-100 hover:scale-[1.02] active:scale-[0.98]"
                to="/setup"
              >
                <span className="material-symbols-outlined text-[20px]">
                  play_circle
                </span>
                <span>Bắt đầu buổi phỏng vấn đầu tiên</span>
              </Link>
              {/* Quick perks */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8 pt-8 max-w-2xl w-full text-left">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">
                    verified
                  </span>
                  <div>
                    <p className="font-headline-sm text-body-sm text-on-surface font-semibold">
                      Chấm điểm tự động
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Nhận rubric điểm chi tiết ngay sau khi nộp bài
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">
                    query_stats
                  </span>
                  <div>
                    <p className="font-headline-sm text-body-sm text-on-surface font-semibold">
                      Phát hiện lỗ hổng
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Chỉ ra các concept lập trình còn thiếu sót
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">
                    code
                  </span>
                  <div>
                    <p className="font-headline-sm text-body-sm text-on-surface font-semibold">
                      Đề thi sát thực tế
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Mô phỏng tiêu chuẩn các tech startup &amp; tập đoàn
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default HistoryPage;
