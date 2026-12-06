import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PracticeFeedbackCard } from '../components/v2/PracticeFeedbackCard';
import { V2Alert, V2Badge, V2EmptyState, V2IconHint, V2IconSpark } from '../components/v2/primitives';
import type { AvatarStageState } from '../components/v2/types';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { MIN_ANSWER_LENGTH, SLOW_AI_NOTICE_MS, SLOW_AI_NOTICE_TEXT } from '../constants/setup';
import { apiFetch } from '../lib/api';
import { ApiClientError, type HintApiResponse } from '../lib/apiClient';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
import {
  SKIP_CANCEL_CONFIRM_TEXT,
  countFinishedAnswers,
  deriveExitActions,
  followupLabel,
  getAnsweredPracticeQuestions,
  isSessionMissing,
  shouldAutoFinishOnReady,
  shouldConfirmCancelOnSkip,
} from '../lib/interviewState';
import { micStatus } from '../lib/speech';
import {
  deriveInterviewPosition,
  validateAnswerText,
  type AnswerResponse,
  type InterviewPosition,
  type SessionView,
} from '../lib/viewModels';

type Busy = null | 'answer' | 'finish' | 'skip' | 'skip_followup' | 'cancel' | 'hint';
type Dialog = null | 'cancel' | 'end_early' | 'skip_cancel';
type FinishMode = 'complete' | 'early_exit';

type SkipResponse =
  | { outcome: 'next_question' | 'ready_to_finish'; answeredCount: number }
  | { outcome: 'confirm_cancel_required' | 'cancelled'; answeredCount: number };

const LazyAvatarPanel = lazy(() => import('../components/avatar/AvatarPanel'));

function toError(e: unknown, fallback: string): Error {
  return e instanceof Error ? e : new Error(fallback);
}

export function InterviewPage() {
  const { id = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [view, setView] = useState<SessionView | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  /** Trong chế độ Ôn tập, giữ ID câu vừa nộp để hiển thị PracticeFeedbackCard trước khi bấm "Câu tiếp theo". */
  const [reviewingQuestionId, setReviewingQuestionId] = useState<string | null>(null);
  const [avatarSpeaking, setAvatarSpeaking] = useState(false);
  const [avatarFallbackNotice, setAvatarFallbackNotice] = useState<string | null>(null);
  const [avatarSpeakTrigger, setAvatarSpeakTrigger] = useState(0);
  const [avatarStopTrigger, setAvatarStopTrigger] = useState(0);
  const [avatarSpeakText, setAvatarSpeakText] = useState<string | null>(null);
  const finishing = useRef(false);

  const avatarRequested = searchParams.get('avatar') !== '0';
  const avatarEnabled = avatarRequested && avatarFallbackNotice === null;
  const toggleAvatar = () => {
    const next = new URLSearchParams(searchParams);
    if (avatarEnabled) {
      next.set('avatar', '0');
      setAvatarSpeaking(false);
    } else {
      next.set('avatar', '1');
      setAvatarFallbackNotice(null);
    }
    setSearchParams(next, { replace: true });
  };
  const handleAvatarFallback = useCallback((reason: string) => {
    setAvatarFallbackNotice(reason);
    setAvatarSpeaking(false);
  }, []);

  const loadSession = useCallback(
    () =>
      apiFetch<SessionView>(`/api/sessions/${id}`).then(
        (data) => {
          setView(data);
          setLoadError(null);
          return data;
        },
        (e: unknown) => {
          setLoadError(e);
          return null;
        }
      ),
    [id]
  );

  useEffect(() => {
    let active = true;
    apiFetch<SessionView>(`/api/sessions/${id}`).then(
      (data) => {
        if (!active) return;
        setView(data);
        // Nếu F5 trên phiên Ôn tập đã hoàn thành câu cuối (ready_to_finish) → hiện thẻ đáp án câu cuối trước khi tổng hợp.
        if (data.session.mode === 'practice' && deriveInterviewPosition(data).kind === 'ready_to_finish') {
          const answered = getAnsweredPracticeQuestions(data);
          if (answered.length > 0) {
            setReviewingQuestionId(answered[answered.length - 1].id);
          }
        }
      },
      (e: unknown) => active && setLoadError(e)
    );
    return () => {
      active = false;
    };
  }, [id]);

  // Thông báo "AI đang xử lý lâu hơn bình thường" sau 8 giây (AC-17).
  useEffect(() => {
    if (busy !== 'answer' && busy !== 'finish') return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_AI_NOTICE_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  const position: InterviewPosition | null = view ? deriveInterviewPosition(view) : null;
  const sessionMode = view?.session.mode ?? 'exam';
  const sessionLanguage = view?.session.language ?? 'vi';
  const isPractice = sessionMode === 'practice';

  // 🔊 / 🎤 chạy hoàn toàn trên trình duyệt theo đúng ngôn ngữ buổi (`vi-VN` / `en-US`).
  const speech = useSpeechSynthesis(sessionLanguage);
  const mic = useSpeechRecognition(sessionLanguage);
  const onVoiceTranscript = useCallback((text: string) => {
    setAnswer(text);
    setInlineError(null);
  }, []);
  const { stop: stopSpeaking } = speech;
  const { cancel: cancelListening } = mic;
  const promptKey =
    position?.kind === 'answering' ? `${position.question.id}:${position.completedTurns.length}` : null;

  useEffect(
    () => () => {
      stopSpeaking();
      cancelListening();
      setAvatarSpeakText(null);
      setAvatarStopTrigger((c) => c + 1);
    },
    [promptKey, stopSpeaking, cancelListening]
  );

  const finish = useCallback(
    async (mode: FinishMode) => {
      if (finishing.current) return;
      finishing.current = true;
      setDialog(null);
      setBusy('finish');
      setError(null);
      try {
        await apiFetch(`/api/sessions/${id}/finish`, { body: { mode } });
        navigate(`/reports/${id}`, { replace: true });
      } catch (e) {
        setError(toError(e, 'Không thể tổng hợp báo cáo.'));
        setBusy(null);
        finishing.current = false;
      }
    },
    [id, navigate]
  );

  const reviewingQuestion =
    isPractice && view && reviewingQuestionId
      ? view.questions.find((q) => q.id === reviewingQuestionId && q.practiceFeedback) ?? null
      : null;

  useEffect(() => {
    if (!position) return;
    if (position.kind === 'finished') {
      navigate(`/reports/${id}`, { replace: true });
      return;
    }
    if (
      position.kind === 'ready_to_finish' &&
      shouldAutoFinishOnReady(sessionMode, Boolean(reviewingQuestion)) &&
      !finishing.current &&
      error === null
    ) {
      void finish('complete');
    }
  }, [position, sessionMode, reviewingQuestion, id, navigate, finish, error]);

  const requestHint = async () => {
    if (!isPractice || !position || position.kind !== 'answering') return;
    setError(null);
    setBusy('hint');
    try {
      const res = await apiFetch<HintApiResponse>(`/api/sessions/${id}/hint`, {
        body: { sessionQuestionId: position.question.id },
      });
      setView((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === res.sessionQuestionId ? { ...q, hintUsed: true, hintText: res.hintText } : q
          ),
        };
      });
    } catch (e) {
      setError(toError(e, 'Không thể tải gợi ý lúc này.'));
    } finally {
      setBusy(null);
    }
  };

  const send = async (retryTurnId?: string) => {
    if (!position || position.kind !== 'answering') return;
    if (!retryTurnId) {
      const invalid = validateAnswerText(answer, MIN_ANSWER_LENGTH);
      if (invalid) {
        setInlineError(invalid);
        return;
      }
    }
    cancelListening();
    setInlineError(null);
    setError(null);
    setBusy('answer');
    const submittedQuestionId = position.question.id;
    try {
      const res = await apiFetch<AnswerResponse>(`/api/sessions/${id}/answer`, {
        body: {
          sessionQuestionId: submittedQuestionId,
          answerText: retryTurnId ? position.pendingTurn?.userAnswer ?? '' : answer,
          ...(retryTurnId ? { retryTurnId } : {}),
        },
      });
      setAnswer('');
      setBusy(null);

      if (isPractice && 'practiceFeedback' in res && res.practiceFeedback) {
        setReviewingQuestionId(submittedQuestionId);
        await loadSession();
        return;
      }

      if (res.outcome === 'ready_to_finish') {
        void finish('complete');
        return;
      }
      await loadSession();
    } catch (e) {
      setBusy(null);
      if (e instanceof ApiClientError && e.code === 'ANSWER_TOO_SHORT') {
        setInlineError(e.message);
        return;
      }
      setError(toError(e, 'Đã có lỗi xảy ra.'));
      setAnswer('');
      await loadSession();
    }
  };

  const skipQuestion = async (confirmCancelIfEmpty = false) => {
    if (!view || !position || position.kind !== 'answering') return;
    if (!confirmCancelIfEmpty && shouldConfirmCancelOnSkip(view, position.question)) {
      setDialog('skip_cancel');
      return;
    }
    setError(null);
    setInlineError(null);
    setBusy('skip');
    try {
      const res = await apiFetch<SkipResponse>(`/api/sessions/${id}/skip`, {
        body: { sessionQuestionId: position.question.id, confirmCancelIfEmpty },
      });
      setBusy(null);
      if (res.outcome === 'confirm_cancel_required') {
        setDialog('skip_cancel');
        return;
      }
      setDialog(null);
      if (res.outcome === 'cancelled') {
        navigate('/setup', { replace: true });
        return;
      }
      setAnswer('');
      setReviewingQuestionId(null);
      if (res.outcome === 'ready_to_finish') {
        void finish('complete');
        return;
      }
      await loadSession();
    } catch (e) {
      setBusy(null);
      setDialog(null);
      setError(toError(e, 'Không thể bỏ qua câu này.'));
    }
  };

  const skipFollowup = async () => {
    if (!position || position.kind !== 'answering') return;
    setError(null);
    setBusy('skip_followup');
    try {
      const res = await apiFetch<{ outcome: 'next_question' | 'ready_to_finish' }>(
        `/api/sessions/${id}/skip-followup`,
        { body: { sessionQuestionId: position.question.id } }
      );
      setBusy(null);
      setAnswer('');
      if (res.outcome === 'ready_to_finish') {
        void finish('complete');
        return;
      }
      await loadSession();
    } catch (e) {
      setBusy(null);
      setError(toError(e, 'Không thể chuyển sang câu tiếp.'));
    }
  };

  const cancelSession = async () => {
    setError(null);
    setBusy('cancel');
    try {
      await apiFetch(`/api/sessions/${id}/cancel`, { body: {} });
      navigate('/setup', { replace: true });
    } catch (e) {
      setBusy(null);
      setDialog(null);
      setError(toError(e, 'Không thể hủy buổi phỏng vấn.'));
      await loadSession();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send();
  };

  if (loadError && isSessionMissing(loadError)) {
    return (
      <AppLayout>
        <div className="max-w-xl mx-auto px-4 py-16">
          <V2EmptyState
            title="Không tìm thấy buổi phỏng vấn"
            description="Buổi phỏng vấn này không tồn tại hoặc không thuộc tài khoản của bạn."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link className="dm-btn-primary" to="/setup">
                  Về màn Thiết lập
                </Link>
                <Link className="dm-btn-outline" to="/history">
                  Xem Lịch sử
                </Link>
              </div>
            }
          />
        </div>
      </AppLayout>
    );
  }

  if (loadError) {
    return (
      <AppLayout>
        <div className="max-w-3xl w-full mx-auto px-4 py-10">
          <V2Alert
            tone="danger"
            title="Không tải được buổi phỏng vấn"
            message={toError(loadError, 'Không tải được buổi phỏng vấn.').message}
            action={
              <button className="dm-btn-primary" onClick={() => void loadSession()} type="button">
                Thử lại
              </button>
            }
          />
        </div>
      </AppLayout>
    );
  }

  if (!view || !position) {
    return (
      <AppLayout>
        <div
          aria-busy="true"
          className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5"
          role="status"
        >
          <span className="sr-only">Đang tải buổi phỏng vấn...</span>
          <div className="dm-skeleton h-10 w-full" />
          <div className="dm-skeleton h-2 w-full" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 dm-skeleton h-64" />
            <div className="lg:col-span-8 space-y-4">
              <div className="dm-skeleton h-32 w-full" />
              <div className="dm-skeleton h-44 w-full" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  const { session } = view;
  const exits = deriveExitActions(view);
  const finishedAnswers = countFinishedAnswers(view);
  const answering = position.kind === 'answering' && busy !== 'finish' && !reviewingQuestion;
  const locked = busy !== null;
  const micState = micStatus(mic);
  const pending = position.kind === 'answering' ? position.pendingTurn : null;
  const answeredPractice = getAnsweredPracticeQuestions(view);
  const activeQuestion = position.kind === 'answering' ? position.question : null;
  const avatarState: AvatarStageState =
    busy === 'answer' || busy === 'finish'
      ? 'thinking'
      : mic.isListening
        ? 'listening'
        : avatarSpeaking
          ? 'speaking'
          : 'idle';
  const currentPromptText = position.kind === 'answering' ? position.currentPrompt : null;
  const triggerSpeak = (key: string, text: string) => {
    if (avatarEnabled) {
      if (avatarSpeaking) {
        setAvatarStopTrigger((c) => c + 1);
      } else {
        setAvatarSpeakText(text);
        setAvatarSpeakTrigger((c) => c + 1);
      }
    } else {
      speech.toggle(key, text);
    }
  };

  return (
    <AppLayout>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {/* Session status header */}
        <div className="dm-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <V2Badge tone={isPractice ? 'practice' : 'exam'}>
                  {isPractice ? 'Ôn tập' : 'Thi thật'}
                </V2Badge>
                <V2Badge tone="neutral">{sessionLanguage.toUpperCase()}</V2Badge>
                <span className="text-xs text-ink-secondary font-medium">
                  {ROLE_LABELS[session.role]} · {LEVEL_LABELS[session.level]}
                </span>
              </div>
              <h1 className="text-headline-md text-ink">
                {reviewingQuestion
                  ? `Kết quả câu ${reviewingQuestion.orderIndex}/${session.targetQuestionCount}`
                  : answering && position.kind === 'answering'
                    ? `Câu ${position.questionNumber}/${position.totalQuestions}`
                    : 'Đang tổng hợp báo cáo'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isPractice && answering && position.kind === 'answering' ? (
                <V2Badge tone="exam">{followupLabel(position.question.followupCount)}</V2Badge>
              ) : null}
              <V2Badge tone="neutral">
                Đã trả lời {finishedAnswers}/{session.targetQuestionCount}
              </V2Badge>
              <button
                type="button"
                aria-pressed={avatarEnabled}
                onClick={toggleAvatar}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-md border border-hairline-strong px-2.5 py-1 text-xs font-medium text-ink-secondary hover:text-ink hover:bg-surface-subtle transition-colors"
              >
                <span>{avatarEnabled ? 'Avatar 3D: Bật' : 'Avatar 3D: Tắt'}</span>
              </button>
            </div>
          </div>

          <div className="w-full bg-surface-subtle rounded-full h-2 overflow-hidden border border-hairline">
            <div
              className="bg-accent h-full rounded-full transition-all duration-300"
              style={{ width: `${(finishedAnswers / session.targetQuestionCount) * 100}%` }}
            />
          </div>
        </div>

        {avatarFallbackNotice ? (
          <V2Alert tone="warning" title="Đã chuyển sang giọng đọc nhẹ (🔊/🎤)" message={avatarFallbackNotice} />
        ) : null}

        {/* Main 2-column room (AvatarSlot on left when enabled, Q&A on right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {avatarEnabled ? (
            <aside data-testid="avatar-slot" className="lg:col-span-4 lg:sticky lg:top-20">
              <Suspense
                fallback={
                  <div className="dm-card p-4 space-y-3" aria-busy="true">
                    <div className="dm-skeleton h-5 w-40" />
                    <div className="dm-skeleton aspect-[4/3] w-full" />
                    <div className="dm-skeleton h-9 w-full" />
                  </div>
                }
              >
                <LazyAvatarPanel
                  language={sessionLanguage}
                  state={avatarState}
                  textToSpeak={avatarSpeakText ?? currentPromptText}
                  speakTrigger={avatarSpeakTrigger}
                  stopTrigger={avatarStopTrigger}
                  onSpeakingChange={setAvatarSpeaking}
                  onFatalFallback={handleAvatarFallback}
                />
              </Suspense>
            </aside>
          ) : null}

          <div className={avatarEnabled ? 'lg:col-span-8 space-y-5' : 'lg:col-span-12 space-y-5'}>
            {/* Practice immediate feedback card after submitting a question */}
            {reviewingQuestion && reviewingQuestion.practiceFeedback ? (
              <PracticeFeedbackCard
                compact
                feedback={reviewingQuestion.practiceFeedback}
                questionNumber={reviewingQuestion.orderIndex}
                totalQuestions={session.targetQuestionCount}
                skillLabel={reviewingQuestion.skillLabel}
                levelLabel={LEVEL_LABELS[session.level]}
                isAiGenerated={reviewingQuestion.source === 'ai_generated'}
                busy={busy === 'finish'}
                nextLabel={
                  position.kind === 'ready_to_finish' ? 'Xem báo cáo cuối buổi →' : 'Câu tiếp theo →'
                }
                onNext={() => {
                  if (position.kind === 'ready_to_finish') {
                    void finish('complete');
                  } else {
                    setReviewingQuestionId(null);
                  }
                }}
              />
            ) : null}

            {/* Active answering view */}
            {answering && position.kind === 'answering' && activeQuestion ? (
              <>
                <div className="dm-card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeQuestion.skillLabel ? (
                        <V2Badge tone="neutral">{activeQuestion.skillLabel}</V2Badge>
                      ) : null}
                      {activeQuestion.source === 'ai_generated' ? (
                        <V2Badge tone="ai">
                          <V2IconSpark className="h-3 w-3" />
                          <span>Câu do AI tạo</span>
                        </V2Badge>
                      ) : null}
                      {isPractice && activeQuestion.hintUsed ? (
                        <V2Badge tone="warning">Đã dùng gợi ý</V2Badge>
                      ) : null}
                    </div>

                    {isPractice && !activeQuestion.hintText ? (
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => void requestHint()}
                        className="min-h-[36px] inline-flex items-center gap-1.5 rounded-md border border-warning/40 bg-warning-subtle px-3 py-1.5 text-xs font-semibold text-warning hover:opacity-90 disabled:opacity-60"
                      >
                        <V2IconHint className="h-3.5 w-3.5" />
                        <span>{busy === 'hint' ? 'Đang tải gợi ý...' : 'Xem gợi ý'}</span>
                      </button>
                    ) : null}
                  </div>

                  {/* Conversation turns + current prompt */}
                  <div className="space-y-3">
                    {position.completedTurns.map((t) => (
                      <div className="space-y-2" key={t.id}>
                        <Bubble
                          label={t.promptType === 'main' ? 'Câu hỏi' : 'Follow-up'}
                          speak={
                            avatarEnabled || speech.isSupported
                              ? {
                                  active: avatarEnabled ? avatarSpeaking : speech.speakingKey === t.id,
                                  onToggle: () => triggerSpeak(t.id, t.promptText),
                                }
                              : undefined
                          }
                          text={t.promptText}
                          who="ai"
                        />
                        <Bubble who="user" label="Bạn" text={t.userAnswer} />
                      </div>
                    ))}
                    <Bubble
                      who="ai"
                      label={position.currentPromptType === 'main' ? 'Câu hỏi chính' : 'Câu hỏi tiếp nối'}
                      text={position.currentPrompt}
                      highlight
                      speak={
                        avatarEnabled || speech.isSupported
                          ? {
                              active: avatarEnabled ? avatarSpeaking : speech.speakingKey === 'current',
                              onToggle: () => triggerSpeak('current', position.currentPrompt),
                            }
                          : undefined
                      }
                    />
                    {pending ? <Bubble who="user" label="Bạn (đã lưu)" text={pending.userAnswer} /> : null}
                  </div>

                  {/* Practice hint box (persisted on F5 when hint_used = true) */}
                  {isPractice && activeQuestion.hintText ? (
                    <div
                      role="region"
                      aria-label="Gợi ý câu hỏi"
                      className="rounded-lg border border-warning/40 bg-warning-subtle/70 p-3.5 space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                        <V2IconHint className="h-4 w-4" />
                        <span>Gợi ý hướng trả lời (không trừ điểm)</span>
                      </div>
                      <p className="text-sm text-ink leading-relaxed">{activeQuestion.hintText}</p>
                    </div>
                  ) : null}
                </div>

                {busy === 'answer' ? (
                  <div className="dm-card p-4 bg-surface-subtle text-sm text-ink-secondary" role="status">
                    AI đang chấm câu trả lời của bạn...
                    {slow ? <span className="block mt-1 font-semibold text-ink">{SLOW_AI_NOTICE_TEXT}</span> : null}
                  </div>
                ) : null}

                {pending ? (
                  <V2Alert
                    tone="danger"
                    title="Chưa chấm được lượt trả lời này"
                    message={
                      error?.message ??
                      'AI chưa chấm được câu trả lời này. Câu trả lời của bạn đã được lưu an toàn.'
                    }
                    action={
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="dm-btn-primary"
                          disabled={locked}
                          onClick={() => void send(pending.id)}
                          type="button"
                        >
                          {busy === 'answer' ? 'Đang thử lại...' : 'Thử lại'}
                        </button>
                        {pending.gradingStatus === 'failed' ? (
                          <button
                            className="dm-btn-outline"
                            disabled={locked}
                            onClick={() => void skipFollowup()}
                            type="button"
                          >
                            {busy === 'skip_followup' ? 'Đang chuyển...' : 'Bỏ qua follow-up & sang câu tiếp'}
                          </button>
                        ) : null}
                      </div>
                    }
                  />
                ) : (
                  <div className="dm-card p-5 space-y-3">
                    {error && busy === null ? (
                      <V2Alert tone="danger" title="Có lỗi xảy ra" message={error.message} />
                    ) : null}
                    <form className="space-y-3" noValidate onSubmit={handleSubmit}>
                      <label className="sr-only" htmlFor="answerInput">
                        Câu trả lời của bạn
                      </label>
                      <textarea
                        aria-describedby={inlineError ? 'answerError' : undefined}
                        aria-invalid={inlineError ? true : undefined}
                        className="dm-input min-h-[168px] py-3 leading-relaxed resize-y"
                        disabled={locked}
                        id="answerInput"
                        maxLength={10000}
                        onChange={(e) => {
                          if (mic.isListening) cancelListening();
                          setAnswer(e.target.value);
                          if (inlineError) setInlineError(null);
                        }}
                        placeholder={
                          sessionLanguage === 'en'
                            ? 'Write your answer (English, Vietnamese, or mixed — min 10 characters)...'
                            : 'Nhập câu trả lời (tiếng Việt, tiếng Anh hoặc kết hợp — tối thiểu 10 ký tự)...'
                        }
                        value={answer}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          {micState.showButton ? (
                            <button
                              aria-pressed={mic.isListening}
                              className={mic.isListening ? 'dm-btn-danger' : 'dm-btn-outline'}
                              disabled={locked}
                              onClick={() =>
                                mic.isListening ? mic.stop() : mic.start(answer, onVoiceTranscript)
                              }
                              type="button"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                {mic.isListening ? 'stop_circle' : 'mic'}
                              </span>
                              <span>{mic.isListening ? 'Dừng ghi âm' : 'Trả lời bằng giọng nói'}</span>
                            </button>
                          ) : null}
                          <span className="text-xs font-mono text-ink-secondary">
                            {answer.trim().length} ký tự (tối thiểu {MIN_ANSWER_LENGTH})
                          </span>
                        </div>
                        <button className="dm-btn-accent" disabled={locked} type="submit">
                          {busy === 'answer' ? 'Đang gửi...' : 'Gửi câu trả lời'}
                        </button>
                      </div>
                      {mic.isListening ? (
                        <p className="flex items-center gap-2 text-xs text-accent font-medium" role="status">
                          <span className="inline-block w-2 h-2 rounded-full bg-danger animate-pulse" />
                          Đang nghe ({sessionLanguage === 'en' ? 'en-US' : 'vi-VN'})... Bạn có thể sửa lại trước khi
                          gửi.
                        </p>
                      ) : null}
                      {micState.notice ? (
                        <p className="text-xs text-ink-secondary" role="status">
                          {micState.notice}
                        </p>
                      ) : null}
                      {inlineError ? (
                        <p className="text-xs text-danger font-medium" id="answerError" role="alert">
                          {inlineError}
                        </p>
                      ) : null}
                    </form>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
                      <button
                        className="dm-btn-outline"
                        disabled={locked}
                        onClick={() => void skipQuestion()}
                        type="button"
                      >
                        {busy === 'skip' ? 'Đang bỏ qua...' : 'Bỏ qua câu'}
                      </button>
                      {exits.canCancel ? (
                        <button
                          className="dm-btn-outline"
                          disabled={locked}
                          onClick={() => setDialog('cancel')}
                          type="button"
                        >
                          Hủy buổi
                        </button>
                      ) : (
                        <button
                          className="dm-btn-outline"
                          disabled={locked}
                          onClick={() => setDialog('end_early')}
                          type="button"
                        >
                          Kết thúc sớm
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Practice F5-restored history of already-answered questions */}
                {isPractice && answeredPractice.length > 0 ? (
                  <div className="space-y-3 pt-2">
                    <h2 className="text-sm font-semibold text-ink-secondary">
                      Câu đã hoàn thành trong buổi Ôn tập ({answeredPractice.length})
                    </h2>
                    {answeredPractice
                      .slice()
                      .reverse()
                      .map((aq) =>
                        aq.practiceFeedback ? (
                          <PracticeFeedbackCard
                            key={aq.id}
                            compact
                            feedback={aq.practiceFeedback}
                            questionNumber={aq.orderIndex}
                            totalQuestions={session.targetQuestionCount}
                            skillLabel={aq.skillLabel}
                            levelLabel={LEVEL_LABELS[session.level]}
                            isAiGenerated={aq.source === 'ai_generated'}
                          />
                        ) : null
                      )}
                  </div>
                ) : null}
              </>
            ) : null}

            {/* Finishing / Error state */}
            {!answering && !reviewingQuestion ? (
              <div className="dm-card p-5 space-y-3" role="status">
                {busy === 'finish' ? <p className="text-sm text-ink">Đang tổng hợp báo cáo cuối buổi...</p> : null}
                {busy === 'finish' && slow ? (
                  <p className="text-sm font-semibold text-ink">{SLOW_AI_NOTICE_TEXT}</p>
                ) : null}
                {error && busy === null ? (
                  <V2Alert
                    tone="danger"
                    title="Không thể tổng hợp báo cáo"
                    message={error.message}
                    action={
                      <button
                        className="dm-btn-primary"
                        onClick={() => {
                          setError(null);
                          void finish('complete');
                        }}
                        type="button"
                      >
                        Thử tổng hợp lại
                      </button>
                    }
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <ConfirmDialog
        busy={busy === 'cancel'}
        confirmLabel="Hủy buổi"
        onCancel={() => setDialog(null)}
        onConfirm={() => void cancelSession()}
        open={dialog === 'cancel'}
        title="Hủy buổi phỏng vấn?"
        tone="danger"
      >
        <p>Bạn chưa trả lời câu nào. Buổi sẽ chuyển sang trạng thái đã hủy, không tạo báo cáo và không hiện trong Lịch sử.</p>
      </ConfirmDialog>

      <ConfirmDialog
        confirmLabel="Kết thúc sớm"
        onCancel={() => setDialog(null)}
        onConfirm={() => void finish('early_exit')}
        open={dialog === 'end_early'}
        title="Kết thúc buổi sớm?"
      >
        <p>Các câu đã trả lời được giữ lại để chấm điểm, kể cả câu đang làm dở nếu đã có lượt trả lời được chấm.</p>
        <p>Các câu chưa làm phía sau tính là bỏ qua (0 điểm). Buổi chuyển sang trạng thái Kết thúc sớm kèm báo cáo.</p>
      </ConfirmDialog>

      <ConfirmDialog
        busy={busy === 'skip'}
        confirmLabel="Xác nhận hủy buổi"
        onCancel={() => setDialog(null)}
        onConfirm={() => void skipQuestion(true)}
        open={dialog === 'skip_cancel'}
        title={SKIP_CANCEL_CONFIRM_TEXT}
        tone="danger"
      >
        <p>Đây là câu cuối và bạn chưa trả lời câu nào. Nếu bỏ qua, buổi sẽ bị hủy, không tạo báo cáo và không hiện trong Lịch sử.</p>
      </ConfirmDialog>
    </AppLayout>
  );
}

interface SpeakControl {
  active: boolean;
  onToggle: () => void;
}

function Bubble({
  who,
  label,
  text,
  highlight = false,
  speak,
}: {
  who: 'ai' | 'user';
  label: string;
  text: string;
  highlight?: boolean;
  speak?: SpeakControl;
}) {
  const isAi = who === 'ai';
  return (
    <div className={`flex ${isAi ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-[90%] p-4 rounded-lg border whitespace-pre-wrap ${
          isAi
            ? highlight
              ? 'bg-card border-accent ring-1 ring-accent/30 text-ink'
              : 'bg-surface-subtle border-hairline text-ink'
            : 'bg-ink border-ink text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3 mb-1.5">
          <p className={`text-xs font-semibold ${isAi ? 'text-ink-secondary' : 'text-white/80'}`}>{label}</p>
          {speak ? (
            <button
              aria-label={speak.active ? 'Dừng đọc câu hỏi' : 'Đọc câu hỏi'}
              aria-pressed={speak.active}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors ${
                speak.active
                  ? 'bg-accent text-white'
                  : 'text-ink-secondary hover:text-ink hover:bg-surface-subtle'
              }`}
              onClick={speak.onToggle}
              title={speak.active ? 'Dừng đọc' : 'Đọc câu hỏi'}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {speak.active ? 'stop' : 'volume_up'}
              </span>
            </button>
          ) : null}
        </div>
        <p className="text-sm sm:text-base leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

export default InterviewPage;
