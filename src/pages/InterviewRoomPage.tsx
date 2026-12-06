import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DEFAULT_ANSWER_SECONDS, remainingSeconds } from '../../shared/timer';
import type { AnswerSeconds, FlowVersion, InterviewLanguage, QuestionSource, SessionMode } from '../../shared/types';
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
import {
  DEFAULT_SCENE_MANIFEST,
  getOfficeBackdropUrl,
  getSceneClipConfig,
  loadSceneManifest,
  type SceneManifest,
} from '../lib/scene/sceneAssets';
import { createInitialSceneState, sceneReducer, shouldPreloadOutro } from '../lib/scene/sceneMachine';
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
    role: keyof typeof ROLE_LABELS;
    level: keyof typeof LEVEL_LABELS;
    mode: SessionMode;
    language: InterviewLanguage;
    selectedSkills: string[];
    targetQuestionCount: number;
    answerSeconds: AnswerSeconds | null;
    flowVersion: FlowVersion;
    status: 'in_progress' | 'completed' | 'ended_early' | 'grading_failed' | 'cancelled';
    answeredCount: number;
  };
  questions: RoomQuestion[];
}

interface PracticeSolutionView {
  questionOrder: number;
  promptText: string;
  transcript: string;
  skippedShort: boolean;
  keyPoints: string[];
  sampleAnswer: string | null;
  hintUsed: boolean;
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
  turnId: string | null;
  outcome: 'next_question' | 'ready_to_finish' | 'skipped_short';
  transcript: string;
  answeredCount: number;
  nextQuestion?: { orderIndex: number };
  practiceSolution?: {
    keyPoints: string[];
    sampleAnswer: string | null;
    hintUsed: boolean;
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function generateAttemptUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function InterviewRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<RoomSessionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<SceneManifest>(DEFAULT_SCENE_MANIFEST);
  const [scene, dispatch] = useReducer(sceneReducer, createInitialSceneState(5));
  const [subtitleState, setSubtitleState] = useState<{ kind: string; idx: number }>({ kind: 'intro', idx: 0 });

  // Per-question runtime state
  const [prepCount, setPrepCount] = useState<number>(0);
  const [startedAtIso, setStartedAtIso] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(DEFAULT_ANSWER_SECONDS);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [hintMap, setHintMap] = useState<Record<string, string>>({});
  const [hintBusy, setHintBusy] = useState(false);
  const [practiceSolution, setPracticeSolution] = useState<PracticeSolutionView | null>(null);
  const [pendingUpload, setPendingUpload] = useState<PendingUploadPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [escHolding, setEscHolding] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const initializedSceneRef = useRef(false);
  const autoExpiredQuestionIdRef = useRef<string | null>(null);
  const beginAnswerWindowRef = useRef<(sq: RoomQuestion) => Promise<void>>(async () => {});
  const finishStartedRef = useRef(false);
  const escHoldTimerRef = useRef<number | null>(null);
  const pausedOffsetMsRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const clockOffsetMsRef = useRef<number>(0);
  const activeQuestionIdRef = useRef<string | null>(null);

  const [finishReady, setFinishReady] = useState(false);
  const [finishFailed, setFinishFailed] = useState<string | null>(null);

  const language: InterviewLanguage = data?.session.language ?? 'vi';
  const isPractice = data?.session.mode === 'practice';
  const limitSec = data?.session.answerSeconds ?? DEFAULT_ANSWER_SECONDS;

  const speech = useSpeechSynthesis(language);
  const recorder = useTimedRecorder();
  const {
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndCollect,
    cancelRecording,
  } = recorder;
  const micStateRef = useRef(recorder.micState);
  useEffect(() => {
    micStateRef.current = recorder.micState;
  }, [recorder.micState]);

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
      dispatch({ type: 'SET_TOTAL_QUESTIONS', totalQuestions: view.session.targetQuestionCount });

      // Hydrate restored practice hints on F5
      const restoredHints: Record<string, string> = {};
      for (const q of view.questions) {
        if (q.hintUsed && q.hintText) restoredHints[q.id] = q.hintText;
      }
      if (Object.keys(restoredHints).length > 0) {
        setHintMap((prev) => ({ ...restoredHints, ...prev }));
      }

      if (!initializedSceneRef.current) {
        initializedSceneRef.current = true;
        const activeQ = view.questions.find((q) => q.status === 'in_progress');
        const alreadyStarted = Boolean(
          view.session.answeredCount > 0 ||
            view.questions.some((q) => q.status !== 'pending' && q.questionStartedAt !== null)
        );
        if (alreadyStarted && activeQ) {
          dispatch({ type: 'RESUME_AT_QUESTION', questionIndex: activeQ.orderIndex });
        } else if (!activeQ) {
          dispatch({ type: 'GO_TO_OUTRO' });
        }
      }
      return view;
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không tải được phòng phỏng vấn.');
      return null;
    }
  }, [id, navigate]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (active) await loadSession();
    };
    void run();
    void loadSceneManifest().then((m) => {
      if (active) setManifest(m);
    });
    return () => {
      active = false;
    };
  }, [loadSession]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined);
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  }, []);

  // Transition timer (intro -> cinematic camera pan & zoom into wall-mounted TV)
  useEffect(() => {
    if (scene.kind !== 'transition_to_tv') return;
    speech.stop();
    const t = window.setTimeout(() => dispatch({ type: 'TRANSITION_DONE' }), 900);
    return () => window.clearTimeout(t);
  }, [scene.kind, speech]);

  const introClip = getSceneClipConfig(language, 'intro', manifest);
  const outroClip = getSceneClipConfig(language, 'outro', manifest);
  const activeClip = scene.kind === 'intro' ? introClip : scene.kind === 'outro' ? outroClip : null;

  // Subtitle progression for photorealistic room mode (synced with pre-generated Gemini Neural TTS audio)
  useEffect(() => {
    if (!activeClip || activeClip.hasRealVideo) return;
    const currentKind = scene.kind;
    let idx = 0;
    const stepMs = currentKind === 'intro' ? 5600 : 4400;
    const timer = window.setInterval(() => {
      idx += 1;
      if (idx >= activeClip.subtitles.length) {
        window.clearInterval(timer);
        if (currentKind === 'intro') {
          dispatch({ type: 'INTRO_ENDED', reducedMotion: prefersReducedMotion() });
        } else if (currentKind === 'outro') {
          dispatch({ type: 'OUTRO_ENDED' });
        }
      } else {
        setSubtitleState({ kind: currentKind, idx });
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [scene.kind, activeClip]);

  const currentQuestion =
    data?.questions.find((q) => q.status === 'in_progress') ??
    (scene.kind === 'question' ? data?.questions.find((q) => q.orderIndex === scene.questionIndex) : undefined);

  // Start question lifecycle: 3-2-1 prep (or instant resume on F5) -> server start-question -> start MediaRecorder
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
        const expectedServerNowMs = Date.parse(res.questionStartedAt) + Math.max(0, limitSec - res.remainingSeconds) * 1000;
        clockOffsetMsRef.current = Number.isFinite(expectedServerNowMs) ? expectedServerNowMs - Date.now() : 0;
        pausedOffsetMsRef.current = 0;
        pauseStartedAtRef.current = null;
        setStartedAtIso(res.questionStartedAt);
        setRemainingSec(res.remainingSeconds);
        if (res.expired && !isPractice) {
          // F5 after timer expired in Exam mode -> auto-skip cleanly (AC-V3-09)
          await apiFetch(`/api/sessions/${id}/skip`, {
            body: { sessionQuestionId: sq.id, confirmCancelIfEmpty: true },
          }).catch(() => undefined);
          const refreshed = await loadSession();
          const hasMore = refreshed?.questions.some((q) => q.status === 'in_progress');
          if (hasMore) {
            dispatch({ type: 'NEXT_QUESTION' });
          } else {
            dispatch({ type: 'GO_TO_OUTRO' });
          }
          return;
        }
        await startRecording();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể bắt đầu tính giờ câu hỏi.');
      }
    },
    [id, isPractice, limitSec, loadSession, startRecording]
  );

  useEffect(() => {
    beginAnswerWindowRef.current = beginAnswerWindow;
  }, [beginAnswerWindow]);

  const currentQuestionId = currentQuestion?.id ?? null;
  const currentQuestionStartedAt = currentQuestion?.questionStartedAt ?? null;
  const hasPracticeSolution = Boolean(practiceSolution);

  useEffect(() => {
    activeQuestionIdRef.current = currentQuestionId;
  }, [currentQuestionId]);

  useEffect(() => {
    if (scene.kind !== 'question' || !currentQuestionId || hasPracticeSolution) return;
    const sqSnapshot = currentQuestion;
    if (!sqSnapshot) return;
    autoExpiredQuestionIdRef.current = null;

    let cancelled = false;
    let intervalId: number | null = null;

    if (currentQuestionStartedAt) {
      // F5 restore: skip 3-2-1 prep and resume immediately with server remaining time
      const t = window.setTimeout(() => {
        if (!cancelled) {
          setPrepCount(0);
          void beginAnswerWindowRef.current(sqSnapshot);
        }
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(t);
      };
    }

    // Fresh question: 3-2-1 prep countdown then start recording + server clock
    let step = 3;
    const initTimer = window.setTimeout(() => {
      if (cancelled) return;
      setPrepCount(step);
      intervalId = window.setInterval(() => {
        step -= 1;
        if (step <= 0) {
          if (intervalId !== null) window.clearInterval(intervalId);
          setPrepCount(0);
          if (!cancelled) void beginAnswerWindowRef.current(sqSnapshot);
        } else {
          setPrepCount(step);
        }
      }, 700);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.kind, currentQuestionId, currentQuestionStartedAt, hasPracticeSolution]);

  // Upload payload with 2x auto-retry; keeps payload in state on failure for "Thử gửi lại" (AC-V3-10)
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
          await loadSession();
          dispatch({ type: 'GO_TO_OUTRO' });
        } else {
          await loadSession();
          dispatch({ type: 'NEXT_QUESTION' });
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.code === 'ANSWER_SUBMISSION_LATE') {
          setPendingUpload(null);
          setDraftAnswer('');
          setStartedAtIso(null);
          const refreshed = await loadSession();
          const hasMore = refreshed?.questions.some((q) => q.status === 'in_progress');
          if (hasMore) {
            dispatch({ type: 'NEXT_QUESTION' });
          } else {
            dispatch({ type: 'GO_TO_OUTRO' });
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
    [id, isPractice, loadSession]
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
        const payload: PendingUploadPayload = {
          sessionQuestionId: currentQuestion.id,
          clientAttemptId: attemptId,
          audioBase64,
          mimeType: recorded.mimeType,
        };
        await executeUpload(payload, currentQuestion);
        return;
      }
    }

    const payload: PendingUploadPayload = {
      sessionQuestionId: currentQuestion.id,
      clientAttemptId: attemptId,
      answerText: draftAnswer,
    };
    await executeUpload(payload, currentQuestion);
  }, [id, currentQuestion, busy, practiceSolution, prepCount, pendingUpload, speech, stopAndCollect, draftAnswer, executeUpload]);

  // Countdown tick synced to server `startedAtIso` (pauses only in Practice mode)
  const isPaused = scene.kind === 'question' && scene.paused;
  useEffect(() => {
    if (scene.kind !== 'question' || !startedAtIso || practiceSolution || busy || pendingUpload) return;

    if (isPaused) {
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
    scene.kind,
    startedAtIso,
    limitSec,
    isPaused,
    practiceSolution,
    busy,
    pendingUpload,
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
      if (res.outcome === 'cancelled') {
        navigate('/setup', { replace: true });
        return;
      }
      if (isPractice) {
        // In Practice mode, fetch solution for skipped question via GET /solution (0 Gemini calls)
        try {
          const sol = await apiFetch<{ keyPoints: string[]; sampleAnswer: string | null; hintUsed: boolean }>(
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
      if (res.outcome === 'ready_to_finish') {
        dispatch({ type: 'GO_TO_OUTRO' });
      } else {
        await loadSession();
        dispatch({ type: 'NEXT_QUESTION' });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể bỏ qua câu hỏi.');
    } finally {
      setBusy(false);
    }
  }, [id, currentQuestion, busy, practiceSolution, speech, cancelRecording, navigate, isPractice, loadSession]);

  const handleAdvanceFromPracticeSolution = useCallback(() => {
    if (!practiceSolution) return;
    const hasNext = practiceSolution.hasNextQuestion;
    setPracticeSolution(null);
    if (hasNext) {
      dispatch({ type: 'NEXT_QUESTION' });
    } else {
      dispatch({ type: 'GO_TO_OUTRO' });
    }
  }, [practiceSolution]);

  const handleSpeakQuestion = useCallback(() => {
    if (!currentQuestion?.promptText) return;
    speech.toggle(`v3-${currentQuestion.id}`, currentQuestion.promptText);
  }, [currentQuestion, speech]);

  // Keyboard shortcuts (Section 3.4: Enter, H, S, R, C, P, Esc held 1s, F)
  useEffect(() => {
    const mode = data?.session.mode ?? 'exam';
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmExit) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === 'textarea' || tag === 'input';

      if (e.key === 'Escape' && !e.repeat) {
        setEscHolding(true);
        if (escHoldTimerRef.current !== null) window.clearTimeout(escHoldTimerRef.current);
        escHoldTimerRef.current = window.setTimeout(() => {
          setEscHolding(false);
          setConfirmExit(true);
        }, 1000);
        return;
      }

      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && isTyping && scene.kind === 'question') {
        e.preventDefault();
        void handleSubmitCurrent();
        return;
      }

      const action = resolveShortcutAction({
        key: e.key,
        mode,
        stage: scene.kind,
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
        case 'skip':
          void handleSkipQuestion();
          break;
        case 'speak':
          handleSpeakQuestion();
          break;
        case 'subtitles':
          dispatch({ type: 'TOGGLE_SUBTITLES' });
          break;
        case 'pause':
          dispatch({ type: 'TOGGLE_PAUSE', mode });
          break;
        case 'fullscreen':
          toggleFullscreen();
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
    scene.kind,
    practiceSolution,
    handleAdvanceFromPracticeSolution,
    handleSubmitCurrent,
    handleRequestHint,
    handleSkipQuestion,
    handleSpeakQuestion,
    toggleFullscreen,
  ]);

  // Trigger finish API (or cancel when 0 questions answered) in parallel with outro clip
  useEffect(() => {
    if (scene.kind !== 'outro' || !id || finishStartedRef.current) return;
    finishStartedRef.current = true;
    cancelRecording();
    speech.stop();
    if (data && data.session.answeredCount === 0) {
      void apiFetch(`/api/sessions/${id}/cancel`, { body: {} })
        .catch(() => undefined)
        .finally(() => {
          if (document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => undefined);
          }
          navigate('/setup', { replace: true });
        });
      return;
    }
    const mode = data && data.session.answeredCount < data.session.targetQuestionCount ? 'early_exit' : 'complete';
    void apiFetch(`/api/sessions/${id}/finish`, { body: { mode } })
      .then(() => setFinishReady(true))
      .catch((err: unknown) => {
        setFinishFailed(err instanceof Error ? err.message : 'Không thể tổng hợp báo cáo.');
        setFinishReady(true);
      });
  }, [scene.kind, id, data, cancelRecording, speech, navigate]);

  // Navigate to results once outro ends AND finish completes
  useEffect(() => {
    if (scene.kind === 'results' && finishReady && id && !finishFailed) {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => undefined);
      }
      navigate(`/reports/${id}`, { replace: true });
    }
  }, [scene.kind, finishReady, finishFailed, id, navigate]);

  const handleConfirmExit = async () => {
    if (!id || !data) return;
    setConfirmExit(false);
    recorder.cancelRecording();
    speech.stop();
    if (data.session.answeredCount === 0) {
      await apiFetch(`/api/sessions/${id}/cancel`, { body: {} }).catch(() => undefined);
      navigate('/setup', { replace: true });
      return;
    }
    dispatch({ type: 'GO_TO_OUTRO' });
  };

  if (data?.session.flowVersion === 'v2') {
    return <InterviewPage />;
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#0F172A] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full">
          <V2EmptyState
            title="Không mở được phòng phỏng vấn"
            description={loadError}
            action={
              <Link className="dm-btn-primary" to="/setup">
                Về màn Thiết lập
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0F172A] text-slate-100 flex items-center justify-center p-6" aria-busy="true">
        <div className="max-w-md w-full text-center space-y-3">
          <div className="h-10 w-10 mx-auto rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-300">Đang chuẩn bị phòng phỏng vấn mô phỏng...</p>
        </div>
      </div>
    );
  }

  const totalQuestions = data.session.targetQuestionCount;
  const officeBackdrop = getOfficeBackdropUrl(manifest);
  const preloadOutro = shouldPreloadOutro({ ...scene, totalQuestions }) && outroClip.hasRealVideo;
  const activeHint = currentQuestion ? hintMap[currentQuestion.id] ?? null : null;
  const timerColor =
    remainingSec <= 10 ? 'text-red-400 border-red-500/50 bg-red-950/60' : remainingSec <= 15 ? 'text-amber-300 border-amber-500/50 bg-amber-950/50' : 'text-emerald-300 border-emerald-500/40 bg-emerald-950/40';

  return (
    <div
      className="relative min-h-screen w-full bg-[#0A0F1A] text-slate-100 flex flex-col justify-between overflow-x-hidden"
      data-testid="v3-interview-room"
      data-scene-kind={scene.kind}
    >
      {preloadOutro ? (
        <video aria-hidden="true" className="hidden" muted playsInline preload="auto" src={outroClip.videoUrl} />
      ) : null}

      {/* Full-bleed edge-to-edge background layer (fills 100% viewport — real office & interviewer) */}
      <div className="fixed inset-0 z-0 overflow-hidden bg-[#0A0F1A]" aria-hidden="true">
        {(scene.kind === 'intro' || scene.kind === 'outro') && activeClip ? (
          <>
            {activeClip.hasRealVideo ? (
              <video
                key={activeClip.key}
                autoPlay
                playsInline
                poster={activeClip.posterUrl}
                src={activeClip.videoUrl}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (!v.duration || !Number.isFinite(v.duration)) return;
                  const ratio = Math.min(0.999, Math.max(0, v.currentTime / v.duration));
                  const nextIdx = Math.floor(ratio * activeClip.subtitles.length);
                  setSubtitleState((prev) =>
                    prev.kind === scene.kind && prev.idx === nextIdx ? prev : { kind: scene.kind, idx: nextIdx }
                  );
                }}
                onEnded={() =>
                  scene.kind === 'intro'
                    ? dispatch({ type: 'INTRO_ENDED', reducedMotion: prefersReducedMotion() })
                    : dispatch({ type: 'OUTRO_ENDED' })
                }
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <>
                <img
                  key={activeClip.key}
                  src={activeClip.posterUrl}
                  alt=""
                  className="w-full h-full object-cover object-center scene-ken-burns"
                />
                <audio
                  key={`audio-${activeClip.key}`}
                  autoPlay
                  src={activeClip.audioUrl}
                  onEnded={() =>
                    scene.kind === 'intro'
                      ? dispatch({ type: 'INTRO_ENDED', reducedMotion: prefersReducedMotion() })
                      : dispatch({ type: 'OUTRO_ENDED' })
                  }
                />
              </>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-slate-950/50" />
          </>
        ) : scene.kind === 'transition_to_tv' ? (
          <>
            <img
              src={officeBackdrop}
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-center scene-tv-reveal"
            />
            <img
              src={introClip.posterUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-center scene-pan-to-tv"
            />
            <div className="pointer-events-none absolute inset-0 bg-slate-950/20" />
          </>
        ) : (
          <>
            <img
              src={officeBackdrop}
              alt=""
              className="w-full h-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/15 to-slate-950/55" />
          </>
        )}
      </div>

      {/* Top translucent studio HUD bar */}
      <header className="relative z-20 w-full px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/50 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-white text-slate-950 font-mono text-xs font-bold">
            DM
          </span>
          <V2Badge tone={isPractice ? 'practice' : 'exam'}>{isPractice ? 'Ôn tập' : 'Thi thật'}</V2Badge>
          <V2Badge tone="neutral">{language.toUpperCase()}</V2Badge>
          <span className="text-xs text-slate-200 hidden sm:inline">
            {ROLE_LABELS[data.session.role]} · {LEVEL_LABELS[data.session.level]}
          </span>
          {(scene.kind === 'intro' || scene.kind === 'outro') ? (
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-950/70 border border-white/15 px-2.5 py-0.5 text-[11px] font-mono tracking-wide text-slate-100">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
              <span>{language === 'en' ? 'INTERVIEW ROOM · LIVE' : 'PHÒNG PHỎNG VẤN · TRỰC TIẾP'}</span>
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {escHolding ? (
            <span className="text-xs text-amber-300 font-medium">Giữ Esc 1 giây để kết thúc...</span>
          ) : null}
          <button
            type="button"
            aria-label="Bật hoặc tắt phụ đề video (phím C)"
            onClick={() => dispatch({ type: 'TOGGLE_SUBTITLES' })}
            className="min-h-[36px] rounded-md border border-white/15 bg-slate-950/65 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-900/90 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-pressed={scene.showSubtitles}
          >
            {scene.showSubtitles ? 'Phụ đề: Bật (C)' : 'Phụ đề: Tắt (C)'}
          </button>
          <button
            type="button"
            aria-label={isFullscreen ? 'Thoát toàn màn hình (phím F)' : 'Mở toàn màn hình (phím F)'}
            onClick={toggleFullscreen}
            className="min-h-[36px] rounded-md border border-white/15 bg-slate-950/65 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-900/90 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {isFullscreen ? 'Thoát toàn màn hình (F)' : 'Toàn màn hình (F)'}
          </button>
        </div>
      </header>

      {/* Main foreground stage overlaid directly over the full-bleed office room */}
      <main
        className={`relative z-10 flex-1 flex flex-col items-center p-4 sm:p-6 ${
          scene.kind === 'intro' || scene.kind === 'outro' ? 'justify-end' : 'justify-center'
        }`}
      >
        {(scene.kind === 'intro' || scene.kind === 'outro') && activeClip ? (
          <section
            data-testid={scene.kind === 'intro' ? 'scene-intro' : 'scene-outro'}
            aria-label={scene.kind === 'intro' ? 'Lời chào phỏng vấn' : 'Lời cảm ơn kết thúc phỏng vấn'}
            className="mt-auto w-full max-w-4xl space-y-3 pb-2 sm:pb-4"
          >
            {scene.showSubtitles ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 px-5 py-3.5 text-sm sm:text-base text-slate-50 leading-relaxed shadow-2xl"
              >
                {activeClip.subtitles[
                  Math.min(
                    subtitleState.kind === scene.kind ? subtitleState.idx : 0,
                    activeClip.subtitles.length - 1
                  )
                ]}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/10 px-4 py-2.5">
              <p className="text-xs sm:text-sm text-slate-200">
                {scene.kind === 'intro'
                  ? `Buổi phỏng vấn gồm ${totalQuestions} câu hỏi · ${limitSec} giây/câu.`
                  : finishReady
                    ? 'Báo cáo kết quả đã sẵn sàng.'
                    : 'Đang tổng hợp điểm số và nhận xét...'}
              </p>

              {scene.kind === 'intro' ? (
                <button
                  type="button"
                  data-testid="skip-intro-btn"
                  onClick={() => {
                    speech.stop();
                    dispatch({ type: 'SKIP_INTRO', reducedMotion: prefersReducedMotion() });
                  }}
                  className="dm-btn-accent"
                >
                  Bỏ qua lời chào →
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="skip-outro-btn"
                  disabled={!finishReady}
                  onClick={() => {
                    speech.stop();
                    dispatch({ type: 'SKIP_OUTRO' });
                  }}
                  className="dm-btn-accent disabled:opacity-50"
                >
                  {finishReady ? 'Xem bảng kết quả →' : 'Đang tổng hợp...'}
                </button>
              )}
            </div>

            {finishFailed ? (
              <V2Alert
                tone="danger"
                title="Chưa tổng hợp được báo cáo"
                message={finishFailed}
                action={
                  <Link className="dm-btn-primary" to={`/reports/${id}`}>
                    Mở trang báo cáo
                  </Link>
                }
              />
            ) : null}
          </section>
        ) : scene.kind === 'transition_to_tv' ? (
          <section
            data-testid="scene-transition"
            aria-label="Chuyển cảnh sang màn hình câu hỏi"
            className="flex items-center justify-center"
          >
            <span className="rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 px-5 py-2.5 text-xs sm:text-sm font-medium text-slate-100 shadow-2xl">
              Đang phóng vào màn hình TV câu hỏi 1/{totalQuestions}...
            </span>
          </section>
        ) : scene.kind === 'question' && practiceSolution ? (
          <section
            data-testid="practice-solution-card"
            aria-label="Lời giải tham khảo chế độ Ôn tập"
            className="w-full max-w-3xl rounded-2xl border-[6px] sm:border-[8px] border-[#0E131B] ring-1 ring-emerald-500/40 bg-slate-950/94 backdrop-blur-md p-5 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.85)] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Lời giải · Câu {practiceSolution.questionOrder}/{totalQuestions}
                </span>
                {practiceSolution.hintUsed ? <V2Badge tone="warning">Đã dùng gợi ý</V2Badge> : null}
                {practiceSolution.skippedShort ? <V2Badge tone="neutral">Đã bỏ qua / chưa đủ ý</V2Badge> : null}
              </div>
              <V2Badge tone="practice">Ôn tập</V2Badge>
            </div>

            <p className="text-base sm:text-lg font-semibold text-white">{practiceSolution.promptText}</p>

            {practiceSolution.transcript ? (
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Bản chép lời của bạn</p>
                <p className="text-sm text-slate-200 whitespace-pre-wrap">{practiceSolution.transcript}</p>
              </div>
            ) : null}

            <div className="rounded-lg border border-emerald-800/70 bg-emerald-950/30 p-4 space-y-3">
              <h2 className="text-sm font-semibold text-emerald-300">Lời giải &amp; các ý chính cần đạt</h2>
              {practiceSolution.sampleAnswer ? (
                <p className="text-sm text-slate-100 leading-relaxed">{practiceSolution.sampleAnswer}</p>
              ) : null}
              {practiceSolution.keyPoints.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-slate-200 list-disc pl-5">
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
                {practiceSolution.hasNextQuestion ? 'Câu tiếp (Enter) →' : 'Hoàn thành buổi phỏng vấn →'}
              </button>
            </div>
          </section>
        ) : scene.kind === 'question' && currentQuestion ? (
          <section
            data-testid="scene-tv"
            aria-label={`Màn hình TV câu hỏi ${currentQuestion.orderIndex}/${totalQuestions}`}
            className="w-full max-w-3xl lg:max-w-[52vw] lg:translate-x-[8%] scene-zoom-enter"
          >
            {/* Realistic Wall-Mounted 4K TV Bezel mounted cleanly on the dark slate office wall under the LED light */}
            <div className="relative rounded-[14px] bg-[#090D14] p-2 sm:p-3 shadow-[0_32px_90px_rgba(0,0,0,0.88),0_0_50px_rgba(37,99,235,0.14)] ring-1 ring-white/15">
              <div
                data-testid="tv-question-screen"
                className="relative overflow-hidden rounded-[8px] border border-slate-800/90 bg-gradient-to-br from-[#0F172A] via-[#0B1220] to-[#090E1A] p-5 sm:p-7 min-h-[300px] sm:min-h-[360px] flex flex-col justify-between gap-5"
              >
                {/* Subtle glass TV screen sheen */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.04] to-transparent"
                  aria-hidden="true"
                />

                {/* TV Header: Question index, Skill, AI badge, Countdown clock */}
                <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-400">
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

                  <div
                    data-testid="answer-timer"
                    data-remaining-sec={String(remainingSec)}
                    role="timer"
                    aria-label={`Thời gian còn lại ${remainingSec} giây`}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm font-bold ${timerColor}`}
                  >
                    <span>{isPaused ? 'TẠM DỪNG' : formatCountdownMmSs(remainingSec)}</span>
                  </div>
                </div>

                {/* Question prompt */}
                <h1 className="relative text-lg sm:text-2xl font-semibold text-white leading-snug">
                  {currentQuestion.promptText}
                </h1>

                {/* Practice Hint box */}
                {isPractice && activeHint ? (
                  <div
                    role="region"
                    aria-label="Gợi ý câu hỏi"
                    data-testid="v3-hint-box"
                    className="rounded-lg border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-sm text-amber-100"
                  >
                    <span className="font-semibold text-amber-300">Gợi ý: </span>
                    {activeHint}
                  </div>
                ) : null}

                {/* 3-2-1 Prep Countdown overlay */}
                {prepCount > 0 ? (
                  <div
                    data-testid="prep-countdown"
                    role="status"
                    aria-live="assertive"
                    className="rounded-xl border border-blue-500/40 bg-blue-950/40 p-6 text-center space-y-2"
                  >
                    <p className="text-xs uppercase tracking-wider text-blue-300 font-semibold">
                      Chuẩn bị trả lời trong
                    </p>
                    <p className="font-mono text-4xl font-bold text-white">{prepCount}</p>
                  </div>
                ) : null}

                {/* Error & Retry banner (AC-V3-10) */}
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

                {/* Voice Recorder UI OR Text Fallback */}
                {prepCount === 0 ? (
                  recorder.micState === 'text_fallback' ? (
                    <div className="space-y-2" data-testid="text-fallback-box">
                      {recorder.micNotice ? (
                        <p className="text-xs text-amber-300">{recorder.micNotice}</p>
                      ) : null}
                      <label htmlFor="v3-text-fallback" className="block text-xs font-medium text-slate-300">
                        Nhập câu trả lời bằng bàn phím (Ctrl+Enter hoặc bấm &ldquo;Trả lời xong&rdquo;)
                      </label>
                      <textarea
                        id="v3-text-fallback"
                        data-testid="text-fallback-input"
                        rows={4}
                        value={draftAnswer}
                        onChange={(e) => setDraftAnswer(e.target.value)}
                        disabled={busy || isPaused}
                        placeholder="Trình bày câu trả lời kỹ thuật của bạn (≥ 10 ký tự để được chấm điểm)..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  ) : (
                    <div
                      data-testid="mic-meter"
                      className="rounded-xl border border-slate-700/80 bg-slate-900/85 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              isPaused ? 'bg-amber-400' : 'bg-red-500 animate-pulse'
                            }`}
                          />
                          <span className="text-xs font-semibold text-slate-200">
                            {busy
                              ? 'Đang gửi & chép lời câu trả lời...'
                              : isPaused
                                ? 'Đã tạm dừng ghi âm'
                                : 'Đang ghi âm câu trả lời của bạn...'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            recorder.switchToTextFallback('Đã chuyển sang chế độ gõ chữ theo yêu cầu của bạn.')
                          }
                          className="text-xs text-slate-400 hover:text-slate-200 underline"
                        >
                          Chuyển sang gõ chữ
                        </button>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all duration-100"
                          style={{ width: `${Math.max(8, Math.round(recorder.volumeLevel * 100))}%` }}
                        />
                      </div>
                    </div>
                  )
                ) : null}
              </div>

              {/* TV bottom bezel chin + power LED */}
              <div className="flex items-center justify-between px-3 pt-1.5 pb-0.5 text-[10px] font-mono tracking-[0.22em] text-slate-600 select-none" aria-hidden="true">
                <span>HDMI 1 · LIVE</span>
                <span>DEVMOCK 4K</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
              </div>
            </div>
          </section>
        ) : (
          <div className="text-sm text-slate-200 bg-slate-950/75 px-4 py-2 rounded-lg backdrop-blur-md">
            Đang chuyển tới bảng kết quả...
          </div>
        )}
      </main>

      {/* Bottom Function Key Bar (Section 3.4) docked cleanly over the oak conference desk */}
      {scene.kind === 'question' && currentQuestion && !practiceSolution ? (
        <footer
          aria-label="Thanh phím chức năng phòng phỏng vấn"
          className="relative z-20 w-full px-4 sm:px-6 py-3 border-t border-white/10 bg-slate-950/75 backdrop-blur-md"
        >
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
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
                <>
                  <button
                    type="button"
                    data-testid="hint-btn"
                    aria-label="Hiện gợi ý câu hỏi (phím H)"
                    disabled={hintBusy || Boolean(activeHint)}
                    onClick={() => void handleRequestHint()}
                    className="min-h-[40px] rounded-md border border-amber-600/60 bg-amber-950/40 px-3 py-1.5 text-xs sm:text-sm font-medium text-amber-200 hover:bg-amber-950/70 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    {activeHint ? 'Đã mở gợi ý' : 'Hiện gợi ý (H)'}
                  </button>
                  <button
                    type="button"
                    data-testid="pause-btn"
                    aria-label="Tạm dừng hoặc tiếp tục đồng hồ (phím P)"
                    disabled={busy || prepCount > 0}
                    onClick={() => dispatch({ type: 'TOGGLE_PAUSE', mode: 'practice' })}
                    className="min-h-[40px] rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {isPaused ? 'Tiếp tục (P)' : 'Tạm dừng (P)'}
                  </button>
                </>
              ) : null}

              <button
                type="button"
                data-testid="speak-btn"
                aria-label="Nghe đọc câu hỏi (phím R)"
                disabled={!speech.isSupported}
                onClick={handleSpeakQuestion}
                className="min-h-[40px] rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {speech.speakingKey ? 'Dừng đọc (R)' : '🔊 Nghe câu hỏi (R)'}
              </button>

              <button
                type="button"
                data-testid="skip-btn"
                aria-label="Bỏ qua câu hỏi hiện tại (phím S)"
                disabled={busy}
                onClick={() => void handleSkipQuestion()}
                className="min-h-[40px] rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Bỏ qua (S)
              </button>
            </div>

            <button
              type="button"
              data-testid="exit-session-btn"
              aria-label="Kết thúc buổi phỏng vấn (giữ phím Esc 1 giây)"
              disabled={busy}
              onClick={() => setConfirmExit(true)}
              className="min-h-[40px] rounded-md border border-red-900/70 bg-red-950/40 px-3 py-1.5 text-xs sm:text-sm font-medium text-red-300 hover:bg-red-950/70 focus:outline-none focus:ring-2 focus:ring-red-400"
            >
              Kết thúc buổi (Giữ Esc)
            </button>
          </div>
        </footer>
      ) : null}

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
            : 'Các câu đã trả lời sẽ được tổng hợp vào bảng kết quả ngay sau clip cảm ơn.'}
        </p>
      </ConfirmDialog>
    </div>
  );
}

export default InterviewRoomPage;
