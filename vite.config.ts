import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * CHỈ dùng khi `npm run dev`: phục vụ các Vercel Function trong `api/` qua SSR loader của Vite
 * để chạy thử trọn luồng ở local (không ảnh hưởng bản build/deploy trên Vercel).
 * Biến server (SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY) chỉ nạp vào process.env của Node,
 * không bao giờ đưa vào bundle frontend (Vite chỉ expose biến có tiền tố VITE_).
 */
function resolveApiFile(root: string, pathname: string): string | null {
  const segments = pathname.replace(/^\/+|\/+$/g, '').split('/');
  const walk = (dir: string, rest: string[]): string | null => {
    if (rest.length === 0) {
      const index = path.join(dir, 'index.ts');
      return fs.existsSync(index) ? index : null;
    }
    const [head, ...tail] = rest;
    if (tail.length === 0 && fs.existsSync(path.join(dir, `${head}.ts`))) return path.join(dir, `${head}.ts`);
    if (fs.existsSync(path.join(dir, head)) && !head.startsWith('_')) {
      const found = walk(path.join(dir, head), tail);
      if (found) return found;
    }
    if (tail.length === 0 && fs.existsSync(dir)) {
      const dynamicFile = fs.readdirSync(dir).find((f) => /^\[.+\]\.ts$/.test(f));
      if (dynamicFile) return path.join(dir, dynamicFile);
    }
    const dynamic = fs.existsSync(dir) ? fs.readdirSync(dir).find((d) => /^\[.+\]$/.test(d)) : undefined;
    return dynamic ? walk(path.join(dir, dynamic), tail) : null;
  };
  if (segments[0] !== 'api') return null;
  return walk(path.join(root, 'api'), segments.slice(1));
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function localApiPlugin(): Plugin {
  return {
    name: 'local-vercel-api',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      const env = loadEnv(server.config.mode, server.config.root, '');
      for (const [k, v] of Object.entries(env)) if (process.env[k] === undefined) process.env[k] = v;

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();
        const file = resolveApiFile(server.config.root, url.pathname);
        const method = (req.method ?? 'GET').toUpperCase();
        try {
          const mod = file ? ((await server.ssrLoadModule(file)) as Record<string, unknown>) : null;
          const handler = mod?.[method];
          if (typeof handler !== 'function') {
            res.statusCode = file ? 405 : 404;
            res.end();
            return;
          }
          const body = method === 'GET' || method === 'HEAD' ? undefined : await readBody(req);
          const request = new Request(`http://localhost${req.url}`, {
            method,
            headers: req.headers as Record<string, string>,
            body: body && body.length > 0 ? new Uint8Array(body) : undefined,
          });
          const response = (await handler(request)) as Response;
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(`[local-api] ${method} ${url.pathname}: ${String(err)}`);
          res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  worker: {
    format: 'es',
  },
});
