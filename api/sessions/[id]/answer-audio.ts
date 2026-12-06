import { requireAuth } from '../../_lib/auth.js';
import { MAX_AUDIO_BYTES } from '../../_lib/audioTranscribe.js';
import { ApiError, extractSessionId, handleRouteError, jsonResponse, parseJsonBody } from '../../_lib/http.js';
import { createSupabaseSessionRepo } from '../../_lib/sessionRepo.js';
import {
  TimedAnswerBodySchema,
  submitTimedAnswer,
  type TimedAnswerInput,
} from '../../_lib/timedAnswerService.js';

async function parseTimedAnswerRequest(request: Request): Promise<TimedAnswerInput> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.toLowerCase().includes('multipart/form-data')) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new ApiError('VALIDATION_ERROR', 'Dữ liệu multipart không hợp lệ.', 400);
    }
    const sessionQuestionId = String(form.get('sessionQuestionId') ?? '');
    const clientAttemptIdRaw = form.get('clientAttemptId');
    const answerTextRaw = form.get('answerText');
    const audioEntry = form.get('audio');

    let audioBase64: string | undefined;
    let mimeType: string | undefined;
    if (audioEntry && typeof audioEntry !== 'string') {
      if (audioEntry.size > MAX_AUDIO_BYTES) {
        throw new ApiError(
          'AUDIO_TOO_LARGE',
          'File ghi âm vượt quá giới hạn 3 MB. Vui lòng thử lại với đoạn trả lời ngắn hơn.',
          413
        );
      }
      const buf = Buffer.from(await audioEntry.arrayBuffer());
      audioBase64 = buf.toString('base64');
      mimeType = audioEntry.type || 'audio/webm';
    }

    const parsed = TimedAnswerBodySchema.safeParse({
      sessionQuestionId,
      ...(audioBase64 ? { audioBase64, mimeType } : {}),
      ...(answerTextRaw !== null ? { answerText: String(answerTextRaw) } : {}),
      ...(clientAttemptIdRaw ? { clientAttemptId: String(clientAttemptIdRaw) } : {}),
    });
    if (!parsed.success) {
      throw new ApiError('VALIDATION_ERROR', 'Dữ liệu đầu vào không hợp lệ.', 400, {
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    return parsed.data;
  }

  return parseJsonBody(request, TimedAnswerBodySchema);
}

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const body = await parseTimedAnswerRequest(request);
    const result = await submitTimedAnswer({ repo: createSupabaseSessionRepo() }, user.userId, sessionId, body);
    return jsonResponse(result, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
