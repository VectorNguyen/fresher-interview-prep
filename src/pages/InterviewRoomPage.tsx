import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { AnswerSeconds, FlowVersion, InterviewLanguage, QuestionSource, SessionMode } from '../../shared/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { V2Alert, V2Badge, V2EmptyState } from '../components/v2/primitives';
import { apiFetch } from '../lib/api';
import { LEVEL_LABELS, ROLE_LABELS } from '../lib/formatters';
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

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function InterviewRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<RoomSessionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<SceneManifest>(DEFAULT_SCENE_MANIFEST);
  const [scene, dispatch] = useReducer(sceneReducer, createInitialSceneState(5));
  const [subtitleState, setSubtitleState] = useState<{ kind: string; idx: number }>({ kind: 'intro', idx: 0 });
  const [draftAnswer, setDraftAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const initializedSceneRef = useRef(false);
  const finishStartedRef = useRef(false);
  const [finishReady, setFinishReady] = useState(false);
  const [finishFailed, setFinishFailed] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    if (!id) return;
    try {
      const view = await apiFetch<RoomSessionView>(`/api/sessions/${id}`);
      setLoadError(null);
      if (view.session.status === 'cancelled') {
        navigate('/setup', { replace: true });
        return;
      }
      if (view.session.status !== 'in_progress') {
        navigate(`/reports/${id}`, { replace: true });
        return;
      }
      setData(view);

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
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không tải được phòng phỏng vấn.');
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

  // Transition timer (intro -> TV zoom)
  useEffect(() => {
    if (scene.kind !== 'transition_to_tv') return;
    const t = window.setTimeout(() => dispatch({ type: 'TRANSITION_DONE' }), 450);
    return () => window.clearTimeout(t);
  }, [scene.kind]);

  const language: InterviewLanguage = data?.session.language ?? 'vi';
  const introClip = getSceneClipConfig(language, 'intro', manifest);
  const outroClip = getSceneClipConfig(language, 'outro', manifest);
  const activeClip = scene.kind === 'intro' ? introClip : scene.kind === 'outro' ? outroClip : null;

  // Subtitle progression for placeholder mode (when no real MP4 exists yet)
  useEffect(() => {
    if (!activeClip || activeClip.hasRealVideo) return;
    const currentKind = scene.kind;
    let idx = 0;
    const stepMs = currentKind === 'intro' ? 2800 : 2200;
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

  // Mark question started on server when entering TV question stage
  const currentQuestion =
    data?.questions.find((q) => q.status === 'in_progress') ??
    (scene.kind === 'question' ? data?.questions.find((q) => q.orderIndex === scene.questionIndex) : undefined);

  useEffect(() => {
    if (scene.kind !== 'question' || !id || !currentQuestion || currentQuestion.questionStartedAt) return;
    void apiFetch(`/api/sessions/${id}/start-question`, {
      body: { sessionQuestionId: currentQuestion.id },
    }).catch(() => undefined);
  }, [scene.kind, id, currentQuestion]);

  // Trigger finish API in parallel with outro clip
  useEffect(() => {
    if (scene.kind !== 'outro' || !id || finishStartedRef.current) return;
    finishStartedRef.current = true;
    const mode = data && data.session.answeredCount < data.session.targetQuestionCount ? 'early_exit' : 'complete';
    void apiFetch(`/api/sessions/${id}/finish`, { body: { mode } })
      .then(() => setFinishReady(true))
      .catch((err: unknown) => {
        setFinishFailed(err instanceof Error ? err.message : 'Không thể tổng hợp báo cáo.');
        setFinishReady(true);
      });
  }, [scene.kind, id, data]);

  // Navigate to results once outro ends AND finish completes
  useEffect(() => {
    if (scene.kind === 'results' && finishReady && id && !finishFailed) {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => undefined);
      }
      navigate(`/reports/${id}`, { replace: true });
    }
  }, [scene.kind, finishReady, finishFailed, id, navigate]);

  const handleTemporarySubmit = async () => {
    if (!id || !currentQuestion || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await apiFetch<{ outcome: string; nextQuestion?: { orderIndex: number } }>(
        `/api/sessions/${id}/answer-audio`,
        {
          body: {
            sessionQuestionId: currentQuestion.id,
            answerText: draftAnswer,
          },
        }
      );
      setDraftAnswer('');
      if (res.outcome === 'ready_to_finish' || !res.nextQuestion) {
        await loadSession();
        dispatch({ type: 'GO_TO_OUTRO' });
      } else {
        await loadSession();
        dispatch({ type: 'NEXT_QUESTION' });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể gửi câu trả lời.');
    } finally {
      setBusy(false);
    }
  };

  const handleSkipQuestion = async () => {
    if (!id || !currentQuestion || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await apiFetch<{ outcome: string }>(`/api/sessions/${id}/skip`, {
        body: { sessionQuestionId: currentQuestion.id, confirmCancelIfEmpty: true },
      });
      setDraftAnswer('');
      if (res.outcome === 'cancelled') {
        navigate('/setup', { replace: true });
        return;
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
  };

  const handleConfirmExit = async () => {
    if (!id || !data) return;
    setConfirmExit(false);
    if (data.session.answeredCount === 0) {
      await apiFetch(`/api/sessions/${id}/cancel`, { body: {} }).catch(() => undefined);
      navigate('/setup', { replace: true });
      return;
    }
    dispatch({ type: 'GO_TO_OUTRO' });
  };

  // Preserve legacy V2 room ONLY for resuming old V2 sessions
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

  return (
    <div
      className="min-h-screen w-full bg-[#0F172A] text-slate-100 flex flex-col justify-between overflow-x-hidden"
      data-testid="v3-interview-room"
      data-scene-kind={scene.kind}
    >
      {preloadOutro ? (
        <video aria-hidden="true" className="hidden" muted playsInline preload="auto" src={outroClip.videoUrl} />
      ) : null}

      {/* Top studio bar */}
      <header className="w-full px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-sm z-20">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-white text-slate-950 font-mono text-xs font-bold">
            DM
          </span>
          <V2Badge tone={data.session.mode === 'practice' ? 'practice' : 'exam'}>
            {data.session.mode === 'practice' ? 'Ôn tập' : 'Thi thật'}
          </V2Badge>
          <V2Badge tone="neutral">{language.toUpperCase()}</V2Badge>
          <span className="text-xs text-slate-300 hidden sm:inline">
            {ROLE_LABELS[data.session.role]} · {LEVEL_LABELS[data.session.level]}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => dispatch({ type: 'TOGGLE_SUBTITLES' })}
            className="min-h-[36px] rounded-md border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
            aria-pressed={scene.showSubtitles}
          >
            {scene.showSubtitles ? 'Phụ đề: Bật' : 'Phụ đề: Tắt'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="min-h-[36px] rounded-md border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            {isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          </button>
        </div>
      </header>

      {/* Main stage */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {(scene.kind === 'intro' || scene.kind === 'outro') && activeClip ? (
          <section
            data-testid={scene.kind === 'intro' ? 'scene-intro' : 'scene-outro'}
            aria-label={scene.kind === 'intro' ? 'Lời chào phỏng vấn' : 'Lời cảm ơn kết thúc phỏng vấn'}
            className="w-full max-w-4xl space-y-4"
          >
            <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl">
              {activeClip.hasRealVideo ? (
                <video
                  key={activeClip.key}
                  autoPlay
                  playsInline
                  poster={activeClip.posterUrl}
                  src={activeClip.videoUrl}
                  onEnded={() =>
                    scene.kind === 'intro'
                      ? dispatch({ type: 'INTRO_ENDED', reducedMotion: prefersReducedMotion() })
                      : dispatch({ type: 'OUTRO_ENDED' })
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={activeClip.posterUrl}
                  alt={scene.kind === 'intro' ? 'Người phỏng vấn chào mừng' : 'Người phỏng vấn cảm ơn'}
                  className="w-full h-full object-cover"
                />
              )}

              {scene.showSubtitles ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute inset-x-4 bottom-4 rounded-lg bg-slate-950/85 border border-slate-700/80 px-4 py-3 text-sm sm:text-base text-slate-100 leading-relaxed"
                >
                  {activeClip.subtitles[
                    Math.min(
                      subtitleState.kind === scene.kind ? subtitleState.idx : 0,
                      activeClip.subtitles.length - 1
                    )
                  ]}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                {scene.kind === 'intro'
                  ? `Buổi phỏng vấn gồm ${totalQuestions} câu hỏi · ${data.session.answerSeconds ?? 60} giây/câu.`
                  : finishReady
                    ? 'Báo cáo kết quả đã sẵn sàng.'
                    : 'Đang tổng hợp điểm số và nhận xét...'}
              </p>

              {scene.kind === 'intro' ? (
                <button
                  type="button"
                  data-testid="skip-intro-btn"
                  onClick={() => dispatch({ type: 'SKIP_INTRO', reducedMotion: prefersReducedMotion() })}
                  className="dm-btn-accent"
                >
                  Bỏ qua lời chào →
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="skip-outro-btn"
                  disabled={!finishReady}
                  onClick={() => dispatch({ type: 'SKIP_OUTRO' })}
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
            className="w-full max-w-4xl scene-zoom-enter"
          >
            <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
              <img src={officeBackdrop} alt="Đang chuyển sang màn hình TV" className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40">
                <span className="rounded-md bg-slate-900/90 border border-slate-700 px-4 py-2 text-sm font-medium text-slate-100">
                  Đang mở câu hỏi 1/{totalQuestions}...
                </span>
              </div>
            </div>
          </section>
        ) : scene.kind === 'question' && currentQuestion ? (
          <section
            data-testid="scene-tv"
            aria-label={`Màn hình TV câu hỏi ${currentQuestion.orderIndex}/${totalQuestions}`}
            className="w-full max-w-5xl scene-zoom-enter"
          >
            <div
              className="relative w-full rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl p-4 sm:p-8"
              style={{
                backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.86)), url(${officeBackdrop})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Centered TV Screen Frame */}
              <div
                data-testid="tv-question-screen"
                className="mx-auto max-w-3xl rounded-xl border-2 border-slate-600 bg-slate-950/95 p-5 sm:p-7 shadow-xl space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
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
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    Giới hạn: {data.session.answerSeconds ?? 60}s
                  </span>
                </div>

                <h1 className="text-lg sm:text-2xl font-semibold text-white leading-snug">
                  {currentQuestion.promptText}
                </h1>

                {actionError ? <V2Alert tone="danger" title="Không thể gửi" message={actionError} /> : null}

                <div className="space-y-3 pt-2">
                  <label htmlFor="v3-temp-answer" className="block text-xs font-medium text-slate-300">
                    Nhập câu trả lời tạm thời (ghi âm &amp; đồng hồ đếm ngược sẽ hoàn thiện ở bước V3-06)
                  </label>
                  <textarea
                    id="v3-temp-answer"
                    rows={4}
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    disabled={busy}
                    placeholder="Trình bày câu trả lời của bạn (≥ 10 ký tự để được chấm điểm, hoặc để trống để bỏ qua)..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="answer-done-btn"
                        disabled={busy}
                        onClick={() => void handleTemporarySubmit()}
                        className="dm-btn-accent"
                      >
                        {busy ? 'Đang xử lý...' : 'Trả lời xong'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSkipQuestion()}
                        className="min-h-[40px] rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                      >
                        Bỏ qua câu
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmExit(true)}
                      className="min-h-[40px] rounded-md border border-red-900/70 bg-red-950/40 px-3.5 py-2 text-sm font-medium text-red-300 hover:bg-red-950/70"
                    >
                      Kết thúc buổi
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="text-sm text-slate-300">Đang chuyển tới bảng kết quả...</div>
        )}
      </main>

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
