import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const WORKDIR = 'c:/Users/Admin/Downloads/fresher-interview-prep';
const OUT_DIR = 'C:/Users/Admin/.gemini/antigravity/brain/587a50f3-3752-40f5-8159-faccaafc945e/scratch/spike-out';
fs.mkdirSync(OUT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Vite startup timeout waiting for ${url}`);
}

async function startVite(port) {
  const viteBin = path.join(WORKDIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const proc = spawn(process.execPath, [viteBin, '--port', String(port), '--strictPort'], {
    cwd: WORKDIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  proc.stdout.on('data', (d) => process.stdout.write(`[VITE] ${d}`));
  proc.stderr.on('data', (d) => process.stderr.write(`[VITE ERR] ${d}`));
  await waitForServer(`http://localhost:${port}/spike-avatar.html`, 20000);
  return proc;
}

async function main() {
  const port = 5199;
  const vite = await startVite(port);
  console.log(`Vite running on http://localhost:${port}`);

  const netLog = [];
  const consoleErrors = [];
  const pageErrors = [];

  let browser;
  try {
    // Launch Chromium with hardware ANGLE D3D11 WebGL & autoplay unlocked for AudioContext
    browser = await chromium.launch({
      headless: true,
      args: [
        '--autoplay-policy=no-user-gesture-required',
        '--use-gl=angle',
        '--use-angle=d3d11',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    });
    const context = await browser.newContext({ viewport: { width: 1200, height: 760 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      const txt = msg.text();
      if (msg.type() === 'error') {
        consoleErrors.push(txt);
        console.error('[CONSOLE ERROR]', txt);
      } else {
        console.log('[PAGE]', txt);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
      console.error('[PAGE ERROR]', err.message);
    });
    page.on('response', async (res) => {
      try {
        const url = res.url();
        const status = res.status();
        const cl = res.headers()['content-length'];
        let bytes = cl ? Number(cl) : 0;
        if (!bytes && status === 200 && !url.includes('.onnx')) {
          try {
            const buf = await res.body();
            bytes = buf.length;
          } catch {
            // ignore streaming/opaque bodies
          }
        }
        netLog.push({ url, status, bytes });
      } catch {
        // ignore
      }
    });

    await page.goto(`http://localhost:${port}/spike-avatar.html`, { waitUntil: 'networkidle' });

    // 1. Init Avatar + HeadAudio
    console.log('--- Step 1: Init Avatar + HeadAudio ---');
    await page.click('#btn-init');
    await page.waitForFunction(() => window.__SPIKE_STATE__?.ready === true || window.__SPIKE_STATE__?.errors?.length > 0, {
      timeout: 60000,
    });

    const afterInit = await page.evaluate(() => window.__SPIKE_STATE__);
    if (!afterInit.ready) {
      throw new Error(`Init failed: ${JSON.stringify(afterInit.errors)}`);
    }
    await page.locator('#avatar').screenshot({ path: path.join(OUT_DIR, 'avatar-idle.png') });
    await page.screenshot({ path: path.join(OUT_DIR, 'spike-idle-full.png') });

    // 2. Speak VI (cold download + synthesize + lip-sync)
    console.log('--- Step 2: Speak VI (cold) ---');
    const speakViPromise = page.evaluate(() => window.__SPIKE_ACTIONS__.speak('vi', false));
    // Wait for speaking status and capture mid-speech frame with viseme active
    try {
      await page.waitForFunction(
        () =>
          document.getElementById('status-badge')?.textContent === 'speaking-vi' &&
          (window.__SPIKE_STATE__?.lastViseme?.value ?? 0) > 0.1,
        { timeout: 120000 }
      );
      await page.locator('#avatar').screenshot({ path: path.join(OUT_DIR, 'avatar-speaking-vi.png') });
      await page.screenshot({ path: path.join(OUT_DIR, 'spike-speaking-vi-full.png') });
    } catch {
      console.warn('Did not catch mid-speech VI viseme screenshot before end');
    }
    const viCold = await speakViPromise;
    console.log('VI COLD RESULT:', JSON.stringify(viCold));

    // 3. Speak VI (warm cache)
    console.log('--- Step 3: Speak VI (warm cache) ---');
    const viWarm = await page.evaluate(() => window.__SPIKE_ACTIONS__.speak('vi', true));
    console.log('VI WARM RESULT:', JSON.stringify(viWarm));

    // 4. Speak EN (cold download + synthesize + lip-sync)
    console.log('--- Step 4: Speak EN (cold) ---');
    const speakEnPromise = page.evaluate(() => window.__SPIKE_ACTIONS__.speak('en', false));
    try {
      await page.waitForFunction(
        () =>
          document.getElementById('status-badge')?.textContent === 'speaking-en' &&
          (window.__SPIKE_STATE__?.lastViseme?.value ?? 0) > 0.1,
        { timeout: 120000 }
      );
      await page.locator('#avatar').screenshot({ path: path.join(OUT_DIR, 'avatar-speaking-en.png') });
    } catch {
      console.warn('Did not catch mid-speech EN viseme screenshot before end');
    }
    const enCold = await speakEnPromise;
    console.log('EN COLD RESULT:', JSON.stringify(enCold));

    // 5. Test warm EN + avatar states
    console.log('--- Step 5: Speak EN (warm) + States ---');
    const enWarm = await page.evaluate(() => window.__SPIKE_ACTIONS__.speak('en', true));
    console.log('EN WARM RESULT:', JSON.stringify(enWarm));

    await page.evaluate(() => window.__SPIKE_ACTIONS__.setState('listening'));
    await page.waitForTimeout(400);
    await page.locator('#avatar').screenshot({ path: path.join(OUT_DIR, 'avatar-listening.png') });
    await page.evaluate(() => window.__SPIKE_ACTIONS__.setState('thinking'));
    await page.waitForTimeout(400);
    await page.locator('#avatar').screenshot({ path: path.join(OUT_DIR, 'avatar-thinking.png') });

    const finalState = await page.evaluate(() => window.__SPIKE_STATE__);
    const summary = {
      finalState,
      consoleErrors,
      pageErrors,
      networkSummary: netLog.filter((n) => n.bytes > 10000 || n.url.includes('.onnx') || n.url.includes('.glb') || n.url.includes('.wasm') || n.url.includes('.bin')),
      totalDownloadedBytes: netLog.reduce((acc, n) => acc + (n.bytes || 0), 0),
    };
    fs.writeFileSync(path.join(OUT_DIR, 'metrics.json'), JSON.stringify(summary, null, 2));
    console.log('=== SUMMARY SAVED TO metrics.json ===');
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    if (browser) await browser.close();
    vite.kill('SIGTERM');
    // Force kill child tree on Windows
    spawn('taskkill', ['/pid', String(vite.pid), '/f', '/t'], { shell: true });
  }
}

main().catch((err) => {
  console.error('SPIKE RUNNER FAILED:', err);
  process.exit(1);
});

