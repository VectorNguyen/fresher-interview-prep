import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pickSupportedAudioMime } from '../lib/scene/recorderUtils';

export type MicState = 'idle' | 'recording' | 'paused' | 'text_fallback';

export interface RecordedAudioResult {
  blob: Blob;
  mimeType: string;
}

/**
 * Quản lý MediaRecorder + AnalyserNode (thanh mức âm lượng) cho luồng trả lời có giờ V3.
 * Nếu trình duyệt không hỗ trợ MediaRecorder hoặc người dùng từ chối micro → tự chuyển `text_fallback` (AC-V3-06).
 */
export function useTimedRecorder() {
  const [micState, setMicState] = useState<MicState>('idle');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [volumeLevel, setVolumeLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeRef = useRef<string>('audio/webm');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const startSeqRef = useRef(0);
  const lastMeterUpdateRef = useRef(0);

  const cleanupStreams = useCallback(() => {
    startSeqRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setVolumeLevel(0);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupStreams();
    };
  }, [cleanupStreams]);

  const startRecording = useCallback(async (): Promise<boolean> => {
    cleanupStreams();
    const seq = startSeqRef.current;
    chunksRef.current = [];
    setMicNotice(null);

    if (
      typeof window === 'undefined' ||
      typeof MediaRecorder === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setMicState('text_fallback');
      setMicNotice('Trình duyệt không hỗ trợ ghi âm trực tiếp — bạn có thể gõ câu trả lời với cùng đồng hồ.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || startSeqRef.current !== seq) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      streamRef.current = stream;

      const mime = pickSupportedAudioMime((t) => MediaRecorder.isTypeSupported(t));
      mimeRef.current = mime || 'audio/webm';
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      // Live volume meter via Web Audio AnalyserNode (throttled ~100ms to avoid 60fps React churn)
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!audioCtxRef.current || !mountedRef.current) return;
            const now = performance.now();
            if (now - lastMeterUpdateRef.current >= 100) {
              lastMeterUpdateRef.current = now;
              analyser.getByteTimeDomainData(data);
              let sum = 0;
              for (let i = 0; i < data.length; i += 1) {
                const v = (data[i]! - 128) / 128;
                sum += v * v;
              }
              const rms = Math.sqrt(sum / data.length);
              setVolumeLevel(Math.min(1, rms * 4));
            }
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      } catch {
        // AnalyserNode is optional visual enhancement
      }

      recorder.start(250);
      setMicState('recording');
      return true;
    } catch {
      if (!mountedRef.current) return false;
      cleanupStreams();
      setMicState('text_fallback');
      setMicNotice('Không truy cập được micro (hoặc bạn đã từ chối quyền) — đã chuyển sang ô gõ câu trả lời.');
      return false;
    }
  }, [cleanupStreams]);

  const pauseRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'recording') {
      try {
        rec.pause();
        setMicState('paused');
      } catch {
        // ignore
      }
    }
  }, []);

  const resumeRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'paused') {
      try {
        rec.resume();
        setMicState('recording');
      } catch {
        // ignore
      }
    }
  }, []);

  const stopAndCollect = useCallback(async (): Promise<RecordedAudioResult | null> => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state === 'inactive') {
      cleanupStreams();
      return null;
    }

    return new Promise<RecordedAudioResult | null>((resolve) => {
      rec.onstop = () => {
        const mimeType = rec.mimeType || mimeRef.current || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        cleanupStreams();
        setMicState('idle');
        resolve(blob.size > 0 ? { blob, mimeType } : null);
      };
      try {
        rec.stop();
      } catch {
        cleanupStreams();
        setMicState('idle');
        resolve(null);
      }
    });
  }, [cleanupStreams]);

  const cancelRecording = useCallback(() => {
    chunksRef.current = [];
    cleanupStreams();
    setMicState('idle');
  }, [cleanupStreams]);

  const switchToTextFallback = useCallback(
    (reason?: string) => {
      chunksRef.current = [];
      cleanupStreams();
      setMicState('text_fallback');
      if (reason) setMicNotice(reason);
    },
    [cleanupStreams]
  );

  return useMemo(
    () => ({
      micState,
      micNotice,
      volumeLevel,
      startRecording,
      pauseRecording,
      resumeRecording,
      stopAndCollect,
      cancelRecording,
      switchToTextFallback,
    }),
    [
      micState,
      micNotice,
      volumeLevel,
      startRecording,
      pauseRecording,
      resumeRecording,
      stopAndCollect,
      cancelRecording,
      switchToTextFallback,
    ]
  );
}
