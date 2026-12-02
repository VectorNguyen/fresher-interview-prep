import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import {
  AI_DISCLAIMER_TEXT,
  DEFAULT_QUESTION_COUNT,
  LEVEL_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  ROLE_OPTIONS,
} from '../constants/setup';
import { apiFetch } from '../lib/api';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
import { listMySessions } from '../lib/sessionData';
import { canStartSession, resolveCreateSessionError } from '../lib/setupLogic';
import { computeSetupState, type CreateSessionResponse, type SetupState } from '../lib/viewModels';
import type { Level, Role, TargetQuestionCount } from '../../shared/types';
import { DAILY_SESSION_LIMIT } from '../../shared/quota';

export function SetupPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>('backend');
  const [level, setLevel] = useState<Level>('intern');
  const [count, setCount] = useState<TargetQuestionCount>(DEFAULT_QUESTION_COUNT);
  const [state, setState] = useState<SetupState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadState = useCallback(
    () =>
      listMySessions().then(
        (rows) => {
          setState(computeSetupState(rows));
          setLoadError(null);
        },
        (e: unknown) => setLoadError(e instanceof Error ? e.message : 'Không tải được dữ liệu.')
      ),
    []
  );

  useEffect(() => {
    let active = true;
    listMySessions()
      .then((rows) => active && setState(computeSetupState(rows)))
      .catch((e: unknown) => active && setLoadError(e instanceof Error ? e.message : 'Không tải được dữ liệu.'));
    return () => {
      active = false;
    };
  }, []);

  const quotaExhausted = state !== null && state.remaining <= 0;
  const activeSession = state?.activeSession ?? null;
  const canStart = canStartSession(state, submitting);
  const loading = state === null && loadError === null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canStart) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<CreateSessionResponse>('/api/sessions', {
        body: { role, level, targetQuestionCount: count },
      });
      navigate(`/sessions/${res.sessionId}`);
    } catch (e) {
      const action = resolveCreateSessionError(e);
      if (action.kind === 'redirect') {
        navigate(`/sessions/${action.sessionId}`);
        return;
      }
      if (action.kind === 'quota_exhausted') {
        // Đồng bộ lại quota thật từ DB để hiện trạng thái 0/3.
        void loadState();
      }
      setSubmitError(action.message);
      setSubmitting(false);
    }
  };

  const optionClass = (selected: boolean) =>
    `text-left p-4 rounded-xl transition-all shadow-sm ${
      selected
        ? 'bg-primary-container text-on-primary ring-2 ring-primary'
        : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
    }`;

  return (
    <AppLayout>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Thiết lập buổi phỏng vấn
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Chọn vị trí, mức độ và số câu hỏi chính trước khi bắt đầu.
            </p>
          </div>
          <div className="bg-surface-container-lowest px-4 py-3 rounded-xl shadow-sm" aria-live="polite">
            {state === null ? (
              <div aria-busy={loading} className="h-7 w-48 rounded bg-surface-container animate-pulse">
                <span className="sr-only">{loading ? 'Đang tải lượt...' : 'Chưa tải được lượt'}</span>
              </div>
            ) : (
              <p className="font-headline-sm text-headline-sm text-on-surface">
                Còn {state.remaining}/{DAILY_SESSION_LIMIT} buổi hôm nay
              </p>
            )}
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Lượt mới mở lại lúc 00:00 (giờ Việt Nam, UTC+7)
            </p>
          </div>
        </div>

        {loadError && (
          <div
            className="p-3 rounded-lg bg-error-container text-on-error-container flex flex-wrap items-center justify-between gap-3"
            role="alert"
          >
            <span>Không tải được lượt và buổi đang dở: {loadError}</span>
            <button
              className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary"
              onClick={() => {
                setLoadError(null);
                void loadState();
              }}
              type="button"
            >
              Thử lại
            </button>
          </div>
        )}

        {loading && (
          <div aria-hidden="true" className="h-20 w-full rounded-xl bg-surface-container animate-pulse"></div>
        )}

        {activeSession && (
          <div className="w-full bg-surface-container-low rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-0.5">
              <p className="font-headline-sm text-headline-sm text-on-surface">Bạn có 1 buổi đang làm dở</p>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {ROLE_LABELS[activeSession.role]} · {LEVEL_LABELS[activeSession.level]} — đã trả lời{' '}
                {activeSession.answered_count}/{activeSession.target_question_count} câu. Hãy hoàn tất buổi này
                trước khi tạo buổi mới.
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-2 bg-primary-container hover:bg-primary text-on-primary font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm shrink-0"
              to={`/sessions/${activeSession.id}`}
            >
              <span className="material-symbols-outlined text-[18px]">play_arrow</span>
              Làm tiếp buổi đang dở
            </Link>
          </div>
        )}

        {quotaExhausted && (
          <div className="p-4 rounded-xl bg-surface-container-highest text-on-surface" role="status">
            Bạn đã dùng hết {DAILY_SESSION_LIMIT}/{DAILY_SESSION_LIMIT} buổi hôm nay. Lượt mới sẽ mở lại lúc 00:00
            (giờ Việt Nam, UTC+7).
          </div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <section className="space-y-3">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">1. Vị trí ứng tuyển</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Vị trí">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  aria-checked={role === opt.value}
                  className={optionClass(role === opt.value)}
                  key={opt.value}
                  onClick={() => setRole(opt.value)}
                  role="radio"
                  type="button"
                >
                  <span className="flex items-center gap-2 font-headline-sm text-headline-sm">
                    <span className="material-symbols-outlined text-[20px]">{opt.icon}</span>
                    {opt.label}
                  </span>
                  <span className="block mt-1 font-body-sm text-body-sm opacity-90">{opt.description}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">2. Mức độ</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Mức độ">
              {LEVEL_OPTIONS.map((opt) => (
                <button
                  aria-checked={level === opt.value}
                  className={optionClass(level === opt.value)}
                  key={opt.value}
                  onClick={() => setLevel(opt.value)}
                  role="radio"
                  type="button"
                >
                  <span className="block font-headline-sm text-headline-sm">{opt.label}</span>
                  <span className="block mt-1 font-body-sm text-body-sm opacity-90">{opt.description}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">3. Số câu hỏi chính</h2>
            <div className="grid grid-cols-3 gap-3 max-w-md" role="radiogroup" aria-label="Số câu hỏi">
              {QUESTION_COUNT_OPTIONS.map((n) => (
                <button
                  aria-checked={count === n}
                  className={`${optionClass(count === n)} text-center`}
                  key={n}
                  onClick={() => setCount(n)}
                  role="radio"
                  type="button"
                >
                  <span className="font-headline-sm text-headline-sm">{n} câu</span>
                  {n === DEFAULT_QUESTION_COUNT && (
                    <span className="block font-body-sm text-body-sm opacity-90">Mặc định</span>
                  )}
                </button>
              ))}
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Mỗi câu chính có tối đa 2 câu hỏi follow-up. Điểm và nhận xét chỉ hiện ở báo cáo cuối buổi.
            </p>
          </section>

          <p className="flex items-start gap-2 p-3 rounded-lg bg-surface-container-low font-body-sm text-body-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[18px] text-tertiary">info</span>
            {AI_DISCLAIMER_TEXT}
          </p>

          {submitError && (
            <div className="p-3 rounded-lg bg-error-container text-on-error-container" role="alert">
              {submitError}
            </div>
          )}

          <button
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-colors shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={!canStart}
            type="submit"
          >
            {submitting ? 'Đang tạo buổi...' : 'Bắt đầu phỏng vấn'}
            <span className={`material-symbols-outlined text-[18px] ${submitting ? 'animate-spin' : ''}`}>
              {submitting ? 'progress_activity' : 'arrow_forward'}
            </span>
          </button>
        </form>
      </div>
    </AppLayout>
  );
}

export default SetupPage;
