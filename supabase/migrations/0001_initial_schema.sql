-- SPEC-13 Initial Schema (Supabase Postgres)
-- 7 tables: questions, question_key_points, interview_sessions,
-- session_questions, turns, turn_gradings, evidence_quotes

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. public.questions (no key_points exposed here)
CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('frontend', 'backend', 'fullstack')),
  level text NOT NULL CHECK (level IN ('intern', 'fresher')),
  topic text NOT NULL,
  prompt_text text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_questions_role_level_active
  ON public.questions (role, level)
  WHERE is_active = true;

-- 2. public.question_key_points (server-only)
CREATE TABLE IF NOT EXISTS public.question_key_points (
  question_id uuid PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE,
  key_points text[] NOT NULL CHECK (cardinality(key_points) >= 1),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. public.interview_sessions
CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('frontend', 'backend', 'fullstack')),
  level text NOT NULL CHECK (level IN ('intern', 'fresher')),
  target_question_count smallint NOT NULL CHECK (target_question_count IN (3, 5, 7)),
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'ended_early', 'grading_failed', 'cancelled')),
  answered_count smallint NOT NULL DEFAULT 0
    CHECK (answered_count >= 0 AND answered_count <= target_question_count),
  total_score numeric(3,1) CHECK (total_score >= 0 AND total_score <= 5),
  avg_accuracy numeric(3,1) CHECK (avg_accuracy >= 0 AND avg_accuracy <= 5),
  avg_structure numeric(3,1) CHECK (avg_structure >= 0 AND avg_structure <= 5),
  avg_examples numeric(3,1) CHECK (avg_examples >= 0 AND avg_examples <= 5),
  valid_citation_ratio numeric(4,3) CHECK (valid_citation_ratio >= 0 AND valid_citation_ratio <= 1),
  manual_regrade_count smallint NOT NULL DEFAULT 0 CHECK (manual_regrade_count IN (0, 1)),
  finish_mode text CHECK (finish_mode IN ('complete', 'early_exit')),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_scores_unless_finished CHECK (
    status IN ('completed', 'ended_early')
    OR (
      total_score IS NULL
      AND avg_accuracy IS NULL
      AND avg_structure IS NULL
      AND avg_examples IS NULL
    )
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_in_progress_session_per_user
  ON public.interview_sessions (user_id)
  WHERE status = 'in_progress';

CREATE INDEX IF NOT EXISTS idx_sessions_user_started
  ON public.interview_sessions (user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_sessions_user_role_level_completed
  ON public.interview_sessions (user_id, role, level, completed_at DESC)
  WHERE status IN ('completed', 'ended_early');

-- 4. public.session_questions
CREATE TABLE IF NOT EXISTS public.session_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  order_index smallint NOT NULL CHECK (order_index >= 1 AND order_index <= 7),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'answered', 'skipped', 'ungraded')),
  followup_count smallint NOT NULL DEFAULT 0 CHECK (followup_count >= 0 AND followup_count <= 2),
  off_topic_warned boolean NOT NULL DEFAULT false,
  final_accuracy smallint CHECK (final_accuracy >= 0 AND final_accuracy <= 5),
  final_structure smallint CHECK (final_structure >= 0 AND final_structure <= 5),
  final_examples smallint CHECK (final_examples >= 0 AND final_examples <= 5),
  final_score numeric(3,1) CHECK (final_score >= 0 AND final_score <= 5),
  low_citation_confidence boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, order_index),
  UNIQUE (session_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_session_questions_session_order
  ON public.session_questions (session_id, order_index);

-- Trigger: prevent storing non-null scores on session_questions while parent session is active
CREATE OR REPLACE FUNCTION public.enforce_no_scores_while_active()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  parent_status text;
BEGIN
  IF NEW.final_accuracy IS NOT NULL
     OR NEW.final_structure IS NOT NULL
     OR NEW.final_examples IS NOT NULL
     OR NEW.final_score IS NOT NULL THEN
    SELECT s.status INTO parent_status
    FROM public.interview_sessions s
    WHERE s.id = NEW.session_id;

    IF parent_status IS NULL OR parent_status NOT IN ('completed', 'ended_early') THEN
      RAISE EXCEPTION 'Cannot persist final question scores while parent session status is %', COALESCE(parent_status, 'NULL');
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_no_scores_while_active ON public.session_questions;
CREATE TRIGGER trg_enforce_no_scores_while_active
  BEFORE INSERT OR UPDATE ON public.session_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_no_scores_while_active();

-- 5. public.turns (no scores or feedback)
CREATE TABLE IF NOT EXISTS public.turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  session_question_id uuid NOT NULL REFERENCES public.session_questions(id) ON DELETE CASCADE,
  turn_index smallint NOT NULL CHECK (turn_index >= 1 AND turn_index <= 3),
  prompt_type text NOT NULL CHECK (prompt_type IN ('main', 'follow_up')),
  prompt_text text NOT NULL,
  user_answer text NOT NULL CHECK (char_length(btrim(user_answer)) >= 10),
  ai_follow_up_question text,
  grading_status text NOT NULL DEFAULT 'pending'
    CHECK (grading_status IN ('pending', 'graded', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_question_id, turn_index)
);

CREATE INDEX IF NOT EXISTS idx_turns_sq_index
  ON public.turns (session_question_id, turn_index);

CREATE INDEX IF NOT EXISTS idx_turns_session
  ON public.turns (session_id);

-- 6. public.turn_gradings (server-only)
CREATE TABLE IF NOT EXISTS public.turn_gradings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  turn_id uuid NOT NULL REFERENCES public.turns(id) ON DELETE CASCADE,
  session_question_id uuid NOT NULL REFERENCES public.session_questions(id) ON DELETE CASCADE,
  attempt_number smallint NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  is_final_for_question boolean NOT NULL DEFAULT false,
  model_version text NOT NULL,
  prompt_version text NOT NULL,
  raw_scores jsonb NOT NULL,
  raw_feedback jsonb NOT NULL,
  raw_evidence_quotes jsonb NOT NULL,
  ai_next_action text NOT NULL CHECK (ai_next_action IN ('follow_up', 'next_question')),
  is_off_topic boolean NOT NULL DEFAULT false,
  latency_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_turn_gradings_turn
  ON public.turn_gradings (turn_id, attempt_number DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_turn_gradings_sq_final
  ON public.turn_gradings (session_question_id)
  WHERE is_final_for_question = true;

-- 7. public.evidence_quotes
CREATE TABLE IF NOT EXISTS public.evidence_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_question_id uuid NOT NULL REFERENCES public.session_questions(id) ON DELETE CASCADE,
  source_turn_id uuid REFERENCES public.turns(id) ON DELETE SET NULL,
  criterion text NOT NULL CHECK (criterion IN ('accuracy', 'structure', 'examples')),
  feedback_text text NOT NULL,
  original_quote text,
  citation_status text NOT NULL
    CHECK (citation_status IN ('verified', 'unverified', 'missing_content', 'skipped')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_verified_quote_required CHECK (
    (citation_status = 'verified' AND original_quote IS NOT NULL AND source_turn_id IS NOT NULL)
    OR (citation_status <> 'verified' AND original_quote IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_evidence_quotes_sq_criterion
  ON public.evidence_quotes (session_question_id, criterion);
