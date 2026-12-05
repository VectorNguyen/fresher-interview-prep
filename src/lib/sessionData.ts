import type { HistoryRow } from './historyLogic';
import { getSupabase } from './supabaseClient';
import {
  buildReportView,
  type ReportEvidenceRow,
  type ReportQuestionRow,
  type ReportSessionRow,
  type ReportView,
  type SessionListRow,
} from './viewModels';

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

export type ReportLoadResult =
  | { kind: 'not_found' }
  | { kind: 'in_progress'; sessionId: string }
  | { kind: 'ok'; report: ReportView };

/** Đọc báo cáo trực tiếp qua Supabase RLS — điểm chỉ đọc được khi buổi đã kết thúc. */
export async function loadReport(sessionId: string): Promise<ReportLoadResult> {
  const supabase = getSupabase();
  const { data: session, error } = await supabase
    .from('interview_sessions')
    .select(`${SESSION_LIST_COLUMNS}, avg_accuracy, avg_structure, avg_examples, valid_citation_ratio, manual_regrade_count`)
    .eq('id', sessionId)
    .maybeSingle();
  if (error) throw new Error(GENERIC_LOAD_ERROR);
  if (!session || session.status === 'cancelled') return { kind: 'not_found' };
  if (session.status === 'in_progress') return { kind: 'in_progress', sessionId };

  const { data: questions, error: qErr } = await supabase
    .from('session_questions')
    .select(
      'id, order_index, status, final_accuracy, final_structure, final_examples, final_score, low_citation_confidence, questions(prompt_text)'
    )
    .eq('session_id', sessionId)
    .order('order_index', { ascending: true });
  if (qErr) throw new Error(GENERIC_LOAD_ERROR);

  const ids = (questions ?? []).map((q) => q.id as string);
  let evidence: ReportEvidenceRow[] = [];
  if (ids.length > 0) {
    const { data: ev, error: eErr } = await supabase
      .from('evidence_quotes')
      .select('session_question_id, criterion, feedback_text, original_quote, citation_status')
      .in('session_question_id', ids);
    if (eErr) throw new Error(GENERIC_LOAD_ERROR);
    evidence = (ev ?? []) as ReportEvidenceRow[];
  }

  return {
    kind: 'ok',
    report: buildReportView(
      session as ReportSessionRow,
      (questions ?? []) as unknown as ReportQuestionRow[],
      evidence
    ),
  };
}
