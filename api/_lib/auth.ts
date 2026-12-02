import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiError } from './http.js';
import { getSupabaseAdmin } from './supabaseAdmin.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
}

export async function requireAuth(
  request: Request,
  adminClient?: Pick<SupabaseClient, 'auth'>
): Promise<AuthenticatedUser> {
  const authHeader = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(
      'UNAUTHORIZED',
      'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
      401
    );
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new ApiError(
      'UNAUTHORIZED',
      'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
      401
    );
  }

  const client = adminClient ?? getSupabaseAdmin();
  const { data, error } = await client.auth.getUser(token);

  if (error || !data?.user) {
    throw new ApiError(
      'UNAUTHORIZED',
      'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      401
    );
  }

  return {
    userId: data.user.id,
    email: data.user.email ?? '',
  };
}
