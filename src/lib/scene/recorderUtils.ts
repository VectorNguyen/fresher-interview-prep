import type { SessionMode } from '../../../shared/types';
import type { SceneState } from './sceneMachine';

const PREFERRED_AUDIO_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/mp4',
] as const;

export function pickSupportedAudioMime(isTypeSupported: (mime: string) => boolean): string {
  for (const mime of PREFERRED_AUDIO_MIMES) {
    try {
      if (isTypeSupported(mime)) return mime;
    } catch {
      // ignore
    }
  }
  return '';
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function uploadWithAutoRetry<T>(
  task: () => Promise<T>,
  maxRetries = 2,
  baseDelayMs = 600
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await task();
    } catch (err) {
      lastError = err;
      // Do not retry non-retryable 4xx client errors (400/403/404/409/413)
      const status = typeof err === 'object' && err !== null && 'status' in err ? Number((err as { status: unknown }).status) : 0;
      if (status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export type ShortcutAction =
  | 'submit'
  | 'hint'
  | 'skip'
  | 'speak'
  | 'subtitles'
  | 'pause'
  | 'fullscreen';

export function resolveShortcutAction(input: {
  key: string;
  mode: SessionMode;
  stage: SceneState['kind'];
  isTyping: boolean;
}): ShortcutAction | null {
  if (input.isTyping) return null;
  const k = input.key.toLowerCase();

  if (k === 'c') return 'subtitles';
  if (k === 'f') return 'fullscreen';

  if (input.stage !== 'question') return null;

  if (input.key === 'Enter') return 'submit';
  if (k === 's') return 'skip';
  if (k === 'r') return 'speak';
  if (k === 'h') return input.mode === 'practice' ? 'hint' : null;
  if (k === 'p') return input.mode === 'practice' ? 'pause' : null;

  return null;
}

export function formatCountdownMmSs(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
