import type { HistoryRow } from './historyLogic';
import { getSupabase } from './supabaseClient';
import type { SessionListRow } from './viewModels';

const SESSION_LIST_COLUMNS =
  'id, role, level, mode, language, selected_skills, target_question_count, answered_count, status, total_score, started_at, completed_at';

const GENERIC_LOAD_ERROR = 'Không tải được dữ liệu. Vui lòng thử lại.';

export interface CuratedSkillRow {
  slug: string;
  name: string;
  default_roles: string[];
  display_order: number;
}

/** Đọc danh mục kỹ năng chuẩn từ Supabase `public.skills` (RLS authenticated read-only). */
export async function listCuratedSkills(): Promise<CuratedSkillRow[]> {
  const { data, error } = await getSupabase()
    .from('skills')
    .select('slug, name, default_roles, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) throw new Error(GENERIC_LOAD_ERROR);
  return (data ?? []) as CuratedSkillRow[];
}

/** Danh sách buổi của chính người dùng (RLS: user_id = auth.uid()), bỏ buổi đã hủy. */
export async function listMySessions(): Promise<SessionListRow[]> {
  const { data, error } = await getSupabase()
    .from('interview_sessions')
    .select(SESSION_LIST_COLUMNS)
    .neq('status', 'cancelled')
    .order('started_at', { ascending: false });
  if (error) throw new Error(GENERIC_LOAD_ERROR);
  return (data ?? []) as SessionListRow[];
}

/** Lịch sử kèm trung bình 3 tiêu chí (chỉ có giá trị với buổi đã kết thúc). */
export async function listHistorySessions(): Promise<HistoryRow[]> {
  const { data, error } = await getSupabase()
    .from('interview_sessions')
    .select(`${SESSION_LIST_COLUMNS}, avg_accuracy, avg_structure, avg_examples`)
    .neq('status', 'cancelled')
    .order('started_at', { ascending: false });
  if (error) throw new Error(GENERIC_LOAD_ERROR);
  return (data ?? []) as HistoryRow[];
}
