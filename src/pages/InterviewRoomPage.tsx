import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DEFAULT_ANSWER_SECONDS, remainingSeconds } from '../../shared/timer';
import type { AnswerSeconds, FlowVersion, InterviewLanguage, QuestionSource, SessionMode } from '../../shared/types';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { V2Alert, V2Badge, V2EmptyState } from '../components/v2/primitives';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useTimedRecorder } from '../hooks/useTimedRecorder';
import { apiFetch } from '../lib/api';
import { ApiClientError } from '../lib/apiClient';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
import {
  blobToBase64,
  formatCountdownMmSs,
  resolveShortcutAction,
  uploadWithAutoRetry,
} from '../lib/scene/recorderUtils';
import { InterviewPage } from './InterviewPage';

interface RoomQuestion {
  id: string;
  orderIndex: number;
  promptText: string | null;
  status: 'pending' | 'in_progress' | 'answered' | 'skipped' | 'ungraded';
  skillLabel: string | null;
  source: QuestionSource;
  hintUsed: boolean;
  hintText?: string | null;
  questionStartedAt: string | null;
  remainingSeconds: number | null;
}

interface RoomSessionView {
  session: {
    id: string;
    role: 'frontend' | 'backend' | 'fullstack' | 'mobile' | 'devops';
    level: 'intern' | 'fresher';
    mode: SessionMode;
    language: InterviewLanguage;
    targetQuestionCount: number;
    answeredCount: number;
    status: 'in_progress' | 'completed' | 'grading_failed' | 'cancelled';
    answerSeconds: AnswerSeconds;
    flowVersion: FlowVersion;
  };
  questions: RoomQuestion[];
}

interface InlineSolution {
  keyPoints: string[];
  sampleAnswer: string | null;
  hintUsed: boolean;
}

interface PracticeSolutionView extends InlineSolution {
  questionOrder: number;
  promptText: string;
  transcript: string;
  skippedShort: boolean;
  hasNextQuestion: boolean;
}

interface PendingUploadPayload {
  sessionQuestionId: string;
  clientAttemptId: string;
  audioBase64?: string;
  mimeType?: string;
  answerText?: string;
}

interface TimedAnswerApiResponse {
  turnId: string;
  outcome: 'next_question' | 'ready_to_finish' | 'skipped_short';
  transcript: string;
  answerSource: 'voice' | 'text';
  answeredCount: number;
  gradingDeferred?: boolean;
  nextQuestion?: {
    sessionQuestionId: string;
    orderIndex: number;
    promptText: string;
  };
  practiceSolution?: InlineSolution;
}

function generateAttemptUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Phòng phỏng vấn có giờ tối giản (Swiss Editorial Slate — không ảnh/video 3D):
 * - Vào thẳng câu hỏi → đếm chuẩn bị 3–2–1 → tự bật micro ghi âm trong 30/45/60 giây (hoặc gõ chữ dự phòng).
 * - Đọc câu hỏi thành tiếng bằng Web Speech API (🔊 Nghe câu hỏi / phím R).
 * - Chế độ Ôn tập: có sẵn 2 nút cạnh nhau ngay trước khi nộp — "Hiện gợi ý (H)" và "Hiện câu trả lời chi tiết (A)".
 * - Chế độ Thi thật: ẩn hoàn toàn gợi ý & đáp án trong suốt buổi.
 * - Phiên V2 cũ (flowVersion === 'v2') tự động fallback sang InterviewPage.
 */
export function InterviewRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<RoomSessionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Per-question runtime state
  const [prepCount, setPrepCount] = useState<number>(0);
  const [startedAtIso, setStartedAtIso] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(DEFAULT_ANSWER_SECONDS);
  const [paused, setPaused] = useState(false);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [hintMap, setHintMap] = useState<Record<string, string>>({});
  const [hintBusy, setHintBusy] = useState(false);
  const [inlineSolutionMap, setInlineSolutionMap] = useState<Record<string, InlineSolution>>({});
  const [solutionBusy, setSolutionBusy] = useState(false);
  const [practiceSolution, setPracticeSolution] = useState<PracticeSolutionView | null>(null);
  const [pendingUpload, setPendingUpload] = useState<PendingUploadPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [escHolding, setEscHolding] = useState(false);

  const autoExpiredQuestionIdRef = useRef<string | null>(null);
  const beginAnswerWindowRef = useRef<(sq: RoomQuestion) => Promise<void>>(async () => {});
  const finishStartedRef = useRef(false);
  const escHoldTimerRef = useRef<number | null>(null);
  const pausedOffsetMsRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const clockOffsetMsRef = useRef<number>(0);
  const activeQuestionIdRef = useRef<string | null>(null);
  const spokenQuestionIdRef = useRef<string | null>(null);

  const language: InterviewLanguage = data?.session.language ?? 'vi';
  const isPractice = data?.session.mode === 'practice';
  const limitSec = data?.session.answerSeconds ?? DEFAULT_ANSWER_SECONDS;

  const speech = useSpeechSynthesis(language);
  const recorder = useTimedRecorder();
  const { startRecording, pauseRecording, resumeRecording, stopAndCollect, cancelRecording } = recorder;
  const micStateRef = useRef(recorder.micState);
  useEffect(() => {
    micStateRef.current = recorder.micState;
  }, [recorder.micState]);

  const finishAndNavigate = useCallback(
    async (latestData: RoomSessionView | null) => {
      if (!id || finishStartedRef.current) return;
      finishStartedRef.current = true;
      cancelRecording();
      speech.stop();
      setFinishing(true);
      setFinishError(null);
      try {
        const answered = latestData?.session.answeredCount ?? 0;
        const target = latestData?.session.targetQuestionCount ?? 3;
        if (answered === 0) {
          await apiFetch(`/api/sessions/${id}/cancel`, { body: {} }).catch(() => undefined);
          navigate('/setup', { replace: true });
          return;
        }
        const mode = answered < target ? 'early_exit' : 'complete';
        await apiFetch(`/api/sessions/${id}/finish`, { body: { mode } });
        navigate(`/reports/${id}`, { replace: true });
      } catch (err) {
        finishStartedRef.current = false;
        setFinishing(false);
        setFinishError(err instanceof Error ? err.message : 'Không thể tổng hợp báo cáo.');
      }
    },
    [id, cancelRecording, speech, navigate]
  );

  const loadSession = useCallback(async (): Promise<RoomSessionView | null> => {
    if (!id) return null;
    try {
      const view = await apiFetch<RoomSessionView>(`/api/sessions/${id}`);
      setLoadError(null);
      if (view.session.status === 'cancelled') {
        navigate('/setup', { replace: true });
        return null;
      }
      if (view.session.status !== 'in_progress') {
        navigate(`/reports/${id}`, { replace: true });
        return null;
      }
      setData(view);

      // Hydrate restored practice hints on F5
      const restoredHints: Record<string, string> = {};
      for (const q of view.questions) {
        if (q.hintUsed && q.hintText) restoredHints[q.id] = q.hintText;
      }
      if (Object.keys(restoredHints).length > 0) {
        setHintMap((prev) => ({ ...restoredHints, ...prev }));
      }
      return view;
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không thể tải thông tin buổi phỏng vấn.');
      return null;
    }
  }, [id, navigate]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const view = await loadSession();
      if (!active || !view) return;
      if (!view.questions.some((q) => q.status === 'in_progress')) {
        void finishAndNavigate(view);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [loadSession, finishAndNavigate]);

  const currentQuestion = data?.questions.find((q) => q.status === 'in_progress') ?? null;
  const currentQuestionId = currentQuestion?.id ?? null;
  const currentQuestionStartedAt = currentQuestion?.questionStartedAt ?? null;
  const currentPromptText = currentQuestion?.promptText ?? null;
  const hasPracticeSolution = Boolean(practiceSolution);

  useEffect(() => {
    activeQuestionIdRef.current = currentQuestionId;
  }, [currentQuestionId]);

  // Auto-speak question prompt aloud when entering a new question (uses browser TTS with VI/EN voice guard)
  useEffect(() => {
    if (!currentQuestionId || !currentPromptText || hasPracticeSolution || finishing) return;
    if (spokenQuestionIdRef.current === currentQuestionId) return;
    spokenQuestionIdRef.current = currentQuestionId;
    if (speech.isSupported) {
      speech.toggle(`v3-${currentQuestionId}`, currentPromptText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionId, currentPromptText, hasPracticeSolution, finishing]);

  const beginAnswerWindow = useCallback(
    async (sq: RoomQuestion) => {
      if (!id) return;
      try {
        const res = await apiFetch<{
          questionStartedAt: string;
          remainingSeconds: number;
          expired: boolean;
        }>(`/api/sessions/${id}/start-question`, {
          body: { sessionQuestionId: sq.id },
        });
        if (activeQuestionIdRef.current !== sq.id) return;
        const expectedServerNowMs =
          Date.parse(res.questionStartedAt) + Math.max(0, limitSec - res.remainingSeconds) * 1000;
        clockOffsetMsRef.current = Number.isFinite(expectedServerNowMs) ? expectedServerNowMs - Date.now() : 0;
        pausedOffsetMsRef.current = 0;
        pauseStartedAtRef.current = null;
        setPaused(false);
        setStartedAtIso(res.questionStartedAt);
        setRemainingSec(res.remainingSeconds);
        if (res.expired && !isPractice) {
          await apiFetch(`/api/sessions/${id}/skip`, {
            body: { sessionQuestionId: sq.id, confirmCancelIfEmpty: true },
          }).catch(() => undefined);
          const refreshed = await loadSession();
          if (refreshed && !refreshed.questions.some((q) => q.status === 'in_progress')) {
            void finishAndNavigate(refreshed);
          }
          return;
        }
        await startRecording();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể bắt đầu tính giờ câu hỏi.');
      }
    },
    [id, isPractice, limitSec, loadSession, startRecording, finishAndNavigate]
  );

  useEffect(() => {
    beginAnswerWindowRef.current = beginAnswerWindow;
  }, [beginAnswerWindow]);

  // 3-2-1 prep countdown (or immediate resume on F5 if questionStartedAt already exists)
  useEffect(() => {
    if (!currentQuestionId || hasPracticeSolution || finishing) return;
    const sqSnapshot = currentQuestion;
    if (!sqSnapshot) return;
    autoExpiredQuestionIdRef.current = null;

    let cancelled = false;
    let t1: number | undefined;
    let t2: number | undefined;
    let t3: number | undefined;

    if (currentQuestionStartedAt) {
      t1 = window.setTimeout(() => {
        if (!cancelled) {
          setPrepCount(0);
          void beginAnswerWindowRef.current(sqSnapshot);
        }
      }, 0);
    } else {
      t1 = window.setTimeout(() => {
        if (cancelled) return;
        setPrepCount(3);
        t2 = window.setTimeout(() => {
          if (cancelled) return;
          setPrepCount(2);
          t3 = window.setTimeout(() => {
            if (cancelled) return;
            setPrepCount(1);
            t1 = window.setTimeout(() => {
              if (cancelled) return;
              setPrepCount(0);
              void beginAnswerWindowRef.current(sqSnapshot);
            }, 900);
          }, 900);
        }, 900);
      }, 0);
    }

    return () => {
      cancelled = true;
      if (t1 !== undefined) window.clearTimeout(t1);
      if (t2 !== undefined) window.clearTimeout(t2);
      if (t3 !== undefined) window.clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionId, currentQuestionStartedAt, hasPracticeSolution, finishing]);

  const executeUpload = useCallback(
    async (payload: PendingUploadPayload, sqForCard: RoomQuestion) => {
      if (!id) return;
      setBusy(true);
      setActionError(null);
      try {
        const res = await uploadWithAutoRetry(
          () =>
            apiFetch<TimedAnswerApiResponse>(`/api/sessions/${id}/answer-audio`, {
              body: payload,
            }),
          2,
          500
        );
        setPendingUpload(null);
        setDraftAnswer('');
        setStartedAtIso(null);
        setPaused(false);

        if (isPractice && res.practiceSolution) {
          setPracticeSolution({
            questionOrder: sqForCard.orderIndex,
            promptText: sqForCard.promptText ?? '',
            transcript: res.transcript,
            skippedShort: res.outcome === 'skipped_short',
            keyPoints: res.practiceSolution.keyPoints,
            sampleAnswer: res.practiceSolution.sampleAnswer,
            hintUsed: res.practiceSolution.hintUsed,
            hasNextQuestion: Boolean(res.nextQuestion),
          });
          await loadSession();
        } else if (res.outcome === 'ready_to_finish' || !res.nextQuestion) {
          const refreshed = await loadSession();
          void finishAndNavigate(refreshed);
        } else {
          await loadSession();
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.code === 'ANSWER_SUBMISSION_LATE') {
          setPendingUpload(null);
          setDraftAnswer('');
          setStartedAtIso(null);
          const refreshed = await loadSession();
          if (refreshed && !refreshed.questions.some((q) => q.status === 'in_progress')) {
            void finishAndNavigate(refreshed);
          }
          return;
        }
        const msg = err instanceof Error ? err.message : 'Gửi câu trả lời thất bại sau 2 lần thử lại.';
        setPendingUpload(payload);
        setActionError(`${msg} Câu trả lời của bạn vẫn được giữ an toàn — bấm "Thử gửi lại".`);
      } finally {
        setBusy(false);
      }
    },
    [id, isPractice, loadSession, finishAndNavigate]
  );

  const handleSubmitCurrent = useCallback(async () => {
    if (!id || !currentQuestion || busy || practiceSolution || prepCount > 0) return;
    if (pendingUpload) {
      await executeUpload(pendingUpload, currentQuestion);
      return;
    }
    speech.stop();
    const attemptId = generateAttemptUuid();

    if (micStateRef.current === 'recording' || micStateRef.current === 'paused') {
      const recorded = await stopAndCollect();
      if (recorded) {
        const audioBase64 = await blobToBase64(recorded.blob);
        await executeUpload(
          {
            sessionQuestionId: currentQuestion.id,
            clientAttemptId: attemptId,
            audioBase64,
            mimeType: recorded.mimeType,
          },
          currentQuestion
        );
        return;
      }
    }

    await executeUpload(
      {
        sessionQuestionId: currentQuestion.id,
        clientAttemptId: attemptId,
        answerText: draftAnswer,
      },
      currentQuestion
    );
  }, [
    id,
    currentQuestion,
    busy,
    practiceSolution,
    prepCount,
    pendingUpload,
    speech,
    stopAndCollect,
    draftAnswer,
    executeUpload,
  ]);

  // Server-synced countdown tick (pause only in Practice mode)
  useEffect(() => {
    if (!startedAtIso || practiceSolution || busy || pendingUpload || finishing) return;

    if (paused && isPractice) {
      if (pauseStartedAtRef.current === null) {
        pauseStartedAtRef.current = Date.now();
        pauseRecording();
      }
      return;
    }

    if (pauseStartedAtRef.current !== null) {
      pausedOffsetMsRef.current += Date.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
      resumeRecording();
    }

    const tick = () => {
      const effectiveNow = Date.now() + clockOffsetMsRef.current - pausedOffsetMsRef.current;
      const rem = remainingSeconds(startedAtIso, limitSec, effectiveNow);
      setRemainingSec(rem);
      if (rem <= 0 && currentQuestion && autoExpiredQuestionIdRef.current !== currentQuestion.id) {
        autoExpiredQuestionIdRef.current = currentQuestion.id;
        void handleSubmitCurrent();
      }
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [
    startedAtIso,
    limitSec,
    paused,
    isPractice,
    practiceSolution,
    busy,
    pendingUpload,
    finishing,
    currentQuestion,
    pauseRecording,
    resumeRecording,
    handleSubmitCurrent,
  ]);

  const handleRequestHint = useCallback(async () => {
    if (!id || !currentQuestion || !isPractice || hintBusy || hintMap[currentQuestion.id]) return;
    setHintBusy(true);
    try {
      const res = await apiFetch<{ hintText: string }>(`/api/sessions/${id}/hint`, {
        body: { sessionQuestionId: currentQuestion.id },
      });
      setHintMap((prev) => ({ ...prev, [currentQuestion.id]: res.hintText }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể tải gợi ý.');
    } finally {
      setHintBusy(false);
    }
  }, [id, currentQuestion, isPractice, hintBusy, hintMap]);

  const handleRequestInlineSolution = useCallback(async () => {
    if (!id || !currentQuestion || !isPractice || solutionBusy || inlineSolutionMap[currentQuestion.id]) return;
    setSolutionBusy(true);
    try {
      const sol = await apiFetch<InlineSolution>(
        `/api/sessions/${id}/solution?sessionQuestionId=${currentQuestion.id}`
      );
      setInlineSolutionMap((prev) => ({ ...prev, [currentQuestion.id]: sol }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể tải câu trả lời chi tiết.');
    } finally {
      setSolutionBusy(false);
    }
  }, [id, currentQuestion, isPractice, solutionBusy, inlineSolutionMap]);

  const handleSkipQuestion = useCallback(async () => {
    if (!id || !currentQuestion || busy || practiceSolution) return;
    speech.stop();
    cancelRecording();
    setBusy(true);
    setActionError(null);
    setPendingUpload(null);
    try {
      const res = await apiFetch<{ outcome: string }>(`/api/sessions/${id}/skip`, {
        body: { sessionQuestionId: currentQuestion.id, confirmCancelIfEmpty: true },
      });
      setDraftAnswer('');
      setStartedAtIso(null);
      setPaused(false);
      if (res.outcome === 'cancelled') {
        navigate('/setup', { replace: true });
        return;
      }
      if (isPractice) {
        try {
          const sol = await apiFetch<InlineSolution>(
            `/api/sessions/${id}/solution?sessionQuestionId=${currentQuestion.id}`
          );
          setPracticeSolution({
            questionOrder: currentQuestion.orderIndex,
            promptText: currentQuestion.promptText ?? '',
            transcript: '',
            skippedShort: true,
            keyPoints: sol.keyPoints,
            sampleAnswer: sol.sampleAnswer,
            hintUsed: sol.hintUsed,
            hasNextQuestion: res.outcome !== 'ready_to_finish',
          });
          await loadSession();
          return;
        } catch {
          // fallback: advance directly
        }
      }
      const refreshed = await loadSession();
      if (res.outcome === 'ready_to_finish' || (refreshed && !refreshed.questions.some((q) => q.status === 'in_progress'))) {
        void finishAndNavigate(refreshed);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể bỏ qua câu hỏi.');
    } finally {
      setBusy(false);
    }
  }, [id, currentQuestion, busy, practiceSolution, speech, cancelRecording, navigate, isPractice, loadSession, finishAndNavigate]);

  const handleAdvanceFromPracticeSolution = useCallback(() => {
    if (!practiceSolution) return;
    const hasNext = practiceSolution.hasNextQuestion;
    setPracticeSolution(null);
    if (!hasNext) {
      void finishAndNavigate(data);
    }
  }, [practiceSolution, finishAndNavigate, data]);

  const handleSpeakQuestion = useCallback(() => {
    if (!currentQuestion?.promptText) return;
    speech.toggle(`v3-${currentQuestion.id}`, currentQuestion.promptText);
  }, [currentQuestion, speech]);

  // Keyboard shortcuts: Enter, H (hint), A (detailed answer), S (skip), R (read aloud), P (pause), Esc held 1s
  useEffect(() => {
    const mode = data?.session.mode ?? 'exam';
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmExit) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === 'textarea' || tag === 'input';

      if (e.key === 'Escape') {
        if (!e.repeat && escHoldTimerRef.current === null) {
          setEscHolding(true);
          escHoldTimerRef.current = window.setTimeout(() => {
            setEscHolding(false);
            escHoldTimerRef.current = null;
            setConfirmExit(true);
          }, 1000);
        }
        return;
      }

      if (isTyping && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void handleSubmitCurrent();
        return;
      }

      const action = resolveShortcutAction({
        key: e.key,
        mode,
        stage: 'question',
        isTyping,
      });
      if (!action) return;
      e.preventDefault();
      switch (action) {
        case 'submit':
          if (practiceSolution) handleAdvanceFromPracticeSolution();
          else void handleSubmitCurrent();
          break;
        case 'hint':
          void handleRequestHint();
          break;
        case 'solution':
          void handleRequestInlineSolution();
          break;
        case 'skip':
          void handleSkipQuestion();
          break;
        case 'speak':
          handleSpeakQuestion();
          break;
        case 'pause':
          if (mode === 'practice') setPaused((p) => !p);
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEscHolding(false);
        if (escHoldTimerRef.current !== null) {
          window.clearTimeout(escHoldTimerRef.current);
          escHoldTimerRef.current = null;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (escHoldTimerRef.current !== null) window.clearTimeout(escHoldTimerRef.current);
    };
  }, [
    confirmExit,
    data?.session.mode,
    practiceSolution,
    handleAdvanceFromPracticeSolution,
    handleSubmitCurrent,
    handleRequestHint,
    handleRequestInlineSolution,
    handleSkipQuestion,
    handleSpeakQuestion,
  ]);

  const handleConfirmExit = async () => {
    if (!id || !data) return;
    setConfirmExit(false);
    await finishAndNavigate(data);
  };

  if (data && data.session.flowVersion === 'v2') {
    return <InterviewPage />;
  }

  if (loadError) {
    return (
      <AppLayout>
        <div className="max-w-lg mx-auto px-4 py-12">
          <V2EmptyState
            title="Không thể mở buổi phỏng vấn"
            description={loadError}
            action={
              <Link className="dm-btn-primary" to="/setup">
                Về màn Thiết lập
              </Link>
            }
          />
        </div>
      </AppLayout>
    );
  }

  if (!data || finishing) {
    return (
      <AppLayout>
        <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-3" aria-busy="true">
          <div className="h-9 w-9 mx-auto rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <p className="text-sm text-ink-secondary">
            {finishing ? 'Đang tổng hợp điểm số và bảng kết quả...' : 'Đang chuẩn bị câu hỏi phỏng vấn...'}
          </p>
        </div>
      </AppLayout>
    );
  }

  const totalQuestions = data.session.targetQuestionCount;
  const activeHint = currentQuestion ? hintMap[currentQuestion.id] ?? null : null;
  const activeInlineSolution = currentQuestion ? inlineSolutionMap[currentQuestion.id] ?? null : null;
  const timerTone =
    remainingSec <= 10
      ? 'text-danger border-danger/40 bg-danger-subtle'
      : remainingSec <= 15
        ? 'text-warning border-warning/40 bg-warning-subtle'
        : 'text-practice border-practice/40 bg-practice-subtle';

  return (
    <AppLayout>
      <div
        className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5"
        data-testid="v3-interview-room"
      >
        {/* Top Session Progress Bar */}
        <div className="dm-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <V2Badge tone={isPractice ? 'practice' : 'exam'}>{isPractice ? 'Ôn tập' : 'Thi thật'}</V2Badge>
              <V2Badge tone="neutral">{language.toUpperCase()}</V2Badge>
              <span className="text-xs text-ink-secondary font-medium">
                {ROLE_LABELS[data.session.role]} · {LEVEL_LABELS[data.session.level]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {escHolding ? (
                <span className="text-xs text-warning font-medium">Giữ Esc 1 giây để kết thúc...</span>
              ) : null}
              <V2Badge tone="neutral">
                Đã trả lời {data.session.answeredCount}/{totalQuestions}
              </V2Badge>
              <button
                type="button"
                data-testid="exit-session-btn"
                aria-label="Kết thúc buổi phỏng vấn (giữ phím Esc 1 giây)"
                disabled={busy}
                onClick={() => setConfirmExit(true)}
                className="min-h-[36px] rounded-md border border-danger/40 bg-danger-subtle px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger/15 transition-colors"
              >
                Kết thúc buổi
              </button>
            </div>
          </div>

          <div className="w-full bg-surface-subtle rounded-full h-2 overflow-hidden border border-hairline">
            <div
              className="bg-accent h-full rounded-full transition-all duration-300"
              style={{ width: `${(data.session.answeredCount / totalQuestions) * 100}%` }}
            />
          </div>
        </div>

        {finishError ? (
          <V2Alert
            tone="danger"
            title="Chưa tổng hợp được báo cáo"
            message={finishError}
            action={
              <button type="button" onClick={() => void finishAndNavigate(data)} className="dm-btn-primary">
                Thử tổng hợp lại
              </button>
            }
          />
        ) : null}

        {/* Post-submit Practice Solution Card */}
        {practiceSolution ? (
          <section
            data-testid="practice-solution-card"
            aria-label="Lời giải tham khảo chế độ Ôn tập"
            className="dm-card p-5 sm:p-7 space-y-5 border-practice/30"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-practice">
                  Lời giải · Câu {practiceSolution.questionOrder}/{totalQuestions}
                </span>
                {practiceSolution.hintUsed ? <V2Badge tone="warning">Đã dùng gợi ý</V2Badge> : null}
                {practiceSolution.skippedShort ? <V2Badge tone="neutral">Đã bỏ qua / chưa đủ ý</V2Badge> : null}
              </div>
              <V2Badge tone="practice">Ôn tập</V2Badge>
            </div>

            <h1 className="text-lg sm:text-xl font-semibold text-ink">{practiceSolution.promptText}</h1>

            {practiceSolution.transcript ? (
              <div className="rounded-lg border border-hairline bg-surface-subtle p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Bản chép lời của bạn
                </p>
                <p className="text-sm text-ink whitespace-pre-wrap">{practiceSolution.transcript}</p>
              </div>
            ) : null}

            <div className="rounded-lg border border-practice/30 bg-practice-subtle/50 p-4 space-y-3">
              <h2 className="text-sm font-semibold text-practice">Lời giải &amp; các ý chính cần đạt</h2>
              {practiceSolution.sampleAnswer ? (
                <p className="text-sm text-ink leading-relaxed">{practiceSolution.sampleAnswer}</p>
              ) : null}
              {practiceSolution.keyPoints.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-ink list-disc pl-5">
                  {practiceSolution.keyPoints.map((kp, idx) => (
                    <li key={idx}>{kp}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="next-question-btn"
                onClick={handleAdvanceFromPracticeSolution}
                className="dm-btn-accent"
              >
                {practiceSolution.hasNextQuestion ? 'Câu tiếp (Enter) →' : 'Xem bảng kết quả →'}
              </button>
            </div>
          </section>
        ) : currentQuestion ? (
          /* Main Clean Question Card */
          <section
            data-testid="tv-question-screen"
            aria-label={`Câu hỏi ${currentQuestion.orderIndex}/${totalQuestions}`}
            className="dm-card p-5 sm:p-7 space-y-5"
          >
            {/* Header: Question index, Skill, AI badge, Countdown timer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                  Câu {currentQuestion.orderIndex}/{totalQuestions}
                </span>
                {currentQuestion.skillLabel ? (
                  <V2Badge tone="neutral">{currentQuestion.skillLabel}</V2Badge>
                ) : null}
                {currentQuestion.source === 'ai_generated' ? (
                  <V2Badge tone="ai">Câu do AI tạo</V2Badge>
                ) : null}
                {(activeHint || currentQuestion.hintUsed) && isPractice ? (
                  <V2Badge tone="warning">Đã dùng gợi ý</V2Badge>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="speak-btn"
                  aria-label="Nghe đọc câu hỏi (phím R)"
                  disabled={!speech.isSupported}
                  onClick={handleSpeakQuestion}
                  className="min-h-[36px] rounded-md border border-hairline-strong bg-card px-3 py-1 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-40"
                >
                  {speech.speakingKey ? '⏹ Dừng đọc (R)' : '🔊 Nghe câu hỏi (R)'}
                </button>
                <div
                  data-testid="answer-timer"
                  data-remaining-sec={String(remainingSec)}
                  role="timer"
                  aria-label={`Thời gian còn lại ${remainingSec} giây`}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-sm font-bold ${timerTone}`}
                >
                  <span>{paused && isPractice ? 'TẠM DỪNG' : formatCountdownMmSs(remainingSec)}</span>
                </div>
              </div>
            </div>

            {/* Question prompt */}
            <h1 className="text-lg sm:text-2xl font-semibold text-ink leading-snug">
              {currentQuestion.promptText}
            </h1>

            {/* Practice-only side-by-side Hint & Detailed Solution buttons (available BEFORE submitting) */}
            {isPractice ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="hint-btn"
                    aria-label="Hiện gợi ý câu hỏi (phím H)"
                    disabled={hintBusy || Boolean(activeHint)}
                    onClick={() => void handleRequestHint()}
                    className="min-h-[38px] rounded-md border border-warning/50 bg-warning-subtle px-3.5 py-1.5 text-xs sm:text-sm font-medium text-warning hover:bg-warning/15 disabled:opacity-55 transition-colors"
                  >
                    {hintBusy ? 'Đang tải gợi ý...' : activeHint ? '✓ Đã hiện gợi ý' : '💡 Hiện gợi ý (H)'}
                  </button>
                  <button
                    type="button"
                    data-testid="solution-btn"
                    aria-label="Hiện câu trả lời chi tiết (phím A)"
                    disabled={solutionBusy || Boolean(activeInlineSolution)}
                    onClick={() => void handleRequestInlineSolution()}
                    className="min-h-[38px] rounded-md border border-practice/50 bg-practice-subtle px-3.5 py-1.5 text-xs sm:text-sm font-medium text-practice hover:bg-practice/15 disabled:opacity-55 transition-colors"
                  >
                    {solutionBusy
                      ? 'Đang tải đáp án...'
                      : activeInlineSolution
                        ? '✓ Đã hiện câu trả lời chi tiết'
                        : '📖 Hiện câu trả lời chi tiết (A)'}
                  </button>
                </div>

                {activeHint || activeInlineSolution ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeHint ? (
                      <div
                        role="region"
                        aria-label="Gợi ý câu hỏi"
                        data-testid="v3-hint-box"
                        className="rounded-lg border border-warning/40 bg-warning-subtle/70 p-4 space-y-1"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-warning">Gợi ý nhanh</p>
                        <p className="text-sm text-ink leading-relaxed">{activeHint}</p>
                      </div>
                    ) : null}

                    {activeInlineSolution ? (
                      <div
                        role="region"
                        aria-label="Câu trả lời chi tiết"
                        data-testid="v3-inline-solution-box"
                        className={`rounded-lg border border-practice/40 bg-practice-subtle/60 p-4 space-y-2 ${
                          activeHint ? '' : 'md:col-span-2'
                        }`}
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-practice">
                          Câu trả lời chi tiết &amp; ý chính cần đạt
                        </p>
                        {activeInlineSolution.sampleAnswer ? (
                          <p className="text-sm text-ink leading-relaxed">{activeInlineSolution.sampleAnswer}</p>
                        ) : null}
                        {activeInlineSolution.keyPoints.length > 0 ? (
                          <ul className="space-y-1 text-sm text-ink list-disc pl-5">
                            {activeInlineSolution.keyPoints.map((kp, idx) => (
                              <li key={idx}>{kp}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* 3-2-1 Prep Countdown */}
            {prepCount > 0 ? (
              <div
                data-testid="prep-countdown"
                role="status"
                aria-live="assertive"
                className="rounded-xl border border-accent/30 bg-accent-subtle/60 p-6 text-center space-y-1.5"
              >
                <p className="text-xs uppercase tracking-wider text-accent font-semibold">Chuẩn bị bật micro trong</p>
                <p className="font-mono text-5xl font-bold text-ink">{prepCount}</p>
              </div>
            ) : null}

            {/* Error & Retry banner */}
            {actionError ? (
              <V2Alert
                tone="danger"
                title="Gửi câu trả lời chưa thành công"
                message={actionError}
                action={
                  pendingUpload ? (
                    <button
                      type="button"
                      data-testid="retry-upload-btn"
                      disabled={busy}
                      onClick={() => void executeUpload(pendingUpload, currentQuestion)}
                      className="dm-btn-accent"
                    >
                      {busy ? 'Đang thử lại...' : 'Thử gửi lại'}
                    </button>
                  ) : undefined
                }
              />
            ) : null}

            {/* Voice Recorder OR Text Fallback */}
            {prepCount === 0 ? (
              recorder.micState === 'text_fallback' ? (
                <div className="space-y-2" data-testid="text-fallback-box">
                  {recorder.micNotice ? <p className="text-xs text-warning font-medium">{recorder.micNotice}</p> : null}
                  <label htmlFor="v3-text-fallback" className="block text-xs font-medium text-ink-secondary">
                    Nhập câu trả lời bằng bàn phím (Ctrl+Enter hoặc bấm &ldquo;Trả lời xong&rdquo;)
                  </label>
                  <textarea
                    id="v3-text-fallback"
                    data-testid="text-fallback-input"
                    rows={5}
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    disabled={busy || (paused && isPractice)}
                    placeholder="Trình bày câu trả lời kỹ thuật của bạn (≥ 10 ký tự để được chấm điểm)..."
                    className="dm-input min-h-[120px] resize-y"
                  />
                </div>
              ) : (
                <div data-testid="mic-meter" className="rounded-xl border border-hairline-strong bg-surface-subtle p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          paused && isPractice ? 'bg-warning' : 'bg-danger animate-pulse'
                        }`}
                      />
                      <span className="text-xs sm:text-sm font-semibold text-ink">
                        {busy
                          ? 'Đang gửi & chép lời câu trả lời...'
                          : paused && isPractice
                            ? 'Đã tạm dừng ghi âm'
                            : 'Đang ghi âm câu trả lời của bạn...'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        recorder.switchToTextFallback('Đã chuyển sang chế độ gõ chữ theo yêu cầu của bạn.')
                      }
                      className="text-xs text-ink-secondary hover:text-ink underline"
                    >
                      Chuyển sang gõ chữ
                    </button>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-strong overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all duration-100"
                      style={{ width: `${Math.max(8, Math.round(recorder.volumeLevel * 100))}%` }}
                    />
                  </div>
                </div>
              )
            ) : null}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="answer-done-btn"
                  aria-label="Trả lời xong và sang câu tiếp (phím Enter)"
                  disabled={busy || prepCount > 0}
                  onClick={() => void handleSubmitCurrent()}
                  className="dm-btn-accent"
                >
                  {busy ? 'Đang gửi...' : 'Trả lời xong (Enter)'}
                </button>

                {isPractice ? (
                  <button
                    type="button"
                    data-testid="pause-btn"
                    aria-label="Tạm dừng hoặc tiếp tục đồng hồ (phím P)"
                    disabled={busy || prepCount > 0}
                    onClick={() => setPaused((p) => !p)}
                    className="dm-btn-outline"
                  >
                    {paused ? 'Tiếp tục (P)' : 'Tạm dừng (P)'}
                  </button>
                ) : null}

                <button
                  type="button"
                  data-testid="skip-btn"
                  aria-label="Bỏ qua câu hỏi hiện tại (phím S)"
                  disabled={busy}
                  onClick={() => void handleSkipQuestion()}
                  className="dm-btn-outline"
                >
                  Bỏ qua (S)
                </button>
              </div>
            </div>
          </section>
        ) : null}
      </div>

      <ConfirmDialog
        confirmLabel={data.session.answeredCount === 0 ? 'Hủy buổi' : 'Kết thúc buổi'}
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => void handleConfirmExit()}
        open={confirmExit}
        title={data.session.answeredCount === 0 ? 'Hủy buổi phỏng vấn?' : 'Kết thúc buổi phỏng vấn sớm?'}
        tone={data.session.answeredCount === 0 ? 'danger' : 'primary'}
      >
        <p>
          {data.session.answeredCount === 0
            ? 'Bạn chưa trả lời câu nào. Buổi sẽ bị hủy và không tạo báo cáo.'
            : 'Các câu đã trả lời sẽ được tổng hợp vào bảng kết quả ngay sau đây.'}
        </p>
      </ConfirmDialog>
    </AppLayout>
  );
}
