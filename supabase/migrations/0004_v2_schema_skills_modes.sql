-- SPEC-13 V2 Schema Expansion (Additive & Backward-Compatible with V1)
-- Adds: skills, question_skills, bilingual VI/EN fields, server-only hint/sample_answer,
-- AI-generated question ownership/flags, session mode/language/selected_skills,
-- widened 5-role CHECK constraints, and mode-aware score-protection trigger.

-- 1. public.skills (12 curated skills)
CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  default_roles text[] NOT NULL DEFAULT '{}',
  display_order smallint NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. public.question_skills (many-to-many link between questions and curated skills)
CREATE TABLE IF NOT EXISTS public.question_skills (
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_question_skills_skill
  ON public.question_skills (skill_id, question_id);

-- 3. Expand public.questions (keep all V1 rows & columns intact)
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS prompt_vi text,
  ADD COLUMN IF NOT EXISTS prompt_en text,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'curated',
  ADD COLUMN IF NOT EXISTS custom_skill_name text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Backfill prompt_vi from legacy prompt_text for existing curated V1 rows only
UPDATE public.questions
SET prompt_vi = prompt_text
WHERE prompt_vi IS NULL;

-- Ensure source CHECK constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.questions'::regclass
      AND conname = 'chk_questions_source'
  ) THEN
    ALTER TABLE public.questions
      ADD CONSTRAINT chk_questions_source
      CHECK (source IN ('curated', 'ai_generated'));
  END IF;
END $$;

-- Widen questions.role CHECK from 3 roles to 5 roles without touching existing data
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.questions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
      AND conname <> 'chk_questions_role_v2'
  LOOP
    EXECUTE format('ALTER TABLE public.questions DROP CONSTRAINT %I', r.conname);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.questions'::regclass
      AND conname = 'chk_questions_role_v2'
  ) THEN
    ALTER TABLE public.questions
      ADD CONSTRAINT chk_questions_role_v2
      CHECK (role IN ('frontend', 'backend', 'fullstack', 'mobile', 'devops'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_questions_created_by
  ON public.questions (created_by)
  WHERE created_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_questions_source_level_active
  ON public.questions (source, level)
  WHERE is_active = true;

-- 4. Expand public.question_key_points (server-only: holds hints, key_points & sample answers)
ALTER TABLE public.question_key_points
  ADD COLUMN IF NOT EXISTS key_points_vi text[],
  ADD COLUMN IF NOT EXISTS key_points_en text[],
  ADD COLUMN IF NOT EXISTS hint_vi text,
  ADD COLUMN IF NOT EXISTS hint_en text,
  ADD COLUMN IF NOT EXISTS sample_answer_vi text,
  ADD COLUMN IF NOT EXISTS sample_answer_en text;

-- Backfill key_points_vi from legacy key_points for existing V1 rows only
UPDATE public.question_key_points
SET key_points_vi = key_points
WHERE key_points_vi IS NULL;

-- 5. Expand public.interview_sessions (V1 rows default to mode='exam', language='vi')
ALTER TABLE public.interview_sessions
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'exam',
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'vi',
  ADD COLUMN IF NOT EXISTS selected_skills text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.interview_sessions'::regclass
      AND conname = 'chk_sessions_mode_v2'
  ) THEN
    ALTER TABLE public.interview_sessions
      ADD CONSTRAINT chk_sessions_mode_v2
      CHECK (mode IN ('practice', 'exam'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.interview_sessions'::regclass
      AND conname = 'chk_sessions_language_v2'
  ) THEN
    ALTER TABLE public.interview_sessions
      ADD CONSTRAINT chk_sessions_language_v2
      CHECK (language IN ('vi', 'en'));
  END IF;
END $$;

-- Widen interview_sessions.role CHECK from 3 roles to 5 roles
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.interview_sessions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
      AND conname <> 'chk_sessions_role_v2'
  LOOP
    EXECUTE format('ALTER TABLE public.interview_sessions DROP CONSTRAINT %I', r.conname);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.interview_sessions'::regclass
      AND conname = 'chk_sessions_role_v2'
  ) THEN
    ALTER TABLE public.interview_sessions
      ADD CONSTRAINT chk_sessions_role_v2
      CHECK (role IN ('frontend', 'backend', 'fullstack', 'mobile', 'devops'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_sessions_user_mode_role_level_completed
  ON public.interview_sessions (user_id, mode, role, level, completed_at DESC)
  WHERE status IN ('completed', 'ended_early');

-- 6. Expand public.session_questions
ALTER TABLE public.session_questions
  ADD COLUMN IF NOT EXISTS skill_label text,
  ADD COLUMN IF NOT EXISTS hint_used boolean NOT NULL DEFAULT false;

-- 7. Update trigger: block persisting scores while active for EXAM mode,
--    allow persisting scores on answered questions in PRACTICE mode for F5 restore.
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
     OR NEW.final_score IS NOT NULL THEN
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
