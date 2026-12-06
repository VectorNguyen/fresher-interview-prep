import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCENE_MANIFEST,
  PLACEHOLDER_INTERVIEWER_OUTRO_URL,
  PLACEHOLDER_INTERVIEWER_URL,
  PLACEHOLDER_OFFICE_TV_URL,
  REAL_OFFICE_TV_URL,
  getOfficeBackdropUrl,
  getSceneClipConfig,
  loadSceneManifest,
  type SceneManifest,
} from '../../src/lib/scene/sceneAssets';

describe('src/lib/scene/sceneAssets (AC-V3-15)', () => {
  it('selects language-specific clip paths and falls back to placeholder when manifest has no real video', () => {
    const introVi = getSceneClipConfig('vi', 'intro', DEFAULT_SCENE_MANIFEST);
    expect(introVi.videoUrl).toBe('/scene/intro-vi.mp4');
    expect(introVi.posterUrl).toBe(PLACEHOLDER_INTERVIEWER_URL);
    expect(introVi.hasRealVideo).toBe(false);
    expect(introVi.subtitles.length).toBeGreaterThanOrEqual(2);
    expect(introVi.subtitles.join(' ')).toMatch(/phỏng vấn/i);

    const outroEn = getSceneClipConfig('en', 'outro', DEFAULT_SCENE_MANIFEST);
    expect(outroEn.videoUrl).toBe('/scene/outro-en.mp4');
    expect(outroEn.posterUrl).toBe(PLACEHOLDER_INTERVIEWER_OUTRO_URL);
    expect(outroEn.hasRealVideo).toBe(false);
    expect(outroEn.subtitles.join(' ')).toMatch(/thank you/i);
  });

  it('enables real video and real poster when manifest marks clip as available', () => {
    const manifest: SceneManifest = {
      clips: {
        'intro-vi': true,
        'intro-en': false,
        'outro-vi': true,
        'outro-en': false,
      },
      officeTvBackdrop: true,
    };

    const introVi = getSceneClipConfig('vi', 'intro', manifest);
    expect(introVi.hasRealVideo).toBe(true);
    expect(introVi.posterUrl).toBe('/scene/intro-vi-poster.jpg');

    const introEn = getSceneClipConfig('en', 'intro', manifest);
    expect(introEn.hasRealVideo).toBe(false);
    expect(introEn.posterUrl).toBe(PLACEHOLDER_INTERVIEWER_URL);

    expect(getOfficeBackdropUrl(manifest)).toBe(REAL_OFFICE_TV_URL);
    expect(getOfficeBackdropUrl(DEFAULT_SCENE_MANIFEST)).toBe(PLACEHOLDER_OFFICE_TV_URL);
  });

  it('loads manifest safely and falls back to DEFAULT_SCENE_MANIFEST on network or invalid JSON errors', async () => {
    const valid = await loadSceneManifest(async () => ({
      ok: true,
      json: async () => ({
        clips: { 'intro-vi': true, 'intro-en': true, 'outro-vi': false, 'outro-en': false },
        officeTvBackdrop: true,
      }),
    }));
    expect(valid.clips['intro-vi']).toBe(true);
    expect(valid.clips['intro-en']).toBe(true);
    expect(valid.clips['outro-vi']).toBe(false);
    expect(valid.officeTvBackdrop).toBe(true);

    const failed = await loadSceneManifest(async () => {
      throw new Error('network error');
    });
    expect(failed).toEqual(DEFAULT_SCENE_MANIFEST);

    const notOk = await loadSceneManifest(async () => ({
      ok: false,
      json: async () => ({}),
    }));
    expect(notOk).toEqual(DEFAULT_SCENE_MANIFEST);
  });
});
