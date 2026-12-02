import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { RubricCard } from '../components/RubricCard';
// TODO: thay bằng dữ liệu thật
import { PLACEHOLDER_REPORT } from '../data/placeholder';

export function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>(
    {
      'acc-1': true,
      'acc-2': false,
      'acc-3': false,
      'acc-4': false,
      'acc-5': false,
    }
  );

  const toggleAccordion = (accId: string) => {
    setOpenAccordions((prev) => ({
      ...prev,
      [accId]: !prev[accId],
    }));
  };

  // TODO: thay bằng dữ liệu thật
  const { q1, q2, q3, q4, q5 } = PLACEHOLDER_REPORT.questions;
  const sessionCodeLabel = id ? `#${id}` : PLACEHOLDER_REPORT.sessionCode;

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Metadata & Disclaimer Line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest px-4 py-3 rounded-xl shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-outline text-[18px]">
              verified_user
            </span>
            {/* TODO: thay bằng dữ liệu thật */}
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Báo cáo phiên phỏng vấn kỹ thuật {sessionCodeLabel} • Ứng viên:{' '}
              {PLACEHOLDER_REPORT.candidateSummary}
            </span>
          </div>
          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-surface-container-low px-3 py-1 rounded-full">
            <span className="material-symbols-outlined text-outline text-[16px]">
              info
            </span>
            {/* TODO: thay bằng dữ liệu thật */}
            <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">
              {PLACEHOLDER_REPORT.disclaimerText}
            </span>
          </div>
        </div>

        {/* Citation Confidence Warning Banner */}
        <div className="bg-amber-50 p-4 sm:p-5 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
              <span className="material-symbols-outlined text-[22px]">
                warning
              </span>
            </div>
            <div>
              <h4 className="font-headline-sm text-headline-sm text-amber-900">
                Độ tin cậy trích dẫn cần đối soát
              </h4>
              <p className="font-body-sm text-body-sm text-amber-800">
                Độ tin cậy trích dẫn ở một số câu trả lời còn thấp hoặc cần kiểm
                tra lại đối soát văn bản gốc.
              </p>
            </div>
          </div>
          <button
            className="bg-surface-container-lowest text-amber-900 font-headline-sm text-headline-sm px-4 py-2 rounded-lg shadow-sm hover:bg-amber-100 transition-colors flex items-center justify-center gap-2 shrink-0"
            id="btn-re-evaluate"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">sync</span>
            <span>Chấm lại báo cáo</span>
          </button>
        </div>

        {/* Pending / Evaluating State Preview Drawer / Callout */}
        <div
          className="bg-surface-container-low p-4 sm:p-5 rounded-xl shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
          id="pending-state-card"
        >
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="relative w-9 h-9 rounded-lg bg-primary-fixed flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-primary text-[20px] animate-spin">
                autorenew
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-headline-sm text-headline-sm text-on-surface">
                  Tiến trình chấm tự động bổ sung
                </span>
                <span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-highest text-primary">
                  Chờ chấm
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Hệ thống AI đang phân tích toàn bộ câu trả lời và trích xuất
                bằng chứng theo ngữ cảnh dự án thực tế...
              </p>
            </div>
          </div>
          <button
            className="w-full sm:w-auto bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors font-headline-sm text-headline-sm px-4 py-2 rounded-lg shadow-sm flex items-center justify-center gap-2 shrink-0"
            type="button"
          >
            <span className="material-symbols-outlined text-primary text-[18px]">
              restart_alt
            </span>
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
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-badge text-label-badge bg-secondary-fixed text-on-secondary-fixed">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                  {PLACEHOLDER_REPORT.statusLabel}
                </span>
              </div>
              <div className="mt-5 flex items-baseline gap-4">
                {/* TODO: thay bằng dữ liệu thật */}
                <div className="font-display text-display text-primary font-bold tracking-tight">
                  {PLACEHOLDER_REPORT.totalScore}{' '}
                  <span className="font-headline-md text-headline-md text-on-surface-variant font-normal">
                    / 5.0
                  </span>
                </div>
                {/* TODO: thay bằng dữ liệu thật */}
                <div className="px-2.5 py-1 rounded-lg bg-surface-container font-label-badge text-label-badge text-on-surface font-semibold">
                  {PLACEHOLDER_REPORT.completionRatio}
                </div>
              </div>
              {/* Circular Metric / Visual Progress Bar */}
              <div className="mt-4 pt-4 bg-surface-container-low p-4 rounded-xl">
                <div className="flex items-center justify-between font-body-sm text-body-sm mb-1.5">
                  {/* TODO: thay bằng dữ liệu thật */}
                  <span className="text-on-surface-variant font-medium">
                    {PLACEHOLDER_REPORT.benchmarkLabel}
                  </span>
                  <span className="text-secondary font-semibold">
                    {PLACEHOLDER_REPORT.benchmarkPercentText}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-surface-container-highest rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-container rounded-full transition-all duration-700"
                    style={{ width: `${PLACEHOLDER_REPORT.benchmarkPercent}%` }}
                  ></div>
                </div>
              </div>
              <div className="mt-5 space-y-2">
                <h4 className="font-headline-sm text-headline-sm text-on-surface">
                  Nhận định tổng quan năng lực
                </h4>
                {/* TODO: thay bằng dữ liệu thật */}
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                  {PLACEHOLDER_REPORT.overallSummary}
                </p>
              </div>
            </div>
            <div className="mt-6 pt-4 flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant bg-surface-container-lowest">
              {/* TODO: thay bằng dữ liệu thật */}
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  timer
                </span>
                {PLACEHOLDER_REPORT.durationText}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-outline">
                  data_object
                </span>
                {PLACEHOLDER_REPORT.topicSummary}
              </span>
            </div>
          </div>

          {/* 3 Rubric Cards (Col 6-12) */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            {/* TODO: thay bằng dữ liệu thật */}
            {PLACEHOLDER_REPORT.rubrics.map((rubric) => (
              <RubricCard item={rubric} key={rubric.id} />
            ))}
          </div>
        </div>

        {/* Per-Question Evaluation Accordion List */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-headline-lg text-headline-lg text-on-surface">
                Phân tích chi tiết từng câu hỏi
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Bằng chứng trích dẫn trực tiếp từ bản ghi lời nói
                (Speech-to-Text) và đánh giá đối chuẩn rubric
              </p>
            </div>
            {/* TODO: thay bằng dữ liệu thật */}
            <span className="hidden sm:inline-block font-label-badge text-label-badge px-3 py-1 bg-surface-container-high text-on-surface-variant rounded-full">
              {PLACEHOLDER_REPORT.questionCountBadge}
            </span>
          </div>

          {/* Accordion Item 1: Đã hoàn thành (Expanded) */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <button
              className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors"
              onClick={() => toggleAccordion('acc-1')}
              type="button"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
                  {q1.number}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* TODO: thay bằng dữ liệu thật */}
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      {q1.title}
                    </span>
                    <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed">
                      {q1.statusBadge}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                    {q1.topics}
                  </p>
                </div>
              </div>
              <span
                className={`material-symbols-outlined text-outline text-[24px] transition-transform duration-200 ${
                  openAccordions['acc-1'] ? 'rotate-180' : ''
                }`}
                id="acc-1-icon"
              >
                keyboard_arrow_down
              </span>
            </button>
            <div
              className={`${
                openAccordions['acc-1'] ? '' : 'hidden'
              } px-5 sm:px-6 pb-6 pt-2 space-y-5`}
              id="acc-1"
            >
              {/* Question Prompt */}
              <div className="bg-surface-container-low p-4 rounded-xl">
                <span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
                  Câu hỏi từ người phỏng vấn
                </span>
                {/* TODO: thay bằng dữ liệu thật */}
                <p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
                  {q1.prompt}
                </p>
              </div>
              {/* Candidate Answer with Highlighted Excerpts */}
              <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-label-badge text-label-badge text-on-surface-variant uppercase font-bold tracking-wider">
                    Câu trả lời của ứng viên &amp; Trích dẫn bằng chứng
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      mic
                    </span>
                    Ghi âm chuyển đổi văn bản
                  </span>
                </div>
                {/* TODO: thay bằng dữ liệu thật */}
                <div className="font-body-md text-body-md text-on-surface leading-loose">
                  {q1.answerPrefix}
                  <mark className="bg-amber-100 text-amber-950 px-2 py-1 rounded font-medium inline">
                    {q1.highlight1}
                  </mark>
                  {q1.answerMid}
                  <mark className="bg-secondary-container text-on-secondary-container px-2 py-1 rounded font-medium inline">
                    {q1.highlight2}
                  </mark>
                  {q1.answerSuffix}
                </div>
              </div>
              {/* Evidence Citations & Rubric Feedback Mapping */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-amber-50/80 p-4 rounded-xl flex items-start gap-3">
                  <span className="material-symbols-outlined text-amber-800 text-[20px] shrink-0 mt-0.5">
                    format_quote
                  </span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-label-badge text-label-badge bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-semibold">
                        {q1.citation1.badge}
                      </span>
                      <span className="font-label-code text-label-code text-amber-800">
                        {q1.citation1.score}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-amber-950">
                      <strong>Đánh giá của hệ thống:</strong>{' '}
                      {q1.citation1.feedback}
                    </p>
                  </div>
                </div>
                <div className="bg-secondary-fixed/30 p-4 rounded-xl flex items-start gap-3">
                  <span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">
                    verified
                  </span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-label-badge text-label-badge bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full font-semibold">
                        {q1.citation2.badge}
                      </span>
                      <span className="font-label-code text-label-code text-secondary font-semibold">
                        {q1.citation2.score}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface">
                      <strong>Đánh giá của hệ thống:</strong>{' '}
                      {q1.citation2.feedback}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Accordion Item 2: Chưa có trích dẫn hợp lệ */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <button
              className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors"
              onClick={() => toggleAccordion('acc-2')}
              type="button"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
                  {q2.number}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* TODO: thay bằng dữ liệu thật */}
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      {q2.title}
                    </span>
                    <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-medium">
                      {q2.statusBadge}
                    </span>
                    <span className="font-label-code text-label-code text-on-surface-variant">
                      {q2.score}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                    {q2.topics}
                  </p>
                </div>
              </div>
              <span
                className={`material-symbols-outlined text-outline text-[24px] transition-transform duration-200 ${
                  openAccordions['acc-2'] ? 'rotate-180' : ''
                }`}
                id="acc-2-icon"
              >
                keyboard_arrow_down
              </span>
            </button>
            <div
              className={`${
                openAccordions['acc-2'] ? '' : 'hidden'
              } px-5 sm:px-6 pb-6 pt-2 space-y-4`}
              id="acc-2"
            >
              <div className="bg-surface-container-low p-4 rounded-xl">
                <span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
                  Câu hỏi từ người phỏng vấn
                </span>
                <p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
                  {q2.prompt}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 text-amber-900 flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] text-amber-700 shrink-0">
                  info
                </span>
                <div className="space-y-1">
                  <span className="font-headline-sm text-headline-sm">
                    {q2.warningTitle}
                  </span>
                  <p className="font-body-sm text-body-sm text-amber-800 leading-relaxed">
                    {q2.warningBody}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Accordion Item 3: Không có nội dung tương ứng */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <button
              className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors"
              onClick={() => toggleAccordion('acc-3')}
              type="button"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
                  {q3.number}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* TODO: thay bằng dữ liệu thật */}
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      {q3.title}
                    </span>
                    <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-medium">
                      {q3.statusBadge}
                    </span>
                    <span className="font-label-code text-label-code text-error font-medium">
                      {q3.score}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                    {q3.topics}
                  </p>
                </div>
              </div>
              <span
                className={`material-symbols-outlined text-outline text-[24px] transition-transform duration-200 ${
                  openAccordions['acc-3'] ? 'rotate-180' : ''
                }`}
                id="acc-3-icon"
              >
                keyboard_arrow_down
              </span>
            </button>
            <div
              className={`${
                openAccordions['acc-3'] ? '' : 'hidden'
              } px-5 sm:px-6 pb-6 pt-2 space-y-4`}
              id="acc-3"
            >
              <div className="bg-surface-container-low p-4 rounded-xl">
                <span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
                  Câu hỏi từ người phỏng vấn
                </span>
                <p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
                  {q3.prompt}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-high text-on-surface-variant flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] text-error shrink-0">
                  highlight_off
                </span>
                <div>
                  <span className="font-headline-sm text-headline-sm text-on-surface">
                    {q3.missingTitle}
                  </span>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 leading-relaxed">
                    {q3.missingBody}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Accordion Item 4: Hoàn thành tốt */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <button
              className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors"
              onClick={() => toggleAccordion('acc-4')}
              type="button"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
                  {q4.number}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* TODO: thay bằng dữ liệu thật */}
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      {q4.title}
                    </span>
                    <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed">
                      {q4.statusBadge}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                    {q4.topics}
                  </p>
                </div>
              </div>
              <span
                className={`material-symbols-outlined text-outline text-[24px] transition-transform duration-200 ${
                  openAccordions['acc-4'] ? 'rotate-180' : ''
                }`}
                id="acc-4-icon"
              >
                keyboard_arrow_down
              </span>
            </button>
            <div
              className={`${
                openAccordions['acc-4'] ? '' : 'hidden'
              } px-5 sm:px-6 pb-6 pt-2 space-y-4`}
              id="acc-4"
            >
              <div className="bg-surface-container-low p-4 rounded-xl">
                <span className="font-label-badge text-label-badge text-primary uppercase font-bold tracking-wider">
                  Câu hỏi từ người phỏng vấn
                </span>
                <p className="font-body-md text-body-md text-on-surface mt-1.5 font-medium">
                  {q4.prompt}
                </p>
              </div>
              <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm space-y-2">
                <p className="font-body-md text-body-md text-on-surface">
                  {q4.summaryAnswer}
                </p>
              </div>
            </div>
          </div>

          {/* Accordion Item 5: Bị bỏ qua (Skipped) */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden opacity-80 hover:opacity-100 transition-opacity">
            <button
              className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-surface-container-lowest hover:bg-surface-container-low transition-colors"
              onClick={() => toggleAccordion('acc-5')}
              type="button"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-surface-container text-outline flex items-center justify-center shrink-0 font-headline-sm text-headline-sm">
                  {q5.number}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* TODO: thay bằng dữ liệu thật */}
                    <span className="font-headline-sm text-headline-sm text-outline">
                      {q5.title}
                    </span>
                    <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-surface-container text-outline font-medium">
                      {q5.statusBadge}
                    </span>
                    <span className="font-label-code text-label-code text-outline">
                      {q5.score}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-outline truncate mt-0.5">
                    {q5.topics}
                  </p>
                </div>
              </div>
              <span
                className={`material-symbols-outlined text-outline text-[24px] transition-transform duration-200 ${
                  openAccordions['acc-5'] ? 'rotate-180' : ''
                }`}
                id="acc-5-icon"
              >
                keyboard_arrow_down
              </span>
            </button>
            <div
              className={`${
                openAccordions['acc-5'] ? '' : 'hidden'
              } px-5 sm:px-6 pb-6 pt-2 space-y-3`}
              id="acc-5"
            >
              <div className="bg-surface-container-low p-4 rounded-xl text-outline">
                <span className="font-label-badge text-label-badge text-outline uppercase font-bold tracking-wider">
                  Câu hỏi phỏng vấn
                </span>
                <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 font-medium">
                  {q5.prompt}
                </p>
              </div>
              <p className="font-body-sm text-body-sm text-outline italic">
                {q5.skippedNote}
              </p>
            </div>
          </div>
        </div>

        {/* Action Navigation Footer */}
        <div className="pt-6 pb-12 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shadow-sm flex items-center justify-center gap-2 font-headline-sm text-headline-sm"
            to="/history"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            <span>Về Lịch sử phỏng vấn</span>
          </Link>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors font-headline-sm text-headline-sm flex items-center justify-center gap-2"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">
                download
              </span>
              <span>Xuất PDF</span>
            </button>
            <Link
              className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary-container text-on-primary hover:opacity-95 transition-opacity font-headline-sm text-headline-sm shadow-md flex items-center justify-center gap-2"
              to="/setup"
            >
              <span className="material-symbols-outlined text-[18px]">
                add_circle
              </span>
              <span>Luyện buổi mới</span>
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default ReportPage;
