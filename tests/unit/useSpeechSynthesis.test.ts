import { describe, expect, it, vi } from 'vitest';
import { createSynthesisController, type SpeechWindow } from '../../src/lib/speech';

class FakeUtterance {
  lang = '';
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

function fakeWindow(voices: Array<{ lang: string; name: string }> = []) {
  const synth = {
    speak: vi.fn(),
    cancel: vi.fn(),
    getVoices: vi.fn(() => voices),
  };
  const win: SpeechWindow = {
    speechSynthesis: synth as never,
    SpeechSynthesisUtterance: FakeUtterance as never,
  };
  return { win, synth };
}

describe('createSynthesisController (AC-30)', () => {
  it('đọc câu hỏi bằng vi-VN, hủy lượt đọc cũ trước khi đọc mới', () => {
    const { win, synth } = fakeWindow();
    const ctrl = createSynthesisController(win);
    expect(ctrl.isSupported).toBe(true);
    ctrl.speak('REST là gì?');
    expect(synth.cancel).toHaveBeenCalledOnce();
    const utter = synth.speak.mock.calls[0][0] as FakeUtterance;
    expect(utter.text).toBe('REST là gì?');
    expect(utter.lang).toBe('vi-VN');
  });

  it('chọn giọng tiếng Việt nếu trình duyệt có', () => {
    const { win, synth } = fakeWindow([
      { lang: 'en-US', name: 'en' },
      { lang: 'vi_VN', name: 'Linh' },
    ]);
    createSynthesisController(win).speak('Xin chào');
    expect((synth.speak.mock.calls[0][0] as FakeUtterance).voice).toEqual({ lang: 'vi_VN', name: 'Linh' });
  });

  it('gọi onEnd khi đọc xong hoặc lỗi để nút 🔊 trở về trạng thái chờ', () => {
    const { win, synth } = fakeWindow();
    const onEnd = vi.fn();
    createSynthesisController(win).speak('Câu hỏi', onEnd);
    const utter = synth.speak.mock.calls[0][0] as FakeUtterance;
    utter.onend?.();
    utter.onerror?.();
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it('stop() gọi speechSynthesis.cancel() — dùng khi bấm lại, unmount hoặc chuyển câu', () => {
    const { win, synth } = fakeWindow();
    const ctrl = createSynthesisController(win);
    ctrl.stop();
    expect(synth.cancel).toHaveBeenCalledOnce();
  });

  it('trình duyệt không có speechSynthesis → isSupported = false, speak/stop không lỗi', () => {
    const ctrl = createSynthesisController({});
    expect(ctrl.isSupported).toBe(false);
    expect(() => {
      ctrl.speak('x');
      ctrl.stop();
    }).not.toThrow();
  });

  it('hỗ trợ đọc tiếng Anh en-US khi phiên ở ngôn ngữ EN (AC-V2-16)', () => {
    const { win, synth } = fakeWindow([
      { lang: 'vi-VN', name: 'Linh' },
      { lang: 'en-US', name: 'Samantha' },
    ]);
    const ctrl = createSynthesisController(win);
    ctrl.speak('Explain React reconciliation.', undefined, 'en-US');
    const utter = synth.speak.mock.calls[0][0] as FakeUtterance;
    expect(utter.lang).toBe('en-US');
    expect(utter.voice).toEqual({ lang: 'en-US', name: 'Samantha' });
  });

  it('ưu tiên giọng Natural/Google Tiếng Việt và không đọc tiếng Việt bằng giọng tiếng Anh nếu thiếu gói vi-VN', () => {
    const { win: winNatural, synth: synthNatural } = fakeWindow([
      { lang: 'vi-VN', name: 'Microsoft An' },
      { lang: 'vi-VN', name: 'Microsoft NamMinh Online (Natural) - Vietnamese' },
    ]);
    createSynthesisController(winNatural).speak('Xin chào ứng viên', undefined, 'vi-VN');
    expect((synthNatural.speak.mock.calls[0][0] as FakeUtterance).voice).toEqual({
      lang: 'vi-VN',
      name: 'Microsoft NamMinh Online (Natural) - Vietnamese',
    });

    const { win: winEnOnly, synth: synthEnOnly } = fakeWindow([
      { lang: 'en-US', name: 'Microsoft David' },
      { lang: 'en-US', name: 'Microsoft Zira' },
    ]);
    const onEnd = vi.fn();
    createSynthesisController(winEnOnly).speak('Câu hỏi tiếng Việt', onEnd, 'vi-VN');
    expect(synthEnOnly.speak).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledOnce();
  });
});
