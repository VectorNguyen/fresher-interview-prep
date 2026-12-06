import type { InterviewLanguage } from '../../../shared/types';

export type SceneClipKind = 'intro' | 'outro';
export type SceneClipKey = 'intro-vi' | 'intro-en' | 'outro-vi' | 'outro-en';

export interface SceneManifest {
  clips: Record<SceneClipKey, boolean>;
  officeTvBackdrop: boolean;
}

export interface SceneClipConfig {
  key: SceneClipKey;
  videoUrl: string;
  audioUrl: string;
  posterUrl: string;
  hasRealVideo: boolean;
  durationHintSec: number;
  subtitles: readonly string[];
}

export const SCENE_MANIFEST_URL = '/scene/manifest.json';
export const PLACEHOLDER_INTERVIEWER_URL = '/scene/interviewer-intro.jpg';
export const PLACEHOLDER_INTERVIEWER_OUTRO_URL = '/scene/interviewer-outro.jpg';
export const PLACEHOLDER_OFFICE_TV_URL = '/scene/office-tv-backdrop.jpg';
export const REAL_OFFICE_TV_URL = '/scene/office-tv-backdrop.jpg';

export const DEFAULT_SCENE_MANIFEST: SceneManifest = {
  clips: {
    'intro-vi': false,
    'intro-en': false,
    'outro-vi': false,
    'outro-en': false,
  },
  officeTvBackdrop: false,
};

export const SCENE_SUBTITLES: Record<SceneClipKey, readonly string[]> = {
  'intro-vi': [
    'Chào bạn, mình là kỹ sư phần mềm phụ trách buổi phỏng vấn kỹ thuật hôm nay.',
    'Buổi phỏng vấn gồm các câu hỏi ngắn theo kỹ năng bạn chọn. Mỗi câu bạn sẽ trả lời trực tiếp bằng giọng nói trong thời gian quy định.',
    'Cứ bình tĩnh, trình bày rõ ý và ví dụ thực tế nhé — mình chuyển sang màn hình câu hỏi và bắt đầu ngay thôi!',
  ],
  'intro-en': [
    'Hi there, I am a software engineer hosting your technical interview today.',
    'We will walk through a few focused questions based on your selected skills, with a timed window to answer each one by voice.',
    'Take a breath, structure your answer clearly with concrete examples — let us switch to the screen and get started!',
  ],
  'outro-vi': [
    'Cảm ơn bạn đã hoàn thành buổi phỏng vấn hôm nay.',
    'Hệ thống đang tổng hợp điểm số, nhận xét chi tiết và lời giải tham khảo ngay sau đây. Chúc bạn ôn tập thật tốt!',
  ],
  'outro-en': [
    'Thank you for completing today’s technical interview.',
    'Your detailed score breakdown, feedback, and reference solutions will be ready in just a moment. Best of luck!',
  ],
};

const DURATION_HINT_SEC: Record<SceneClipKind, number> = {
  intro: 14,
  outro: 6,
};

export function getSceneClipKey(language: InterviewLanguage, kind: SceneClipKind): SceneClipKey {
  return `${kind}-${language}` as SceneClipKey;
}

export function getSceneClipConfig(
  language: InterviewLanguage,
  kind: SceneClipKind,
  manifest: SceneManifest = DEFAULT_SCENE_MANIFEST
): SceneClipConfig {
  const key = getSceneClipKey(language, kind);
  const hasRealVideo = Boolean(manifest.clips[key]);
  return {
    key,
    videoUrl: `/scene/${key}.mp4`,
    audioUrl: `/scene/${key}.wav`,
    posterUrl: hasRealVideo
      ? `/scene/${key}-poster.jpg`
      : kind === 'outro'
        ? PLACEHOLDER_INTERVIEWER_OUTRO_URL
        : PLACEHOLDER_INTERVIEWER_URL,
    hasRealVideo,
    durationHintSec: DURATION_HINT_SEC[kind],
    subtitles: SCENE_SUBTITLES[key],
  };
}

export function getOfficeBackdropUrl(manifest: SceneManifest = DEFAULT_SCENE_MANIFEST): string {
  return manifest.officeTvBackdrop ? REAL_OFFICE_TV_URL : PLACEHOLDER_OFFICE_TV_URL;
}

interface ManifestResponseLike {
  ok: boolean;
  json(): Promise<unknown>;
}

export type ManifestFetcher = (url: string) => Promise<ManifestResponseLike>;

export async function loadSceneManifest(
  fetcher: ManifestFetcher = (url) => fetch(url, { cache: 'no-cache' })
): Promise<SceneManifest> {
  try {
    const res = await fetcher(SCENE_MANIFEST_URL);
    if (!res.ok) return DEFAULT_SCENE_MANIFEST;
    const raw = (await res.json()) as Partial<SceneManifest> | null;
    if (!raw || typeof raw !== 'object') return DEFAULT_SCENE_MANIFEST;
    const rawClips = (raw.clips ?? {}) as Partial<Record<SceneClipKey, unknown>>;
    return {
      clips: {
        'intro-vi': rawClips['intro-vi'] === true,
        'intro-en': rawClips['intro-en'] === true,
        'outro-vi': rawClips['outro-vi'] === true,
        'outro-en': rawClips['outro-en'] === true,
      },
      officeTvBackdrop: raw.officeTvBackdrop === true,
    };
  } catch {
    return DEFAULT_SCENE_MANIFEST;
  }
}
