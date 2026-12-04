import { TalkingHead } from '@met4citizen/talkinghead';
import { HeadAudio } from '@met4citizen/headaudio/dist/headaudio.min.mjs';
import * as piper from '@mintplex-labs/piper-tts-web';

type SpeakMetrics = {
  lang: 'vi' | 'en';
  voiceId: string;
  warmCache: boolean;
  downloadMs: number;
  predictMs: number;
  clickToSpeechMs: number;
  wavBytes: number;
  durationSec: number;
  sampleRate: number;
  rms: number;
  peak: number;
  visemeUpdates: number;
  distinctVisemes: string[];
  maxVisemeValue: number;
  headAudioStarted: number;
  headAudioEnded: number;
  fpsDuringSpeech: number;
  error?: string;
};

type SpikeState = {
  ready: boolean;
  initMs: number;
  fpsIdle: number;
  avatarUrl: string;
  runs: SpeakMetrics[];
  errors: string[];
  lastViseme: { key: string; value: number } | null;
};

const AVATAR_URL =
  'https://cdn.jsdelivr.net/gh/met4citizen/TalkingHead@main/avatars/brunette.glb';
const VI_VOICE = 'vi_VN-vais1000-medium' as const;
const EN_VOICE = 'en_US-hfc_female-medium' as const;

const VI_TEXT =
  'Xin chào bạn! Hãy giải thích sự khác nhau giữa var, let và const trong JavaScript.';
const EN_TEXT =
  'Hello! Can you explain the difference between var, let, and const in JavaScript?';

const state: SpikeState = {
  ready: false,
  initMs: 0,
  fpsIdle: 0,
  avatarUrl: AVATAR_URL,
  runs: [],
  errors: [],
  lastViseme: null,
};

declare global {
  interface Window {
    __SPIKE_STATE__: SpikeState;
    __SPIKE_ACTIONS__: {
      init: () => Promise<void>;
      speak: (lang: 'vi' | 'en', warmCache?: boolean) => Promise<SpeakMetrics>;
      setState: (mode: 'idle' | 'listening' | 'thinking') => void;
    };
  }
}

window.__SPIKE_STATE__ = state;

const logEl = document.getElementById('log')!;
const statusBadge = document.getElementById('status-badge')!;
const fpsBadge = document.getElementById('fps-badge')!;
const visemeBadge = document.getElementById('viseme-badge')!;

const btnInit = document.getElementById('btn-init') as HTMLButtonElement;
const btnSpeakVi = document.getElementById('btn-speak-vi') as HTMLButtonElement;
const btnSpeakEn = document.getElementById('btn-speak-en') as HTMLButtonElement;
const btnSpeakViWarm = document.getElementById('btn-speak-vi-warm') as HTMLButtonElement;
const btnIdle = document.getElementById('btn-state-idle') as HTMLButtonElement;
const btnListening = document.getElementById('btn-state-listening') as HTMLButtonElement;
const btnThinking = document.getElementById('btn-state-thinking') as HTMLButtonElement;

function log(msg: string) {
  const line = `[${new Date().toISOString().slice(11, 23)}] ${msg}`;
  console.log(line);
  logEl.textContent += line + '\n';
  logEl.scrollTop = logEl.scrollHeight;
}

let head: InstanceType<typeof TalkingHead> | null = null;
let headaudio: InstanceType<typeof HeadAudio> | null = null;

// Live viseme instrumentation for current run
let activeRunTracker: {
  visemeUpdates: number;
  distinctVisemes: Set<string>;
  maxVisemeValue: number;
  headAudioStarted: number;
  headAudioEnded: number;
} | null = null;

// FPS counter
let rafFrames = 0;
let rafWindowStart = performance.now();
let currentFps = 0;
function tickFps(now: number) {
  rafFrames++;
  const elapsed = now - rafWindowStart;
  if (elapsed >= 500) {
    currentFps = Math.round((rafFrames * 1000) / elapsed);
    fpsBadge.textContent = `FPS: ${currentFps}`;
    rafFrames = 0;
    rafWindowStart = now;
  }
  requestAnimationFrame(tickFps);
}
requestAnimationFrame(tickFps);

async function measureFps(durationMs: number): Promise<number> {
  return new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    function step(now: number) {
      frames++;
      if (now - start >= durationMs) {
        resolve(Math.round((frames * 1000) / (now - start)));
      } else {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  });
}

function analyzeAudioBuffer(buf: AudioBuffer): { rms: number; peak: number } {
  const ch = buf.getChannelData(0);
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < ch.length; i++) {
    const v = Math.abs(ch[i]);
    sumSq += ch[i] * ch[i];
    if (v > peak) peak = v;
  }
  return {
    rms: Number(Math.sqrt(sumSq / ch.length).toFixed(4)),
    peak: Number(peak.toFixed(4)),
  };
}

async function initAvatar() {
  if (state.ready) return;
  statusBadge.textContent = 'loading-avatar';
  const t0 = performance.now();
  try {
    const nodeAvatar = document.getElementById('avatar')!;
    head = new TalkingHead(nodeAvatar, {
      lipsyncModules: [],
      cameraView: 'upper',
      modelFPS: 30,
      avatarMood: 'neutral',
      mixerGainSpeech: 1.5,
    });

    log(`Loading GLB avatar: ${AVATAR_URL}`);
    await head.showAvatar({
      url: AVATAR_URL,
      body: 'F',
      avatarMood: 'neutral',
    });
    log('Avatar loaded.');

    // Register HeadAudio worklet & load model
    log('Registering HeadAudio AudioWorklet...');
    await head.audioCtx.audioWorklet.addModule('/spike-headaudio/headworklet.min.mjs');

    headaudio = new HeadAudio(head.audioCtx, {
      visemeMinMs: 80,
      visemeRampMs: 80,
      processorOptions: {},
      parameterData: {
        vadGateActiveDb: -45,
        vadGateInactiveDb: -60,
      },
    });

    await headaudio.loadModel('/spike-headaudio/model-en-mixed.bin');
    log('HeadAudio model loaded (model-en-mixed.bin).');

    // Connect audioSpeechGainNode -> HeadAudio & add 100ms delay before reverb
    head.audioSpeechGainNode.connect(headaudio);
    const delayNode = new DelayNode(head.audioCtx, { delayTime: 0.1 });
    head.audioSpeechGainNode.disconnect(head.audioReverbNode);
    head.audioSpeechGainNode.connect(delayNode);
    delayNode.connect(head.audioReverbNode);

    headaudio.onvalue = (key: string, value: number) => {
      if (head && head.mtAvatar && head.mtAvatar[key]) {
        Object.assign(head.mtAvatar[key], { newvalue: value, needsUpdate: true });
      }
      if (value > 0.05) {
        state.lastViseme = { key, value: Number(value.toFixed(3)) };
        visemeBadge.textContent = `Viseme: ${key}=${value.toFixed(2)}`;
      }
      if (activeRunTracker && value > 0.05) {
        activeRunTracker.visemeUpdates++;
        activeRunTracker.distinctVisemes.add(key);
        if (value > activeRunTracker.maxVisemeValue) {
          activeRunTracker.maxVisemeValue = Number(value.toFixed(3));
        }
      }
    };

    headaudio.onstarted = () => {
      if (activeRunTracker) activeRunTracker.headAudioStarted++;
      log('HeadAudio: speech started');
      head?.lookAtCamera(500);
    };

    headaudio.onended = () => {
      if (activeRunTracker) activeRunTracker.headAudioEnded++;
      log('HeadAudio: speech ended');
    };

    head.opt.update = headaudio.update.bind(headaudio);

    state.initMs = Math.round(performance.now() - t0);
    // Let initial WebGL shader compilation settle before measuring idle FPS
    await new Promise((r) => setTimeout(r, 600));
    state.fpsIdle = await measureFps(1500);
    state.ready = true;
    statusBadge.textContent = 'ready';

    btnSpeakVi.disabled = false;
    btnSpeakEn.disabled = false;
    btnSpeakViWarm.disabled = false;
    btnIdle.disabled = false;
    btnListening.disabled = false;
    btnThinking.disabled = false;

    log(`Init complete in ${state.initMs} ms | Idle FPS: ${state.fpsIdle}`);
  } catch (err) {
    const msg = err instanceof Error ? `${err.message}\n${err.stack}` : String(err);
    state.errors.push(msg);
    statusBadge.textContent = 'error';
    log(`INIT ERROR: ${msg}`);
    throw err;
  }
}

const ORT_WASM_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const PIPER_WASM_PATHS = {
  onnxWasm: ORT_WASM_CDN,
  piperData: `${piper.WASM_BASE}.data`,
  piperWasm: `${piper.WASM_BASE}.wasm`,
};

let activeTtsSession: piper.TtsSession | null = null;
let activeTtsVoiceId: string | null = null;

async function getPiperSession(
  voiceId: piper.VoiceId,
  onProgress?: piper.ProgressCallback
): Promise<piper.TtsSession> {
  if (activeTtsSession && activeTtsVoiceId === voiceId) {
    return activeTtsSession;
  }
  // Reset singleton when switching voiceId because @mintplex-labs/piper-tts-web
  // reuses _instance without re-initializing the ONNX model for a different voice.
  piper.TtsSession._instance = null;
  activeTtsSession = await piper.TtsSession.create({
    voiceId,
    progress: onProgress,
    wasmPaths: PIPER_WASM_PATHS,
    logger: (msg) => log(`[Piper] ${msg}`),
  });
  activeTtsVoiceId = voiceId;
  return activeTtsSession;
}

async function speakLanguage(lang: 'vi' | 'en', warmCache = false): Promise<SpeakMetrics> {
  if (!head || !headaudio) {
    throw new Error('Avatar not initialized');
  }
  const voiceId = lang === 'vi' ? VI_VOICE : EN_VOICE;
  const text = lang === 'vi' ? VI_TEXT : EN_TEXT;
  statusBadge.textContent = `synthesizing-${lang}`;

  const metrics: SpeakMetrics = {
    lang,
    voiceId,
    warmCache,
    downloadMs: 0,
    predictMs: 0,
    clickToSpeechMs: 0,
    wavBytes: 0,
    durationSec: 0,
    sampleRate: 0,
    rms: 0,
    peak: 0,
    visemeUpdates: 0,
    distinctVisemes: [],
    maxVisemeValue: 0,
    headAudioStarted: 0,
    headAudioEnded: 0,
    fpsDuringSpeech: 0,
  };

  const tClick = performance.now();
  try {
    if (head.audioCtx.state === 'suspended') {
      await head.audioCtx.resume();
    }

    const storedVoices = await piper.stored();
    const needsDownload = !storedVoices.includes(voiceId);
    let lastPct = -1;
    const tSess = performance.now();
    // Pass progress directly to TtsSession.create() instead of piper.download()
    // because piper.download() in v1.0.5 omits `await` on OPFS writeBlob().
    const session = await getPiperSession(voiceId, (p) => {
      if (p.total > 0) {
        const pct = Math.floor((p.loaded * 100) / p.total);
        if (pct >= lastPct + 25) {
          lastPct = pct;
          log(`Download ${voiceId}: ${pct}% (${(p.loaded / 1048576).toFixed(1)} MB)`);
        }
      }
    });
    if (needsDownload) {
      metrics.downloadMs = Math.round(performance.now() - tSess);
      log(`Downloaded & initialized ${voiceId} in ${metrics.downloadMs} ms`);
    }

    const tPred = performance.now();
    const wavBlob = await session.predict(text);
    metrics.predictMs = Math.round(performance.now() - tPred);
    metrics.wavBytes = wavBlob.size;

    const arrayBuffer = await wavBlob.arrayBuffer();
    const audioBuffer = await head.audioCtx.decodeAudioData(arrayBuffer.slice(0));
    metrics.durationSec = Number(audioBuffer.duration.toFixed(2));
    metrics.sampleRate = audioBuffer.sampleRate;
    const { rms, peak } = analyzeAudioBuffer(audioBuffer);
    metrics.rms = rms;
    metrics.peak = peak;

    metrics.clickToSpeechMs = Math.round(performance.now() - tClick);
    log(
      `Synthesized ${lang.toUpperCase()} (${metrics.wavBytes} bytes, ${metrics.durationSec}s @ ${metrics.sampleRate}Hz, RMS=${rms}, peak=${peak}) in predict=${metrics.predictMs}ms, clickToSpeech=${metrics.clickToSpeechMs}ms`
    );

    activeRunTracker = {
      visemeUpdates: 0,
      distinctVisemes: new Set<string>(),
      maxVisemeValue: 0,
      headAudioStarted: 0,
      headAudioEnded: 0,
    };

    statusBadge.textContent = `speaking-${lang}`;
    // Play decoded AudioBuffer through TalkingHead's audioSpeechGainNode (feeds HeadAudio + speaker)
    const src = head.audioCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(head.audioSpeechGainNode);

    const endedPromise = new Promise<void>((resolve) => {
      src.onended = () => resolve();
    });

    const fpsPromise = measureFps(Math.min(2000, Math.max(800, Math.round(audioBuffer.duration * 800))));
    src.start();
    metrics.fpsDuringSpeech = await fpsPromise;
    await endedPromise;
    // Brief grace window for HeadAudio trailing viseme/ended event
    await new Promise((r) => setTimeout(r, 250));

    metrics.visemeUpdates = activeRunTracker.visemeUpdates;
    metrics.distinctVisemes = Array.from(activeRunTracker.distinctVisemes);
    metrics.maxVisemeValue = activeRunTracker.maxVisemeValue;
    metrics.headAudioStarted = activeRunTracker.headAudioStarted;
    metrics.headAudioEnded = activeRunTracker.headAudioEnded;
    activeRunTracker = null;

    statusBadge.textContent = 'ready';
    log(
      `Done ${lang.toUpperCase()}: visemeUpdates=${metrics.visemeUpdates}, distinct=[${metrics.distinctVisemes.join(',')}], maxVal=${metrics.maxVisemeValue}, started=${metrics.headAudioStarted}, ended=${metrics.headAudioEnded}, FPS=${metrics.fpsDuringSpeech}`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    metrics.error = msg;
    state.errors.push(msg);
    statusBadge.textContent = 'error';
    log(`SPEAK ERROR (${lang}): ${msg}`);
  }

  state.runs.push(metrics);
  return metrics;
}

function setAvatarState(mode: 'idle' | 'listening' | 'thinking') {
  if (!head) return;
  statusBadge.textContent = mode;
  if (mode === 'idle') {
    head.setMood('neutral');
  } else if (mode === 'listening') {
    head.setMood('happy');
    head.lookAtCamera(1500);
  } else if (mode === 'thinking') {
    head.setMood('neutral');
    head.lookAt(0.3, 0.2, 1500);
  }
  log(`State -> ${mode}`);
}

btnInit.addEventListener('click', () => { void initAvatar(); });
btnSpeakVi.addEventListener('click', () => { void speakLanguage('vi', false); });
btnSpeakEn.addEventListener('click', () => { void speakLanguage('en', false); });
btnSpeakViWarm.addEventListener('click', () => { void speakLanguage('vi', true); });
btnIdle.addEventListener('click', () => setAvatarState('idle'));
btnListening.addEventListener('click', () => setAvatarState('listening'));
btnThinking.addEventListener('click', () => setAvatarState('thinking'));

window.__SPIKE_ACTIONS__ = {
  init: initAvatar,
  speak: speakLanguage,
  setState: setAvatarState,
};

log('Spike page ready. Click "1. Init Avatar + HeadAudio".');
