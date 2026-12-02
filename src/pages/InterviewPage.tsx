import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
// TODO: thay bằng dữ liệu thật
import { PLACEHOLDER_INTERVIEW } from '../data/placeholder';

export function InterviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // TODO: thay bằng dữ liệu thật
  const [answerText, setAnswerText] = useState(
    PLACEHOLDER_INTERVIEW.defaultDraftAnswer
  );
  const [simState, setSimState] = useState<'idle' | 'loading' | 'error'>(
    'idle'
  );
  const [showEarlyExitModal, setShowEarlyExitModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const trimmedLength = answerText.trim().length;
  const lengthPercent = Math.min(100, Math.round((trimmedLength / 350) * 100));

  const lengthBadge =
    trimmedLength < 10
      ? {
          barClass: 'bg-error',
          pillClass: 'bg-error-container text-on-error-container',
          icon: 'warning',
          label: 'Quá ngắn',
        }
      : trimmedLength < 80
        ? {
            barClass: 'bg-tertiary-fixed-dim',
            pillClass: 'bg-tertiary-fixed text-on-tertiary-fixed',
            icon: 'info',
            label: 'Cần chi tiết hơn',
          }
        : {
            barClass: 'bg-secondary',
            pillClass: 'bg-secondary-container text-on-secondary-container',
            icon: 'check_circle',
            label: 'Độ dài phù hợp',
          };

  const sessionReportTarget = id || PLACEHOLDER_INTERVIEW.reportId;

  return (
    <AppLayout>
      {/* Status & Session Progress Bar Strip */}
      <div className="w-full bg-surface-container-lowest shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Left: Role & Current Round Metadata */}
          <div className="flex items-center flex-wrap gap-2.5">
            {/* TODO: thay bằng dữ liệu thật */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-badge text-label-badge bg-primary-fixed text-on-primary-fixed">
              <span className="material-symbols-outlined text-[15px]">
                terminal
              </span>
              {PLACEHOLDER_INTERVIEW.roleLabel}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full font-label-badge text-label-badge bg-surface-container-high text-on-surface">
              {PLACEHOLDER_INTERVIEW.levelLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label-badge text-label-badge bg-surface-container-highest text-primary">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
              {PLACEHOLDER_INTERVIEW.onlineLabel}
            </span>
          </div>

          {/* Center: Progress Meter (Câu 2 / 5 - 40%) */}
          <div className="flex items-center gap-3 w-full md:w-80">
            {/* TODO: thay bằng dữ liệu thật */}
            <span className="font-headline-sm text-headline-sm text-on-surface whitespace-nowrap">
              Câu {PLACEHOLDER_INTERVIEW.currentQuestionIndex}/
              {PLACEHOLDER_INTERVIEW.totalQuestions}
            </span>
            <div className="flex-1 h-2 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full bg-primary-container rounded-full transition-all duration-500 ease-out"
                style={{ width: `${PLACEHOLDER_INTERVIEW.progressPercent}%` }}
              ></div>
            </div>
            <span className="font-label-code text-label-code text-on-surface-variant">
              {PLACEHOLDER_INTERVIEW.progressPercent}%
            </span>
          </div>

          {/* Right: Early Exit & Cancel Actions */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              className="font-body-sm text-body-sm text-on-surface-variant hover:text-error transition-colors"
              id="open-cancel-link"
              onClick={() => setShowCancelModal(true)}
              type="button"
            >
              Hủy buổi phỏng vấn
            </button>
            <button
              className="px-3.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-headline-sm text-headline-sm transition-all flex items-center gap-1.5"
              id="open-early-exit-btn"
              onClick={() => setShowEarlyExitModal(true)}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">
                exit_to_app
              </span>
              Kết thúc sớm
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Canvas */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top System Notice (Proctoring & Neutral Workspace - No Scores) */}
        <div className="bg-surface-container-low rounded-xl p-4 flex items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[22px]">
              verified_user
            </span>
            <div>
              <p className="font-headline-sm text-headline-sm text-on-surface">
                Không gian phỏng vấn thời gian thực (Live Text-Workspace)
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Hệ thống đang ghi nhận câu trả lời thô của bạn. Không công bố
                điểm số hay nhận xét trong suốt phiên phỏng vấn.
              </p>
            </div>
          </div>
          {/* TODO: thay bằng dữ liệu thật */}
          <div className="hidden lg:flex items-center gap-2 text-on-surface-variant font-label-code text-label-code bg-surface-container-lowest px-3 py-1.5 rounded-lg shadow-sm">
            <span className="material-symbols-outlined text-[16px] text-secondary">
              sync
            </span>
            {PLACEHOLDER_INTERVIEW.autoSaveText}
          </div>
        </div>

        {/* Main Split Interaction Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Conversation Flow Area (Questions & Previous Answers) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 sm:p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">
                    chat_bubble
                  </span>
                  <h2 className="font-headline-md text-headline-md text-on-surface">
                    Luồng câu hỏi kỹ thuật
                  </h2>
                </div>
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                  {PLACEHOLDER_INTERVIEW.topicTag}
                </span>
              </div>

              {/* Thread Items */}
              <div className="space-y-6">
                {/* 1. AI Interviewer: Main Question */}
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-sm">
                    <span className="material-symbols-outlined text-[22px]">
                      smart_toy
                    </span>
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-headline-sm text-headline-sm text-on-surface">
                        DevMock AI Interviewer
                      </span>
                      <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed">
                        Câu hỏi chính
                      </span>
                      {/* TODO: thay bằng dữ liệu thật */}
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {PLACEHOLDER_INTERVIEW.mainQuestionTime}
                      </span>
                    </div>
                    <div className="bg-surface-container-low rounded-xl p-4 sm:p-5 space-y-3">
                      {/* TODO: thay bằng dữ liệu thật */}
                      <p className="font-body-lg text-body-lg text-on-surface leading-relaxed">
                        {PLACEHOLDER_INTERVIEW.mainQuestionParagraph1}
                      </p>
                      <p className="font-body-lg text-body-lg text-on-surface leading-relaxed">
                        {PLACEHOLDER_INTERVIEW.mainQuestionParagraph2}
                      </p>
                      {/* Minimal Visual Schema Diagram */}
                      <div className="bg-surface-container-lowest rounded-lg p-3 overflow-x-auto">
                        <p className="font-label-badge text-label-badge text-on-surface-variant uppercase tracking-wider mb-2">
                          Thực thể gợi ý tham chiếu
                        </p>
                        <div className="flex items-center gap-2 sm:gap-3 text-label-code font-label-code text-on-surface whitespace-nowrap text-xs">
                          <span className="px-2 py-1 bg-surface-container rounded">
                            {PLACEHOLDER_INTERVIEW.schemaReference.left}
                          </span>
                          <span className="text-primary font-bold">⇆</span>
                          <span className="px-2 py-1 bg-primary-fixed text-on-primary-fixed rounded font-semibold">
                            {PLACEHOLDER_INTERVIEW.schemaReference.middle}
                          </span>
                          <span className="text-primary font-bold">⇆</span>
                          <span className="px-2 py-1 bg-surface-container rounded">
                            {PLACEHOLDER_INTERVIEW.schemaReference.right}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Candidate's Previous Response */}
                <div className="flex items-start justify-end gap-3">
                  <div className="max-w-[90%] sm:max-w-[85%] space-y-1 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* TODO: thay bằng dữ liệu thật */}
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {PLACEHOLDER_INTERVIEW.candidateTurnTime}
                      </span>
                      <span className="font-headline-sm text-headline-sm text-on-surface">
                        Ứng viên
                      </span>
                    </div>
                    <div className="bg-surface-container text-left rounded-2xl rounded-tr-sm p-4 text-on-surface font-body-md text-body-md space-y-2">
                      {/* TODO: thay bằng dữ liệu thật */}
                      <p>{PLACEHOLDER_INTERVIEW.candidateAnswerP1}</p>
                      <p>
                        {PLACEHOLDER_INTERVIEW.candidateAnswerP2Prefix}
                        <code className="font-label-code text-primary bg-surface-container-lowest px-1.5 py-0.5 rounded">
                          {PLACEHOLDER_INTERVIEW.candidateAnswerTableCode}
                        </code>
                        {PLACEHOLDER_INTERVIEW.candidateAnswerP2Mid}
                        <code className="font-label-code text-primary bg-surface-container-lowest px-1.5 py-0.5 rounded">
                          {PLACEHOLDER_INTERVIEW.candidateAnswerFk1}
                        </code>{' '}
                        và{' '}
                        <code className="font-label-code text-primary bg-surface-container-lowest px-1.5 py-0.5 rounded">
                          {PLACEHOLDER_INTERVIEW.candidateAnswerFk2}
                        </code>
                        {PLACEHOLDER_INTERVIEW.candidateAnswerP2Suffix}
                      </p>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">
                      person
                    </span>
                  </div>
                </div>

                {/* 3. AI Interviewer: Follow-up Question */}
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-sm">
                    <span className="material-symbols-outlined text-[22px]">
                      smart_toy
                    </span>
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-headline-sm text-headline-sm text-on-surface">
                        DevMock AI Interviewer
                      </span>
                      <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container">
                        Câu hỏi tiếp nối
                      </span>
                      {/* TODO: thay bằng dữ liệu thật */}
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {PLACEHOLDER_INTERVIEW.followUpTime}
                      </span>
                    </div>
                    <div className="bg-surface-container-low rounded-xl p-4 sm:p-5 space-y-2">
                      {/* TODO: thay bằng dữ liệu thật */}
                      <p className="font-body-lg text-body-lg text-on-surface leading-relaxed">
                        {PLACEHOLDER_INTERVIEW.followUpPrefix}
                        <code className="font-label-code text-primary bg-surface-container-lowest px-1.5 py-0.5 rounded">
                          {PLACEHOLDER_INTERVIEW.followUpCode}
                        </code>
                        {PLACEHOLDER_INTERVIEW.followUpSuffix}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {PLACEHOLDER_INTERVIEW.followUpHint}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulation State Toggles for Preview */}
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-on-surface-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">
                  tune
                </span>
                <span className="font-headline-sm text-headline-sm text-on-surface">
                  Trạng thái mô phỏng cuộc phỏng vấn:
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="px-2.5 py-1 text-xs rounded font-label-badge bg-surface-container text-on-surface hover:bg-surface-container-high transition"
                  id="toggle-idle-btn"
                  onClick={() => setSimState('idle')}
                  type="button"
                >
                  Bình thường (Nhập bài)
                </button>
                <button
                  className="px-2.5 py-1 text-xs rounded font-label-badge bg-surface-container text-on-surface hover:bg-surface-container-high transition"
                  id="toggle-loading-btn"
                  onClick={() => setSimState('loading')}
                  type="button"
                >
                  AI Đang đọc
                </button>
                <button
                  className="px-2.5 py-1 text-xs rounded font-label-badge bg-surface-container text-on-surface hover:bg-surface-container-high transition"
                  id="toggle-error-btn"
                  onClick={() => setSimState('error')}
                  type="button"
                >
                  Lỗi kết nối AI
                </button>
              </div>
            </div>
          </div>

          {/* Answer Input & Real-time Evaluation Controls */}
          <div className="lg:col-span-5 space-y-4">
            {/* Interactive Multi-line Answer Form Card */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 sm:p-6 space-y-4 flex flex-col">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">
                    edit_note
                  </span>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    Câu trả lời của bạn
                  </h3>
                </div>
                <span className="font-label-badge text-label-badge px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                  Markdown &amp; SQL Code
                </span>
              </div>

              {/* Dynamic Notification Area (Loading State & Error State Render Here) */}
              <div className="space-y-3" id="dynamic-state-container">
                {/* 1. AI Loading State Box */}
                <div
                  className={`${
                    simState === 'loading' ? '' : 'hidden'
                  } bg-surface-container-low rounded-xl p-4 space-y-2`}
                  id="ai-loading-box"
                >
                  <div className="flex items-center gap-3 text-primary">
                    <span className="material-symbols-outlined animate-spin text-[22px]">
                      progress_activity
                    </span>
                    <span className="font-headline-sm text-headline-sm">
                      AI đang đọc câu trả lời...
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-on-surface-variant font-body-sm text-body-sm pl-8">
                    <span>
                      AI đang xử lý lâu hơn bình thường, vui lòng chờ thêm
                    </span>
                    <span className="inline-flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"
                        style={{ animationDelay: '200ms' }}
                      ></span>
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"
                        style={{ animationDelay: '400ms' }}
                      ></span>
                    </span>
                  </div>
                </div>

                {/* 2. Connection/AI Error State Box */}
                <div
                  className={`${
                    simState === 'error' ? '' : 'hidden'
                  } bg-error-container/40 rounded-xl p-4 space-y-3`}
                  id="ai-error-box"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-error text-[22px] shrink-0">
                      error
                    </span>
                    <div className="space-y-1">
                      <p className="font-headline-sm text-headline-sm text-on-surface">
                        Lỗi kết nối phỏng vấn viên AI
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Đã xảy ra lỗi khi kết nối với AI phỏng vấn viên. Câu trả
                        lời của bạn đã được lưu giữ an toàn bên dưới.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      className="px-3.5 py-1.5 bg-primary-container text-on-primary rounded-lg font-headline-sm text-headline-sm flex items-center gap-1.5 shadow-sm hover:opacity-95"
                      onClick={() => setSimState('loading')}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        refresh
                      </span>
                      Thử lại
                    </button>
                    <button
                      className="px-3 py-1.5 bg-surface-container text-on-surface rounded-lg font-body-sm text-body-sm hover:bg-surface-container-high transition"
                      onClick={() => setSimState('idle')}
                      type="button"
                    >
                      Bỏ qua câu hỏi tiếp nối &amp; sang câu tiếp
                    </button>
                  </div>
                </div>
              </div>

              {/* Textarea Answer Box */}
              <div className="space-y-2">
                <label className="sr-only" htmlFor="candidate-answer">
                  Nội dung câu trả lời kỹ thuật
                </label>
                <div className="relative rounded-xl bg-surface-container-low focus-within:ring-2 focus-within:ring-primary-container transition-all">
                  <textarea
                    className="w-full bg-transparent p-4 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none resize-y leading-relaxed font-normal"
                    id="candidate-answer"
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Nhập câu trả lời kỹ thuật của bạn tại đây... Giải thích rõ ràng các khái niệm, cơ chế hoạt động hoặc đưa ví dụ code/schema nếu cần."
                    rows={10}
                    value={answerText}
                  />
                </div>
              </div>

              {/* Progress Meter & Character Count Footer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-body-sm font-body-sm">
                  <span
                    className="text-on-surface-variant font-label-code text-label-code"
                    id="char-counter"
                  >
                    <strong className="text-on-surface">{trimmedLength}</strong>{' '}
                    ký tự (tối thiểu 10 ký tự)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label-badge text-label-badge ${lengthBadge.pillClass}`}
                    id="length-quality-badge"
                  >
                    <span className="material-symbols-outlined text-[13px]">
                      {lengthBadge.icon}
                    </span>
                    {lengthBadge.label}
                  </span>
                </div>
                {/* Dynamic Answer Length Bar Indicator */}
                <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${lengthBadge.barClass}`}
                    id="answer-length-fill"
                    style={{ width: `${lengthPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Interactive Action Controls (Primary & Secondary) */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
                <button
                  className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors font-headline-sm text-headline-sm flex items-center justify-center gap-2"
                  id="skip-question-btn"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    skip_next
                  </span>
                  Bỏ qua câu
                </button>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-headline-sm text-headline-sm flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-all active:scale-[0.98]"
                    id="submit-answer-btn"
                    onClick={() => setSimState('loading')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      send
                    </span>
                    Gửi câu trả lời
                  </button>
                </div>
              </div>
            </div>

            {/* Technical Guidelines Callout */}
            <div className="bg-surface-container rounded-xl p-4 text-on-surface-variant space-y-2">
              <div className="flex items-center gap-2 text-on-surface font-headline-sm text-headline-sm">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  lightbulb
                </span>
                Lời khuyên phỏng vấn kỹ thuật
              </div>
              <p className="font-body-sm text-body-sm leading-relaxed">
                Ưu tiên làm rõ logic cốt lõi và các góc cạnh kỹ thuật
                (Trade-offs, indexing, edge-cases). Không cần viết văn hoa, hãy
                cấu trúc luận điểm bằng gạch đầu dòng rõ ràng.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Early Exit Confirmation Dialog (Modal Backdrop & Card) */}
      <div
        className={`${
          showEarlyExitModal ? 'flex' : 'hidden'
        } fixed inset-0 z-50 items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm transition-opacity`}
        id="early-exit-modal"
      >
        <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]">
                warning
              </span>
            </div>
            <div className="space-y-1">
              <h4 className="font-headline-md text-headline-md text-on-surface">
                Kết thúc buổi phỏng vấn sớm?
              </h4>
              {/* TODO: thay bằng dữ liệu thật */}
              <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                Bạn có chắc chắn muốn kết thúc buổi phỏng vấn sớm? Kết quả sẽ
                được tính dựa trên các câu hỏi bạn đã hoàn thành (
                {PLACEHOLDER_INTERVIEW.currentQuestionIndex}/
                {PLACEHOLDER_INTERVIEW.totalQuestions} câu).
              </p>
            </div>
          </div>
          <div className="bg-surface-container-low rounded-xl p-3.5 space-y-1.5 font-body-sm text-body-sm text-on-surface-variant">
            <div className="flex items-center justify-between">
              <span>Câu hỏi đã trả lời:</span>
              {/* TODO: thay bằng dữ liệu thật */}
              <span className="font-headline-sm text-headline-sm text-on-surface">
                {PLACEHOLDER_INTERVIEW.answeredQuestionsCount} câu
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Câu đang thực hiện:</span>
              {/* TODO: thay bằng dữ liệu thật */}
              <span className="font-headline-sm text-headline-sm text-primary">
                Câu {PLACEHOLDER_INTERVIEW.currentQuestionIndex} (Chưa gửi)
              </span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              className="px-4 py-2 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition font-headline-sm text-headline-sm"
              id="cancel-exit-modal-btn"
              onClick={() => setShowEarlyExitModal(false)}
              type="button"
            >
              Tiếp tục phỏng vấn
            </button>
            <button
              className="px-4 py-2 rounded-lg bg-error text-on-error font-headline-sm text-headline-sm hover:opacity-90 transition"
              id="confirm-exit-modal-btn"
              onClick={() => {
                setShowEarlyExitModal(false);
                // TODO: thay bằng dữ liệu thật
                navigate(`/reports/${sessionReportTarget}`);
              }}
              type="button"
            >
              Xác nhận kết thúc
            </button>
          </div>
        </div>
      </div>

      {/* Cancel Session Dialog (Link Triggered) */}
      <div
        className={`${
          showCancelModal ? 'flex' : 'hidden'
        } fixed inset-0 z-50 items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm transition-opacity`}
        id="cancel-session-modal"
      >
        <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]">
                cancel
              </span>
            </div>
            <div className="space-y-1">
              <h4 className="font-headline-md text-headline-md text-on-surface">
                Hủy phiên phỏng vấn
              </h4>
              <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                Hủy phiên làm việc sẽ xóa dữ liệu nháp của câu hiện tại và đánh
                dấu phiên chưa hoàn tất. Bạn có muốn thoát ra trang chính?
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              className="px-4 py-2 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition font-headline-sm text-headline-sm"
              id="close-cancel-modal-btn"
              onClick={() => setShowCancelModal(false)}
              type="button"
            >
              Quay lại
            </button>
            <button
              className="px-4 py-2 rounded-lg bg-surface-variant text-on-surface hover:bg-error-container hover:text-error transition font-headline-sm text-headline-sm"
              id="confirm-cancel-session-btn"
              onClick={() => {
                setShowCancelModal(false);
                // TODO: thay bằng dữ liệu thật
                navigate('/setup');
              }}
              type="button"
            >
              Xác nhận hủy
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default InterviewPage;
