import * as piper from '@mintplex-labs/piper-tts-web';
import { ONNX_WASM_CDN_BASE, type PiperVoiceId } from './avatarConfig';

export interface PiperWorkerSpeakRequest {
  type: 'speak';
  requestId: number;
  voiceId: PiperVoiceId;
  text: string;
}

export type PiperWorkerResponse =
  | {
      type: 'progress';
      requestId: number;
      loaded: number;
      total: number;
      cached: boolean;
    }
  | {
      type: 'result';
      requestId: number;
      audioBuffer: ArrayBuffer;
      cached: boolean;
    }
  | {
      type: 'error';
      requestId: number;
      message: string;
    };

const PIPER_WASM_PATHS = {
  onnxWasm: ONNX_WASM_CDN_BASE,
  piperData: `${piper.WASM_BASE}.data`,
  piperWasm: `${piper.WASM_BASE}.wasm`,
};

let activeSession: piper.TtsSession | null = null;
let activeVoiceId: PiperVoiceId | null = null;

async function getOrCreateSession(
  voiceId: PiperVoiceId,
  onProgress: (loaded: number, total: number) => void
): Promise<{ session: piper.TtsSession; cached: boolean }> {
  const stored = await piper.stored().catch(() => [] as string[]);
  const cached = stored.includes(voiceId);

  if (activeSession && activeVoiceId === voiceId) {
    return { session: activeSession, cached: true };
  }

  // Bản vá Spike #3: reset singleton `_instance = null` khi đổi ngôn ngữ vi <-> en.
  const ctor = piper.TtsSession as unknown as { _instance?: unknown };
  ctor._instance = null;
  activeSession = null;

  // Bản vá Spike #1 & #2: truyền `wasmPaths.onnxWasm` khớp 1.31.1 và truyền `progress` trực tiếp vào
  // `TtsSession.create()` (không gọi `piper.download()` vì v1.0.5 thiếu `await` trên OPFS writeBlob).
  const session = await piper.TtsSession.create({
    voiceId,
    wasmPaths: PIPER_WASM_PATHS,
    progress: (p) => {
      onProgress(p.loaded ?? 0, p.total ?? 0);
    },
  });

  activeSession = session;
  activeVoiceId = voiceId;
  return { session, cached };
}

const workerScope = self as unknown as {
  onmessage: ((ev: MessageEvent<PiperWorkerSpeakRequest>) => void) | null;
  postMessage: (msg: PiperWorkerResponse, transfer?: Transferable[]) => void;
};

workerScope.onmessage = async (event: MessageEvent<PiperWorkerSpeakRequest>) => {
  const msg = event.data;
  if (!msg || msg.type !== 'speak') return;

  try {
    let lastEmitPct = -1;
    const { session, cached } = await getOrCreateSession(msg.voiceId, (loaded, total) => {
      const pct = total > 0 ? Math.floor((loaded * 100) / total) : 0;
      if (pct >= lastEmitPct + 5 || pct === 100) {
        lastEmitPct = pct;
        workerScope.postMessage({
          type: 'progress',
          requestId: msg.requestId,
          loaded,
          total,
          cached: false,
        });
      }
    });

    if (cached) {
      workerScope.postMessage({
        type: 'progress',
        requestId: msg.requestId,
        loaded: 1,
        total: 1,
        cached: true,
      });
    }

    const wavBlob = await session.predict(msg.text);
    const audioBuffer = await wavBlob.arrayBuffer();
    workerScope.postMessage(
      {
        type: 'result',
        requestId: msg.requestId,
        audioBuffer,
        cached,
      },
      [audioBuffer]
    );
  } catch (err) {
    workerScope.postMessage({
      type: 'error',
      requestId: msg.requestId,
      message: err instanceof Error ? err.message : 'Không thể tổng hợp giọng đọc Piper TTS.',
    });
  }
};
