import { AI_DISCLAIMER_TEXT } from '../../constants/setup';
import { V2Alert, V2Badge, V2EmptyState, V2IconCheck, V2IconSpark } from './primitives';
import {
  V2_CURATED_SKILLS,
  V2_ROLE_SUGGESTIONS,
  V2_ROLES,
  type UiScreenState,
  type V2Lang,
  type V2Level,
  type V2Mode,
  type V2QuestionCount,
  type V2Role,
} from './types';

export interface SetupFrameProps {
  uiState?: UiScreenState;
  role?: V2Role;
  selectedSkills?: string[];
  customSkills?: string[];
  level?: V2Level;
  questionCount?: V2QuestionCount;
  mode?: V2Mode;
  language?: V2Lang;
  avatarEnabled?: boolean;
  hasInProgressSession?: boolean;
}

export function SetupFrame({
  uiState = 'default',
  role = 'Fullstack',
  selectedSkills = V2_ROLE_SUGGESTIONS.Fullstack,
  customSkills = ['Flutter'],
  level = 'Fresher',
  questionCount = 5,
  mode = 'practice',
  language = 'vi',
  avatarEnabled = true,
  hasInProgressSession = false,
}: SetupFrameProps) {
  const maxSkills = Math.min(4, questionCount);
  const allChosen =
    uiState === 'empty'
      ? []
      : uiState === 'error'
        ? ['JavaScript/TypeScript', 'React', 'Node.js/REST API', 'SQL & CSDL']
        : selectedSkills.slice(0, maxSkills);
  const effectiveCount: V2QuestionCount = uiState === 'error' ? 3 : questionCount;
  const effectiveMax = Math.min(4, effectiveCount);
  const overLimit = allChosen.length > effectiveMax;
  const isFocus = uiState === 'focus';

  if (uiState === 'loading') {
    return (
      <section aria-label="Thiết lập buổi phỏng vấn (đang tải)" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="space-y-2">
          <div className="dm-skeleton h-7 w-64" />
          <div className="dm-skeleton h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 dm-card p-6 space-y-5">
            <div className="dm-skeleton h-5 w-44" />
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="dm-skeleton h-11" />
              ))}
            </div>
            <div className="dm-skeleton h-5 w-52" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="dm-skeleton h-10" />
              ))}
            </div>
          </div>
          <div className="lg:col-span-4 dm-card p-6 space-y-4">
            <div className="dm-skeleton h-5 w-36" />
            <div className="dm-skeleton h-20 w-full" />
            <div className="dm-skeleton h-11 w-full" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Thiết lập buổi phỏng vấn V2" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-ink">
            Thiết lập buổi phỏng vấn
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Chọn vị trí gợi ý, tùy biến 1–{effectiveMax} kỹ năng mục tiêu, chế độ luyện tập và ngôn ngữ.
          </p>
        </div>
        <V2Badge tone="neutral">Không giới hạn số buổi/ngày</V2Badge>
      </div>

      {hasInProgressSession ? (
        <V2Alert
          tone="warning"
          title="Bạn đang có 1 buổi phỏng vấn chưa hoàn thành"
          message="Chế độ Thi thật · Fullstack (Fresher) · Đang ở câu 2/5. Hoàn tất hoặc hủy buổi này trước khi tạo buổi mới."
          action={
            <button type="button" className="dm-btn-primary">
              Làm tiếp buổi đang dở
            </button>
          }
        />
      ) : null}

      {uiState === 'error' ? (
        <V2Alert
          tone="danger"
          title="Vượt quá số kỹ năng cho buổi 3 câu"
          message="Buổi 3 câu chỉ chọn tối đa 3 kỹ năng — hãy bỏ bớt 1 kỹ năng để mỗi kỹ năng nhận ít nhất 1 câu hỏi."
        />
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main configuration column */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Role (non-locking pre-suggestions) */}
          <div className="dm-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-sm text-ink">1. Vị trí ứng tuyển</h2>
              <span className="text-xs text-ink-subtle">Chỉ gợi ý sẵn kỹ năng, không khóa lựa chọn</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="radiogroup" aria-label="Chọn vị trí ứng tuyển">
              {V2_ROLES.map((r) => {
                const active = r === role;
                return (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-ink text-white border-ink'
                        : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                    } ${isFocus && active ? 'ring-2 ring-ring ring-offset-2' : ''}`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Skills (12 curated + custom input) */}
          <div className="dm-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-headline-sm text-ink">2. Kỹ năng phỏng vấn</h2>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Chọn từ 1 đến {effectiveMax} kỹ năng. Đang chọn:{' '}
                  <span className={`font-mono font-semibold ${overLimit ? 'text-danger' : 'text-ink'}`}>
                    {allChosen.length}/{effectiveMax}
                  </span>
                </p>
              </div>
              {allChosen.length > 0 ? (
                <button type="button" className="text-xs font-medium text-ink-secondary hover:text-ink underline">
                  Đặt lại theo {role}
                </button>
              ) : null}
            </div>

            {uiState === 'empty' ? (
              <V2EmptyState
                title="Chưa chọn kỹ năng nào"
                description="Chọn ít nhất 1 kỹ năng từ 12 chủ đề chuẩn hoặc tự gõ kỹ năng ngoài danh sách (ví dụ: Flutter, Kotlin, GraphQL)."
                action={
                  <button type="button" className="dm-btn-accent">
                    Áp dụng gợi ý cho {role}
                  </button>
                }
              />
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {V2_CURATED_SKILLS.map((skill) => {
                    const selected = allChosen.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={selected}
                        className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors ${
                          selected
                            ? 'bg-accent-subtle text-accent border-accent font-medium'
                            : 'bg-card text-ink-secondary border-hairline-strong hover:border-ink-subtle hover:text-ink'
                        }`}
                      >
                        {selected ? <V2IconCheck className="h-3.5 w-3.5" /> : null}
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom skill input */}
                <div className="pt-3 border-t border-hairline space-y-2">
                  <label htmlFor="v2-custom-skill" className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                    <V2IconSpark className="h-3.5 w-3.5 text-ai" />
                    <span>Thêm kỹ năng ngoài danh sách (câu hỏi sinh mới mỗi buổi, gắn nhãn &ldquo;Câu do AI tạo&rdquo;)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="v2-custom-skill"
                      type="text"
                      placeholder="Ví dụ: Flutter, Kotlin, GraphQL, Redis..."
                      className={`dm-input flex-1 ${isFocus ? 'border-accent ring-2 ring-ring/25' : ''}`}
                    />
                    <button type="button" className="dm-btn-outline shrink-0">
                      Thêm kỹ năng
                    </button>
                  </div>
                  {customSkills.length > 0 && uiState === 'default' ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {customSkills.map((cs) => (
                        <V2Badge key={cs} tone="ai">
                          <V2IconSpark className="h-3 w-3" />
                          <span>{cs} (AI)</span>
                        </V2Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              </>
            )}
          </div>

          {/* 3. Mode (Practice vs Exam) */}
          <div className="dm-card p-5 space-y-3">
            <h2 className="text-headline-sm text-ink">3. Chế độ luyện tập</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={mode === 'practice'}
                className={`text-left rounded-lg border p-4 transition-colors space-y-1.5 ${
                  mode === 'practice'
                    ? 'bg-practice-subtle border-practice ring-1 ring-practice'
                    : 'bg-card border-hairline-strong hover:bg-surface-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">Ôn tập (Practice)</span>
                  <V2Badge tone="practice">Học nhanh</V2Badge>
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Có nút Gợi ý trước khi nộp; xem ngay điểm /100, nhận xét trích dẫn và đáp án chuẩn sau mỗi câu. Không hỏi tiếp nối.
                </p>
              </button>

              <button
                type="button"
                aria-pressed={mode === 'exam'}
                className={`text-left rounded-lg border p-4 transition-colors space-y-1.5 ${
                  mode === 'exam'
                    ? 'bg-exam-subtle border-exam ring-1 ring-exam'
                    : 'bg-card border-hairline-strong hover:bg-surface-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">Thi thật (Exam)</span>
                  <V2Badge tone="exam">Tính tiến bộ</V2Badge>
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Ẩn điểm và đáp án trong buổi; tối đa 2 câu hỏi tiếp nối mỗi câu chính. Tổng hợp vào biểu đồ tiến bộ Lịch sử.
                </p>
              </button>
            </div>
          </div>

          {/* 4. Level, Question Count, Language, Avatar */}
          <div className="dm-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-ink">Mức độ</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Intern', 'Fresher'] as V2Level[]).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    aria-pressed={level === lv}
                    className={`min-h-[44px] rounded-md border text-sm font-medium ${
                      level === lv
                        ? 'bg-ink text-white border-ink'
                        : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-ink">Số câu chính</span>
              <div className="grid grid-cols-3 gap-2">
                {([3, 5, 7] as V2QuestionCount[]).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={effectiveCount === n}
                    className={`min-h-[44px] rounded-md border font-mono text-sm font-semibold ${
                      effectiveCount === n
                        ? 'bg-ink text-white border-ink'
                        : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                    }`}
                  >
                    {n} câu
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-ink">Ngôn ngữ phỏng vấn</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'vi', label: 'Tiếng Việt' },
                    { id: 'en', label: 'English' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={language === item.id}
                    className={`min-h-[44px] rounded-md border text-sm font-medium ${
                      language === item.id
                        ? 'bg-ink text-white border-ink'
                        : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-ink">Avatar 3D &amp; Giọng đọc</span>
              <button
                type="button"
                role="switch"
                aria-checked={avatarEnabled}
                className="w-full min-h-[44px] rounded-md border border-hairline-strong px-3.5 py-2 flex items-center justify-between text-sm hover:bg-surface-subtle"
              >
                <span className="font-medium text-ink">
                  {avatarEnabled ? 'Đang bật (Piper TTS + Lip-sync)' : 'Đang tắt (dùng 🔊/🎤 nhẹ)'}
                </span>
                <span
                  className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    avatarEnabled ? 'bg-accent justify-end' : 'bg-surface-strong justify-start'
                  }`}
                >
                  <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Sticky summary sidebar */}
        <aside className="lg:col-span-4 dm-card p-5 space-y-4 lg:sticky lg:top-20">
          <h2 className="text-headline-sm text-ink">Tóm tắt buổi phỏng vấn</h2>

          <dl className="space-y-2.5 text-sm border-y border-hairline py-3.5">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">Vị trí / Mức</dt>
              <dd className="font-medium text-ink">{role} · {level}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">Chế độ</dt>
              <dd className="font-medium text-ink">{mode === 'practice' ? 'Ôn tập' : 'Thi thật'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">Số câu &amp; Ngôn ngữ</dt>
              <dd className="font-mono font-medium text-ink">{effectiveCount} câu · {language.toUpperCase()}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">Kỹ năng ({allChosen.length})</dt>
              <dd className="text-right font-medium text-ink truncate max-w-[180px]">
                {allChosen.length > 0 ? allChosen.join(', ') : 'Chưa chọn'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-secondary">Avatar 3D</dt>
              <dd className="font-medium text-ink">{avatarEnabled ? 'Bật (lazy-load)' : 'Tắt'}</dd>
            </div>
          </dl>

          <p className="text-xs text-ink-secondary leading-relaxed bg-surface-subtle border border-hairline rounded-md p-3">
            {AI_DISCLAIMER_TEXT}
          </p>

          <button
            type="button"
            disabled={overLimit || allChosen.length === 0 || hasInProgressSession}
            className={`dm-btn-accent w-full ${isFocus ? 'ring-2 ring-ring ring-offset-2' : ''}`}
          >
            Bắt đầu phỏng vấn
          </button>
        </aside>
      </div>
    </section>
  );
}
