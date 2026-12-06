import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { GeminiGradingSchema } from '../../shared/schemas.js';
import type { GeminiGradingResult } from '../../shared/types.js';
import { ApiError } from './http.js';

// gemini-2.5-flash đã ngừng cấp cho key mới (404, 2026-12); flash-lite phản hồi ~1–2s, vừa ngân sách 52s/lượt.
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const MIN_MEANINGFUL_CALL_MS = 6_000;
export const TRANSIENT_BACKOFF_MS = 1_000;

export class AiServiceError extends ApiError {
  readonly callsUsed: number;

  constructor(
    code: 'AI_TIMEOUT' | 'AI_INVALID_SCHEMA' | 'AI_GRADING_FAILED' | 'AI_GENERATION_FAILED',
    message: string,
    status: 502 | 504,
    callsUsed: number
  ) {
    super(code, message, status, { retryable: true });
    this.name = 'AiServiceError';
    this.callsUsed = callsUsed;
  }
}

export type GeminiContentPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export type GeminiContents =
  | string
  | Array<{ role?: string; parts: GeminiContentPart[] }>;

export interface GeminiGenerateContentParams {
  model: string;
  contents: GeminiContents;
  config: {
    systemInstruction: string;
    temperature: number;
    responseMimeType: string;
    responseSchema: Schema;
    abortSignal?: AbortSignal;
  };
}

export interface GeminiClientLike {
  models: {
    generateContent(
      params: GeminiGenerateContentParams
    ): Promise<{ text?: string | null }>;
  };
}

export const GEMINI_GRADING_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    scores: {
      type: Type.OBJECT,
      properties: {
        accuracy: { type: Type.INTEGER },
        structure: { type: Type.INTEGER },
        examples: { type: Type.INTEGER },
      },
      required: ['accuracy', 'structure', 'examples'],
    },
    feedback: {
      type: Type.OBJECT,
      properties: {
        accuracy: { type: Type.STRING },
        structure: { type: Type.STRING },
        examples: { type: Type.STRING },
      },
      required: ['accuracy', 'structure', 'examples'],
    },
    evidence_quotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterion: {
            type: Type.STRING,
            enum: ['accuracy', 'structure', 'examples'],
          },
          quote: { type: Type.STRING },
          comment: { type: Type.STRING },
          missing_content: { type: Type.BOOLEAN },
        },
        required: ['criterion', 'quote', 'comment', 'missing_content'],
      },
    },
    is_off_topic: { type: Type.BOOLEAN },
    next_action: {
      type: Type.STRING,
      enum: ['follow_up', 'next_question'],
    },
    follow_up_question: {
      type: Type.STRING,
      nullable: true,
    },
    covered_key_points: {
      type: Type.ARRAY,
      items: { type: Type.INTEGER },
    },
    missing_key_points: {
      type: Type.ARRAY,
      items: { type: Type.INTEGER },
    },
  },
  required: [
    'scores',
    'feedback',
    'evidence_quotes',
    'is_off_topic',
    'next_action',
    'follow_up_question',
  ],
};

let cachedClient: GeminiClientLike | null = null;

function getDefaultGeminiClient(): GeminiClientLike {
  if (cachedClient) return cachedClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiServiceError(
      'AI_GRADING_FAILED',
      'Thiếu cấu hình GEMINI_API_KEY ở máy chủ.',
      502,
      0
    );
  }
  // Default Google AI Studio configuration (as confirmed by user)
  cachedClient = new GoogleGenAI({ apiKey }) as unknown as GeminiClientLike;
  return cachedClient;
}

function isTransientError(err: unknown): { transient: boolean; isTimeout: boolean } {
  if (!err || typeof err !== 'object') {
    return { transient: false, isTimeout: false };
  }
  const e = err as { name?: string; status?: number; code?: number | string; message?: string };
  if (e.name === 'AbortError' || e.name === 'TimeoutError') {
    return { transient: true, isTimeout: true };
  }
  const status = typeof e.status === 'number' ? e.status : Number(e.code);
  if (status === 429 || status === 503) {
    return { transient: true, isTimeout: false };
  }
  const msg = (e.message ?? '').toLowerCase();
  if (msg.includes('abort') || msg.includes('timeout') || msg.includes('timed out')) {
    return { transient: true, isTimeout: true };
  }
  if (msg.includes('429') || msg.includes('503') || msg.includes('resource_exhausted')) {
    return { transient: true, isTimeout: false };
  }
  return { transient: false, isTimeout: false };
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ZodSafeParseLike<T> {
  safeParse(
    data: unknown
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: Array<{ path: ReadonlyArray<PropertyKey>; message: string }> } };
}

export interface CallGeminiJsonParams<T> {
  systemInstruction: string;
  contents: GeminiContents;
  responseSchema: Schema;
  zodSchema: ZodSafeParseLike<T>;
  perCallTimeoutMs: 25_000 | 45_000;
  deadlineMs: number;
  temperature?: number;
  maxCalls?: number;
  initialCallsUsed?: number;
  model?: string;
  schemaRetryHint?: string;
  failureCode?: 'AI_GRADING_FAILED' | 'AI_GENERATION_FAILED';
  failureMessage?: string;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  client?: GeminiClientLike;
}

export interface CallGeminiJsonOutput<T> {
  result: T;
  modelVersion: string;
  latencyMs: number;
  callsUsed: number;
}

export async function callGeminiJson<T>(
  params: CallGeminiJsonParams<T>
): Promise<CallGeminiJsonOutput<T>> {
  const now = params.now ?? (() => Date.now());
  const sleep = params.sleep ?? defaultSleep;
  const client = params.client ?? getDefaultGeminiClient();
  const modelVersion = params.model || process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const maxCalls = params.maxCalls ?? 2;
  const temperature = params.temperature ?? 0.1;
  const failureCode = params.failureCode ?? 'AI_GRADING_FAILED';
  const failureMessage =
    params.failureMessage ??
    'Không thể kết nối dịch vụ chấm điểm AI. Câu trả lời của bạn đã được lưu an toàn.';

  let callsUsed = params.initialCallsUsed ?? 0;
  let activeContents = params.contents;
  const startAll = now();

  while (callsUsed < maxCalls) {
    const remainingMs = params.deadlineMs - now();
    if (remainingMs < MIN_MEANINGFUL_CALL_MS) {
      throw new AiServiceError(
        'AI_TIMEOUT',
        'AI phản hồi chậm vượt thời gian chờ cho phép.',
        504,
        callsUsed
      );
    }

    const callTimeoutMs = Math.min(params.perCallTimeoutMs, remainingMs);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), callTimeoutMs);

    callsUsed += 1;
    let rawText: string | null | undefined;
    try {
      const response = await client.models.generateContent({
        model: modelVersion,
        contents: activeContents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          abortSignal: controller.signal,
        },
      });
      rawText = response.text;
    } catch (err) {
      clearTimeout(timer);
      const { transient, isTimeout } = isTransientError(err);
      const remAfter = params.deadlineMs - now();
      if (
        transient &&
        callsUsed < maxCalls &&
        remAfter >= MIN_MEANINGFUL_CALL_MS + TRANSIENT_BACKOFF_MS
      ) {
        await sleep(TRANSIENT_BACKOFF_MS);
        continue;
      }
      const errInfo = err as { status?: number; message?: string };
      console.error(
        `[gemini] model=${modelVersion} call=${callsUsed} status=${errInfo?.status ?? 'n/a'}: ${String(
          errInfo?.message ?? err
        ).slice(0, 300)}`
      );
      if (isTimeout || remAfter < MIN_MEANINGFUL_CALL_MS) {
        throw new AiServiceError(
          'AI_TIMEOUT',
          'AI đang phản hồi chậm. Vui lòng thử lại.',
          504,
          callsUsed
        );
      }
      throw new AiServiceError(failureCode, failureMessage, 502, callsUsed);
    }
    clearTimeout(timer);

    let validationSummary: string;
    try {
      const parsedJson: unknown = JSON.parse(rawText ?? '');
      const validated = params.zodSchema.safeParse(parsedJson);
      if (validated.success) {
        return {
          result: validated.data,
          modelVersion,
          latencyMs: Math.max(0, now() - startAll),
          callsUsed,
        };
      }
      validationSummary = validated.error.issues
        .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
        .join('; ');
    } catch (parseErr) {
      validationSummary = `JSON không hợp lệ: ${parseErr instanceof Error ? parseErr.message : 'parse error'}`;
    }

    const remAfterParse = params.deadlineMs - now();
    if (callsUsed < maxCalls && remAfterParse >= MIN_MEANINGFUL_CALL_MS) {
      const hint =
        params.schemaRetryHint ??
        'Hãy trả lại JSON hợp lệ đầy đủ các trường theo đúng schema yêu cầu.';
      const correctionNote = `[SỬA LỖI SCHEMA TỰ ĐỘNG]: Kết quả JSON trước vi phạm cấu trúc (${validationSummary}). ${hint}`;
      activeContents =
        typeof params.contents === 'string'
          ? `${params.contents}\n\n${correctionNote}`
          : [...params.contents, { role: 'user', parts: [{ text: correctionNote }] }];
      continue;
    }

    if (remAfterParse < MIN_MEANINGFUL_CALL_MS) {
      throw new AiServiceError(
        'AI_TIMEOUT',
        'AI xử lý quá thời gian cho phép khi chuẩn hóa kết quả.',
        504,
        callsUsed
      );
    }

    throw new AiServiceError(
      'AI_INVALID_SCHEMA',
      'Kết quả AI trả về không đúng định dạng yêu cầu.',
      502,
      callsUsed
    );
  }

  throw new AiServiceError(
    'AI_TIMEOUT',
    'Đã đạt giới hạn thời gian hoặc số lần gọi AI cho lượt này.',
    504,
    callsUsed
  );
}

export interface CallGeminiStructuredParams {
  systemInstruction: string;
  contents: string;
  perCallTimeoutMs: 25_000 | 45_000;
  deadlineMs: number;
  maxCalls?: number;
  initialCallsUsed?: number;
  model?: string;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  client?: GeminiClientLike;
}

export interface CallGeminiStructuredOutput {
  result: GeminiGradingResult;
  modelVersion: string;
  latencyMs: number;
  callsUsed: number;
}

export async function callGeminiStructured(
  params: CallGeminiStructuredParams
): Promise<CallGeminiStructuredOutput> {
  return callGeminiJson<GeminiGradingResult>({
    ...params,
    responseSchema: GEMINI_GRADING_RESPONSE_SCHEMA,
    zodSchema: GeminiGradingSchema,
    temperature: 0.1,
    schemaRetryHint:
      'Hãy trả lại JSON hợp lệ đầy đủ 3 tiêu chí với điểm nguyên 0–5.',
    failureCode: 'AI_GRADING_FAILED',
    failureMessage:
      'Không thể kết nối dịch vụ chấm điểm AI. Câu trả lời của bạn đã được lưu an toàn.',
  });
}
