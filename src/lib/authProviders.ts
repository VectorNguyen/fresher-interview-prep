/**
 * Kiểm tra Supabase đã bật provider Google chưa (endpoint public /auth/v1/settings, chỉ cần anon key).
 * Nếu chưa bật mà vẫn bấm "Tiếp tục với Google", Supabase trả trang JSON lỗi
 * "Unsupported provider: provider is not enabled" — nên chỉ hiện nút khi chắc chắn đã bật.
 * Mọi lỗi mạng/định dạng đều coi là chưa bật (ẩn nút, vẫn đăng nhập bằng Email được).
 */
export async function isGoogleProviderEnabled(
  supabaseUrl: string,
  anonKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await fetchFn(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      headers: { apikey: anonKey },
    });
    if (!res.ok) return false;
    const body = (await res.json()) as { external?: { google?: unknown } };
    return body?.external?.google === true;
  } catch {
    return false;
  }
}
