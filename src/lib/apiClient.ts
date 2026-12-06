import type {
  AnswerSeconds,
  FlowVersion,
  InterviewLanguage,
  Level,
  Role,
  SelectedSkillInput,
  SessionMode,
  TargetQuestionCount,
} from '../../shared/types';

/**
 * Gọi các endpoint `api/` của chính ứng dụng, tự gắn JWT Supabase.
 * Không phụ thuộc `import.meta.env` để unit test được trong Node.
 */

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;
  readonly retryable: boolean;

  constructor(code: string, message: string, status: number, details?: unknown, retryable = false) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryable = retryable;
  }
}

/** Thông báo thân thiện theo plan mục 8.3 — không bao giờ hiện lỗi thô. */
export const FRIENDLY_MESSAGES: Record<string, string> = {
  ANSWER_TOO_SHORT: "Câu trả lời cần tối thiểu 10 ký tự. Hãy nhập chi tiết hơn hoặc bấm 'Bỏ qua câu'.",
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACTIVE_SESSION_EXISTS:
    'Bạn đang có một buổi phỏng vấn chưa hoàn tất. Hãy tiếp tục buổi đang dở trước khi tạo buổi mới.',
  AI_TIMEOUT:
    'AI đang bận hoặc phản hồi chậm. Câu trả lời của bạn đã được lưu an toàn — bạn có thể thử lại hoặc bỏ qua follow-up để sang câu tiếp.',
  AI_GRADING_FAILED:
    'AI đang bận hoặc phản hồi chậm. Câu trả lời của bạn đã được lưu an toàn — bạn có thể thử lại hoặc bỏ qua follow-up để sang câu tiếp.',
  AI_INVALID_SCHEMA:
    'AI đang bận hoặc phản hồi chậm. Câu trả lời của bạn đã được lưu an toàn — bạn có thể thử lại hoặc bỏ qua follow-up để sang câu tiếp.',
  AI_GENERATION_FAILED:
    'Không thể tạo câu hỏi AI cho kỹ năng tự nhập lúc này. Vui lòng thử lại hoặc chọn kỹ năng có sẵn.',
  HINT_NOT_ALLOWED_IN_EXAM: 'Gợi ý chỉ khả dụng trong chế độ Ôn tập.',
  SESSION_IN_PROGRESS: 'Buổi phỏng vấn chưa kết thúc nên chưa có báo cáo.',
  SESSION_CANCELLED: 'Buổi phỏng vấn đã bị hủy nên không có báo cáo.',
  REGRADE_LIMIT_REACHED: 'Báo cáo này đã sử dụng lượt chấm lại thủ công tối đa (1 lần).',
  SESSION_NOT_FOUND: 'Không tìm thấy buổi phỏng vấn hoặc buổi này không thuộc tài khoản của bạn.',
  NETWORK_ERROR: 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.',
  INTERNAL_SERVER_ERROR: 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.',
};

export function friendlyMessage(code: string, fallback?: string): string {
  return FRIENDLY_MESSAGES[code] ?? fallback ?? FRIENDLY_MESSAGES.INTERNAL_SERVER_ERROR;
}

export interface ApiFetchOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

export interface ApiClientDeps {
  getAccessToken: () => Promise<string | null>;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

interface ErrorPayload {
  error?: { code?: string; message?: string; retryable?: boolean; details?: unknown };
}

export function createApiFetch(deps: ApiClientDeps) {
  return async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
    const token = await deps.getAccessToken();
    if (!token) {
      throw new ApiClientError('UNAUTHORIZED', friendlyMessage('UNAUTHORIZED'), 401);
    }

    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';

    let response: Response;
    try {
      response = await (deps.fetchImpl ?? fetch)(`${deps.baseUrl ?? ''}${path}`, {
        method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    } catch {
      throw new ApiClientError('NETWORK_ERROR', friendlyMessage('NETWORK_ERROR'), 0, undefined, true);
    }

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const err = (payload as ErrorPayload | null)?.error;
      const code = err?.code ?? (response.status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'UNKNOWN_ERROR');
      throw new ApiClientError(
        code,
        friendlyMessage(code, err?.message),
        response.status,
        err?.details,
        err?.retryable ?? response.status >= 500
      );
    }

    return payload as T;
  };
}

export type ApiFetchFn = ReturnType<typeof createApiFetch>;

export interface CreateSessionRequestPayload {
  role: Role;
  level: Level;
  targetQuestionCount: TargetQuestionCount;
  mode: SessionMode;
  language: InterviewLanguage;
  skills: SelectedSkillInput[];
  answerSeconds?: AnswerSeconds;
  flowVersion?: FlowVersion;
}

export interface HintApiResponse {
  sessionQuestionId: string;
  hintText: string;
  hintUsed: true;
}

export function createSessionApi(apiFetch: ApiFetchFn) {
  return {
    createSession(body: CreateSessionRequestPayload) {
      return apiFetch<{ sessionId: string }>('/api/sessions', { body });
    },
    requestHint(sessionId: string, sessionQuestionId: string) {
      return apiFetch<HintApiResponse>(`/api/sessions/${sessionId}/hint`, {
        body: { sessionQuestionId },
      });
    },
    getSessionReport<T = { session: { id: string }; questions: unknown[] }>(sessionId: string) {
      return apiFetch<T>(`/api/sessions/${sessionId}/report`);
    },
  };
}
