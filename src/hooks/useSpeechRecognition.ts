import { useCallback, useEffect, useState } from 'react';
import type { InterviewLanguage } from '../../shared/types';
import {
  browserSpeechWindow,
  createRecognitionController,
  resolveSpeechLang,
  type RecognitionController,
  type RecognitionState,
} from '../lib/speech';

/**
 * 🎤 Nhập câu trả lời bằng giọng nói (SpeechRecognition / webkitSpeechRecognition, `vi-VN`/`en-US`, interimResults).
 * `start(base, onTranscript)` đổ transcript (interim + final) nối sau phần chữ `base` đã có trong ô trả lời.
 */
export function useSpeechRecognition(language: InterviewLanguage = 'vi') {
  const [state, setState] = useState<RecognitionState | null>(null);
  const [controller] = useState<RecognitionController>(() =>
    createRecognitionController(browserSpeechWindow(), { onStateChange: setState })
  );
  const speechLang = resolveSpeechLang(language);

  const start = useCallback(
    (baseText: string, onTranscript?: (text: string) => void) => {
      controller.start(baseText, onTranscript, speechLang);
    },
    [controller, speechLang]
  );

  useEffect(() => () => controller.dispose(), [controller]);

  return {
    ...(state ?? controller.getState()),
    start,
    stop: controller.stop,
    /** Hủy phiên nghe mà không đổ thêm transcript (gõ tay, gửi bài, chuyển câu). */
    cancel: controller.dispose,
  };
}
