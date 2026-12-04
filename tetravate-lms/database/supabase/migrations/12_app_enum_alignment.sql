-- 12_app_enum_alignment.sql
-- The design-module CHECK constraints were narrower than the values the
-- application actually writes (practice mode QUICK, difficulty MIXED,
-- question type MULTIPLE_CHOICE / DESCRIPTIVE, theme SYSTEM, ...).
-- Widen them to the union of app + design values so existing local data and
-- live requests are accepted. Idempotent.

ALTER TABLE IF EXISTS public.learner_accessibility_preferences
  ALTER COLUMN font_scale TYPE NUMERIC(5, 2);

ALTER TABLE IF EXISTS public.learner_preferences
  DROP CONSTRAINT IF EXISTS learner_preferences_theme_check;
ALTER TABLE IF EXISTS public.learner_preferences
  ADD CONSTRAINT learner_preferences_theme_check
  CHECK (theme IN ('light', 'dark', 'system', 'LIGHT', 'DARK', 'SYSTEM'));

ALTER TABLE IF EXISTS public.learner_practice_sessions
  DROP CONSTRAINT IF EXISTS learner_practice_sessions_difficulty_check;
ALTER TABLE IF EXISTS public.learner_practice_sessions
  ADD CONSTRAINT learner_practice_sessions_difficulty_check
  CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD', 'MIXED', 'ADAPTIVE'));

ALTER TABLE IF EXISTS public.learner_practice_sessions
  DROP CONSTRAINT IF EXISTS learner_practice_sessions_mode_check;
ALTER TABLE IF EXISTS public.learner_practice_sessions
  ADD CONSTRAINT learner_practice_sessions_mode_check
  CHECK (mode IN ('TOPIC', 'RANDOM', 'INCORRECT', 'AI_SET', 'QUICK', 'CUSTOM', 'MIXED'));

ALTER TABLE IF EXISTS public.learner_practice_sessions
  DROP CONSTRAINT IF EXISTS learner_practice_sessions_status_check;
ALTER TABLE IF EXISTS public.learner_practice_sessions
  ADD CONSTRAINT learner_practice_sessions_status_check
  CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'CANCELLED'));

ALTER TABLE IF EXISTS public.learner_practice_questions
  DROP CONSTRAINT IF EXISTS learner_practice_questions_question_type_check;
ALTER TABLE IF EXISTS public.learner_practice_questions
  ADD CONSTRAINT learner_practice_questions_question_type_check
  CHECK (question_type IN (
    'MCQ', 'MULTIPLE_CHOICE', 'SINGLE_CHOICE', 'TRUE_FALSE',
    'DESCRIPTIVE', 'SHORT_ANSWER', 'ESSAY', 'FILL_BLANK'
  ));

ALTER TABLE IF EXISTS public.learner_practice_questions
  DROP CONSTRAINT IF EXISTS learner_practice_questions_source_check;
ALTER TABLE IF EXISTS public.learner_practice_questions
  ADD CONSTRAINT learner_practice_questions_source_check
  CHECK (source IN ('ASSESSMENT', 'AI', 'MANUAL', 'SYSTEM'));

ALTER TABLE IF EXISTS public.assessment_questions
  DROP CONSTRAINT IF EXISTS assessment_questions_question_type_check;
ALTER TABLE IF EXISTS public.assessment_questions
  ADD CONSTRAINT assessment_questions_question_type_check
  CHECK (question_type IN (
    'MCQ', 'MULTIPLE_CHOICE', 'SINGLE_CHOICE', 'TRUE_FALSE',
    'DESCRIPTIVE', 'SHORT_ANSWER', 'ESSAY', 'FILL_BLANK'
  ));
