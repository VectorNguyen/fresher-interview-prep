import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { MIN_ANSWER_LENGTH, SLOW_AI_NOTICE_MS, SLOW_AI_NOTICE_TEXT } from '../constants/setup';
import { apiFetch } from '../lib/api';
import { ApiClientError } from '../lib/apiClient';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
import {
  SKIP_CANCEL_CONFIRM_TEXT,
  countFinishedAnswers,
  deriveExitActions,
  followupLabel,
  isSessionMissing,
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

type Busy = null | 'answer' | 'finish' | 'skip' | 'skip_followup' | 'cancel';
type Dialog = null | 'cancel' | 'end_early' | 'skip_cancel';
type FinishMode = 'complete' | 'early_exit';

type SkipResponse =
  | { outcome: 'next_question' | 'ready_to_finish'; answeredCount: number }
  | { outcome: 'confirm_cancel_required' | 'cancelled'; answeredCount: number };

const PRIMARY_BTN =
  'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
const DANGER_TOGGLE_BTN =
  'inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-error-container text-on-error-container font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
const SECONDARY_BTN =
  'inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold hover:bg-surface-container-high transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

function toError(e: unknown, fallback: string): Error {
  return e instanceof Error ? e : new Error(fallback);
}

export function InterviewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [view, setView] = useState<SessionView | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const finishing = useRef(false);

  const loadSession = useCallback(
    () =>
      apiFetch<SessionView>(`/api/sessions/${id}`).then(
        (data) => {
          setView(data);
          setLoadError(null);
        },
        (e: unknown) => setLoadError(e)
      ),
    [id]
  );

  useEffect(() => {
    let active = true;
    apiFetch<SessionView>(`/api/sessions/${id}`).then(
      (data) => active && setView(data),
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

  // 🔊 / 🎤 chạy hoàn toàn trên trình duyệt; chỉ chuỗi văn bản được gửi qua /answer (AC-33).
  const speech = useSpeechSynthesis();
  const mic = useSpeechRecognition();
  const onVoiceTranscript = useCallback((text: string) => {
    setAnswer(text);
    setInlineError(null);
  }, []);
  const { stop: stopSpeaking } = speech;
  const { cancel: cancelListening } = mic;
  const promptKey =
    position?.kind === 'answering' ? `${position.question.id}:${position.completedTurns.length}` : null;

  // Đổi câu hỏi (hoặc rời màn) → dừng đọc và dừng nghe.
  useEffect(
    () => () => {
      stopSpeaking();
      cancelListening();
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

  useEffect(() => {
    if (!position) return;
    if (position.kind === 'finished') navigate(`/reports/${id}`, { replace: true });
    if (position.kind === 'ready_to_finish' && !finishing.current && error === null) void finish('complete');
  }, [position, id, navigate, finish, error]);

  const send = async (retryTurnId?: string) => {
    if (!position || position.kind !== 'answering') return;
    if (!retryTurnId) {
      const invalid = validateAnswerText(answer, MIN_ANSWER_LENGTH);
      if (invalid) {
        // AC-09: chặn tại UI, không gọi API.
        setInlineError(invalid);
        return;
      }
    }
    cancelListening();
    setInlineError(null);
    setError(null);
    setBusy('answer');
    try {
      const res = await apiFetch<AnswerResponse>(`/api/sessions/${id}/answer`, {
        body: {
          sessionQuestionId: position.question.id,
          answerText: retryTurnId ? position.pendingTurn?.userAnswer ?? '' : answer,
          ...(retryTurnId ? { retryTurnId } : {}),
        },
      });
      setAnswer('');
      setBusy(null);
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
      // Câu trả lời đã lưu trước khi chấm: tải lại để hiện lượt đã lưu kèm 2 nút khôi phục.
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
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant">search_off</span>
          <h1 className="font-headline-md text-headline-md text-on-surface">Không tìm thấy buổi phỏng vấn</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Buổi phỏng vấn này không tồn tại hoặc không thuộc tài khoản của bạn.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link className={PRIMARY_BTN} to="/setup">
              Về màn Thiết lập
            </Link>
            <Link className={SECONDARY_BTN} to="/history">
              Xem Lịch sử
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (loadError) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto px-4 py-10">
          <div className="p-4 rounded-xl bg-error-container text-on-error-container space-y-3" role="alert">
            <p>{toError(loadError, 'Không tải được buổi phỏng vấn.').message}</p>
            <button className={PRIMARY_BTN} onClick={() => void loadSession()} type="button">
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              Thử lại
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!view || !position) {
    return (
      <AppLayout>
        <div aria-busy="true" className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5" role="status">
          <span className="sr-only">Đang tải buổi phỏng vấn...</span>
          <div className="h-4 w-40 rounded bg-surface-container animate-pulse"></div>
          <div className="h-8 w-56 rounded bg-surface-container animate-pulse"></div>
          <div className="h-2 w-full rounded-full bg-surface-container animate-pulse"></div>
          <div className="h-24 w-4/5 rounded-xl bg-surface-container animate-pulse"></div>
          <div className="h-44 w-full rounded-xl bg-surface-container animate-pulse"></div>
        </div>
      </AppLayout>
    );
  }

  const { session } = view;
  const exits = deriveExitActions(view);
  const finishedAnswers = countFinishedAnswers(view);
  const answering = position.kind === 'answering' && busy !== 'finish';
  const locked = busy !== null;
  const micState = micStatus(mic);
  const pending = position.kind === 'answering' ? position.pendingTurn : null;

  return (
    <AppLayout>
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {ROLE_LABELS[session.role]} · {LEVEL_LABELS[session.level]}
            </p>
            <h1 className="font-headline-md text-headline-md text-on-surface">
              {answering && position.kind === 'answering'
                ? `Câu ${position.questionNumber}/${position.totalQuestions}`
                : 'Đang tổng hợp báo cáo'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {answering && position.kind === 'answering' && (
              <span
                aria-label={`Đã dùng ${position.question.followupCount} trên 2 câu follow-up`}
                className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body-sm text-body-sm"
              >
                {followupLabel(position.question.followupCount)}
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-body-sm text-body-sm">
              Đã trả lời {finishedAnswers}/{session.targetQuestionCount} câu
            </span>
          </div>
        </div>

        <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
          <div
            className="bg-primary-container h-full rounded-full transition-all duration-500"
            style={{ width: `${(finishedAnswers / session.targetQuestionCount) * 100}%` }}
          ></div>
        </div>

        {answering && position.kind === 'answering' && (
          <>
            <div className="space-y-3">
              {position.completedTurns.map((t) => (
                <div className="space-y-2" key={t.id}>
                  <Bubble
                    label={t.promptType === 'main' ? 'Câu hỏi' : 'Follow-up'}
                    speak={speech.isSupported ? { active: speech.speakingKey === t.id, onToggle: () => speech.toggle(t.id, t.promptText) } : undefined}
                    text={t.promptText}
                    who="ai"
                  />
                  <Bubble who="user" label="Bạn" text={t.userAnswer} />
                </div>
              ))}
              <Bubble
                who="ai"
                label={position.currentPromptType === 'main' ? 'Câu hỏi' : 'Follow-up'}
                text={position.currentPrompt}
                highlight
                speak={
                  speech.isSupported
                    ? {
                        active: speech.speakingKey === 'current',
                        onToggle: () => speech.toggle('current', position.currentPrompt),
                      }
                    : undefined
                }
              />
              {pending && <Bubble who="user" label="Bạn (đã lưu)" text={pending.userAnswer} />}
            </div>

            {busy === 'answer' && (
              <div className="p-3 rounded-lg bg-surface-container-low text-on-surface-variant" role="status">
                AI đang đọc câu trả lời của bạn...
                {slow && <span className="block mt-1 font-semibold">{SLOW_AI_NOTICE_TEXT}</span>}
              </div>
            )}

            {pending ? (
              <div className="p-4 rounded-xl bg-error-container text-on-error-container space-y-3" role="alert">
                <p>
                  {error?.message ??
                    'AI chưa chấm được câu trả lời này. Câu trả lời của bạn đã được lưu an toàn.'}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button className={PRIMARY_BTN} disabled={locked} onClick={() => void send(pending.id)} type="button">
                    <span className="material-symbols-outlined text-[18px]">refresh</span>
                    {busy === 'answer' ? 'Đang thử lại...' : 'Thử lại'}
                  </button>
                  {pending.gradingStatus === 'failed' && (
                    <button className={SECONDARY_BTN} disabled={locked} onClick={() => void skipFollowup()} type="button">
                      <span className="material-symbols-outlined text-[18px]">skip_next</span>
                      {busy === 'skip_followup' ? 'Đang chuyển...' : 'Bỏ qua follow-up & sang câu tiếp'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {error && busy === null && (
                  <div className="p-3 rounded-lg bg-error-container text-on-error-container" role="alert">
                    {error.message}
                  </div>
                )}
                <form className="space-y-3" noValidate onSubmit={handleSubmit}>
                  <label className="sr-only" htmlFor="answerInput">
                    Câu trả lời của bạn
                  </label>
                  <textarea
                    aria-describedby={inlineError ? 'answerError' : undefined}
                    aria-invalid={inlineError ? true : undefined}
                    className="w-full min-h-[180px] p-4 rounded-xl bg-surface-container-lowest shadow-sm focus:outline-none focus:shadow-md font-body-md text-body-md text-on-surface"
                    disabled={locked}
                    id="answerInput"
                    maxLength={10000}
                    onChange={(e) => {
                      // Gõ tay khi đang nghe → dừng nghe để transcript không ghi đè phần vừa sửa.
                      if (mic.isListening) cancelListening();
                      setAnswer(e.target.value);
                      if (inlineError) setInlineError(null);
                    }}
                    placeholder="Nhập câu trả lời (tiếng Việt, tiếng Anh hoặc kết hợp)..."
                    value={answer}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {micState.showButton && (
                        <button
                          aria-pressed={mic.isListening}
                          className={mic.isListening ? DANGER_TOGGLE_BTN : SECONDARY_BTN}
                          disabled={locked}
                          onClick={() => (mic.isListening ? mic.stop() : mic.start(answer, onVoiceTranscript))}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[18px]">{mic.isListening ? 'stop_circle' : 'mic'}</span>
                          {mic.isListening ? 'Dừng ghi âm' : 'Trả lời bằng giọng nói'}
                        </button>
                      )}
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {answer.trim().length} ký tự (tối thiểu {MIN_ANSWER_LENGTH})
                      </span>
                    </div>
                    <button className={PRIMARY_BTN} disabled={locked} type="submit">
                      {busy === 'answer' ? 'Đang gửi...' : 'Gửi câu trả lời'}
                      <span className="material-symbols-outlined text-[18px]">send</span>
                    </button>
                  </div>
                  {mic.isListening && (
                    <p className="flex items-center gap-2 font-body-sm text-body-sm text-primary" role="status">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-error animate-pulse"></span>
                      Đang nghe... Lời nói sẽ hiện trong ô trả lời, bạn có thể sửa trước khi gửi.
                    </p>
                  )}
                  {micState.notice && (
                    <p className="font-body-sm text-body-sm text-on-surface-variant" role="status">
                      {micState.notice}
                    </p>
                  )}
                  {inlineError && (
                    <p className="font-body-sm text-body-sm text-error" id="answerError" role="alert">
                      {inlineError}
                    </p>
                  )}
                </form>
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-container">
              <button className={SECONDARY_BTN} disabled={locked} onClick={() => void skipQuestion()} type="button">
                <span className="material-symbols-outlined text-[18px]">redo</span>
                {busy === 'skip' ? 'Đang bỏ qua...' : 'Bỏ qua câu'}
              </button>
              {exits.canCancel ? (
                <button className={SECONDARY_BTN} disabled={locked} onClick={() => setDialog('cancel')} type="button">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                  Hủy buổi
                </button>
              ) : (
                <button className={SECONDARY_BTN} disabled={locked} onClick={() => setDialog('end_early')} type="button">
                  <span className="material-symbols-outlined text-[18px]">flag</span>
                  Kết thúc sớm
                </button>
              )}
            </div>
          </>
        )}

        {!answering && (
          <div className="p-4 rounded-xl bg-surface-container-low text-on-surface space-y-3" role="status">
            {busy === 'finish' && <p>Đang tổng hợp báo cáo cuối buổi...</p>}
            {busy === 'finish' && slow && <p className="font-semibold">{SLOW_AI_NOTICE_TEXT}</p>}
            {error && busy === null && (
              <>
                <p className="text-error">{error.message}</p>
                <button
                  className={PRIMARY_BTN}
                  onClick={() => {
                    setError(null);
                    void finish('complete');
                  }}
                  type="button"
                >
                  Thử tổng hợp lại
                </button>
              </>
            )}
          </div>
        )}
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
        <p>Bạn chưa trả lời câu nào. Buổi sẽ chuyển sang trạng thái đã hủy:</p>
        <p>không tạo báo cáo, không hiện trong Lịch sử và không bị trừ vào lượt 3 buổi/ngày.</p>
      </ConfirmDialog>

      <ConfirmDialog
        confirmLabel="Kết thúc sớm"
        onCancel={() => setDialog(null)}
        onConfirm={() => void finish('early_exit')}
        open={dialog === 'end_early'}
        title="Kết thúc buổi sớm?"
      >
        <p>Các câu đã trả lời được giữ lại để chấm điểm, kể cả câu đang làm dở nếu đã có lượt trả lời được chấm.</p>
        <p>Các câu chưa làm phía sau tính là bỏ qua (0/0/0). Buổi chuyển sang trạng thái Kết thúc sớm kèm báo cáo.</p>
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
        <p>Đây là câu cuối và bạn chưa trả lời câu nào. Nếu bỏ qua, buổi sẽ bị hủy:</p>
        <p>không tạo báo cáo, không hiện trong Lịch sử và không bị trừ vào lượt 3 buổi/ngày.</p>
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
        className={`max-w-[85%] p-4 rounded-xl shadow-sm whitespace-pre-wrap ${
          isAi
            ? highlight
              ? 'bg-surface-container-lowest ring-2 ring-primary-container text-on-surface'
              : 'bg-surface-container-lowest text-on-surface'
            : 'bg-primary-container text-on-primary'
        }`}
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <p className="font-body-sm text-body-sm font-semibold opacity-80">{label}</p>
          {speak && (
            <button
              aria-label={speak.active ? 'Dừng đọc câu hỏi' : 'Đọc câu hỏi'}
              aria-pressed={speak.active}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                speak.active ? 'bg-primary-container text-on-primary' : 'text-primary hover:bg-surface-container'
              }`}
              onClick={speak.onToggle}
              title={speak.active ? 'Dừng đọc' : 'Đọc câu hỏi'}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">{speak.active ? 'stop' : 'volume_up'}</span>
            </button>
          )}
        </div>
        <p className="font-body-md text-body-md">{text}</p>
      </div>
    </div>
  );
}

export default InterviewPage;
