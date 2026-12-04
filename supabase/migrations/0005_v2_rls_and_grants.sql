-- SPEC-13 V2 RLS Policies & Privilege Hardening
-- Ensures:
-- 1. skills & question_skills are read-only for authenticated, blocked for anon.
-- 2. question_key_points (hints, key_points, sample_answer) & turn_gradings remain REVOKE ALL from client.
-- 3. questions isolates ai_generated rows to their creator (created_by = auth.uid()).
-- 4. service_role retains full access on all tables/sequences.

-- 1. Enable RLS on new V2 tables
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_skills ENABLE ROW LEVEL SECURITY;

-- 2. Revoke all write privileges from client roles on new tables
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.skills, public.question_skills FROM anon, authenticated;

-- 3. Re-affirm server-only tables have zero client privileges
REVOKE ALL ON TABLE public.question_key_points FROM anon, authenticated;
REVOKE ALL ON TABLE public.turn_gradings FROM anon, authenticated;

-- 4. Revoke SELECT from anon and grant SELECT to authenticated on new metadata tables
REVOKE SELECT ON TABLE public.skills, public.question_skills FROM anon;
GRANT SELECT ON TABLE public.skills, public.question_skills TO authenticated;

-- 5. RLS SELECT policies on new tables
DROP POLICY IF EXISTS skills_select_authenticated ON public.skills;
CREATE POLICY skills_select_authenticated ON public.skills
  FOR SELECT TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS question_skills_select_authenticated ON public.question_skills;
CREATE POLICY question_skills_select_authenticated ON public.question_skills
  FOR SELECT TO authenticated
  USING (true);

-- 6. Tighten questions SELECT policy: curated active questions OR user's own ai_generated questions
DROP POLICY IF EXISTS questions_select_authenticated ON public.questions;
CREATE POLICY questions_select_authenticated ON public.questions
  FOR SELECT TO authenticated
  USING (
    (is_active = true AND source = 'curated')
    OR (source = 'ai_generated' AND created_by = auth.uid())
  );

-- 7. Service role grants & function search_path lock
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER FUNCTION public.enforce_no_scores_while_active() SET search_path = '';
