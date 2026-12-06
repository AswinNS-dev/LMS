-- TETRAVATE LMS - SQLite demo mirror of schema/010_learner_experience.sql
-- Applied to the SQLite demo databases at startup. PostgreSQL remains the
-- authoritative schema; this file keeps the offline demo database usable.
-- Additive only: CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS learner_study_sessions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  objective TEXT,
  notes TEXT,
  study_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  reminder_minutes INTEGER,
  status TEXT NOT NULL DEFAULT 'PENDING',
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (end_time > start_time)
);
CREATE INDEX IF NOT EXISTS idx_study_sessions_learner_date ON learner_study_sessions(learner_id, study_date);
CREATE INDEX IF NOT EXISTS idx_study_sessions_learner_course ON learner_study_sessions(learner_id, course_id);

CREATE TABLE IF NOT EXISTS learner_study_goals (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  target_sessions INTEGER NOT NULL DEFAULT 5,
  target_minutes INTEGER NOT NULL DEFAULT 300,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, week_start)
);

CREATE TABLE IF NOT EXISTS learner_notes (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT 'Untitled note',
  content TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  is_favourite INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_learner_notes_owner ON learner_notes(learner_id, organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_learner_notes_course ON learner_notes(learner_id, course_id);

CREATE TABLE IF NOT EXISTS learner_bookmarks (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bookmark_type TEXT NOT NULL,
  target_key TEXT NOT NULL,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  resource_id TEXT,
  resource_url TEXT,
  title_snapshot TEXT,
  note TEXT,
  timestamp_seconds INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, target_key)
);
CREATE INDEX IF NOT EXISTS idx_learner_bookmarks_owner ON learner_bookmarks(learner_id, organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learner_flashcard_decks (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  topic TEXT,
  last_studied_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_flashcard_decks_owner ON learner_flashcard_decks(learner_id, organization_id);

CREATE TABLE IF NOT EXISTS learner_flashcards (
  id TEXT PRIMARY KEY,
  deck_id TEXT NOT NULL REFERENCES learner_flashcard_decks(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  image_url TEXT,
  topic TEXT,
  ease_factor REAL NOT NULL DEFAULT 2.50,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_flashcards_deck ON learner_flashcards(deck_id, due_at);
CREATE INDEX IF NOT EXISTS idx_flashcards_owner ON learner_flashcards(learner_id, due_at);

CREATE TABLE IF NOT EXISTS learner_flashcard_reviews (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL REFERENCES learner_flashcards(id) ON DELETE CASCADE,
  deck_id TEXT NOT NULL REFERENCES learner_flashcard_decks(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  rating TEXT NOT NULL,
  interval_days INTEGER NOT NULL DEFAULT 0,
  reviewed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_flashcard_reviews_owner ON learner_flashcard_reviews(learner_id, reviewed_at DESC);

CREATE TABLE IF NOT EXISTS learner_practice_sessions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  mode TEXT NOT NULL DEFAULT 'RANDOM',
  topic TEXT,
  difficulty TEXT,
  is_timed INTEGER NOT NULL DEFAULT 0,
  duration_minutes INTEGER,
  question_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  score REAL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_owner ON learner_practice_sessions(learner_id, organization_id, started_at DESC);

CREATE TABLE IF NOT EXISTS learner_practice_questions (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES learner_practice_sessions(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 1,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'MCQ',
  options TEXT NOT NULL DEFAULT '[]',
  correct_option_index INTEGER,
  explanation TEXT,
  source TEXT NOT NULL DEFAULT 'ASSESSMENT',
  source_question_id TEXT,
  answered INTEGER NOT NULL DEFAULT 0,
  selected_option_index INTEGER,
  is_correct INTEGER,
  answered_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_practice_questions_session ON learner_practice_questions(session_id, position);

CREATE TABLE IF NOT EXISTS learner_ai_practice_sets (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  difficulty TEXT,
  question_count INTEGER NOT NULL DEFAULT 0,
  questions TEXT NOT NULL DEFAULT '[]',
  ai_model TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ai_practice_sets_owner ON learner_ai_practice_sets(learner_id, organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learner_discussion_threads (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_removed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_discussion_threads_course ON learner_discussion_threads(organization_id, course_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learner_discussion_replies (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES learner_discussion_threads(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_reply_id TEXT REFERENCES learner_discussion_replies(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_removed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_discussion_replies_thread ON learner_discussion_replies(thread_id, created_at);

CREATE TABLE IF NOT EXISTS learner_discussion_likes (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_key TEXT NOT NULL,
  thread_id TEXT REFERENCES learner_discussion_threads(id) ON DELETE CASCADE,
  reply_id TEXT REFERENCES learner_discussion_replies(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, target_key)
);
CREATE INDEX IF NOT EXISTS idx_discussion_likes_thread ON learner_discussion_likes(thread_id);
CREATE INDEX IF NOT EXISTS idx_discussion_likes_reply ON learner_discussion_likes(reply_id);

CREATE TABLE IF NOT EXISTS learner_discussion_reports (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  thread_id TEXT REFERENCES learner_discussion_threads(id) ON DELETE CASCADE,
  reply_id TEXT REFERENCES learner_discussion_replies(id) ON DELETE CASCADE,
  target_key TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (reporter_id, target_key)
);

CREATE TABLE IF NOT EXISTS learner_video_bookmarks (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  timestamp_seconds INTEGER NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, lesson_id, timestamp_seconds)
);
CREATE INDEX IF NOT EXISTS idx_video_bookmarks_owner ON learner_video_bookmarks(learner_id, lesson_id, timestamp_seconds);

CREATE TABLE IF NOT EXISTS learner_learning_paths (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary TEXT,
  steps TEXT NOT NULL DEFAULT '[]',
  generated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_learning_paths_owner ON learner_learning_paths(learner_id, organization_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS learner_achievement_definitions (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'MILESTONE',
  icon TEXT NOT NULL DEFAULT 'award',
  threshold INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS learner_achievements (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_code TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, achievement_code)
);
CREATE INDEX IF NOT EXISTS idx_learner_achievements_owner ON learner_achievements(learner_id, earned_at DESC);

CREATE TABLE IF NOT EXISTS learner_activity_days (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_date TEXT NOT NULL,
  activity_units INTEGER NOT NULL DEFAULT 1,
  sources TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, activity_date)
);
CREATE INDEX IF NOT EXISTS idx_activity_days_owner ON learner_activity_days(learner_id, activity_date DESC);

CREATE TABLE IF NOT EXISTS learner_leaderboard_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  is_enabled INTEGER NOT NULL DEFAULT 0,
  display_mode TEXT NOT NULL DEFAULT 'NAME',
  display_name TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learner_search_history (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, term)
);
CREATE INDEX IF NOT EXISTS idx_search_history_owner ON learner_search_history(learner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learner_documents (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  tags TEXT NOT NULL DEFAULT '[]',
  file_name TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_learner_documents_owner ON learner_documents(learner_id, organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learner_offline_downloads (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_key TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  title TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, resource_key)
);

CREATE TABLE IF NOT EXISTS learner_accessibility_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  font_scale REAL NOT NULL DEFAULT 1.00,
  text_spacing INTEGER NOT NULL DEFAULT 0,
  reduced_motion INTEGER NOT NULL DEFAULT 0,
  high_contrast INTEGER NOT NULL DEFAULT 0,
  captions_enabled INTEGER NOT NULL DEFAULT 1,
  transcript_visible INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learner_course_feedback (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  course_rating INTEGER NOT NULL,
  experience_rating INTEGER,
  content_rating INTEGER,
  instructor_rating INTEGER,
  comments TEXT,
  suggestions TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (learner_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_course_feedback_course ON learner_course_feedback(course_id, organization_id);

INSERT OR IGNORE INTO learner_achievement_definitions (code, title, description, category, icon, threshold, sort_order)
VALUES
  ('FIRST_LESSON', 'First Steps', 'Complete your first lesson.', 'MILESTONE', 'book-open', 1, 10),
  ('FIVE_LESSONS', 'Building Momentum', 'Complete five lessons.', 'MILESTONE', 'layers', 5, 20),
  ('TEN_LESSONS', 'Dedicated Learner', 'Complete ten lessons.', 'MILESTONE', 'target', 10, 30),
  ('FIRST_COURSE', 'Course Graduate', 'Complete your first course.', 'MILESTONE', 'graduation-cap', 1, 40),
  ('FIRST_ASSESSMENT_PASSED', 'Assessment Passed', 'Pass your first assessment.', 'ASSESSMENT', 'clipboard-check', 1, 50),
  ('PERFECT_PRACTICE', 'Practice Perfection', 'Answer every question correctly in a practice session.', 'PRACTICE', 'sparkles', 1, 60),
  ('FIRST_STUDY_PLAN', 'Plan Maker', 'Complete a session you scheduled in your study planner.', 'PLANNER', 'calendar-check', 1, 70),
  ('CONSISTENT_LEARNER', 'Consistent Learner', 'Keep a learning streak of seven days.', 'CONSISTENCY', 'flame', 7, 80);
