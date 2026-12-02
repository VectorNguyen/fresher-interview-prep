import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
// TODO: thay bằng dữ liệu thật
import { PLACEHOLDER_SETUP } from '../data/placeholder';

export function SetupPage() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<
    'frontend' | 'backend' | 'fullstack'
  >('backend');
  const [selectedLevel, setSelectedLevel] = useState<'intern' | 'fresher'>(
    'intern'
  );
  const [selectedQuestionCount, setSelectedQuestionCount] = useState<3 | 5 | 7>(
    5
  );
  const [isQuotaExhausted, setIsQuotaExhausted] = useState(false);
  const [showUnfinishedBanner, setShowUnfinishedBanner] = useState(true);

  // TODO: thay bằng dữ liệu thật
  const quotaRemaining = isQuotaExhausted
    ? 0
    : PLACEHOLDER_SETUP.quotaRemaining;
  const quotaPercent = isQuotaExhausted
    ? '0%'
    : `${((PLACEHOLDER_SETUP.quotaRemaining / PLACEHOLDER_SETUP.quotaMax) * 100).toFixed(1)}%`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isQuotaExhausted) return;
    // TODO: thay bằng dữ liệu thật — gọi POST /api/sessions
    navigate(`/sessions/${PLACEHOLDER_SETUP.defaultSessionId}`);
  };

  return (
    <AppLayout>
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Top Meta Strip: Title, Quota & Interactive States preview */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-badge text-label-badge">
              <span className="inline-block w-2 h-2 rounded-full bg-secondary"></span>
              <span>Hệ thống tạo đề phỏng vấn tự động</span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Thiết lập phòng phỏng vấn kỹ thuật
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Lựa chọn vị trí chuyên môn, trình độ ứng tuyển và độ sâu của bộ
              câu hỏi trước khi bắt đầu.
            </p>
          </div>

          {/* Daily Quota Indicator Component */}
          <div className="flex items-center gap-4 bg-surface-container-lowest p-4 rounded-xl shadow-sm shrink-0 border border-transparent">
            <div className="flex flex-col gap-1.5 min-w-[210px]">
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    event_available
                  </span>
                  Lượt hôm nay
                </span>
                {/* TODO: thay bằng dữ liệu thật */}
                <span
                  className={`font-label-badge text-label-badge px-2.5 py-0.5 rounded-full font-semibold ${
                    isQuotaExhausted
                      ? 'bg-error-container text-error'
                      : 'bg-surface-container-high text-primary'
                  }`}
                  id="quota-badge"
                >
                  Còn {quotaRemaining}/{PLACEHOLDER_SETUP.quotaMax} buổi
                </span>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
                <div
                  className={`${
                    isQuotaExhausted ? 'bg-error' : 'bg-primary-container'
                  } h-full rounded-full transition-all duration-300`}
                  id="quota-progress-bar"
                  style={{ width: quotaPercent }}
                ></div>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-body-sm text-body-sm">
                  Đã dùng:{' '}
                  {isQuotaExhausted
                    ? PLACEHOLDER_SETUP.quotaMax
                    : PLACEHOLDER_SETUP.quotaUsed}{' '}
                  buổi
                </span>
                <span className="font-body-sm text-body-sm">
                  Tối đa: {PLACEHOLDER_SETUP.quotaMax} buổi
                </span>
              </div>
            </div>
            <div className="h-10 w-px bg-surface-container"></div>
            {/* Interactive preview switcher button for demo states */}
            <button
              className="group flex flex-col items-center justify-center p-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer text-center"
              id="toggle-quota-btn"
              onClick={() => setIsQuotaExhausted((prev) => !prev)}
              title="Xem thử giao diện khi hết lượt"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px] text-tertiary">
                swap_horiz
              </span>
              <span className="font-body-sm text-body-sm font-medium mt-0.5">
                Mô phỏng hết lượt
              </span>
            </button>
          </div>
        </div>

        {/* 2. Unfinished Session Banner (Indigo toned notification) */}
        {showUnfinishedBanner && (
          <div
            className="w-full bg-surface-container-low rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm relative overflow-hidden"
            id="unfinished-session-banner"
          >
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary-container"></div>
            <div className="flex items-start sm:items-center gap-3.5 pl-2">
              <div className="w-10 h-10 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary-container shrink-0 shadow-sm">
                <span className="material-symbols-outlined text-[24px]">
                  hourglass_top
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-headline-sm text-headline-sm text-on-surface">
                    Buổi phỏng vấn chưa hoàn thành
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full font-label-badge text-label-badge bg-surface-container-high text-primary font-medium">
                    Đang lưu dở
                  </span>
                </div>
                {/* TODO: thay bằng dữ liệu thật */}
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Bạn có 1 buổi phỏng vấn{' '}
                  <strong className="text-on-surface font-semibold">
                    {PLACEHOLDER_SETUP.unfinishedSession.roleLabel}
                  </strong>{' '}
                  đang làm dở (đã hoàn thành{' '}
                  {PLACEHOLDER_SETUP.unfinishedSession.completedCount}/
                  {PLACEHOLDER_SETUP.unfinishedSession.totalCount} câu).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 sm:self-center shrink-0 pl-2 sm:pl-0">
              <button
                className="px-3.5 py-2 rounded-lg font-body-md text-body-md text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors"
                onClick={() => setShowUnfinishedBanner(false)}
                type="button"
              >
                Hủy buổi cũ
              </button>
              {/* TODO: thay bằng dữ liệu thật */}
              <Link
                className="inline-flex items-center gap-2 bg-primary-container hover:bg-primary text-on-primary font-body-md text-body-md font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm"
                to={`/sessions/${PLACEHOLDER_SETUP.unfinishedSession.id}`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  play_arrow
                </span>
                Làm tiếp
              </Link>
            </div>
          </div>
        )}

        {/* Quota Exhausted Warning State Box (Toggleable / Visual Mockup) */}
        <div
          className={`${
            isQuotaExhausted ? 'flex' : 'hidden'
          } w-full bg-surface-container-highest rounded-xl p-4 flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm`}
          id="quota-exhausted-state-box"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-surface-container-lowest flex items-center justify-center text-tertiary shrink-0">
              <span className="material-symbols-outlined text-[22px]">
                lock_clock
              </span>
            </div>
            <div className="space-y-0.5">
              <p className="font-headline-sm text-headline-sm text-on-surface">
                Bạn đã sử dụng hết hạn mức trong ngày
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Còn <strong>0/3 buổi hôm nay</strong>. Lượt luyện tập sẽ được
                làm mới tự động vào <strong>00:00</strong>.
              </p>
            </div>
          </div>
          <span className="font-label-badge text-label-badge px-3 py-1 rounded-full bg-surface-container-lowest text-tertiary font-semibold shrink-0">
            Khóa tạo đề mới
          </span>
        </div>

        {/* Form Section Grid */}
        <form className="space-y-10" id="setup-form" onSubmit={handleSubmit}>
          {/* Section 1: Role Selection (3 Cards, NO topic selection) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-surface-container-high text-primary flex items-center justify-center font-label-code text-label-code">
                    1
                  </span>
                  Chọn vị trí phỏng vấn
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  Các đề bài và câu hỏi tình huống sẽ được điều chỉnh sát với
                  yêu cầu thực tế của từng định hướng.
                </p>
              </div>
              <span className="font-body-sm text-body-sm text-on-surface-variant hidden sm:inline">
                Bắt buộc chọn 1 vị trí
              </span>
            </div>
            <div
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
              id="role-cards-container"
            >
              {/* TODO: thay bằng dữ liệu thật */}
              {PLACEHOLDER_SETUP.roles.map((role) => {
                const isActive = selectedRole === role.id;
                return (
                  <div
                    className={`role-card group relative p-6 rounded-xl transition-all cursor-pointer flex flex-col justify-between ${
                      isActive
                        ? 'active bg-surface-container-low shadow-md'
                        : 'bg-surface-container-lowest shadow-sm hover:shadow-md'
                    }`}
                    data-role={role.id}
                    key={role.id}
                    onClick={() => setSelectedRole(role.id)}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                            isActive
                              ? 'bg-primary-container text-on-primary shadow-sm'
                              : 'bg-surface-container-low text-primary group-hover:bg-primary-container group-hover:text-on-primary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[28px]">
                            {role.icon}
                          </span>
                        </div>
                        <span
                          className={`role-badge font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary font-semibold ${
                            isActive ? '' : 'hidden'
                          }`}
                        >
                          Đang chọn
                        </span>
                      </div>
                      <div>
                        <h3 className="font-headline-md text-headline-md text-on-surface">
                          {role.title}
                        </h3>
                        <p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                          {role.description}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`mt-6 pt-4 flex items-center gap-1.5 font-body-sm text-body-sm ${
                        isActive
                          ? 'text-on-surface font-medium'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[16px] text-secondary"
                        style={
                          isActive
                            ? { fontVariationSettings: "'FILL' 1" }
                            : undefined
                        }
                      >
                        check_circle
                      </span>
                      {role.footnote}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 2: Level Toggle (Segmented control) & Section 3: Question Quantity Selector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Level Toggle (5 cols on desktop) */}
            <section className="lg:col-span-5 space-y-4">
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-surface-container-high text-primary flex items-center justify-center font-label-code text-label-code">
                    2
                  </span>
                  Lựa chọn mức độ
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  Định hình độ sâu yêu cầu và phong cách phản hồi của AI phỏng
                  vấn viên.
                </p>
              </div>
              {/* Segmented Control Box */}
              <div className="bg-surface-container-lowest p-2 rounded-xl shadow-sm flex flex-col gap-2">
                <div
                  className="grid grid-cols-2 p-1 bg-surface-container-low rounded-lg gap-1"
                  id="level-segmented-container"
                >
                  {/* TODO: thay bằng dữ liệu thật */}
                  {PLACEHOLDER_SETUP.levels.map((level) => {
                    const isActive = selectedLevel === level.id;
                    return (
                      <button
                        className={`level-tab-btn py-2.5 px-4 rounded-lg font-headline-sm text-headline-sm text-center transition-all ${
                          isActive
                            ? 'active bg-surface-container-lowest text-primary shadow-sm font-semibold'
                            : 'text-on-surface-variant hover:text-on-surface font-medium'
                        }`}
                        data-level={level.id}
                        key={level.id}
                        onClick={() => setSelectedLevel(level.id)}
                        type="button"
                      >
                        {level.label}
                      </button>
                    );
                  })}
                </div>
                {/* Dynamic explanation panel for level */}
                {/* TODO: thay bằng dữ liệu thật */}
                {PLACEHOLDER_SETUP.levels.map((level) => (
                  <div
                    className={`level-description p-4 rounded-lg bg-surface-container transition-all ${
                      selectedLevel === level.id ? '' : 'hidden'
                    }`}
                    id={`level-desc-${level.id}`}
                    key={level.id}
                  >
                    <div className="flex items-center gap-2 text-primary font-headline-sm text-headline-sm">
                      <span className="material-symbols-outlined text-[18px]">
                        {level.icon}
                      </span>
                      <span>{level.heading}</span>
                    </div>
                    <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                      {level.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {level.tags.map((tag) => (
                        <span
                          className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface"
                          key={tag}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Right: Number of Questions Selector (7 cols on desktop) */}
            <section className="lg:col-span-7 space-y-4">
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-surface-container-high text-primary flex items-center justify-center font-label-code text-label-code">
                    3
                  </span>
                  Số lượng câu hỏi
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  Lựa chọn thời lượng phù hợp với quỹ thời gian biểu của bạn hôm
                  nay.
                </p>
              </div>
              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
                id="questions-container"
              >
                {/* TODO: thay bằng dữ liệu thật */}
                {PLACEHOLDER_SETUP.questionCounts.map((option) => {
                  const isActive = selectedQuestionCount === option.count;
                  return (
                    <button
                      className={`question-pill relative p-4 rounded-xl text-left transition-all flex flex-col justify-between ${
                        isActive
                          ? 'active bg-surface-container-low shadow-md'
                          : 'group bg-surface-container-lowest hover:bg-surface-container-low shadow-sm'
                      }`}
                      data-questions={option.count}
                      key={option.count}
                      onClick={() => setSelectedQuestionCount(option.count)}
                      type="button"
                    >
                      {option.recommended && (
                        <div className="absolute -top-2.5 right-3">
                          <span className="font-label-badge text-label-badge px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary font-semibold shadow-sm">
                            Khuyên dùng
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center font-label-code text-label-code ${
                            isActive
                              ? 'bg-primary-container text-on-primary font-bold'
                              : 'bg-surface-container text-on-surface font-semibold'
                          }`}
                        >
                          {option.count}
                        </span>
                        <span
                          className={`font-body-sm text-body-sm ${
                            isActive
                              ? 'text-primary font-medium'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {option.duration}
                        </span>
                      </div>
                      <div className="mt-4">
                        <p className="font-headline-sm text-headline-sm text-on-surface">
                          {option.title}
                        </p>
                        <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                          {option.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
              {/* Feature Recap Strip */}
              <div className="p-3.5 rounded-xl bg-surface-container-lowest shadow-sm flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px] text-secondary">
                  verified
                </span>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Mỗi câu hỏi sẽ bao gồm tiêu chí chấm điểm chi tiết (Rubrics)
                  và bộ gợi ý phản hồi từng bước sau khi nộp bài.
                </p>
              </div>
            </section>
          </div>

          {/* Action Section: Big Primary Launch Button & Mandatory Disclaimer */}
          <section className="pt-4 flex flex-col items-center justify-center space-y-3 pb-8">
            <button
              className={`w-full sm:w-auto min-w-[280px] px-8 py-3.5 rounded-xl font-headline-sm text-headline-sm font-semibold tracking-normal transition-all flex items-center justify-center gap-2 ${
                isQuotaExhausted
                  ? 'bg-surface-container text-outline cursor-not-allowed shadow-none'
                  : 'bg-primary-container hover:bg-primary text-on-primary shadow-md hover:shadow-lg active:scale-[0.99] cursor-pointer'
              }`}
              disabled={isQuotaExhausted}
              id="start-interview-btn"
              type="submit"
            >
              <span>
                {isQuotaExhausted
                  ? 'Hết lượt hôm nay (Làm mới 00:00)'
                  : 'Bắt đầu phỏng vấn'}
              </span>
              <span className="material-symbols-outlined text-[20px]">
                arrow_forward
              </span>
            </button>
            {/* Mandatory small note */}
            <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 text-center">
              <span className="material-symbols-outlined text-[16px] text-outline">
                info
              </span>
              <span>Kết quả chỉ mang tính tham khảo</span>
            </p>
          </section>
        </form>
      </div>
    </AppLayout>
  );
}

export default SetupPage;
