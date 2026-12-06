import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AVATAR_GLB_URL,
  AVATAR_STATE_LABELS,
  HEADAUDIO_MODEL_URL,
  HEADAUDIO_WORKLET_URL,
  ONNX_WASM_CDN_BASE,
  detectWebGLSupport,
  getVoiceIdForLanguage,
} from '../../src/lib/avatar/avatarConfig';

const HEAVY_PKG_RE =
  /^\s*import\s+[^'"]*['"](three|@met4citizen\/talkinghead|@met4citizen\/headaudio|@mintplex-labs\/piper-tts-web|onnxruntime-web)([^'"]*)['"]/m;

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('Avatar 3D Lazy-load config & static import guard (AC-V2-16..19 / RF #5)', () => {
  it('maps session language vi/en to verified Piper voice IDs and static asset paths', () => {
    expect(getVoiceIdForLanguage('vi')).toBe('vi_VN-vais1000-medium');
    expect(getVoiceIdForLanguage('en')).toBe('en_US-hfc_female-medium');
    expect(HEADAUDIO_WORKLET_URL).toBe('/avatar/headworklet.min.mjs');
    expect(HEADAUDIO_MODEL_URL).toBe('/avatar/model-en-mixed.bin');
    expect(AVATAR_GLB_URL).toContain('brunette.glb');
    expect(ONNX_WASM_CDN_BASE).toMatch(/onnxruntime-web@\d+\.\d+\.\d+\/dist\/$/);
  });

  it('defines labels for all 4 required avatar states (idle, speaking, listening, thinking)', () => {
    expect(Object.keys(AVATAR_STATE_LABELS).sort()).toEqual(['idle', 'listening', 'speaking', 'thinking']);
  });

  it('detects WebGL support safely without throwing', () => {
    const yesDoc = {
      createElement: () => ({
        getContext: (ctx: string) => (ctx === 'webgl2' ? {} : null),
      }),
    };
    const noDoc = {
      createElement: () => ({
        getContext: () => null,
      }),
    };
    expect(detectWebGLSupport(yesDoc)).toBe(true);
    expect(detectWebGLSupport(noDoc)).toBe(false);
  });

  it('RF #5: NO file outside src/components/avatar/ and src/lib/avatar/ statically imports heavy 3D/TTS packages', () => {
    const srcRoot = path.join(process.cwd(), 'src');
    const allowedPrefixes = [
      path.join(srcRoot, 'components', 'avatar') + path.sep,
      path.join(srcRoot, 'lib', 'avatar') + path.sep,
    ];
    const violations: string[] = [];
    for (const file of walkSourceFiles(srcRoot)) {
      if (allowedPrefixes.some((prefix) => file.startsWith(prefix))) continue;
      const content = fs.readFileSync(file, 'utf8');
      if (HEAVY_PKG_RE.test(content)) {
        violations.push(path.relative(process.cwd(), file));
      }
    }
    expect(violations).toEqual([]);
  });
});
