-- SPEC-13 V3: Timed Interview Room Schema (additive & backward-compatible)
-- Preserves all V1/V2 sessions, columns, and follow-up history without data loss.

-- 1. interview_sessions: answer_seconds (30|45|60, NULL for legacy V1/V2) & flow_version ('v2'|'v3')
ALTER TABLE public.interview_sessions
  ADD COLUMN IF NOT EXISTS answer_seconds smallint,
  ADD COLUMN IF NOT EXISTS flow_version text NOT NULL DEFAULT 'v2';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.interview_sessions'::regclass
      AND conname = 'chk_sessions_answer_seconds_v3'
  ) THEN
    ALTER TABLE public.interview_sessions
      ADD CONSTRAINT chk_sessions_answer_seconds_v3
      CHECK (answer_seconds IS NULL OR answer_seconds IN (30, 45, 60));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.interview_sessions'::regclass
      AND conname = 'chk_sessions_flow_version_v3'
  ) THEN
    ALTER TABLE public.interview_sessions
      ADD CONSTRAINT chk_sessions_flow_version_v3
      CHECK (flow_version IN ('v2', 'v3'));
  END IF;
END $$;

-- 2. session_questions: question_started_at, hint_used (idempotent), covered/missing key point indices
ALTER TABLE public.session_questions
  ADD COLUMN IF NOT EXISTS question_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS hint_used boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS covered_key_points smallint[],
  ADD COLUMN IF NOT EXISTS missing_key_points smallint[];

-- 3. turns: answer_source ('text' | 'voice') — transcript is stored in existing user_answer column
ALTER TABLE public.turns
  ADD COLUMN IF NOT EXISTS answer_source text NOT NULL DEFAULT 'text';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.turns'::regclass
      AND conname = 'chk_turns_answer_source_v3'
  ) THEN
    ALTER TABLE public.turns
      ADD CONSTRAINT chk_turns_answer_source_v3
      CHECK (answer_source IN ('text', 'voice'));
  END IF;
END $$;

-- 4. turn_gradings (server-only): covered/missing key point indices
ALTER TABLE public.turn_gradings
  ADD COLUMN IF NOT EXISTS covered_key_points smallint[],
  ADD COLUMN IF NOT EXISTS missing_key_points smallint[];

-- 5. Extend trigger: also block persisting covered_key_points / missing_key_points
--    on session_questions while an EXAM session is still in_progress.
CREATE OR REPLACE FUNCTION public.enforce_no_scores_while_active()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  parent_status text;
  parent_mode text;
BEGIN
  IF NEW.final_accuracy IS NOT NULL
     OR NEW.final_structure IS NOT NULL
     OR NEW.final_examples IS NOT NULL
     OR NEW.final_score IS NOT NULL
     OR NEW.covered_key_points IS NOT NULL
     OR NEW.missing_key_points IS NOT NULL THEN
    SELECT s.status, s.mode INTO parent_status, parent_mode
    FROM public.interview_sessions s
    WHERE s.id = NEW.session_id;

    IF parent_status IS NULL THEN
      RAISE EXCEPTION 'Cannot persist final question scores: parent session not found';
    END IF;

    IF parent_status NOT IN ('completed', 'ended_early')
       AND NOT (parent_status = 'in_progress' AND parent_mode = 'practice' AND NEW.status = 'answered') THEN
      RAISE EXCEPTION 'Cannot persist final question scores while parent session status is % (mode=%)',
        parent_status, COALESCE(parent_mode, 'NULL');
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
