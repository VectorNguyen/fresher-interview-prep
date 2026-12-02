import { defineConfig, devices } from '@playwright/test';

/**
 * E2E chạy trên PLAYWRIGHT_BASE_URL (preview/staging Vercel) nếu có;
 * mặc định tự bật `npm run dev` (Vite + plugin phục vụ api/ ở local) tại cổng 5173.
 * Kịch bản luồng chính gọi Gemini & Supabase THẬT nên chạy tuần tự (workers = 1).
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 8 * 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'vi-VN',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm run dev -- --port 5173 --strictPort',
        url: 'http://localhost:5173',
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
