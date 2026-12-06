import {
  FinishSessionSchema,
  HintRequestSchema,
  RegradeSessionSchema,
  SkipFollowupSchema,
  SkipQuestionSchema,
} from '../../../shared/schemas.js';
import { requireAuth } from '../../_lib/auth.js';
import { MAX_AUDIO_BYTES } from '../../_lib/audioTranscribe.js';
import { getServiceDeps } from '../../_lib/deps.js';
import { ApiError, extractSessionId, handleRouteError, jsonResponse, parseJsonBody } from '../../_lib/http.js';
import {
  AnswerBodySchema,
  cancelSession,
  finishSession,
  getSessionReport,
  regradeSession,
  requestHint,
  skipFollowup,
  skipQuestion,
  submitAnswer,
} from '../../_lib/sessionService.js';
import {
  StartQuestionSchema,
  TimedAnswerBodySchema,
  getPracticeSolution,
  startQuestion,
  submitTimedAnswer,
  type TimedAnswerInput,
} from '../../_lib/timedAnswerService.js';

function extractAction(request: Request): string {
  const url = new URL(request.url);
  const match = url.pathname.match(/\/api\/sessions\/[^/]+\/([^/]+)\/?$/);
  return match?.[1] ?? '';
}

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

export async function GET(request: Request): Promise<Response> {
  try {
    const { userId } = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const action = extractAction(request);

    if (action === 'report') {
      const report = await getSessionReport(getServiceDeps(), userId, sessionId);
      return jsonResponse(report, 200);
    }

    if (action === 'solution') {
      const url = new URL(request.url);
      const sqId = url.searchParams.get('sessionQuestionId') ?? undefined;
      const orderRaw = url.searchParams.get('order');
      const orderIndex = orderRaw !== null && /^\d+$/.test(orderRaw) ? Number(orderRaw) : undefined;
      const sol = await getPracticeSolution(getServiceDeps(), userId, sessionId, {
        sessionQuestionId: sqId,
        orderIndex,
      });
      return jsonResponse(sol, 200);
    }

    throw new ApiError('NOT_FOUND', 'Không tìm thấy đường dẫn API.', 404);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { userId } = await requireAuth(request);
    const sessionId = extractSessionId(request);
    const action = extractAction(request);
    const deps = getServiceDeps();

    switch (action) {
      case 'answer': {
        const body = await parseJsonBody(request, AnswerBodySchema);
        return jsonResponse(await submitAnswer(deps, userId, sessionId, body), 200);
      }
      case 'answer-audio': {
        const body = await parseTimedAnswerRequest(request);
        return jsonResponse(await submitTimedAnswer(deps, userId, sessionId, body), 200);
      }
      case 'start-question': {
        const body = await parseJsonBody(request, StartQuestionSchema);
        return jsonResponse(await startQuestion(deps, userId, sessionId, body.sessionQuestionId), 200);
      }
      case 'hint': {
        const body = await parseJsonBody(request, HintRequestSchema);
        return jsonResponse(await requestHint(deps, userId, sessionId, body), 200);
      }
      case 'skip': {
        const body = await parseJsonBody(request, SkipQuestionSchema);
        return jsonResponse(await skipQuestion(deps, userId, sessionId, body), 200);
      }
      case 'skip-followup': {
        const body = await parseJsonBody(request, SkipFollowupSchema);
        return jsonResponse(await skipFollowup(deps, userId, sessionId, body), 200);
      }
      case 'cancel': {
        return jsonResponse(await cancelSession(deps, userId, sessionId), 200);
      }
      case 'finish': {
        const body = await parseJsonBody(request, FinishSessionSchema);
        return jsonResponse(await finishSession(deps, userId, sessionId, body), 200);
      }
      case 'regrade': {
        const body = await parseJsonBody(request, RegradeSessionSchema);
        return jsonResponse(await regradeSession(deps, userId, sessionId, body), 200);
      }
      default:
        throw new ApiError('NOT_FOUND', 'Không tìm thấy đường dẫn API.', 404);
    }
  } catch (err) {
    return handleRouteError(err);
  }
}
