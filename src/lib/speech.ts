/**
 * Web Speech API thuần phía trình duyệt (AC-30…AC-33).
 * Không ghi âm tệp, không gửi audio lên server: chỉ chuỗi văn bản đi vào ô trả lời.
 * Logic tách khỏi React để test được với `window` giả.
 */

import type { InterviewLanguage } from '../../shared/types';

export const SPEECH_LANG = 'vi-VN';

export function resolveSpeechLang(language?: InterviewLanguage): 'vi-VN' | 'en-US' {
  return language === 'en' ? 'en-US' : 'vi-VN';
}

export const MIC_UNSUPPORTED_TEXT =
  'Trình duyệt này không hỗ trợ nhập câu trả lời bằng giọng nói. Bạn vẫn có thể gõ câu trả lời bình thường.';
export const MIC_DENIED_TEXT =
  'Bạn đã từ chối quyền dùng micro nên không thể nhập bằng giọng nói. Bạn vẫn có thể gõ câu trả lời bình thường.';
const MIC_NO_SPEECH_TEXT = 'Không nghe thấy giọng nói. Hãy kiểm tra micro và bấm 🎤 để thử lại.';
const MIC_GENERIC_ERROR_TEXT = 'Nhận diện giọng nói bị gián đoạn. Bấm 🎤 để thử lại hoặc gõ câu trả lời.';

// --- Kiểu tối thiểu cho phần Web Speech API mà app dùng ---------------------

interface RecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: { transcript: string };
}

interface RecognitionEventLike {
  readonly results: ArrayLike<RecognitionResultLike>;
}

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => RecognitionLike;

interface UtteranceLike {
  lang: string;
  voice: unknown;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

interface VoiceLike {
  lang: string;
  name?: string;
}

interface SynthesisLike {
  speak(utterance: UtteranceLike): void;
  cancel(): void;
  getVoices?(): VoiceLike[];
}

export interface SpeechWindow {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
  speechSynthesis?: SynthesisLike;
  SpeechSynthesisUtterance?: new (text: string) => UtteranceLike;
}

export function browserSpeechWindow(): SpeechWindow {
  return globalThis as unknown as SpeechWindow;
}

// --- 🎤 Nhận diện giọng nói --------------------------------------------------

export interface RecognitionState {
  isSupported: boolean;
  isListening: boolean;
  permissionDenied: boolean;
  /** Mã lỗi gần nhất từ trình duyệt (`no-speech`, `network`, ...), không gồm lỗi từ chối quyền. */
  error: string | null;
}

export interface RecognitionCallbacks {
  /** Mặc định nhận transcript; `start()` có thể truyền callback riêng cho từng lượt nghe. */
  onTranscript?: (text: string) => void;
  onStateChange: (state: RecognitionState) => void;
}

/** Nối đoạn vừa nói vào sau phần chữ người dùng đã gõ sẵn. */
export function combineTranscript(base: string, spoken: string): string {
  const said = spoken.trim();
  if (!said) return base;
  if (!base) return said;
  return /\s$/.test(base) ? `${base}${said}` : `${base} ${said}`;
}

export function createRecognitionController(win: SpeechWindow, callbacks: RecognitionCallbacks) {
  const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  let state: RecognitionState = {
    isSupported: Boolean(Ctor),
    isListening: false,
    permissionDenied: false,
    error: null,
  };
  let current: RecognitionLike | null = null;

  const update = (patch: Partial<RecognitionState>) => {
    state = { ...state, ...patch };
    callbacks.onStateChange(state);
  };

  return {
    getState: () => state,

    start(baseText: string, onTranscript = callbacks.onTranscript, lang: string = SPEECH_LANG) {
      if (!Ctor || state.isListening || state.permissionDenied) return;
      const rec = new Ctor();
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (event) => {
        let spoken = '';
        for (let i = 0; i < event.results.length; i += 1) spoken += event.results[i][0].transcript;
        onTranscript?.(combineTranscript(baseText, spoken));
      };
      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          update({ permissionDenied: true, isListening: false, error: null });
        } else if (event.error !== 'aborted') {
          update({ error: event.error });
        }
      };
      rec.onend = () => {
        if (current === rec) current = null;
        update({ isListening: false });
      };
      current = rec;
      update({ isListening: true, error: null });
      try {
        rec.start();
      } catch {
        current = null;
        update({ isListening: false, error: 'start-failed' });
      }
    },

    stop() {
      current?.stop();
    },

    /** Hủy hẳn phiên nghe (unmount / chuyển câu / gửi bài) — không đổ thêm transcript. */
    dispose() {
      const rec = current;
      current = null;
      if (rec) {
        rec.onresult = null;
        rec.onend = null;
        rec.abort();
      }
      if (state.isListening) update({ isListening: false });
    },
  };
}

export type RecognitionController = ReturnType<typeof createRecognitionController>;

/** Hiện nút 🎤 hay không và thông báo tiếng Việt đi kèm (AC-32). */
export function micStatus(state: RecognitionState): { showButton: boolean; notice: string | null } {
  if (!state.isSupported) return { showButton: false, notice: MIC_UNSUPPORTED_TEXT };
  if (state.permissionDenied) return { showButton: false, notice: MIC_DENIED_TEXT };
  if (state.error === 'no-speech') return { showButton: true, notice: MIC_NO_SPEECH_TEXT };
  if (state.error) return { showButton: true, notice: MIC_GENERIC_ERROR_TEXT };
  return { showButton: true, notice: null };
}

// --- 🔊 Đọc câu hỏi ---------------------------------------------------------

function pickBestVoice(voices: VoiceLike[], lang: string): VoiceLike | undefined {
  const targetNorm = lang.replace('_', '-').toLowerCase();
  const targetPrefix = targetNorm.split('-')[0];
  const matches = voices.filter((v) => {
    const norm = v.lang.replace('_', '-').toLowerCase();
    return norm === targetNorm || norm.startsWith(`${targetPrefix}-`) || norm === targetPrefix;
  });
  if (matches.length === 0) return undefined;

  const score = (v: VoiceLike): number => {
    const name = (v.name ?? '').toLowerCase();
    let s = v.lang.replace('_', '-').toLowerCase() === targetNorm ? 10 : 5;
    if (/natural|neural|google/i.test(name)) s += 20;
    if (/namminh|hoaimy|linh|an\b/i.test(name)) s += 10;
    return s;
  };
  return matches.slice().sort((a, b) => score(b) - score(a))[0];
}

export function createSynthesisController(win: SpeechWindow) {
  const synth = win.speechSynthesis;
  const Utterance = win.SpeechSynthesisUtterance;
  const isSupported = Boolean(synth && Utterance);

  return {
    isSupported,

    speak(text: string, onEnd?: () => void, lang: string = SPEECH_LANG) {
      if (!synth || !Utterance) return;
      synth.cancel();
      const voices = synth.getVoices?.() ?? [];
      const voice = pickBestVoice(voices, lang);
      // Nếu trình duyệt đã nạp danh sách giọng mà hoàn toàn KHÔNG có giọng khớp ngôn ngữ (vd Chrome Windows thiếu giọng vi-VN),
      // không đọc bằng giọng tiếng Anh mặc định gây giọng nước ngoài khó nghe.
      if (voices.length > 0 && !voice) {
        onEnd?.();
        return;
      }
      const utter = new Utterance(text);
      utter.lang = lang;
      if (voice) utter.voice = voice;
      utter.onend = () => onEnd?.();
      utter.onerror = () => onEnd?.();
      synth.speak(utter);
    },

    stop() {
      synth?.cancel();
    },
  };
}
