import { z } from 'zod';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryable?: boolean;
  readonly details?: unknown;

  constructor(
    code: string,
    message: string,
    status: number,
    extra?: { retryable?: boolean; details?: unknown }
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryable = extra?.retryable;
    this.details = extra?.details;
  }
}

export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  extra?: { retryable?: boolean; details?: unknown }
): Response {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(extra?.retryable !== undefined ? { retryable: extra.retryable } : {}),
        ...(extra?.details !== undefined ? { details: extra.details } : {}),
      },
    },
    { status }
  );
}

export function handleRouteError(err: unknown): Response {
  if (err instanceof ApiError) {
    return errorResponse(err.code, err.message, err.status, {
      retryable: err.retryable,
      details: err.details,
    });
  }
  console.error('[api] unexpected error:', err instanceof Error ? err.message : String(err));
  return errorResponse(
    'INTERNAL_SERVER_ERROR',
    'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
    500,
    { retryable: true }
  );
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function extractSessionId(request: Request): string {
  const url = new URL(request.url);
  const match = url.pathname.match(/\/api\/sessions\/([^/]+)/);
  const id = match?.[1] ?? '';
  if (!UUID_RE.test(id)) {
    throw new ApiError('INVALID_SESSION_ID', 'Mã phiên phỏng vấn không hợp lệ.', 400);
  }
  return id;
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError('VALIDATION_ERROR', 'Dữ liệu gửi lên không đúng định dạng JSON.', 400);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError('VALIDATION_ERROR', 'Dữ liệu đầu vào không hợp lệ.', 400, {
      details: parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
  }
  return parsed.data;
}
