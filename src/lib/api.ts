import { createApiFetch } from './apiClient';
import { getSupabase } from './supabaseClient';

/** apiFetch dùng trong app: lấy access_token hiện tại từ Supabase Auth. */
export const apiFetch = createApiFetch({
  getAccessToken: async () => {
    const { data } = await getSupabase().auth.getSession();
    return data.session?.access_token ?? null;
  },
});
