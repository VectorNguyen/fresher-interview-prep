import { useCallback, useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CUSTOM_SKILL_MAX_LENGTH, MAX_SELECTED_SKILLS } from '../../shared/skills';
import { ANSWER_SECONDS_OPTIONS, DEFAULT_ANSWER_SECONDS } from '../../shared/timer';
import type {
  AnswerSeconds,
  InterviewLanguage,
  Level,
  Role,
  SelectedSkillInput,
  SessionMode,
  TargetQuestionCount,
} from '../../shared/types';
import { AppLayout } from '../components/AppLayout';
import { V2Alert, V2Badge, V2EmptyState, V2IconCheck, V2IconSpark } from '../components/v2/primitives';
import {
  AI_DISCLAIMER_TEXT,
  DEFAULT_QUESTION_COUNT,
  LANGUAGE_OPTIONS,
  LEVEL_OPTIONS,
  MODE_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  ROLE_OPTIONS,
} from '../constants/setup';
import { apiFetch } from '../lib/api';
import { getSceneClipConfig, loadSceneManifest, type SceneManifest } from '../lib/scene/sceneAssets';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
import { listCuratedSkills, listMySessions, type CuratedSkillRow } from '../lib/sessionData';
import {
  addCustomSkill,
  buildSuggestedSkills,
  canStartSession,
  removeSkill,
  resolveCreateSessionError,
  toggleCuratedSkill,
} from '../lib/setupLogic';
import { computeSetupState, type CreateSessionResponse, type SetupState } from '../lib/viewModels';

export function SetupPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>('fullstack');
  const [level, setLevel] = useState<Level>('fresher');
  const [count, setCount] = useState<TargetQuestionCount>(DEFAULT_QUESTION_COUNT);
  const [mode, setMode] = useState<SessionMode>('practice');
  const [language, setLanguage] = useState<InterviewLanguage>('vi');
  const [answerSeconds, setAnswerSeconds] = useState<AnswerSeconds>(DEFAULT_ANSWER_SECONDS);

  const [curatedSkills, setCuratedSkills] = useState<CuratedSkillRow[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<SelectedSkillInput[]>(() => buildSuggestedSkills('fullstack'));
  const [customInput, setCustomInput] = useState('');
  const [skillNotice, setSkillNotice] = useState<string | null>(null);

  const [state, setState] = useState<SetupState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sceneManifest, setSceneManifest] = useState<SceneManifest | null>(null);

  useEffect(() => {
    let active = true;
    void loadSceneManifest().then((m) => {
      if (active) setSceneManifest(m);
    });
    return () => {
      active = false;
    };
  }, []);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [rows, skills] = await Promise.all([listMySessions(), listCuratedSkills()]);
      setState(computeSetupState(rows));
      setCuratedSkills(skills);
      setLoadError(null);
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : 'Không tải được dữ liệu thiết lập.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([listMySessions(), listCuratedSkills()])
      .then(([rows, skills]) => {
        if (!active) return;
        setState(computeSetupState(rows));
        setCuratedSkills(skills);
        setLoadError(null);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setLoadError(e instanceof Error ? e.message : 'Không tải được dữ liệu thiết lập.');
      });
    return () => {
      active = false;
    };
  }, []);

  const maxSkills = Math.min(MAX_SELECTED_SKILLS, count);
  const overLimit = selectedSkills.length > maxSkills;
  const activeSession = state?.activeSession ?? null;
  const loading = state === null && loadError === null;
  const canStart = canStartSession(state, submitting, selectedSkills, count);

  const selectedCuratedSlugs = useMemo(
    () => new Set(selectedSkills.filter((s) => s.type === 'curated').map((s) => s.slug)),
    [selectedSkills]
  );
  const customSkills = useMemo(
    () => selectedSkills.filter((s): s is { type: 'custom'; label: string } => s.type === 'custom'),
    [selectedSkills]
  );

  const handleRoleChange = (nextRole: Role) => {
    setRole(nextRole);
    const suggested = buildSuggestedSkills(nextRole, curatedSkills).slice(0, maxSkills);
    setSelectedSkills(suggested);
    setSkillNotice(null);
  };

  const handleResetSuggested = () => {
    setSelectedSkills(buildSuggestedSkills(role, curatedSkills).slice(0, maxSkills));
    setSkillNotice(null);
  };

  const handleToggleCurated = (skill: CuratedSkillRow) => {
    const res = toggleCuratedSkill(selectedSkills, { slug: skill.slug, label: skill.name }, maxSkills);
    setSelectedSkills(res.next);
    setSkillNotice(res.error);
  };

  const handleAddCustom = () => {
    const res = addCustomSkill(selectedSkills, customInput, maxSkills);
    setSelectedSkills(res.next);
    setSkillNotice(res.error);
    if (!res.error) setCustomInput('');
  };

  const handleCustomKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustom();
    }
  };

  const handleRemoveSkill = (target: SelectedSkillInput) => {
    setSelectedSkills((prev) => removeSkill(prev, target));
    setSkillNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canStart) return;
    setSubmitError(null);
    setSubmitting(true);
    // Yêu cầu toàn màn hình ngay trong user gesture; bị trình duyệt chặn vẫn tiếp tục ở cửa sổ (AC-V3-01).
    try {
      const rootEl = document.documentElement;
      if (!document.fullscreenElement && typeof rootEl.requestFullscreen === 'function') {
        void rootEl.requestFullscreen().catch(() => undefined);
      }
    } catch {
      // ignore fullscreen denial
    }
    try {
      const res = await apiFetch<CreateSessionResponse>('/api/sessions', {
        body: {
          role,
          level,
          targetQuestionCount: count,
          mode,
          language,
          skills: selectedSkills,
          answerSeconds,
          flowVersion: 'v3',
        },
      });
      navigate(`/sessions/${res.sessionId}`);
    } catch (e) {
      const action = resolveCreateSessionError(e);
      if (action.kind === 'redirect') {
        navigate(`/sessions/${action.sessionId}`);
        return;
      }
      setSubmitError(action.message);
      setSubmitting(false);
    }
  };

  const introPreloadClip = sceneManifest ? getSceneClipConfig(language, 'intro', sceneManifest) : null;

  return (
    <AppLayout>
      {introPreloadClip?.hasRealVideo ? (
        <video
          aria-hidden="true"
          className="hidden"
          muted
          playsInline
          preload="auto"
          src={introPreloadClip.videoUrl}
        />
      ) : null}
      {loading ? (
        <section
          aria-label="Thiết lập buổi phỏng vấn (đang tải)"
          aria-busy="true"
          className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6"
        >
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
      ) : (
        <section aria-label="Thiết lập buổi phỏng vấn V2" className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <h1 className="text-headline-lg-mobile sm:text-headline-lg text-ink">Thiết lập buổi phỏng vấn</h1>
              <p className="text-sm text-ink-secondary mt-1">
                Chọn vị trí gợi ý, tùy biến 1–{maxSkills} kỹ năng mục tiêu, chế độ luyện tập và ngôn ngữ.
              </p>
            </div>
            <V2Badge tone="neutral">Không giới hạn số buổi/ngày</V2Badge>
          </div>

          {loadError ? (
            <V2Alert
              tone="danger"
              title="Không tải được dữ liệu thiết lập"
              message={loadError}
              action={
                <button
                  type="button"
                  className="dm-btn-outline"
                  onClick={() => {
                    setLoadError(null);
                    void loadData();
                  }}
                >
                  Thử lại
                </button>
              }
            />
          ) : null}

          {activeSession ? (
            <V2Alert
              tone="warning"
              title="Bạn đang có 1 buổi phỏng vấn chưa hoàn thành"
              message={`${activeSession.mode === 'practice' ? 'Chế độ Ôn tập' : 'Chế độ Thi thật'} · ${
                ROLE_LABELS[activeSession.role]
              } (${LEVEL_LABELS[activeSession.level]}) · Đã trả lời ${activeSession.answered_count}/${
                activeSession.target_question_count
              } câu. Hoàn tất hoặc hủy buổi này trước khi tạo buổi mới.`}
              action={
                <Link className="dm-btn-primary" to={`/sessions/${activeSession.id}`}>
                  Làm tiếp buổi đang dở
                </Link>
              }
            />
          ) : null}

          {overLimit ? (
            <V2Alert
              tone="danger"
              title={`Vượt quá số kỹ năng cho buổi ${count} câu`}
              message={`Buổi ${count} câu chỉ chọn tối đa ${maxSkills} kỹ năng — hãy bỏ bớt ${
                selectedSkills.length - maxSkills
              } kỹ năng để mỗi kỹ năng nhận ít nhất 1 câu hỏi.`}
            />
          ) : null}

          <form className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" onSubmit={handleSubmit}>
            {/* Main configuration column */}
            <div className="lg:col-span-8 space-y-5">
              {/* 1. Role (5 roles, non-locking pre-suggestions) */}
              <div className="dm-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-headline-sm text-ink">1. Vị trí ứng tuyển</h2>
                  <span className="text-xs text-ink-subtle">Chỉ gợi ý sẵn kỹ năng, không khóa lựa chọn</span>
                </div>
                <div
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2"
                  role="radiogroup"
                  aria-label="Chọn vị trí ứng tuyển"
                >
                  {ROLE_OPTIONS.map((opt) => {
                    const active = role === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleRoleChange(opt.value)}
                        className={`min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-ink text-white border-ink'
                            : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Skills (12 curated from Supabase + custom AI input) */}
              <div className="dm-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-headline-sm text-ink">2. Kỹ năng phỏng vấn</h2>
                    <p className="text-xs text-ink-secondary mt-0.5">
                      Chọn từ 1 đến {maxSkills} kỹ năng. Đang chọn:{' '}
                      <span className={`font-mono font-semibold ${overLimit ? 'text-danger' : 'text-ink'}`}>
                        {selectedSkills.length}/{maxSkills}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetSuggested}
                    className="text-xs font-medium text-ink-secondary hover:text-ink underline"
                  >
                    Đặt lại theo {ROLE_LABELS[role]}
                  </button>
                </div>

                {selectedSkills.length === 0 ? (
                  <V2EmptyState
                    title="Chưa chọn kỹ năng nào"
                    description="Chọn ít nhất 1 kỹ năng từ 12 chủ đề chuẩn bên dưới hoặc tự gõ kỹ năng ngoài danh sách (ví dụ: Flutter, Kotlin, GraphQL)."
                    action={
                      <button type="button" className="dm-btn-accent" onClick={handleResetSuggested}>
                        Áp dụng gợi ý cho {ROLE_LABELS[role]}
                      </button>
                    }
                  />
                ) : null}

                <div className="flex flex-wrap gap-2" role="group" aria-label="Danh sách 12 kỹ năng chuẩn">
                  {curatedSkills.map((skill) => {
                    const selected = selectedCuratedSlugs.has(skill.slug);
                    return (
                      <button
                        key={skill.slug}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleToggleCurated(skill)}
                        className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors ${
                          selected
                            ? 'bg-accent-subtle text-accent border-accent font-medium'
                            : 'bg-card text-ink-secondary border-hairline-strong hover:border-ink-subtle hover:text-ink'
                        }`}
                      >
                        {selected ? <V2IconCheck className="h-3.5 w-3.5" /> : null}
                        <span>{skill.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom skill input */}
                <div className="pt-3 border-t border-hairline space-y-2">
                  <label
                    htmlFor="v2-custom-skill"
                    className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary"
                  >
                    <V2IconSpark className="h-3.5 w-3.5 text-ai shrink-0" />
                    <span>
                      Thêm kỹ năng ngoài danh sách (tối đa {CUSTOM_SKILL_MAX_LENGTH} ký tự, gắn nhãn &ldquo;Câu do AI
                      tạo&rdquo;)
                    </span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="v2-custom-skill"
                      type="text"
                      maxLength={CUSTOM_SKILL_MAX_LENGTH}
                      value={customInput}
                      onChange={(e) => {
                        setCustomInput(e.target.value);
                        if (skillNotice) setSkillNotice(null);
                      }}
                      onKeyDown={handleCustomKeyDown}
                      placeholder="Ví dụ: Flutter, Kotlin, GraphQL, Redis..."
                      className="dm-input flex-1"
                    />
                    <button type="button" onClick={handleAddCustom} className="dm-btn-outline shrink-0">
                      Thêm kỹ năng
                    </button>
                  </div>

                  {skillNotice ? (
                    <p role="alert" className="text-xs text-danger font-medium">
                      {skillNotice}
                    </p>
                  ) : null}

                  {customSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {customSkills.map((cs) => (
                        <span
                          key={cs.label}
                          className="inline-flex items-center gap-1.5 rounded-md border border-ai-border bg-ai-subtle px-2.5 py-1 text-xs font-medium text-ai"
                        >
                          <V2IconSpark className="h-3 w-3" />
                          <span>{cs.label} (Câu do AI tạo)</span>
                          <button
                            type="button"
                            aria-label={`Bỏ kỹ năng ${cs.label}`}
                            onClick={() => handleRemoveSkill(cs)}
                            className="ml-0.5 rounded hover:bg-ai/10 px-1 text-ai font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* 3. Mode (Practice vs Exam) */}
              <div className="dm-card p-5 space-y-3">
                <h2 className="text-headline-sm text-ink">3. Chế độ luyện tập</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Chế độ luyện tập">
                  {MODE_OPTIONS.map((opt) => {
                    const active = mode === opt.value;
                    const isPractice = opt.value === 'practice';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setMode(opt.value)}
                        className={`text-left rounded-lg border p-4 transition-colors space-y-1.5 ${
                          active
                            ? isPractice
                              ? 'bg-practice-subtle border-practice ring-1 ring-practice'
                              : 'bg-exam-subtle border-exam ring-1 ring-exam'
                            : 'bg-card border-hairline-strong hover:bg-surface-subtle'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">{opt.label}</span>
                          <V2Badge tone={isPractice ? 'practice' : 'exam'}>{opt.badge}</V2Badge>
                        </div>
                        <p className="text-xs text-ink-secondary leading-relaxed">{opt.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Level, Question Count, Language, Avatar 3D */}
              <div className="dm-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-ink">Mức độ</span>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Mức độ">
                    {LEVEL_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={level === opt.value}
                        onClick={() => setLevel(opt.value)}
                        className={`min-h-[44px] rounded-md border text-sm font-medium transition-colors ${
                          level === opt.value
                            ? 'bg-ink text-white border-ink'
                            : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-ink">Số câu chính</span>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Số câu chính">
                    {QUESTION_COUNT_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={count === n}
                        onClick={() => {
                          setCount(n);
                          setSkillNotice(null);
                        }}
                        className={`min-h-[44px] rounded-md border font-mono text-sm font-semibold transition-colors ${
                          count === n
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
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ngôn ngữ phỏng vấn">
                    {LANGUAGE_OPTIONS.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={language === item.value}
                        onClick={() => setLanguage(item.value)}
                        className={`min-h-[44px] rounded-md border text-sm font-medium transition-colors ${
                          language === item.value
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
                  <span className="block text-sm font-semibold text-ink">Thời gian trả lời / câu</span>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Thời gian trả lời">
                    {ANSWER_SECONDS_OPTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        role="radio"
                        aria-checked={answerSeconds === sec}
                        onClick={() => setAnswerSeconds(sec)}
                        className={`min-h-[44px] rounded-md border font-mono text-sm font-semibold transition-colors ${
                          answerSeconds === sec
                            ? 'bg-ink text-white border-ink'
                            : 'bg-card text-ink border-hairline-strong hover:bg-surface-subtle'
                        }`}
                      >
                        {sec} giây
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky summary sidebar */}
            <aside className="lg:col-span-4 dm-card p-5 space-y-4 lg:sticky lg:top-20">
              <h2 className="text-headline-sm text-ink">Tóm tắt buổi phỏng vấn</h2>

              <dl className="space-y-2.5 text-sm border-y border-hairline py-3.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-secondary">Vị trí / Mức</dt>
                  <dd className="font-medium text-ink">
                    {ROLE_LABELS[role]} · {LEVEL_LABELS[level]}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-secondary">Chế độ</dt>
                  <dd className="font-medium text-ink">{mode === 'practice' ? 'Ôn tập' : 'Thi thật'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-secondary">Số câu &amp; Ngôn ngữ</dt>
                  <dd className="font-mono font-medium text-ink">
                    {count} câu · {language.toUpperCase()}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-secondary shrink-0">Kỹ năng ({selectedSkills.length})</dt>
                  <dd className="text-right font-medium text-ink truncate max-w-[180px]">
                    {selectedSkills.length > 0 ? selectedSkills.map((s) => s.label).join(', ') : 'Chưa chọn'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-secondary">Thời gian / câu</dt>
                  <dd className="font-mono font-medium text-ink">{answerSeconds} giây</dd>
                </div>
              </dl>

              <p className="text-xs text-ink-secondary leading-relaxed bg-accent-subtle/60 border border-accent/20 rounded-md p-3">
                Phòng phỏng vấn sẽ mở toàn màn hình và ghi âm bằng micro (nếu không cấp quyền micro, hệ thống tự chuyển sang ô gõ chữ).
              </p>

              <p className="text-xs text-ink-secondary leading-relaxed bg-surface-subtle border border-hairline rounded-md p-3">
                {AI_DISCLAIMER_TEXT}
              </p>

              {submitError ? <V2Alert tone="danger" title="Không thể tạo buổi" message={submitError} /> : null}

              <button type="submit" disabled={!canStart} className="dm-btn-accent w-full">
                {submitting
                  ? customSkills.length > 0
                    ? 'Đang tạo câu hỏi AI & khởi tạo buổi...'
                    : 'Đang tạo buổi...'
                  : 'Bắt đầu phỏng vấn'}
              </button>
            </aside>
          </form>
        </section>
      )}
    </AppLayout>
  );
}

export default SetupPage;
