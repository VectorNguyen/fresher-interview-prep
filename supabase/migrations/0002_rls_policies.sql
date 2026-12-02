-- SPEC-13 Row Level Security & Privilege Revocation (AC-03)

-- 1. Enable RLS on all 7 public tables
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_key_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turn_gradings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_quotes ENABLE ROW LEVEL SECURITY;

-- 2. Revoke all write privileges from client roles (all writes go through api/ via service_role)
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- 3. Explicitly revoke ALL (including SELECT) on server-only tables
REVOKE ALL ON TABLE public.question_key_points FROM anon, authenticated;
REVOKE ALL ON TABLE public.turn_gradings FROM anon, authenticated;

-- 4. Revoke SELECT from anon on all application tables
REVOKE SELECT ON
  public.questions,
  public.interview_sessions,
  public.session_questions,
  public.turns,
  public.evidence_quotes
FROM anon;

-- Ensure authenticated has SELECT only on the 5 client-readable tables (filtered by RLS below)
GRANT SELECT ON
  public.questions,
  public.interview_sessions,
  public.session_questions,
  public.turns,
  public.evidence_quotes
TO authenticated;

-- 5. RLS SELECT policies for authenticated users
DROP POLICY IF EXISTS questions_select_authenticated ON public.questions;
CREATE POLICY questions_select_authenticated ON public.questions
  FOR SELECT TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS interview_sessions_select_own ON public.interview_sessions;
CREATE POLICY interview_sessions_select_own ON public.interview_sessions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Allow reading session_questions (with final_* scores) ONLY after parent session is completed or ended_early
DROP POLICY IF EXISTS session_questions_select_completed_own ON public.session_questions;
CREATE POLICY session_questions_select_completed_own ON public.session_questions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = session_questions.session_id
        AND s.user_id = auth.uid()
        AND s.status IN ('completed', 'ended_early')
    )
  );

-- Allow reading evidence_quotes ONLY after parent session is completed or ended_early
DROP POLICY IF EXISTS evidence_quotes_select_completed_own ON public.evidence_quotes;
CREATE POLICY evidence_quotes_select_completed_own ON public.evidence_quotes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.session_questions sq
      JOIN public.interview_sessions s ON s.id = sq.session_id
      WHERE sq.id = evidence_quotes.session_question_id
        AND s.user_id = auth.uid()
        AND s.status IN ('completed', 'ended_early')
    )
  );

-- Turns contain no scores/feedback; user may read turns belonging to their own sessions
DROP POLICY IF EXISTS turns_select_own ON public.turns;
CREATE POLICY turns_select_own ON public.turns
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = turns.session_id
        AND s.user_id = auth.uid()
    )
  );
