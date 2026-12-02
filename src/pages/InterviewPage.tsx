import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { MIN_ANSWER_LENGTH, SLOW_AI_NOTICE_MS, SLOW_AI_NOTICE_TEXT } from '../constants/setup';
import { apiFetch } from '../lib/api';
import { ApiClientError } from '../lib/apiClient';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
import {
  deriveInterviewPosition,
  validateAnswerText,
  type AnswerResponse,
  type InterviewPosition,
  type SessionView,
} from '../lib/viewModels';

type Busy = null | 'answer' | 'finish';

export function InterviewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [view, setView] = useState<SessionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<ApiClientError | Error | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const finishing = useRef(false);

  const loadSession = useCallback(
    () =>
      apiFetch<SessionView>(`/api/sessions/${id}`).then(
        (data) => {
          setView(data);
          setLoadError(null);
        },
        (e: unknown) => setLoadError(e instanceof Error ? e.message : 'Không tải được buổi phỏng vấn.')
      ),
    [id]
  );

  useEffect(() => {
    let active = true;
    apiFetch<SessionView>(`/api/sessions/${id}`).then(
      (data) => active && setView(data),
      (e: unknown) => active && setLoadError(e instanceof Error ? e.message : 'Không tải được buổi phỏng vấn.')
    );
    return () => {
      active = false;
    };
  }, [id]);

  // Thông báo "AI đang xử lý lâu hơn bình thường" sau 8 giây (AC-17).
  useEffect(() => {
    if (busy === null) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_AI_NOTICE_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  const position: InterviewPosition | null = view ? deriveInterviewPosition(view) : null;

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    setBusy('finish');
    setError(null);
    try {
      await apiFetch(`/api/sessions/${id}/finish`, { body: { mode: 'complete' } });
      navigate(`/reports/${id}`, { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Không thể tổng hợp báo cáo.'));
      setBusy(null);
      finishing.current = false;
    }
  }, [id, navigate]);

  useEffect(() => {
    if (!position) return;
    if (position.kind === 'finished') navigate(`/reports/${id}`, { replace: true });
    if (position.kind === 'ready_to_finish' && !finishing.current && error === null) void finish();
  }, [position, id, navigate, finish, error]);

  const send = async (retryTurnId?: string) => {
    if (!position || position.kind !== 'answering') return;
    if (!retryTurnId) {
      const invalid = validateAnswerText(answer, MIN_ANSWER_LENGTH);
      if (invalid) {
        setInlineError(invalid);
        return;
      }
    }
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
        void finish();
        return;
      }
      await loadSession();
    } catch (e) {
      setBusy(null);
      // Câu trả lời đã được lưu trước khi chấm: tải lại để hiện lượt đang chờ và nút "Thử lại".
      setError(e instanceof Error ? e : new Error('Đã có lỗi xảy ra.'));
      if (e instanceof ApiClientError && e.code === 'ANSWER_TOO_SHORT') {
        setInlineError(e.message);
        setError(null);
        return;
      }
      setAnswer('');
      await loadSession();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send();
  };

  if (loadError) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto px-4 py-10">
          <div className="p-4 rounded-xl bg-error-container text-on-error-container" role="alert">
            {loadError}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!view || !position) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto px-4 py-10 text-on-surface-variant" role="status">
          Đang tải buổi phỏng vấn...
        </div>
      </AppLayout>
    );
  }

  const { session } = view;

  return (
    <AppLayout>
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {ROLE_LABELS[session.role]} · {LEVEL_LABELS[session.level]}
            </p>
            <h1 className="font-headline-md text-headline-md text-on-surface">
              {position.kind === 'answering'
                ? `Câu ${position.questionNumber}/${position.totalQuestions}`
                : 'Đang tổng hợp báo cáo'}
            </h1>
          </div>
          <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-body-sm text-body-sm">
            Đã trả lời {session.answeredCount}/{session.targetQuestionCount} câu
          </span>
        </div>

        <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
          <div
            className="bg-primary-container h-full rounded-full transition-all duration-500"
            style={{ width: `${(session.answeredCount / session.targetQuestionCount) * 100}%` }}
          ></div>
        </div>

        {position.kind === 'answering' && (
          <>
            <div className="space-y-3">
              {position.completedTurns.map((t) => (
                <div className="space-y-2" key={t.id}>
                  <Bubble who="ai" label={t.promptType === 'main' ? 'Câu hỏi' : 'Follow-up'} text={t.promptText} />
                  <Bubble who="user" label="Bạn" text={t.userAnswer} />
                </div>
              ))}
              <Bubble
                who="ai"
                label={position.currentPromptType === 'main' ? 'Câu hỏi' : 'Follow-up'}
                text={position.currentPrompt}
                highlight
              />
              {position.pendingTurn && <Bubble who="user" label="Bạn (đã lưu)" text={position.pendingTurn.userAnswer} />}
            </div>

            {busy === 'answer' && (
              <div className="p-3 rounded-lg bg-surface-container-low text-on-surface-variant" role="status">
                AI đang đọc câu trả lời của bạn...
                {slow && <span className="block mt-1 font-semibold">{SLOW_AI_NOTICE_TEXT}</span>}
              </div>
            )}

            {error && busy === null && (
              <div className="p-3 rounded-lg bg-error-container text-on-error-container space-y-2" role="alert">
                <p>{error.message}</p>
              </div>
            )}

            {position.pendingTurn ? (
              <div className="flex flex-wrap gap-3">
                <button
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary disabled:opacity-60"
                  disabled={busy !== null}
                  onClick={() => void send(position.pendingTurn?.id)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                  Thử lại
                </button>
              </div>
            ) : (
              <form className="space-y-3" onSubmit={handleSubmit}>
                <label className="sr-only" htmlFor="answerInput">
                  Câu trả lời của bạn
                </label>
                <textarea
                  className="w-full min-h-[180px] p-4 rounded-xl bg-surface-container-lowest shadow-sm focus:outline-none focus:shadow-md font-body-md text-body-md text-on-surface"
                  disabled={busy !== null}
                  id="answerInput"
                  maxLength={10000}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    if (inlineError) setInlineError(null);
                  }}
                  placeholder="Nhập câu trả lời (tiếng Việt, tiếng Anh hoặc kết hợp)..."
                  value={answer}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {answer.trim().length} ký tự (tối thiểu {MIN_ANSWER_LENGTH})
                  </span>
                  <button
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    disabled={busy !== null}
                    type="submit"
                  >
                    {busy === 'answer' ? 'Đang gửi...' : 'Gửi câu trả lời'}
                    <span className="material-symbols-outlined text-[18px]">send</span>
                  </button>
                </div>
                {inlineError && (
                  <p className="font-body-sm text-body-sm text-error" role="alert">
                    {inlineError}
                  </p>
                )}
              </form>
            )}
          </>
        )}

        {position.kind !== 'answering' && (
          <div className="p-4 rounded-xl bg-surface-container-low text-on-surface space-y-3" role="status">
            {busy === 'finish' && <p>Đang tổng hợp báo cáo cuối buổi...</p>}
            {busy === 'finish' && slow && <p className="font-semibold">{SLOW_AI_NOTICE_TEXT}</p>}
            {error && busy === null && (
              <>
                <p className="text-error">{error.message}</p>
                <button
                  className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary"
                  onClick={() => {
                    setError(null);
                    void finish();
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
    </AppLayout>
  );
}

function Bubble({ who, label, text, highlight = false }: { who: 'ai' | 'user'; label: string; text: string; highlight?: boolean }) {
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
        <p className="font-body-sm text-body-sm font-semibold opacity-80 mb-1">{label}</p>
        <p className="font-body-md text-body-md">{text}</p>
      </div>
    </div>
  );
}

export default InterviewPage;
