import { Type, type Schema } from '@google/genai';
import { z } from 'zod';
import type { InterviewLanguage } from '../../shared/types.js';
import { callGeminiJson, type GeminiClientLike } from './gemini.js';
import { ApiError } from './http.js';

/** Giới hạn kích thước file ghi âm tối đa 3 MB (khớp giới hạn body Vercel 4.5 MB). */
export const MAX_AUDIO_BYTES = 3 * 1024 * 1024;

const ALLOWED_AUDIO_MIME_PREFIXES = [
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-m4a',
] as const;

const TranscriptionZodSchema = z.object({
  transcript: z.string(),
});

const TRANSCRIPTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    transcript: { type: Type.STRING },
  },
  required: ['transcript'],
};

export function normalizeAudioMimeType(rawMime: string): string {
  const base = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!ALLOWED_AUDIO_MIME_PREFIXES.includes(base as (typeof ALLOWED_AUDIO_MIME_PREFIXES)[number])) {
    throw new ApiError(
      'UNSUPPORTED_MEDIA_TYPE',
      'Định dạng âm thanh không được hỗ trợ. Vui lòng dùng WebM, OGG, MP4/M4A hoặc WAV.',
      400
    );
  }
  return base;
}

export function validateAudioBase64(audioBase64: string, rawMime: string): { cleanBase64: string; mimeType: string; bytes: number } {
  const mimeType = normalizeAudioMimeType(rawMime);
  const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!cleanBase64) {
    throw new ApiError('VALIDATION_ERROR', 'Dữ liệu âm thanh trống.', 400);
  }
  const bytes = Buffer.byteLength(cleanBase64, 'base64');
  if (bytes > MAX_AUDIO_BYTES) {
    throw new ApiError(
      'AUDIO_TOO_LARGE',
      'File ghi âm vượt quá giới hạn 3 MB. Vui lòng thử lại với đoạn trả lời ngắn hơn.',
      413
    );
  }
  return { cleanBase64, mimeType, bytes };
}

export async function transcribeAudioWithGemini(params: {
  audioBase64: string;
  mimeType: string;
  language: InterviewLanguage;
  deadlineMs: number;
  now?: () => number;
  client?: GeminiClientLike;
}): Promise<{ transcript: string; callsUsed: number }> {
  const { cleanBase64, mimeType } = validateAudioBase64(params.audioBase64, params.mimeType);

  const systemInstruction =
    params.language === 'en'
      ? 'You are a verbatim speech-to-text transcriber for IT technical interviews. Transcribe the speaker accurately in English (preserving any Vietnamese or technical programming terms verbatim). Do not summarize, do not answer the question, and return an empty string if the audio is silent or unintelligible.'
      : 'Bạn là bộ chép lời nguyên văn cho phỏng vấn kỹ thuật IT. Hãy chép lại chính xác lời người nói bằng tiếng Việt (giữ nguyên các thuật ngữ tiếng Anh/lập trình nếu có). Không tóm tắt, không tự trả lời thay ứng viên; nếu đoạn ghi âm im lặng hoặc không nghe rõ thì trả về chuỗi rỗng.';

  const userPrompt =
    params.language === 'en'
      ? 'Transcribe this interview answer audio verbatim and return JSON {"transcript": "..."}.'
      : 'Chép lời nguyên văn đoạn ghi âm câu trả lời phỏng vấn sau và trả về JSON {"transcript": "..."}.';

  const output = await callGeminiJson({
    systemInstruction,
    contents: [
      {
        role: 'user',
        parts: [
          { text: userPrompt },
          { inlineData: { mimeType, data: cleanBase64 } },
        ],
      },
    ],
    responseSchema: TRANSCRIPTION_RESPONSE_SCHEMA,
    zodSchema: TranscriptionZodSchema,
    perCallTimeoutMs: 25_000,
    deadlineMs: params.deadlineMs,
    maxCalls: 2,
    temperature: 0.0,
    failureCode: 'AI_GRADING_FAILED',
    failureMessage: 'Không thể chép lời âm thanh lúc này. Vui lòng thử gửi lại.',
    now: params.now,
    client: params.client,
  });

  return {
    transcript: output.result.transcript.trim(),
    callsUsed: output.callsUsed,
  };
}
