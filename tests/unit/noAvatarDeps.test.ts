import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

const REMOVED_DEPS = [
  '@met4citizen/talkinghead',
  '@met4citizen/headaudio',
  '@mintplex-labs/piper-tts-web',
  'three',
  'onnxruntime-web',
];

function collectFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('AC-V3-14: Avatar 3D stack removed cleanly without removing browser TTS', () => {
  it('removes TalkingHead, HeadAudio, Piper, Three.js, and ONNX packages from package.json', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const dep of REMOVED_DEPS) {
      expect(allDeps[dep], `package.json must not depend on ${dep}`).toBeUndefined();
    }
  });

  it('removes avatar component, lib, public assets, and ambient type declarations', () => {
    expect(fs.existsSync(path.join(ROOT, 'src/components/avatar'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/lib/avatar'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'public/avatar'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/types/avatar-libs.d.ts'))).toBe(false);
  });

  it('has zero imports of removed 3D/TTS packages or .glb/.onnx references in src/', () => {
    const files = collectFiles(path.join(ROOT, 'src'));
    const forbiddenPattern =
      /@met4citizen\/talkinghead|@met4citizen\/headaudio|@mintplex-labs\/piper-tts-web|from\s+['"]three['"]|onnxruntime-web|\.glb\b|\.onnx\b|AvatarPanel/;
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(
        forbiddenPattern.test(content),
        `${path.relative(ROOT, file)} must not reference removed Avatar 3D stack`
      ).toBe(false);
    }
  });

  it('keeps browser Web Speech synthesis hook intact (🔊)', () => {
    expect(fs.existsSync(path.join(ROOT, 'src/hooks/useSpeechSynthesis.ts'))).toBe(true);
  });
});
