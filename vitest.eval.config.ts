import { defineConfig } from 'vitest/config';

// Cấu hình riêng cho bộ Eval gọi Gemini thật (không chạy trong `npm test`).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/eval/**/*.eval.ts'],
    globals: false,
  },
});
