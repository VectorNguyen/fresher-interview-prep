declare module '@met4citizen/talkinghead' {
  export class TalkingHead {
    constructor(node: HTMLElement, options?: Record<string, unknown>);
  }
}

declare module '@met4citizen/headaudio/dist/headaudio.min.mjs' {
  export class HeadAudio extends AudioWorkletNode {
    constructor(
      audioCtx: AudioContext,
      options?: {
        visemeMinMs?: number;
        visemeRampMs?: number;
        processorOptions?: Record<string, unknown>;
        parameterData?: Record<string, number>;
      }
    );
    loadModel(url: string): Promise<void>;
    update(dt: number): void;
    onvalue: ((key: string, value: number) => void) | null;
    onstarted: (() => void) | null;
    onended: (() => void) | null;
  }
}
