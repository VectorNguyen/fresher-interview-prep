import { describe, expect, it, vi } from 'vitest';
import {
  pickSupportedAudioMime,
  resolveShortcutAction,
  uploadWithAutoRetry,
} from '../../src/lib/scene/recorderUtils';

describe('src/lib/scene/recorderUtils (Issue #79 / AC-V3-03, 10, 13)', () => {
  it('picks the best supported audio MIME type in priority order', () => {
    expect(pickSupportedAudioMime((t) => t === 'audio/webm;codecs=opus')).toBe('audio/webm;codecs=opus');
    expect(pickSupportedAudioMime((t) => t === 'audio/mp4')).toBe('audio/mp4');
    expect(pickSupportedAudioMime(() => false)).toBe('');
  });

  it('retries failed uploads automatically up to 2 times before rejecting', async () => {
    let attempts = 0;
    const okOnThird = await uploadWithAutoRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) throw new Error('network flake');
        return 'saved';
      },
      2,
      1
    );
    expect(okOnThird).toBe('saved');
    expect(attempts).toBe(3);

    const alwaysFail = vi.fn(async () => {
      throw new Error('offline');
    });
    await expect(uploadWithAutoRetry(alwaysFail, 2, 1)).rejects.toThrow('offline');
    expect(alwaysFail).toHaveBeenCalledTimes(3); // 1 initial + 2 auto retries
  });

  it('enforces mode-specific keyboard shortcuts (H, A and P only in practice)', () => {
    expect(resolveShortcutAction({ key: 'h', mode: 'practice', stage: 'question', isTyping: false })).toBe('hint');
    expect(resolveShortcutAction({ key: 'H', mode: 'exam', stage: 'question', isTyping: false })).toBeNull();

    expect(resolveShortcutAction({ key: 'a', mode: 'practice', stage: 'question', isTyping: false })).toBe('solution');
    expect(resolveShortcutAction({ key: 'A', mode: 'exam', stage: 'question', isTyping: false })).toBeNull();

    expect(resolveShortcutAction({ key: 'p', mode: 'practice', stage: 'question', isTyping: false })).toBe('pause');
    expect(resolveShortcutAction({ key: 'p', mode: 'exam', stage: 'question', isTyping: false })).toBeNull();

    expect(resolveShortcutAction({ key: 's', mode: 'exam', stage: 'question', isTyping: false })).toBe('skip');
    expect(resolveShortcutAction({ key: 'r', mode: 'exam', stage: 'question', isTyping: false })).toBe('speak');
    expect(resolveShortcutAction({ key: 'Enter', mode: 'exam', stage: 'question', isTyping: false })).toBe('submit');

    // While typing inside textarea, letter shortcuts must NOT hijack user typing
    expect(resolveShortcutAction({ key: 'h', mode: 'practice', stage: 'question', isTyping: true })).toBeNull();
    expect(resolveShortcutAction({ key: 'a', mode: 'practice', stage: 'question', isTyping: true })).toBeNull();
    expect(resolveShortcutAction({ key: 's', mode: 'exam', stage: 'question', isTyping: true })).toBeNull();
    expect(resolveShortcutAction({ key: 'Enter', mode: 'exam', stage: 'question', isTyping: true })).toBeNull();
  });
});
