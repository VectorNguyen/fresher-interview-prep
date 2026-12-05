import { describe, expect, it, vi } from 'vitest';
import { validateAnswerText } from '../../src/lib/viewModels';
import {
  MIC_DENIED_TEXT,
  MIC_UNSUPPORTED_TEXT,
  combineTranscript,
  createRecognitionController,
  micStatus,
  type RecognitionState,
  type SpeechWindow,
} from '../../src/lib/speech';

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  lang = '';
  interimResults = false;
  continuous = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn();
  constructor() {
    FakeRecognition.instances.push(this);
  }
  emit(results: Array<[string, boolean]>) {
    this.onresult?.({
      resultIndex: 0,
      results: results.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal })),
    });
  }
}

function setup(win: SpeechWindow) {
  const transcripts: string[] = [];
  const states: RecognitionState[] = [];
  const ctrl = createRecognitionController(win, {
    onTranscript: (t) => transcripts.push(t),
    onStateChange: (s) => states.push(s),
  });
  return { ctrl, transcripts, states, last: () => states[states.length - 1] ?? ctrl.getState() };
}

describe('createRecognitionController (AC-31)', () => {
  it('cấu hình lang vi-VN + interimResults, ưu tiên SpeechRecognition rồi tới webkitSpeechRecognition', () => {
    FakeRecognition.instances = [];
    const { ctrl } = setup({ webkitSpeechRecognition: FakeRecognition as never });
    expect(ctrl.getState().isSupported).toBe(true);
    ctrl.start('');
    const rec = FakeRecognition.instances[0];
    expect(rec.lang).toBe('vi-VN');
    expect(rec.interimResults).toBe(true);
    expect(rec.start).toHaveBeenCalledOnce();
    expect(ctrl.getState().isListening).toBe(true);
  });

  it('đổ transcript interim + final nối sau phần chữ đã gõ sẵn', () => {
    FakeRecognition.instances = [];
    const { ctrl, transcripts } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('Theo em,');
    const rec = FakeRecognition.instances[0];
    rec.emit([['REST là kiểu', false]]);
    rec.emit([
      ['REST là kiến trúc', true],
      [' dựa trên HTTP', false],
    ]);
    expect(transcripts).toEqual(['Theo em, REST là kiểu', 'Theo em, REST là kiến trúc dựa trên HTTP']);
  });

  it('transcript vẫn sửa được và vẫn áp dụng luật tối thiểu 10 ký tự (AC-09)', () => {
    FakeRecognition.instances = [];
    const { ctrl, transcripts } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('');
    FakeRecognition.instances[0].emit([['có ạ', true]]);
    expect(validateAnswerText(transcripts[0], 10)).not.toBeNull();
    const edited = `${transcripts[0]}, em dùng index B-tree cho cột tìm kiếm`;
    expect(validateAnswerText(edited, 10)).toBeNull();
  });

  it('stop() dừng nghe; onend cập nhật isListening = false', () => {
    FakeRecognition.instances = [];
    const { ctrl, last } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('');
    ctrl.stop();
    expect(FakeRecognition.instances[0].stop).toHaveBeenCalledOnce();
    expect(last().isListening).toBe(false);
  });

  it('dispose() hủy phiên nghe đang chạy (unmount/chuyển câu)', () => {
    FakeRecognition.instances = [];
    const { ctrl } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('');
    ctrl.dispose();
    expect(FakeRecognition.instances[0].abort).toHaveBeenCalledOnce();
    expect(ctrl.getState().isListening).toBe(false);
  });
});

describe('trình duyệt không hỗ trợ / bị từ chối quyền micro (AC-32)', () => {
  it('SpeechRecognition undefined → isSupported = false, ẩn 🎤 và hiện thông báo; start() không làm gì', () => {
    const { ctrl } = setup({});
    expect(ctrl.getState().isSupported).toBe(false);
    ctrl.start('');
    expect(ctrl.getState().isListening).toBe(false);
    expect(micStatus(ctrl.getState())).toEqual({ showButton: false, notice: MIC_UNSUPPORTED_TEXT });
  });

  it("error = 'not-allowed' → permissionDenied, ẩn 🎤 và hiện thông báo", () => {
    FakeRecognition.instances = [];
    const { ctrl, last } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('');
    FakeRecognition.instances[0].onerror?.({ error: 'not-allowed' });
    FakeRecognition.instances[0].onend?.();
    expect(last()).toMatchObject({ permissionDenied: true, isListening: false });
    expect(micStatus(last())).toEqual({ showButton: false, notice: MIC_DENIED_TEXT });
  });

  it('lỗi tạm thời (no-speech) → vẫn giữ nút 🎤 kèm thông báo nhắc thử lại', () => {
    FakeRecognition.instances = [];
    const { ctrl, last } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('');
    FakeRecognition.instances[0].onerror?.({ error: 'no-speech' });
    const status = micStatus(last());
    expect(status.showButton).toBe(true);
    expect(status.notice).toMatch(/Không nghe thấy/);
  });

  it('trạng thái bình thường → hiện nút, không có thông báo', () => {
    const { ctrl } = setup({ SpeechRecognition: FakeRecognition as never });
    expect(micStatus(ctrl.getState())).toEqual({ showButton: true, notice: null });
  });
});

describe('combineTranscript', () => {
  it('nối có khoảng trắng, bỏ khoảng trắng thừa ở đầu đoạn nói', () => {
    expect(combineTranscript('', '  xin chào')).toBe('xin chào');
    expect(combineTranscript('Theo em ', ' REST')).toBe('Theo em REST');
    expect(combineTranscript('Dòng 1\n', 'dòng 2')).toBe('Dòng 1\ndòng 2');
    expect(combineTranscript('abc', '')).toBe('abc');
  });

  it('cấu hình lang en-US khi phiên ở ngôn ngữ EN (AC-V2-16)', () => {
    FakeRecognition.instances = [];
    const { ctrl } = setup({ SpeechRecognition: FakeRecognition as never });
    ctrl.start('', undefined, 'en-US');
    expect(FakeRecognition.instances[0].lang).toBe('en-US');
  });
});
