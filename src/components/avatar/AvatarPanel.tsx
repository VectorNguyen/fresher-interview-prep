import { useCallback, useEffect, useRef, useState } from 'react';
import { TalkingHead } from '@met4citizen/talkinghead';
import { HeadAudio } from '@met4citizen/headaudio/dist/headaudio.min.mjs';
import { V2Badge } from '../v2/primitives';
import type { AvatarStageState } from '../v2/types';
import {
  AVATAR_GLB_URL,
  AVATAR_STATE_LABELS,
  HEADAUDIO_MODEL_URL,
  HEADAUDIO_WORKLET_URL,
  detectWebGLSupport,
  getVoiceIdForLanguage,
  type AvatarPanelProps,
} from '../../lib/avatar/avatarConfig';
import type { PiperWorkerResponse, PiperWorkerSpeakRequest } from '../../lib/avatar/piperWorker';

interface TalkingHeadInternal {
  audioCtx: AudioContext;
  audioSpeechGainNode: AudioNode;
  audioReverbNode: AudioNode;
  mtAvatar?: Record<string, { newvalue: number; needsUpdate: boolean }>;
  opt: { update?: (dt: number) => void };
  showAvatar(opts: { url: string; body: string; avatarMood: string }): Promise<void>;
  setMood(mood: string): void;
  lookAtCamera(ms?: number): void;
  lookAt(x: number, y: number, ms?: number): void;
  stop?(): void;
}

export default function AvatarPanel({
  language,
  state,
  textToSpeak,
  speakTrigger,
  stopTrigger = 0,
  onSpeakingChange,
  onFatalFallback,
}: AvatarPanelProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const visemeCountRef = useRef(0);
  const headRef = useRef<TalkingHeadInternal | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const requestIdRef = useRef(0);
  const onSpeakingChangeRef = useRef(onSpeakingChange);
  const onFatalFallbackRef = useRef(onFatalFallback);
  useEffect(() => {
    onSpeakingChangeRef.current = onSpeakingChange;
    onFatalFallbackRef.current = onFatalFallback;
  }, [onSpeakingChange, onFatalFallback]);

  const [ready, setReady] = useState(false);
  const [initStatus, setInitStatus] = useState('Đang tải mô hình Avatar 3D...');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [usedCache, setUsedCache] = useState(false);
  const [speakError, setSpeakError] = useState<string | null>(null);

  const stopAudio = useCallback(() => {
    const src = activeSourceRef.current;
    activeSourceRef.current = null;
    if (src) {
      src.onended = null;
      try {
        src.stop();
      } catch {
        // already stopped
      }
      src.disconnect();
    }
    setIsSpeaking(false);
    setIsSynthesizing(false);
    setDownloadPct(null);
    onSpeakingChangeRef.current(false);
  }, []);

  // 1. Mount WebGL + TalkingHead + HeadAudio + Piper Web Worker
  useEffect(() => {
    if (!detectWebGLSupport()) {
      onFatalFallbackRef.current(
        'Trình duyệt không hỗ trợ WebGL 3D — đã chuyển sang chế độ giọng đọc nhẹ (🔊/🎤).'
      );
      return;
    }

    let cancelled = false;
    const node = containerRef.current;
    if (!node) return;

    const worker = new Worker(new URL('../../lib/avatar/piperWorker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    const init = async () => {
      try {
        setInitStatus('Đang tải mô hình Avatar 3D (~4.5 MB)...');
        const head = new TalkingHead(node, {
          lipsyncModules: [],
          cameraView: 'upper',
          modelFPS: 30,
          avatarMood: 'neutral',
          mixerGainSpeech: 1.5,
        }) as unknown as TalkingHeadInternal;
        headRef.current = head;

        await head.showAvatar({
          url: AVATAR_GLB_URL,
          body: 'F',
          avatarMood: 'neutral',
        });
        if (cancelled) return;

        setInitStatus('Đang khởi tạo bộ đồng bộ khẩu hình...');
        await head.audioCtx.audioWorklet.addModule(HEADAUDIO_WORKLET_URL);
        const headaudio = new HeadAudio(head.audioCtx, {
          visemeMinMs: 80,
          visemeRampMs: 80,
          processorOptions: {},
          parameterData: {
            vadGateActiveDb: -45,
            vadGateInactiveDb: -60,
          },
        });
        await headaudio.loadModel(HEADAUDIO_MODEL_URL);
        if (cancelled) return;

        head.audioSpeechGainNode.connect(headaudio);
        const delayNode = new DelayNode(head.audioCtx, { delayTime: 0.1 });
        head.audioSpeechGainNode.disconnect(head.audioReverbNode);
        head.audioSpeechGainNode.connect(delayNode);
        delayNode.connect(head.audioReverbNode);

        headaudio.onvalue = (key: string, value: number) => {
          const mt = head.mtAvatar?.[key];
          if (mt) {
            Object.assign(mt, { newvalue: value, needsUpdate: true });
          }
          if (value > 0.05) {
            visemeCountRef.current += 1;
            if (wrapRef.current) {
              wrapRef.current.dataset.visemeCount = String(visemeCountRef.current);
            }
          }
        };
        headaudio.onstarted = () => {
          head.lookAtCamera(500);
        };
        head.opt.update = headaudio.update.bind(headaudio);

        setReady(true);
        setInitStatus('');
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Lỗi khởi tạo Avatar 3D';
        onFatalFallbackRef.current(
          `Không thể khởi tạo Avatar 3D (${msg}) — đã chuyển sang giọng đọc nhẹ (🔊/🎤).`
        );
      }
    };

    void init();

    return () => {
      cancelled = true;
      stopAudio();
      worker.terminate();
      workerRef.current = null;
      const head = headRef.current;
      headRef.current = null;
      try {
        head?.stop?.();
        if (head?.audioCtx?.state === 'running') {
          void head.audioCtx.suspend().catch(() => {});
        }
      } catch {
        // ignore cleanup errors
      }
    };
  }, [stopAudio]);

  // 2. Sync 4 avatar states: idle / speaking / listening / thinking
  const effectiveState: AvatarStageState = isSpeaking ? 'speaking' : state;
  useEffect(() => {
    const head = headRef.current;
    if (!ready || !head) return;
    try {
      if (effectiveState === 'idle') {
        head.setMood('neutral');
      } else if (effectiveState === 'speaking') {
        head.setMood('neutral');
        head.lookAtCamera(600);
      } else if (effectiveState === 'listening') {
        head.setMood('happy');
        head.lookAtCamera(1200);
      } else if (effectiveState === 'thinking') {
        head.setMood('neutral');
        head.lookAt(0.28, 0.18, 1200);
      }
    } catch {
      // ignore non-fatal mood errors
    }
  }, [ready, effectiveState]);

  // 3. Speak text via Piper TTS Web Worker -> AudioBuffer -> TalkingHead + HeadAudio
  const speakNow = useCallback(
    async (text: string) => {
      const head = headRef.current;
      const worker = workerRef.current;
      if (!ready || !head || !worker || !text.trim()) return;

      stopAudio();
      setSpeakError(null);
      setIsSynthesizing(true);

      const reqId = requestIdRef.current + 1;
      requestIdRef.current = reqId;
      const voiceId = getVoiceIdForLanguage(language);

      try {
        if (head.audioCtx.state === 'suspended') {
          await head.audioCtx.resume();
        }
      } catch {
        // ignore autoplay policy errors until gesture
      }

      const audioBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const handleMsg = (ev: MessageEvent<PiperWorkerResponse>) => {
          const data = ev.data;
          if (!data || data.requestId !== reqId) return;
          if (data.type === 'progress') {
            if (data.cached) {
              setUsedCache(true);
              setDownloadPct(null);
            } else if (data.total > 0) {
              setUsedCache(false);
              setDownloadPct(Math.min(100, Math.round((data.loaded * 100) / data.total)));
            }
            return;
          }
          worker.removeEventListener('message', handleMsg);
          if (data.type === 'result') {
            setUsedCache(data.cached);
            resolve(data.audioBuffer);
          } else if (data.type === 'error') {
            reject(new Error(data.message));
          }
        };
        worker.addEventListener('message', handleMsg);
        const payload: PiperWorkerSpeakRequest = {
          type: 'speak',
          requestId: reqId,
          voiceId,
          text: text.trim(),
        };
        worker.postMessage(payload);
      });

      if (requestIdRef.current !== reqId) return;

      const decoded = await head.audioCtx.decodeAudioData(audioBuffer.slice(0));
      if (requestIdRef.current !== reqId) return;

      setIsSynthesizing(false);
      setDownloadPct(null);
      setIsSpeaking(true);
      onSpeakingChangeRef.current(true);

      const src = head.audioCtx.createBufferSource();
      src.buffer = decoded;
      src.connect(head.audioSpeechGainNode);
      activeSourceRef.current = src;
      src.onended = () => {
        if (activeSourceRef.current === src) {
          activeSourceRef.current = null;
          setIsSpeaking(false);
          onSpeakingChangeRef.current(false);
        }
      };
      src.start();
    },
    [language, ready, stopAudio]
  );

  // React to speakTrigger from InterviewPage (e.g. clicking 🔊 on a question bubble)
  const lastTriggerRef = useRef(0);
  useEffect(() => {
    if (!ready || speakTrigger <= 0 || speakTrigger === lastTriggerRef.current || !textToSpeak) return;
    lastTriggerRef.current = speakTrigger;
    void speakNow(textToSpeak).catch((err: unknown) => {
      setIsSynthesizing(false);
      setDownloadPct(null);
      setIsSpeaking(false);
      onSpeakingChangeRef.current(false);
      setSpeakError(err instanceof Error ? err.message : 'Không thể phát giọng đọc Avatar.');
    });
  }, [ready, speakTrigger, textToSpeak, speakNow]);

  // React to stopTrigger from InterviewPage (e.g. clicking 🔊 while speaking or advancing question)
  const lastStopTriggerRef = useRef(0);
  useEffect(() => {
    if (stopTrigger <= 0 || stopTrigger === lastStopTriggerRef.current) return;
    lastStopTriggerRef.current = stopTrigger;
    stopAudio();
  }, [stopTrigger, stopAudio]);

  const badgeTone =
    effectiveState === 'speaking'
      ? 'practice'
      : effectiveState === 'listening'
        ? 'exam'
        : effectiveState === 'thinking'
          ? 'warning'
          : 'neutral';

  return (
    <div className="dm-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
          Người phỏng vấn 3D ({language.toUpperCase()})
        </span>
        <span data-testid="avatar-state-badge" data-avatar-state={effectiveState}>
          <V2Badge tone={badgeTone}>{AVATAR_STATE_LABELS[effectiveState]}</V2Badge>
        </span>
      </div>

      <div
        ref={wrapRef}
        className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-surface-subtle border border-hairline"
        data-testid="avatar-canvas-wrap"
        data-ready={ready ? '1' : '0'}
        data-viseme-count="0"
      >
        <div ref={containerRef} className="w-full h-full" />
        {!ready ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface-subtle/90 p-4 text-center space-y-2">
            <div className="dm-skeleton h-12 w-12 rounded-full" />
            <p className="text-xs text-ink-secondary">{initStatus}</p>
          </div>
        ) : null}
      </div>

      {downloadPct !== null ? (
        <div className="space-y-1" role="status" aria-live="polite" data-testid="avatar-download-progress">
          <div className="flex items-center justify-between text-xs text-ink-secondary">
            <span>Đang tải giọng đọc {language.toUpperCase()} (chỉ 1 lần đầu)...</span>
            <span className="font-mono font-semibold text-ink">{downloadPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden border border-hairline">
            <div className="h-full bg-accent transition-all duration-200" style={{ width: `${downloadPct}%` }} />
          </div>
        </div>
      ) : isSynthesizing ? (
        <p className="text-xs text-ink-secondary" role="status">
          {usedCache ? 'Đang tổng hợp giọng đọc (từ bộ nhớ đệm)...' : 'Đang chuẩn bị giọng đọc Piper TTS...'}
        </p>
      ) : null}

      {speakError ? (
        <p className="text-xs text-danger" role="alert">
          {speakError}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!ready || !textToSpeak || isSynthesizing}
          onClick={() => {
            if (isSpeaking) {
              stopAudio();
            } else if (textToSpeak) {
              void speakNow(textToSpeak).catch((err: unknown) => {
                setIsSynthesizing(false);
                setDownloadPct(null);
                setSpeakError(err instanceof Error ? err.message : 'Không thể phát giọng đọc.');
              });
            }
          }}
          className="dm-btn-outline w-full text-xs min-h-[38px]"
        >
          {isSpeaking ? 'Dừng Avatar đọc' : isSynthesizing ? 'Đang tổng hợp...' : 'Nghe Avatar đọc câu hỏi'}
        </button>
      </div>
    </div>
  );
}
