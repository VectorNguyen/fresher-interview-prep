import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vercel chạy api/ như ES module của Node (package.json "type": "module") và KHÔNG bundle,
 * nên mọi import tương đối trong api/ và shared/ phải có đuôi ".js" — thiếu đuôi sẽ gây
 * ERR_MODULE_NOT_FOUND (500 FUNCTION_INVOCATION_FAILED) dù Vite/Vitest ở local vẫn chạy được.
 */
function listTsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listTsFiles(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}

const RELATIVE_IMPORT = /(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g;

describe('import ESM chạy được trên Vercel Functions', () => {
  const files = ['api', 'shared'].flatMap((d) => listTsFiles(path.join(process.cwd(), d)));

  it('quét được file trong api/ và shared/', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it('mọi import tương đối đều có đuôi .js và trỏ tới file .ts tồn tại', () => {
    const problems: string[] = [];
    for (const file of files) {
      const src = fs.readFileSync(file, 'utf8');
      for (const [, spec] of src.matchAll(RELATIVE_IMPORT)) {
        const rel = path.relative(process.cwd(), file);
        if (!spec.endsWith('.js')) {
          problems.push(`${rel}: thiếu đuôi .js ở '${spec}'`);
          continue;
        }
        const target = path.resolve(path.dirname(file), spec.replace(/\.js$/, '.ts'));
        if (!fs.existsSync(target)) problems.push(`${rel}: '${spec}' không trỏ tới file .ts nào`);
      }
    }
    expect(problems).toEqual([]);
  });
});
