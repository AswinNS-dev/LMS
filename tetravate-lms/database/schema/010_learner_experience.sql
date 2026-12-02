-- TETRAVATE LMS V1.0 - Learner Experience (Phase 2) Additive Migration
-- Adds storage for the advanced learner experience: study planner, notes,
-- bookmarks, flashcards, practice, discussions, video bookmarks, AI practice
-- sets, learning paths, achievements, streaks, leaderboard, documents,
-- accessibility preferences and course feedback.
--
-- Additive and idempotent. No existing table is dropped, truncated or
-- recreated. The only alteration to a shared table is a nullable column on
-- "lessons" that stores an optional instructor-supplied transcript.
--
-- Apply after 009_instructor_messaging.sql:
--   psql -U postgres -d tetravate_lms -f database/schema/010_learner_experience.sql
--
-- Rollback guidance (development only): every object created here is new, so a
-- rollback is limited to dropping the tables listed below in reverse dependency
-- order. Do not run this against production data.

BEGIN;

-- ---------------------------------------------------------------------------
-- Optional transcript support for video lessons. Nullable and additive.
-- Instructor authoring of transcripts remains an upstream dependency.
-- ---------------------------------------------------------------------------
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS transcript_text TEXT;

-- ---------------------------------------------------------------------------
-- FEATURE 01 - Personal study planner
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  objective TEXT,
  notes TEXT,
  study_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  reminder_minutes INTEGER,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'COMPLETED')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_learner_date
  ON learner_study_sessions(learner_id, study_date);
CREATE INDEX IF NOT EXISTS idx_study_sessions_learner_course
  ON learner_study_sessions(learner_id, course_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_org
  ON learner_study_sessions(organization_id);

CREATE TABLE IF NOT EXISTS learner_study_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  target_sessions INTEGER NOT NULL DEFAULT 5 CHECK (target_sessions BETWEEN 1 AND 70),
  target_minutes INTEGER NOT NULL DEFAULT 300 CHECK (target_minutes BETWEEN 15 AND 10080),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, week_start)
);

-- ---------------------------------------------------------------------------
-- FEATURE 02 - My notes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL DEFAULT 'Untitled note',
  content TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  is_favourite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learner_notes_owner
  ON learner_notes(learner_id, organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_learner_notes_course
  ON learner_notes(learner_id, course_id);

-- ---------------------------------------------------------------------------
-- FEATURE 03 - Bookmarks and saved lessons
-- target_key is a server-generated unique identity for a saved item so the
-- same learner can never store duplicates. It is derived from the resource
-- type and identifiers, never from client input.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bookmark_type VARCHAR(24) NOT NULL
    CHECK (bookmark_type IN ('COURSE', 'LESSON', 'RESOURCE', 'VIDEO_TIMESTAMP')),
  target_key VARCHAR(200) NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  resource_id UUID,
  resource_url TEXT,
  title_snapshot VARCHAR(255),
  note TEXT,
  timestamp_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, target_key)
);

CREATE INDEX IF NOT EXISTS idx_learner_bookmarks_owner
  ON learner_bookmarks(learner_id, organization_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- FEATURE 05 - Flashcards and revision
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_flashcard_decks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  topic VARCHAR(120),
  last_studied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flashcard_decks_owner
  ON learner_flashcard_decks(learner_id, organization_id);

CREATE TABLE IF NOT EXISTS learner_flashcards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id UUID NOT NULL REFERENCES learner_flashcard_decks(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  image_url TEXT,
  topic VARCHAR(120),
  ease_factor NUMERIC(4, 2) NOT NULL DEFAULT 2.50,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  due_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flashcards_deck ON learner_flashcards(deck_id, due_at);
CREATE INDEX IF NOT EXISTS idx_flashcards_owner ON learner_flashcards(learner_id, due_at);

CREATE TABLE IF NOT EXISTS learner_flashcard_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES learner_flashcards(id) ON DELETE CASCADE,
  deck_id UUID NOT NULL REFERENCES learner_flashcard_decks(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  rating VARCHAR(10) NOT NULL
    CHECK (rating IN ('AGAIN', 'DIFFICULT', 'GOOD', 'EASY')),
  interval_days INTEGER NOT NULL DEFAULT 0,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flashcard_reviews_owner
  ON learner_flashcard_reviews(learner_id, reviewed_at DESC);

-- ---------------------------------------------------------------------------
-- FEATURE 06 - Practice zone (strictly separate from official assessments)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  mode VARCHAR(24) NOT NULL DEFAULT 'RANDOM'
    CHECK (mode IN ('TOPIC', 'RANDOM', 'INCORRECT', 'AI_SET')),
  topic VARCHAR(120),
  difficulty VARCHAR(12) CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
  is_timed BOOLEAN NOT NULL DEFAULT FALSE,
  duration_minutes INTEGER,
  question_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  score NUMERIC(5, 2),
  status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS'
    CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_practice_sessions_owner
  ON learner_practice_sessions(learner_id, organization_id, started_at DESC);

CREATE TABLE IF NOT EXISTS learner_practice_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES learner_practice_sessions(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 1,
  question_text TEXT NOT NULL,
  question_type VARCHAR(20) NOT NULL DEFAULT 'MCQ'
    CHECK (question_type IN ('MCQ', 'TRUE_FALSE')),
  options TEXT NOT NULL DEFAULT '[]',
  correct_option_index INTEGER,
  explanation TEXT,
  source VARCHAR(20) NOT NULL DEFAULT 'ASSESSMENT'
    CHECK (source IN ('ASSESSMENT', 'AI')),
  source_question_id UUID,
  answered BOOLEAN NOT NULL DEFAULT FALSE,
  selected_option_index INTEGER,
  is_correct BOOLEAN,
  answered_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_practice_questions_session
  ON learner_practice_questions(session_id, position);

-- ---------------------------------------------------------------------------
-- FEATURE 10 - Saved AI practice sets
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_ai_practice_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  difficulty VARCHAR(12),
  question_count INTEGER NOT NULL DEFAULT 0,
  questions TEXT NOT NULL DEFAULT '[]',
  ai_model VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_practice_sets_owner
  ON learner_ai_practice_sets(learner_id, organization_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- FEATURE 07 - Course discussion forum
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_discussion_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  is_removed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discussion_threads_course
  ON learner_discussion_threads(organization_id, course_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learner_discussion_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES learner_discussion_threads(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_reply_id UUID REFERENCES learner_discussion_replies(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_removed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discussion_replies_thread
  ON learner_discussion_replies(thread_id, created_at);

CREATE TABLE IF NOT EXISTS learner_discussion_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_key VARCHAR(120) NOT NULL,
  thread_id UUID REFERENCES learner_discussion_threads(id) ON DELETE CASCADE,
  reply_id UUID REFERENCES learner_discussion_replies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, target_key)
);

CREATE INDEX IF NOT EXISTS idx_discussion_likes_thread ON learner_discussion_likes(thread_id);
CREATE INDEX IF NOT EXISTS idx_discussion_likes_reply ON learner_discussion_likes(reply_id);

CREATE TABLE IF NOT EXISTS learner_discussion_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  thread_id UUID REFERENCES learner_discussion_threads(id) ON DELETE CASCADE,
  reply_id UUID REFERENCES learner_discussion_replies(id) ON DELETE CASCADE,
  target_key VARCHAR(120) NOT NULL,
  reason VARCHAR(40) NOT NULL
    CHECK (reason IN ('SPAM', 'HARASSMENT', 'OFF_TOPIC', 'INAPPROPRIATE', 'OTHER')),
  details TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'REVIEWED', 'DISMISSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reporter_id, target_key)
);

-- ---------------------------------------------------------------------------
-- FEATURE 08 - Advanced video timestamp bookmarks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_video_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  timestamp_seconds INTEGER NOT NULL CHECK (timestamp_seconds >= 0),
  label VARCHAR(160),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, lesson_id, timestamp_seconds)
);

CREATE INDEX IF NOT EXISTS idx_video_bookmarks_owner
  ON learner_video_bookmarks(learner_id, lesson_id, timestamp_seconds);

-- ---------------------------------------------------------------------------
-- FEATURE 12 - Personalized learning path snapshots
-- The steps themselves are derived from real progress data. The snapshot
-- records what was recommended and when so progress through a path is visible.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_learning_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary TEXT,
  steps TEXT NOT NULL DEFAULT '[]',
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_paths_owner
  ON learner_learning_paths(learner_id, organization_id, generated_at DESC);

-- ---------------------------------------------------------------------------
-- FEATURES 13 + 14 - Achievements and qualifying learning activity days
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_achievement_definitions (
  code VARCHAR(60) PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(30) NOT NULL DEFAULT 'MILESTONE',
  icon VARCHAR(40) NOT NULL DEFAULT 'award',
  threshold INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS learner_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_code VARCHAR(60) NOT NULL
    REFERENCES learner_achievement_definitions(code) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, achievement_code)
);

CREATE INDEX IF NOT EXISTS idx_learner_achievements_owner
  ON learner_achievements(learner_id, earned_at DESC);

CREATE TABLE IF NOT EXISTS learner_activity_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  activity_units INTEGER NOT NULL DEFAULT 1,
  sources TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, activity_date)
);

CREATE INDEX IF NOT EXISTS idx_activity_days_owner
  ON learner_activity_days(learner_id, activity_date DESC);

-- ---------------------------------------------------------------------------
-- FEATURE 15 - Leaderboard participation (optional, privacy aware)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_leaderboard_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  display_mode VARCHAR(12) NOT NULL DEFAULT 'NAME'
    CHECK (display_mode IN ('NAME', 'ANONYMOUS')),
  display_name VARCHAR(60),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- FEATURE 17 - Recent global searches
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, term)
);

CREATE INDEX IF NOT EXISTS idx_search_history_owner
  ON learner_search_history(learner_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- FEATURE 18 - Personal learning documents (metadata only; bytes on disk)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(60) NOT NULL DEFAULT 'General',
  tags TEXT NOT NULL DEFAULT '[]',
  file_name VARCHAR(255) NOT NULL,
  storage_key VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(120) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learner_documents_owner
  ON learner_documents(learner_id, organization_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- FEATURE 16 - Offline download metadata (server-side record of permitted
-- resources a learner has been allowed to cache; bytes live in the browser)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_offline_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_key VARCHAR(200) NOT NULL,
  resource_type VARCHAR(24) NOT NULL
    CHECK (resource_type IN ('LESSON', 'DOCUMENT', 'NOTE', 'DECK')),
  title VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, resource_key)
);

-- ---------------------------------------------------------------------------
-- FEATURE 19 - Accessibility preferences
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_accessibility_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  font_scale NUMERIC(3, 2) NOT NULL DEFAULT 1.00,
  text_spacing BOOLEAN NOT NULL DEFAULT FALSE,
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
  captions_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  transcript_visible BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- FEATURE 20 - Course feedback and reviews
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_course_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  course_rating INTEGER NOT NULL CHECK (course_rating BETWEEN 1 AND 5),
  experience_rating INTEGER CHECK (experience_rating BETWEEN 1 AND 5),
  content_rating INTEGER CHECK (content_rating BETWEEN 1 AND 5),
  instructor_rating INTEGER CHECK (instructor_rating BETWEEN 1 AND 5),
  comments TEXT,
  suggestions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_course_feedback_course
  ON learner_course_feedback(course_id, organization_id);

-- ---------------------------------------------------------------------------
-- Achievement definitions (seed data, safe to re-run)
-- ---------------------------------------------------------------------------
INSERT INTO learner_achievement_definitions (code, title, description, category, icon, threshold, sort_order)
VALUES
  ('FIRST_LESSON', 'First Steps', 'Complete your first lesson.', 'MILESTONE', 'book-open', 1, 10),
  ('FIVE_LESSONS', 'Building Momentum', 'Complete five lessons.', 'MILESTONE', 'layers', 5, 20),
  ('TEN_LESSONS', 'Dedicated Learner', 'Complete ten lessons.', 'MILESTONE', 'target', 10, 30),
  ('FIRST_COURSE', 'Course Graduate', 'Complete your first course.', 'MILESTONE', 'graduation-cap', 1, 40),
  ('FIRST_ASSESSMENT_PASSED', 'Assessment Passed', 'Pass your first assessment.', 'ASSESSMENT', 'clipboard-check', 1, 50),
  ('PERFECT_PRACTICE', 'Practice Perfection', 'Answer every question correctly in a practice session.', 'PRACTICE', 'sparkles', 1, 60),
  ('FIRST_STUDY_PLAN', 'Plan Maker', 'Complete a session you scheduled in your study planner.', 'PLANNER', 'calendar-check', 1, 70),
  ('CONSISTENT_LEARNER', 'Consistent Learner', 'Keep a learning streak of seven days.', 'CONSISTENCY', 'flame', 7, 80)
ON CONFLICT (code) DO NOTHING;

COMMIT;
