import type { InterviewLanguage } from '../../../shared/types';
import type { AvatarStageState } from '../../components/v2/types';

export type PiperVoiceId = 'vi_VN-vais1000-medium' | 'en_US-hfc_female-medium';

export const AVATAR_GLB_URL =
  'https://cdn.jsdelivr.net/gh/met4citizen/TalkingHead@main/avatars/brunette.glb';
export const HEADAUDIO_WORKLET_URL = '/avatar/headworklet.min.mjs';
export const HEADAUDIO_MODEL_URL = '/avatar/model-en-mixed.bin';
/** Khớp chính xác phiên bản `onnxruntime-web@1.31.1` để tránh lỗi 404 mặc định (1.18.0) của piper-tts-web@1.0.5. */
export const ONNX_WASM_CDN_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';

export const AVATAR_STATE_LABELS: Record<AvatarStageState, string> = {
  idle: 'Sẵn sàng',
  speaking: 'Đang nói',
  listening: 'Đang nghe',
  thinking: 'Đang suy nghĩ',
};

export function getVoiceIdForLanguage(language: InterviewLanguage): PiperVoiceId {
  return language === 'en' ? 'en_US-hfc_female-medium' : 'vi_VN-vais1000-medium';
}

interface CanvasDocLike {
  createElement(tag: 'canvas'): {
    getContext(id: 'webgl2' | 'webgl'): unknown;
  };
}

export function detectWebGLSupport(doc?: CanvasDocLike): boolean {
  try {
    const globalDoc = (globalThis as unknown as { document?: CanvasDocLike }).document;
    const target = doc ?? globalDoc ?? null;
    if (!target) return false;
    const canvas = target.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export interface AvatarPanelProps {
  language: InterviewLanguage;
  state: AvatarStageState;
  textToSpeak: string | null;
  speakTrigger: number;
  stopTrigger?: number;
  onSpeakingChange: (speaking: boolean) => void;
  onFatalFallback: (reason: string) => void;
}
