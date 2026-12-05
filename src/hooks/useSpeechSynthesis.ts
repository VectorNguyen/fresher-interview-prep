import { useCallback, useEffect, useState } from 'react';
import type { InterviewLanguage } from '../../shared/types';
import { browserSpeechWindow, createSynthesisController, resolveSpeechLang } from '../lib/speech';

/** 🔊 Đọc câu hỏi bằng window.speechSynthesis (`vi-VN`/`en-US`); `speakingKey` cho biết bong bóng nào đang được đọc. */
export function useSpeechSynthesis(language: InterviewLanguage = 'vi') {
  const [controller] = useState(() => createSynthesisController(browserSpeechWindow()));
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const speechLang = resolveSpeechLang(language);

  const stop = useCallback(() => {
    controller.stop();
    setSpeakingKey(null);
  }, [controller]);

  /** Bấm lần đầu: đọc. Bấm lại cùng câu: dừng đọc. */
  const toggle = useCallback(
    (key: string, text: string) => {
      if (speakingKey === key) {
        stop();
        return;
      }
      setSpeakingKey(key);
      controller.speak(text, () => setSpeakingKey((k) => (k === key ? null : k)), speechLang);
    },
    [controller, speakingKey, stop, speechLang]
  );

  useEffect(() => () => controller.stop(), [controller]);

  return { isSupported: controller.isSupported, speakingKey, toggle, stop };
}
