import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

function loadLocalEnvFiles(): void {
  const cwd = process.cwd();
  const initialKeys = new Set(Object.keys(process.env).filter((k) => Boolean(process.env[k])));

  for (const filename of ['.env', '.env.local']) {
    const filePath = path.join(cwd, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!initialKeys.has(key) && value !== '') {
        process.env[key] = value;
      }
    }
  }
}

loadLocalEnvFiles();

function getRequiredSupabaseEnv(): {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
} {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const missing = [
    ['VITE_SUPABASE_URL', url],
    ['VITE_SUPABASE_ANON_KEY', anonKey],
    ['SUPABASE_SERVICE_ROLE_KEY', serviceRoleKey],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables for real Supabase RLS test (AC-03): ${missing.join(', ')}`
    );
  }

  return {
    url: url!,
    anonKey: anonKey!,
    serviceRoleKey: serviceRoleKey!,
  };
}

describe('Supabase RLS & Privilege Revocation (AC-03 + V2 Security)', () => {
  let adminClient: SupabaseClient;
  let anonClient: SupabaseClient;
  let userAClient: SupabaseClient;
  let userBClient: SupabaseClient;
  let userAId: string;
  let userBId: string;
  let seedQuestionId: string;
  const createdSessionIds: string[] = [];
  const createdQuestionIds: string[] = [];
  const ephemeralUserIds: string[] = [];

  beforeAll(async () => {
    const { url, anonKey, serviceRoleKey } = getRequiredSupabaseEnv();

    adminClient = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    anonClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    userAClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    userBClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let emailA = process.env.TEST_USER_A_EMAIL;
    let passwordA = process.env.TEST_USER_A_PASSWORD;
    let emailB = process.env.TEST_USER_B_EMAIL;
    let passwordB = process.env.TEST_USER_B_PASSWORD;

    const runId = crypto.randomBytes(6).toString('hex');

    if (!emailA || !passwordA) {
      emailA = `rls-test-a-${runId}@example.com`;
      passwordA = `RlsTest!${crypto.randomBytes(8).toString('hex')}`;
      const createdA = await adminClient.auth.admin.createUser({
        email: emailA,
        password: passwordA,
        email_confirm: true,
      });
      if (createdA.error || !createdA.data.user) {
        throw new Error(`Failed creating ephemeral User A: ${createdA.error?.message}`);
      }
      ephemeralUserIds.push(createdA.data.user.id);
    }

    if (!emailB || !passwordB) {
      emailB = `rls-test-b-${runId}@example.com`;
      passwordB = `RlsTest!${crypto.randomBytes(8).toString('hex')}`;
      const createdB = await adminClient.auth.admin.createUser({
        email: emailB,
        password: passwordB,
        email_confirm: true,
      });
      if (createdB.error || !createdB.data.user) {
        throw new Error(`Failed creating ephemeral User B: ${createdB.error?.message}`);
      }
      ephemeralUserIds.push(createdB.data.user.id);
    }

    const authA = await userAClient.auth.signInWithPassword({
      email: emailA,
      password: passwordA,
    });
    if (authA.error || !authA.data.user) {
      throw new Error(`Failed signing in User A: ${authA.error?.message}`);
    }
    userAId = authA.data.user.id;

    const authB = await userBClient.auth.signInWithPassword({
      email: emailB,
      password: passwordB,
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
    if (!adminClient) return;
    if (createdSessionIds.length > 0) {
      await adminClient.from('interview_sessions').delete().in('id', createdSessionIds);
    }
    if (createdQuestionIds.length > 0) {
      await adminClient.from('questions').delete().in('id', createdQuestionIds);
    }
    for (const uid of ephemeralUserIds) {
      await adminClient.auth.admin.deleteUser(uid);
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

  // -------------------------------------------------------------------------
  // V2 RLS & Answer Security Tests (Issue #48 — AC-V2-05, 06, 07, 10, 12)
  // -------------------------------------------------------------------------

  it('test_v2_hints_and_sample_answers_blocked_for_authenticated_and_anon', async () => {
    const authRes = await userAClient
      .from('question_key_points')
      .select('hint_vi, hint_en, key_points_vi, key_points_en, sample_answer_vi, sample_answer_en');
    expect(authRes.data).toBeNull();
    expect(authRes.error?.code).toBe('42501');

    const anonRes = await anonClient
      .from('question_key_points')
      .select('hint_vi, key_points_vi');
    expect(anonRes.data).toBeNull();
    expect(anonRes.error?.code).toBe('42501');
  });

  it('test_v2_skills_tables_read_only_for_authenticated_and_blocked_for_anon', async () => {
    const skillsRead = await userAClient.from('skills').select('id, slug, name').limit(5);
    expect(skillsRead.error).toBeNull();
    expect(Array.isArray(skillsRead.data)).toBe(true);

    const qsRead = await userAClient.from('question_skills').select('question_id, skill_id').limit(5);
    expect(qsRead.error).toBeNull();
    expect(Array.isArray(qsRead.data)).toBe(true);

    const skillsWrite = await userAClient.from('skills').insert({
      slug: `rls-illegal-${crypto.randomBytes(4).toString('hex')}`,
      name: 'Illegal Skill',
    });
    expect(skillsWrite.error?.code).toBe('42501');

    const anonSkills = await anonClient.from('skills').select('*');
    expect(anonSkills.data).toBeNull();
    expect(anonSkills.error?.code).toBe('42501');
  });

  it('test_v2_ai_generated_questions_isolated_by_created_by', async () => {
    const slug = `ai-rls-test-${crypto.randomBytes(6).toString('hex')}`;
    const { data: aiQ, error: qErr } = await adminClient
      .from('questions')
      .insert({
        slug,
        role: 'mobile',
        level: 'fresher',
        topic: 'Flutter',
        prompt_text: 'Giải thích cơ chế widget rebuild trong Flutter?',
        prompt_vi: 'Giải thích cơ chế widget rebuild trong Flutter?',
        prompt_en: 'Explain widget rebuild mechanism in Flutter?',
        source: 'ai_generated',
        custom_skill_name: 'Flutter',
        created_by: userAId,
        is_active: false,
      })
      .select('id')
      .single();
    if (qErr || !aiQ) throw new Error(`Seed AI question failed: ${qErr?.message}`);
    createdQuestionIds.push(aiQ.id as string);

    const { error: kpErr } = await adminClient.from('question_key_points').insert({
      question_id: aiQ.id,
      key_points: ['Element tree diffs widgets', 'Use const to skip rebuild'],
      key_points_vi: ['Element tree đối chiếu widget', 'Dùng const để tránh rebuild'],
      key_points_en: ['Element tree diffs widgets', 'Use const to skip rebuild'],
      hint_vi: 'Nhắc tới Element tree và từ khóa const.',
      hint_en: 'Mention Element tree and const constructors.',
      sample_answer_vi: 'Flutter đối chiếu cấu hình Widget qua Element tree...',
      sample_answer_en: 'Flutter compares Widget configurations via Element tree...',
    });
    if (kpErr) throw new Error(`Seed AI question_key_points failed: ${kpErr.message}`);

    // Owner (User A) can read own ai_generated question prompt
    const ownerRead = await userAClient
      .from('questions')
      .select('id, source, custom_skill_name')
      .eq('id', aiQ.id);
    expect(ownerRead.error).toBeNull();
    expect(ownerRead.data).toHaveLength(1);
    expect(ownerRead.data?.[0]?.source).toBe('ai_generated');

    // Other user (User B) receives 0 rows (isolated by created_by)
    const otherRead = await userBClient
      .from('questions')
      .select('id')
      .eq('id', aiQ.id);
    expect(otherRead.error).toBeNull();
    expect(otherRead.data).toEqual([]);

    // Neither User A nor User B can read key_points/hints directly
    const kpOwner = await userAClient
      .from('question_key_points')
      .select('*')
      .eq('question_id', aiQ.id);
    expect(kpOwner.error?.code).toBe('42501');
  });

  it('test_v2_trigger_blocks_exam_scores_while_active_but_allows_practice_answered', async () => {
    // 1. EXAM mode in_progress: persisting scores must be rejected by DB trigger
    const { data: examSess, error: exErr } = await adminClient
      .from('interview_sessions')
      .insert({
        user_id: userAId,
        role: 'devops',
        level: 'fresher',
        mode: 'exam',
        language: 'en',
        selected_skills: ['Docker & CI/CD', 'Git'],
        target_question_count: 3,
        status: 'in_progress',
      })
      .select('id')
      .single();
    if (exErr || !examSess) throw new Error(`Seed V2 exam session failed: ${exErr?.message}`);
    createdSessionIds.push(examSess.id as string);

    const { data: examSq, error: examSqErr } = await adminClient
      .from('session_questions')
      .insert({
        session_id: examSess.id,
        question_id: seedQuestionId,
        order_index: 1,
        status: 'answered',
        skill_label: 'Docker & CI/CD',
      })
      .select('id')
      .single();
    if (examSqErr || !examSq) throw new Error(`Seed exam sq failed: ${examSqErr?.message}`);

    const examScoreAttempt = await adminClient
      .from('session_questions')
      .update({
        final_accuracy: 4,
        final_structure: 4,
        final_examples: 4,
        final_score: 4.0,
      })
      .eq('id', examSq.id);
    expect(examScoreAttempt.error).not.toBeNull();
    expect(examScoreAttempt.error?.message).toContain('Cannot persist final question scores');

    // Close exam session cleanly so unique active-session index allows creating practice session
    await adminClient
      .from('interview_sessions')
      .update({ status: 'cancelled' })
      .eq('id', examSess.id);

    // 2. PRACTICE mode in_progress: scores blocked while status='in_progress', allowed once status='answered'
    const { data: pracSess, error: prErr } = await adminClient
      .from('interview_sessions')
      .insert({
        user_id: userAId,
        role: 'mobile',
        level: 'intern',
        mode: 'practice',
        language: 'vi',
        selected_skills: ['JavaScript/TypeScript', 'Git'],
        target_question_count: 3,
        status: 'in_progress',
      })
      .select('id')
      .single();
    if (prErr || !pracSess) throw new Error(`Seed V2 practice session failed: ${prErr?.message}`);
    createdSessionIds.push(pracSess.id as string);

    const { data: pracSq, error: pracSqErr } = await adminClient
      .from('session_questions')
      .insert({
        session_id: pracSess.id,
        question_id: seedQuestionId,
        order_index: 1,
        status: 'in_progress',
        skill_label: 'Git',
        hint_used: true,
      })
      .select('id')
      .single();
    if (pracSqErr || !pracSq) throw new Error(`Seed practice sq failed: ${pracSqErr?.message}`);

    const pracBeforeSubmit = await adminClient
      .from('session_questions')
      .update({ final_score: 3.5 })
      .eq('id', pracSq.id);
    expect(pracBeforeSubmit.error).not.toBeNull();

    const pracAfterSubmit = await adminClient
      .from('session_questions')
      .update({
        status: 'answered',
        final_accuracy: 4,
        final_structure: 4,
        final_examples: 3,
        final_score: 3.8,
      })
      .eq('id', pracSq.id);
    expect(pracAfterSubmit.error).toBeNull();

    // Even in practice mode while in_progress, direct client SELECT on session_questions stays blocked by RLS
    const directReadPrac = await userAClient
      .from('session_questions')
      .select('*')
      .eq('session_id', pracSess.id);
    expect(directReadPrac.error).toBeNull();
    expect(directReadPrac.data).toEqual([]);
  });

  it('test_v2_5_roles_and_session_metadata_isolation', async () => {
    const { data: mobileSess, error: mErr } = await adminClient
      .from('interview_sessions')
      .insert({
        user_id: userBId,
        role: 'mobile',
        level: 'fresher',
        mode: 'practice',
        language: 'en',
        selected_skills: ['Flutter', 'Git'],
        target_question_count: 5,
        status: 'completed',
        answered_count: 1,
        total_score: 3.8,
        avg_accuracy: 4.0,
        avg_structure: 3.5,
        avg_examples: 3.5,
        valid_citation_ratio: 1.0,
        finish_mode: 'complete',
        completed_at: new Date().toISOString(),
      })
      .select('id, role, mode, language, selected_skills')
      .single();
    if (mErr || !mobileSess) throw new Error(`Seed mobile session failed: ${mErr?.message}`);
    createdSessionIds.push(mobileSess.id as string);

    const ownerRead = await userBClient
      .from('interview_sessions')
      .select('id, role, mode, language, selected_skills, total_score')
      .eq('id', mobileSess.id);
    expect(ownerRead.error).toBeNull();
    expect(ownerRead.data).toHaveLength(1);
    expect(ownerRead.data?.[0]?.role).toBe('mobile');
    expect(ownerRead.data?.[0]?.mode).toBe('practice');
    expect(ownerRead.data?.[0]?.language).toBe('en');
    expect(ownerRead.data?.[0]?.selected_skills).toEqual(['Flutter', 'Git']);

    const otherUserRead = await userAClient
      .from('interview_sessions')
      .select('id')
      .eq('id', mobileSess.id);
    expect(otherUserRead.error).toBeNull();
    expect(otherUserRead.data).toEqual([]);
  });

  it('test_v3_timed_columns_and_exam_key_points_trigger_isolation', async () => {
    // 1. CHECK constraint rejects invalid answer_seconds (20)
    const badSec = await adminClient.from('interview_sessions').insert({
      user_id: userAId,
      role: 'frontend',
      level: 'intern',
      mode: 'exam',
      language: 'vi',
      target_question_count: 3,
      answer_seconds: 20,
      flow_version: 'v3',
      status: 'in_progress',
    });
    expect(badSec.error).not.toBeNull();

    // 2. Valid V3 exam session with answer_seconds = 45 & flow_version = 'v3' (use userBId since userAId has an earlier in_progress test session)
    const { data: v3Exam, error: eErr } = await adminClient
      .from('interview_sessions')
      .insert({
        user_id: userBId,
        role: 'frontend',
        level: 'intern',
        mode: 'exam',
        language: 'vi',
        target_question_count: 3,
        answer_seconds: 45,
        flow_version: 'v3',
        status: 'in_progress',
      })
      .select('id, answer_seconds, flow_version')
      .single();
    expect(eErr).toBeNull();
    expect(v3Exam?.answer_seconds).toBe(45);
    expect(v3Exam?.flow_version).toBe('v3');
    createdSessionIds.push(v3Exam!.id as string);

    const startedAt = new Date().toISOString();
    const { data: sqExam, error: sqErr } = await adminClient
      .from('session_questions')
      .insert({
        session_id: v3Exam!.id,
        question_id: seedQuestionId,
        order_index: 1,
        status: 'in_progress',
        question_started_at: startedAt,
      })
      .select('id')
      .single();
    expect(sqErr).toBeNull();

    // 3. Trigger MUST block writing covered_key_points/missing_key_points while exam is in_progress
    const blockedKp = await adminClient
      .from('session_questions')
      .update({ covered_key_points: [0, 1], missing_key_points: [2] })
      .eq('id', sqExam!.id);
    expect(blockedKp.error).not.toBeNull();

    // 4. Voice turn is stored cleanly and isolated from User A
    const { data: voiceTurn, error: tErr } = await adminClient
      .from('turns')
      .insert({
        session_id: v3Exam!.id,
        session_question_id: sqExam!.id,
        turn_index: 1,
        prompt_type: 'main',
        prompt_text: 'Câu hỏi V3 có giờ',
        user_answer: 'Bản chép lời giọng nói kiểm thử V3 đủ dài trên 10 ký tự.',
        answer_source: 'voice',
        grading_status: 'pending',
      })
      .select('id, answer_source')
      .single();
    expect(tErr).toBeNull();
    expect(voiceTurn?.answer_source).toBe('voice');

    // While exam is in_progress, RLS hides session_questions directly from client (only API returns safe fields)
    const activeSq = await userBClient
      .from('session_questions')
      .select('id, question_started_at, covered_key_points, missing_key_points')
      .eq('id', sqExam!.id);
    expect(activeSq.error).toBeNull();
    expect(activeSq.data).toEqual([]);

    // Once completed, service_role can persist covered/missing_key_points and owner (User B) can read them; User A gets 0 rows
    const { error: finErr } = await adminClient
      .from('interview_sessions')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', v3Exam!.id);
    expect(finErr).toBeNull();

    const { error: kpOkErr } = await adminClient
      .from('session_questions')
      .update({ status: 'answered', covered_key_points: [0, 1], missing_key_points: [2] })
      .eq('id', sqExam!.id);
    expect(kpOkErr).toBeNull();

    const ownerSq = await userBClient
      .from('session_questions')
      .select('id, question_started_at, covered_key_points, missing_key_points')
      .eq('id', sqExam!.id);
    expect(ownerSq.error).toBeNull();
    expect(ownerSq.data).toHaveLength(1);
    expect(ownerSq.data?.[0]?.covered_key_points).toEqual([0, 1]);
    expect(ownerSq.data?.[0]?.missing_key_points).toEqual([2]);

    const otherTurn = await userAClient.from('turns').select('id, answer_source').eq('id', voiceTurn!.id);
    expect(otherTurn.error).toBeNull();
    expect(otherTurn.data).toEqual([]);
  });
});
