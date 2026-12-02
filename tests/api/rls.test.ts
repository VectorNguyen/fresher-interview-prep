import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const USER_A_EMAIL = process.env.TEST_USER_A_EMAIL;
const USER_A_PASSWORD = process.env.TEST_USER_A_PASSWORD;
const USER_B_EMAIL = process.env.TEST_USER_B_EMAIL;
const USER_B_PASSWORD = process.env.TEST_USER_B_PASSWORD;

function assertRequiredEnv(): void {
  const missing = [
    ['VITE_SUPABASE_URL', SUPABASE_URL],
    ['VITE_SUPABASE_ANON_KEY', SUPABASE_ANON_KEY],
    ['SUPABASE_SERVICE_ROLE_KEY', SUPABASE_SERVICE_ROLE_KEY],
    ['TEST_USER_A_EMAIL', USER_A_EMAIL],
    ['TEST_USER_A_PASSWORD', USER_A_PASSWORD],
    ['TEST_USER_B_EMAIL', USER_B_EMAIL],
    ['TEST_USER_B_PASSWORD', USER_B_PASSWORD],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables for real Supabase RLS test (AC-03): ${missing.join(', ')}`
    );
  }
}

describe('Supabase RLS & Privilege Revocation (AC-03)', () => {
  let adminClient: SupabaseClient;
  let userAClient: SupabaseClient;
  let userAId: string;
  let userBId: string;
  let seedQuestionId: string;
  const createdSessionIds: string[] = [];

  beforeAll(async () => {
    assertRequiredEnv();

    adminClient = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    userAClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const userBClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const authA = await userAClient.auth.signInWithPassword({
      email: USER_A_EMAIL!,
      password: USER_A_PASSWORD!,
    });
    if (authA.error || !authA.data.user) {
      throw new Error(`Failed signing in User A: ${authA.error?.message}`);
    }
    userAId = authA.data.user.id;

    const authB = await userBClient.auth.signInWithPassword({
      email: USER_B_EMAIL!,
      password: USER_B_PASSWORD!,
    });
    if (authB.error || !authB.data.user) {
      throw new Error(`Failed signing in User B: ${authB.error?.message}`);
    }
    userBId = authB.data.user.id;

    const { data: qData, error: qErr } = await adminClient
      .from('questions')
      .select('id')
      .eq('is_active', true)
      .limit(1)
      .single();

    if (qErr || !qData) {
      throw new Error(`No seeded question found in public.questions: ${qErr?.message}`);
    }
    seedQuestionId = qData.id as string;
  });

  afterAll(async () => {
    if (adminClient && createdSessionIds.length > 0) {
      await adminClient.from('interview_sessions').delete().in('id', createdSessionIds);
    }
  });

  it('test_user_cannot_select_question_key_points', async () => {
    const { data, error } = await userAClient.from('question_key_points').select('*');
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    expect(error?.code).toBe('42501');
  });

  it('test_user_cannot_select_turn_gradings', async () => {
    const { data, error } = await userAClient.from('turn_gradings').select('*');
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    expect(error?.code).toBe('42501');
  });

  it('test_user_a_cannot_read_user_b_sessions_or_reports', async () => {
    const { data: sessionB, error: sErr } = await adminClient
      .from('interview_sessions')
      .insert({
        user_id: userBId,
        role: 'backend',
        level: 'intern',
        target_question_count: 3,
        status: 'completed',
        answered_count: 1,
        total_score: 4.0,
        avg_accuracy: 4.0,
        avg_structure: 4.0,
        avg_examples: 4.0,
        valid_citation_ratio: 1.0,
        finish_mode: 'complete',
        completed_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (sErr || !sessionB) throw new Error(`Seed User B session failed: ${sErr?.message}`);
    createdSessionIds.push(sessionB.id as string);

    const { data: sqB, error: sqErr } = await adminClient
      .from('session_questions')
      .insert({
        session_id: sessionB.id,
        question_id: seedQuestionId,
        order_index: 1,
        status: 'answered',
        final_accuracy: 4,
        final_structure: 4,
        final_examples: 4,
        final_score: 4.0,
      })
      .select('id')
      .single();
    if (sqErr || !sqB) throw new Error(`Seed User B session_question failed: ${sqErr?.message}`);

    const { data: turnB, error: tErr } = await adminClient
      .from('turns')
      .insert({
        session_id: sessionB.id,
        session_question_id: sqB.id,
        turn_index: 1,
        prompt_type: 'main',
        prompt_text: 'Câu hỏi kiểm thử RLS',
        user_answer: 'Đây là câu trả lời kiểm thử của User B đủ dài trên 10 ký tự.',
        grading_status: 'graded',
      })
      .select('id')
      .single();
    if (tErr || !turnB) throw new Error(`Seed User B turn failed: ${tErr?.message}`);

    const { error: eqErr } = await adminClient.from('evidence_quotes').insert({
      session_question_id: sqB.id,
      source_turn_id: turnB.id,
      criterion: 'accuracy',
      feedback_text: 'Nhận xét kiểm thử User B.',
      original_quote: 'câu trả lời kiểm thử của User B',
      citation_status: 'verified',
    });
    if (eqErr) throw new Error(`Seed User B evidence_quote failed: ${eqErr.message}`);

    const sessionsRes = await userAClient
      .from('interview_sessions')
      .select('*')
      .eq('id', sessionB.id);
    expect(sessionsRes.error).toBeNull();
    expect(sessionsRes.data).toEqual([]);

    const sqRes = await userAClient
      .from('session_questions')
      .select('*')
      .eq('session_id', sessionB.id);
    expect(sqRes.error).toBeNull();
    expect(sqRes.data).toEqual([]);

    const eqRes = await userAClient
      .from('evidence_quotes')
      .select('*')
      .eq('session_question_id', sqB.id);
    expect(eqRes.error).toBeNull();
    expect(eqRes.data).toEqual([]);

    const turnsRes = await userAClient.from('turns').select('*').eq('session_id', sessionB.id);
    expect(turnsRes.error).toBeNull();
    expect(turnsRes.data).toEqual([]);
  });

  it('test_user_cannot_read_own_scores_while_in_progress', async () => {
    const { data: sessionA, error: sErr } = await adminClient
      .from('interview_sessions')
      .insert({
        user_id: userAId,
        role: 'backend',
        level: 'intern',
        target_question_count: 3,
        status: 'in_progress',
      })
      .select('id')
      .single();
    if (sErr || !sessionA) throw new Error(`Seed User A in_progress session failed: ${sErr?.message}`);
    createdSessionIds.push(sessionA.id as string);

    const { data: sqA, error: sqErr } = await adminClient
      .from('session_questions')
      .insert({
        session_id: sessionA.id,
        question_id: seedQuestionId,
        order_index: 1,
        status: 'in_progress',
      })
      .select('id')
      .single();
    if (sqErr || !sqA) throw new Error(`Seed User A session_question failed: ${sqErr?.message}`);

    const { data: turnA, error: tErr } = await adminClient
      .from('turns')
      .insert({
        session_id: sessionA.id,
        session_question_id: sqA.id,
        turn_index: 1,
        prompt_type: 'main',
        prompt_text: 'Câu hỏi kiểm thử ẩn điểm',
        user_answer: 'Câu trả lời của User A khi buổi đang diễn ra.',
        grading_status: 'graded',
      })
      .select('id')
      .single();
    if (tErr || !turnA) throw new Error(`Seed User A turn failed: ${tErr?.message}`);

    const { error: eqErr } = await adminClient.from('evidence_quotes').insert({
      session_question_id: sqA.id,
      source_turn_id: turnA.id,
      criterion: 'accuracy',
      feedback_text: 'Nhận xét nội bộ khi buổi chưa kết thúc.',
      original_quote: 'Câu trả lời của User A',
      citation_status: 'verified',
    });
    if (eqErr) throw new Error(`Seed User A evidence_quote failed: ${eqErr.message}`);

    // While in_progress, User A cannot read session_questions or evidence_quotes directly
    const sqWhileActive = await userAClient
      .from('session_questions')
      .select('*')
      .eq('session_id', sessionA.id);
    expect(sqWhileActive.error).toBeNull();
    expect(sqWhileActive.data).toEqual([]);

    const eqWhileActive = await userAClient
      .from('evidence_quotes')
      .select('*')
      .eq('session_question_id', sqA.id);
    expect(eqWhileActive.error).toBeNull();
    expect(eqWhileActive.data).toEqual([]);

    // Complete the session and persist scores via service_role
    const { error: finishErr } = await adminClient
      .from('interview_sessions')
      .update({
        status: 'completed',
        answered_count: 1,
        total_score: 3.5,
        avg_accuracy: 4.0,
        avg_structure: 3.0,
        avg_examples: 3.0,
        valid_citation_ratio: 1.0,
        finish_mode: 'complete',
        completed_at: new Date().toISOString(),
      })
      .eq('id', sessionA.id);
    if (finishErr) throw new Error(`Complete User A session failed: ${finishErr.message}`);

    const { error: scoreErr } = await adminClient
      .from('session_questions')
      .update({
        status: 'answered',
        final_accuracy: 4,
        final_structure: 3,
        final_examples: 3,
        final_score: 3.5,
      })
      .eq('id', sqA.id);
    if (scoreErr) throw new Error(`Update User A scores failed: ${scoreErr.message}`);

    // After completed, User A can read their own report data
    const sqAfterFinish = await userAClient
      .from('session_questions')
      .select('id, final_score')
      .eq('session_id', sessionA.id);
    expect(sqAfterFinish.error).toBeNull();
    expect(sqAfterFinish.data).toHaveLength(1);
    expect(Number(sqAfterFinish.data?.[0]?.final_score)).toBe(3.5);

    const eqAfterFinish = await userAClient
      .from('evidence_quotes')
      .select('id, original_quote')
      .eq('session_question_id', sqA.id);
    expect(eqAfterFinish.error).toBeNull();
    expect(eqAfterFinish.data).toHaveLength(1);
  });

  it('test_user_cannot_insert_or_update_sessions_directly', async () => {
    const insertRes = await userAClient.from('interview_sessions').insert({
      user_id: userAId,
      role: 'backend',
      level: 'intern',
      target_question_count: 3,
      status: 'in_progress',
    });
    expect(insertRes.error).not.toBeNull();
    expect(insertRes.error?.code).toBe('42501');

    const updateRes = await userAClient
      .from('interview_sessions')
      .update({ status: 'cancelled' })
      .eq('user_id', userAId);
    expect(updateRes.error).not.toBeNull();
    expect(updateRes.error?.code).toBe('42501');
  });
});
