import { useEffect, useState } from 'react';
import {
  browserSpeechWindow,
  createRecognitionController,
  type RecognitionController,
  type RecognitionState,
} from '../lib/speech';

/**
 * 🎤 Nhập câu trả lời bằng giọng nói (SpeechRecognition / webkitSpeechRecognition, vi-VN, interimResults).
 * `start(base, onTranscript)` đổ transcript (interim + final) nối sau phần chữ `base` đã có trong ô trả lời.
 */
export function useSpeechRecognition() {
  const [state, setState] = useState<RecognitionState | null>(null);
  const [controller] = useState<RecognitionController>(() =>
    createRecognitionController(browserSpeechWindow(), { onStateChange: setState })
  );

  useEffect(() => () => controller.dispose(), [controller]);

  return {
    ...(state ?? controller.getState()),
    start: controller.start,
    stop: controller.stop,
    /** Hủy phiên nghe mà không đổ thêm transcript (gõ tay, gửi bài, chuyển câu). */
    cancel: controller.dispose,
  };
}
