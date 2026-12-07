import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';
import { config } from './env.js';
import { hashPassword } from '../utils/auth.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');

// Learner Experience (Phase 2) demo database mirror. Applied on start so the
// SQLite demo databases match schema/010_learner_experience.sql.
const LEARNER_EXPERIENCE_DDL_PATH = path.resolve(
  __dirname,
  '../../database/schema/sqlite/010_learner_experience.sql'
);

let db = null;
let initializedMode = null;

/**
 * Initialize SQLite3 Demo DB 1 (core fallback) or Demo DB 2 (full real-time schema replica).
 */
export function getSqliteDb(mode = config.demoDbMode) {
  const targetMode = mode === 2 ? 2 : 1;
  if (db && initializedMode === targetMode) return db;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const dbFile = targetMode === 2 ? 'tetravate_demo_replica.db' : 'tetravate_demo.db';
  const dbPath = path.join(DATA_DIR, dbFile);

  db = new DatabaseSync(dbPath);
  initializedMode = targetMode;
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');
  if (fs.existsSync(LEARNER_EXPERIENCE_DDL_PATH)) {
    db.exec(fs.readFileSync(LEARNER_EXPERIENCE_DDL_PATH, 'utf8'));
  }
  ensureAdditiveColumns(db);

  // Full Multi-Tenant Schema (Replica of 001–009)
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      price REAL NOT NULL DEFAULT 0,
      billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY',
      max_users INTEGER NOT NULL DEFAULT 100,
      max_courses INTEGER NOT NULL DEFAULT 25,
      storage_limit_gb INTEGER NOT NULL DEFAULT 50,
      features TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      domain TEXT,
      org_code TEXT UNIQUE,
      logo_url TEXT,
      description TEXT,
      brand_theme TEXT DEFAULT 'apex',
      contact_person TEXT,
      contact_email TEXT,
      contact_number TEXT,
      website TEXT,
      address TEXT,
      country TEXT,
      state TEXT,
      city TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      brand_theme TEXT DEFAULT 'apex',
      is_active INTEGER NOT NULL DEFAULT 1,
      subscription_plan_id TEXT REFERENCES subscription_plans(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'LEARNER',
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      brand_theme TEXT DEFAULT 'apex',
      is_active INTEGER NOT NULL DEFAULT 1,
      last_active_at TEXT,
      avatar_url TEXT,
      phone TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT DEFAULT 'General',
      duration TEXT DEFAULT '4 Weeks',
      level TEXT DEFAULT 'Beginner',
      status TEXT NOT NULL DEFAULT 'DRAFT',
      course_code TEXT,
      thumbnail_url TEXT,
      is_flagged INTEGER NOT NULL DEFAULT 0,
      flag_reason TEXT,
      flagged_at TEXT,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      instructor_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      progress REAL NOT NULL DEFAULT 0.0,
      status TEXT DEFAULT 'ACTIVE',
      removed_at TEXT,
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
      start_date TEXT NOT NULL DEFAULT (datetime('now')),
      expiry_date TEXT NOT NULL DEFAULT (datetime('now', '+365 days')),
      billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY',
      amount REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'PAID',
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      auto_renew INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS course_modules (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      position INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      content_type TEXT NOT NULL DEFAULT 'TEXT',
      content_url TEXT,
      content_text TEXT,
      transcript_text TEXT,
      estimated_minutes INTEGER DEFAULT 15,
      position INTEGER NOT NULL DEFAULT 1,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lesson_resources (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      resource_type TEXT NOT NULL DEFAULT 'DOCUMENT',
      url TEXT NOT NULL,
      is_downloadable INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
      last_position_seconds INTEGER NOT NULL DEFAULT 0,
      last_accessed_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      title TEXT NOT NULL,
      description TEXT,
      max_marks INTEGER NOT NULL DEFAULT 100,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      instructions TEXT,
      duration_minutes INTEGER DEFAULT 30,
      passing_score REAL NOT NULL DEFAULT 60.0,
      max_attempts INTEGER DEFAULT 3,
      available_from TEXT,
      due_at TEXT,
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      is_published INTEGER NOT NULL DEFAULT 1,
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assessment_questions (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'MCQ',
      options TEXT NOT NULL DEFAULT '[]',
      correct_option_index INTEGER,
      explanation TEXT,
      points REAL NOT NULL DEFAULT 1.0,
      position INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assessment_attempts (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT,
      submitted_at TEXT,
      score REAL,
      passed INTEGER,
      earned_points REAL,
      total_points REAL
    );

    CREATE TABLE IF NOT EXISTS assessment_answers (
      id TEXT PRIMARY KEY,
      attempt_id TEXT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
      selected_option_index INTEGER,
      is_correct INTEGER NOT NULL DEFAULT 0,
      points_awarded REAL NOT NULL DEFAULT 0,
      UNIQUE (attempt_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      certificate_number TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'ISSUED',
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      download_url TEXT,
      UNIQUE (user_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL DEFAULT 'PLATFORM_ALERTS',
      type TEXT NOT NULL DEFAULT 'GENERAL',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'INFO',
      is_read INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      read_at TEXT,
      related_entity_type TEXT,
      related_entity_id TEXT,
      action_url TEXT,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
      link TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS learner_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      email_notifications INTEGER NOT NULL DEFAULT 1,
      deadline_reminders INTEGER NOT NULL DEFAULT 1,
      course_updates INTEGER NOT NULL DEFAULT 1,
      theme TEXT NOT NULL DEFAULT 'light',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
      instructor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      code TEXT,
      start_date TEXT,
      end_date TEXT,
      max_learners INTEGER NOT NULL DEFAULT 50,
      status TEXT NOT NULL DEFAULT 'UPCOMING',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS batch_enrollments (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (batch_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS academic_calendar_events (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      event_type TEXT NOT NULL DEFAULT 'ACADEMIC',
      course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
      batch_id TEXT REFERENCES batches(id) ON DELETE SET NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      description TEXT,
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS platform_announcements (
      id TEXT PRIMARY KEY,
      organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      target_audience TEXT NOT NULL DEFAULT 'ALL',
      priority TEXT NOT NULL DEFAULT 'NORMAL',
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      published_at TEXT DEFAULT (datetime('now')),
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS certificate_templates (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      template_type TEXT NOT NULL DEFAULT 'COMPLETION',
      template_data TEXT NOT NULL DEFAULT '{}',
      is_default INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL DEFAULT 'System',
      actor_role TEXT NOT NULL DEFAULT 'PLATFORM_ADMIN',
      organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
      organization_name TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      description TEXT NOT NULL DEFAULT '',
      ip_address TEXT,
      result TEXT NOT NULL DEFAULT 'SUCCESS',
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      value TEXT NOT NULL DEFAULT '{}',
      updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  try { db.exec("ALTER TABLE organizations ADD COLUMN brand_theme TEXT DEFAULT 'apex';"); } catch {}
  try { db.exec("ALTER TABLE enrollments ADD COLUMN status TEXT DEFAULT 'ACTIVE';"); } catch {}
  try { db.exec('ALTER TABLE enrollments ADD COLUMN removed_at TEXT;'); } catch {}

  ensureDemoSchemaExpansion(db);
 seedDemoData(db, targetMode);
  logger.info(`SQLite3 Demo DB ${targetMode} ready at ${dbPath}`);
  return db;
}

function tableExists(sqlite, table) {
 return Boolean(
 sqlite
 .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
 .get(table)
 );
}

function addColumnIfMissing(sqlite, table, column, definition) {
 if (!tableExists(sqlite, table)) return;
 const columns = sqlite.prepare('PRAGMA table_info(' + table + ')').all();
 if (!columns.some((entry) => entry.name === column)) {
 sqlite.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' ' + definition);
 }
}

function ensureAdditiveColumns(sqlite) {
 addColumnIfMissing(sqlite, 'lessons', 'transcript_text', 'TEXT');
 addColumnIfMissing(sqlite, 'organizations', 'brand_theme', 'TEXT');
}

// The demo mirror started as a smaller schema than the PostgreSQL source.
// These additive columns/tables make the full learner experience (calendar,
// practice, achievements, leaderboard and learning paths) work offline too.
function ensureDemoSchemaExpansion(sqlite) {
 ensureAdditiveColumns(sqlite);
 addColumnIfMissing(sqlite, 'assessments', 'status', "TEXT NOT NULL DEFAULT 'PUBLISHED'");
 addColumnIfMissing(sqlite, 'assessments', 'due_at', 'TEXT');
 addColumnIfMissing(sqlite, 'assessments', 'instructions', 'TEXT');
 addColumnIfMissing(sqlite, 'assessments', 'available_from', 'TEXT');
 addColumnIfMissing(sqlite, 'assignments', 'is_published', 'INTEGER NOT NULL DEFAULT 1');
 addColumnIfMissing(sqlite, 'notifications', 'type', 'TEXT');
 addColumnIfMissing(sqlite, 'notifications', 'read_at', 'TEXT');
 addColumnIfMissing(sqlite, 'lesson_progress', 'course_id', 'TEXT');
 addColumnIfMissing(sqlite, 'lesson_progress', 'last_accessed_at', 'TEXT');
 addColumnIfMissing(sqlite, 'lessons', 'updated_at', 'TEXT');
 addColumnIfMissing(sqlite, 'course_modules', 'sort_order', 'INTEGER NOT NULL DEFAULT 0');
 addColumnIfMissing(sqlite, 'enrollments', 'status', "TEXT NOT NULL DEFAULT 'ACTIVE'");
 addColumnIfMissing(sqlite, 'enrollments', 'removed_at', 'TEXT');
 sqlite.exec(`
 CREATE TABLE IF NOT EXISTS batches (
   id TEXT PRIMARY KEY,
   organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
   course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
   instructor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
   name TEXT NOT NULL,
   code TEXT,
   start_date TEXT,
   end_date TEXT,
   max_learners INTEGER NOT NULL DEFAULT 50,
   status TEXT NOT NULL DEFAULT 'UPCOMING',
   created_at TEXT NOT NULL DEFAULT (datetime('now')),
   updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 );
 CREATE TABLE IF NOT EXISTS batch_enrollments (
   id TEXT PRIMARY KEY,
   batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
   user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
   enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
   UNIQUE (batch_id, user_id)
 );
 CREATE TABLE IF NOT EXISTS announcements (
   id TEXT PRIMARY KEY,
   organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
   course_id TEXT REFERENCES courses(id) ON DELETE CASCADE,
   instructor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
   title TEXT NOT NULL,
   content TEXT NOT NULL DEFAULT '',
   priority TEXT NOT NULL DEFAULT 'NORMAL',
   status TEXT NOT NULL DEFAULT 'PUBLISHED',
   published_at TEXT,
   created_at TEXT NOT NULL DEFAULT (datetime('now')),
   updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 );
 CREATE TABLE IF NOT EXISTS academic_calendar_events (
   id TEXT PRIMARY KEY,
   organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
   title TEXT NOT NULL,
   event_type TEXT NOT NULL DEFAULT 'ACADEMIC',
   course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
   batch_id TEXT REFERENCES batches(id) ON DELETE SET NULL,
   start_date TEXT NOT NULL,
   end_date TEXT,
   description TEXT,
   created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
   created_at TEXT NOT NULL DEFAULT (datetime('now')),
   updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 );
 CREATE TABLE IF NOT EXISTS platform_announcements (
   id TEXT PRIMARY KEY,
   organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
   title TEXT NOT NULL,
   message TEXT NOT NULL DEFAULT '',
   target_audience TEXT NOT NULL DEFAULT 'ALL',
   priority TEXT NOT NULL DEFAULT 'NORMAL',
   status TEXT NOT NULL DEFAULT 'PUBLISHED',
   published_at TEXT DEFAULT (datetime('now')),
   created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
   created_at TEXT NOT NULL DEFAULT (datetime('now')),
   updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 );
 CREATE TABLE IF NOT EXISTS assessment_questions (
 id TEXT PRIMARY KEY,
 assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
 organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
 question_text TEXT NOT NULL,
 question_type TEXT NOT NULL DEFAULT 'MULTIPLE_CHOICE',
 options TEXT NOT NULL DEFAULT '[]',
 correct_option_index INTEGER,
 explanation TEXT,
 points INTEGER NOT NULL DEFAULT 1,
 position INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
 );
 CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment
 ON assessment_questions(assessment_id, organization_id);
 CREATE TABLE IF NOT EXISTS assessment_attempts (
 id TEXT PRIMARY KEY,
 assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
 status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
 started_at TEXT NOT NULL DEFAULT (datetime('now')),
 submitted_at TEXT,
 expires_at TEXT,
 score REAL,
 passed INTEGER,
 earned_points INTEGER,
 total_points INTEGER
 );
 CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user
 ON assessment_attempts(user_id, organization_id, submitted_at);
  CREATE TABLE IF NOT EXISTS learner_preferences (
 user_id TEXT PRIMARY KEY,
 organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
 email_notifications INTEGER NOT NULL DEFAULT 1,
 deadline_reminders INTEGER NOT NULL DEFAULT 1,
 course_updates INTEGER NOT NULL DEFAULT 1,
 theme TEXT NOT NULL DEFAULT 'SYSTEM',
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 );

 CREATE TABLE IF NOT EXISTS course_lessons (
 id TEXT PRIMARY KEY,
 module_id TEXT,
 course_id TEXT NOT NULL,
 organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 description TEXT,
 content_type TEXT NOT NULL DEFAULT 'TEXT',
 content_url TEXT,
 content_text TEXT,
 estimated_minutes INTEGER,
 sort_order INTEGER NOT NULL DEFAULT 0,
 is_published INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 );
 CREATE INDEX IF NOT EXISTS idx_course_lessons_course
 ON course_lessons(course_id, organization_id);
`);
 sqlite
 .prepare("UPDATE notifications SET type = COALESCE(type, category, 'SYSTEM') WHERE type IS NULL")
 .run();
 sqlite
 .prepare("UPDATE assessments SET status = 'PUBLISHED' WHERE status IS NULL OR status = ''")
 .run();
 sqlite
 .prepare("UPDATE assessments SET due_at = datetime('now', '+5 days') WHERE id = 'a1000000-0000-0000-0000-000000000001' AND due_at IS NULL")
 .run();
 sqlite
 .prepare(
 "UPDATE lesson_progress SET course_id = (SELECT course_id FROM lessons WHERE lessons.id = lesson_progress.lesson_id) WHERE course_id IS NULL"
 )
 .run();
}

function seedDemoData(sqlite, mode) {
  const org1Id = '11111111-1111-1111-1111-111111111111';
  const org2Id = '22222222-2222-2222-2222-222222222222';
  const planId = 'p1000000-0000-0000-0000-000000000001';

  sqlite
    .prepare(
      `INSERT OR IGNORE INTO subscription_plans (id, name, slug, description, price, billing_cycle, max_users, max_courses, storage_limit_gb, features, status)
       VALUES (?, 'Enterprise', 'enterprise', 'Full enterprise tenant suite', 899.00, 'MONTHLY', 5000, 1000, 2000, '["White-Label Domain","SAML SSO","Audit Trail API"]', 'ACTIVE')`
    )
    .run(planId);

  sqlite
    .prepare(
      `INSERT OR IGNORE INTO organizations (id, name, slug, domain, org_code, contact_person, contact_email, status, is_active, subscription_plan_id)
       VALUES (?, 'Tetravate Academy', 'tetravate-academy', 'academy.tetravate.local', 'ORG-TET01', 'Alice Admin', 'admin1@tetravate.local', 'ACTIVE', 1, ?)`
    )
    .run(org1Id, planId);

  sqlite
    .prepare(
      `INSERT OR IGNORE INTO organizations (id, name, slug, domain, org_code, contact_person, contact_email, status, is_active, subscription_plan_id)
       VALUES (?, 'Horizon Business School', 'horizon-business', 'horizon.tetravate.local', 'ORG-HRZ02', 'Bob Director', 'admin2@horizon.local', 'ACTIVE', 1, ?)`
    )
    .run(org2Id, planId);

  sqlite
    .prepare(
      `INSERT OR IGNORE INTO subscriptions (id, organization_id, plan_id, billing_cycle, amount, payment_status, status)
       VALUES ('sub-001', ?, ?, 'MONTHLY', 899.00, 'PAID', 'ACTIVE')`
    )
    .run(org1Id, planId);

  // 4 Role Accounts with Distinct Passwords (+ 004_learner_demo_seed aliases)
  const demoUsers = [
    ['10000000-0000-0000-0000-000000000000', 'platform@tetravate.local', hashPassword('Platform@2026'), 'Aarav', 'Mehta', 'PLATFORM_ADMIN', org1Id],
    ['10000000-0000-0000-0000-000000000001', 'admin1@tetravate.local', hashPassword('OrgAdmin@2026'), 'Alice', 'Admin', 'ORG_ADMIN', org1Id],
    ['10000000-0000-0000-0000-000000000002', 'instructor1a@tetravate.local', hashPassword('Instructor@2026'), 'Ada', 'Lovelace', 'INSTRUCTOR', org1Id],
    ['10000000-0000-0000-0000-000000000004', 'learner1a@tetravate.local', hashPassword('Learner@2026'), 'Grace', 'Hopper', 'LEARNER', org1Id],
    ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'instructor@tetravate.local', hashPassword('Learner@12345'), 'Irene', 'Thornton', 'INSTRUCTOR', org1Id],
    ['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'learner@tetravate.local', hashPassword('Learner@12345'), 'Alex', 'Morgan', 'LEARNER', org1Id],
  ];

  const upsertUser = sqlite.prepare(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, status, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 1)
     ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, status = 'ACTIVE', is_active = 1`
  );
  for (const u of demoUsers) {
    upsertUser.run(...u);
  }

  // Courses
  const insertCourse = sqlite.prepare(
    `INSERT OR IGNORE INTO courses (id, title, description, category, duration, level, status, course_code, organization_id, instructor_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertCourse.run(
    'c1000000-0000-0000-0000-000000000001',
    'Full Stack Enterprise Architecture',
    'Design and build scalable React, Node.js, Express, and PostgreSQL applications.',
    'Software Engineering',
    '6 Weeks',
    'Intermediate',
    'PUBLISHED',
    'CS-401',
    org1Id,
    '10000000-0000-0000-0000-000000000002'
  );
  insertCourse.run(
    'c1000000-0000-0000-0000-000000000002',
    'Multi-Tenant Cloud Security & IAM',
    'Master tenant isolation, RBAC policies, and zero-trust architecture for SaaS.',
    'Cloud & Security',
    '4 Weeks',
    'Advanced',
    'PUBLISHED',
    'SEC-302',
    org1Id,
    '10000000-0000-0000-0000-000000000002'
  );

  // Enrollments
  sqlite
    .prepare(
      `INSERT OR IGNORE INTO enrollments (id, user_id, course_id, organization_id, progress)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(
      'e1000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000004',
      'c1000000-0000-0000-0000-000000000001',
      org1Id,
      65.0
    );

  // Platform Settings & Notifications
  sqlite
    .prepare(
      `INSERT OR IGNORE INTO platform_settings (key, category, value)
       VALUES
         ('general', 'GENERAL', '{"platformName":"TETRAVATE LMS","supportEmail":"support@tetravate.com","defaultTimezone":"UTC"}'),
         ('appearance', 'APPEARANCE', '{"defaultTheme":"light","allowUserThemeOverride":true}'),
         ('security', 'SECURITY', '{"minPasswordLength":8,"sessionTimeoutMinutes":60,"enforceMfaForAdmins":false}'),
         ('configuration', 'CONFIGURATION', '{"allowSelfRegistration":true,"defaultPlanSlug":"enterprise","enableAuditLogging":true}')`
    )
    .run();

  sqlite
    .prepare(
      `INSERT OR IGNORE INTO notifications (id, category, title, message, severity, is_read, is_archived, user_id, organization_id, action_url)
       VALUES (?, 'ORGANIZATION_REGISTRATION', 'Tetravate Academy Active', 'Tetravate Academy is active on the Enterprise plan.', 'INFO', 0, 0, ?, ?, '/platform-admin/organizations')`
    )
    .run('n1000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000000', org1Id);

  // Demo DB 2 extra relational records
  if (mode === 2) {
    sqlite
      .prepare(
        `INSERT OR IGNORE INTO course_modules (id, course_id, organization_id, title, description, position, is_published)
         VALUES (?, ?, ?, 'Module 1: Client-Server Foundations', 'HTTP, REST APIs, and relational data modeling.', 1, 1)`
      )
      .run('m1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', org1Id);

    sqlite
      .prepare(
        `INSERT OR IGNORE INTO lessons (id, module_id, course_id, organization_id, title, description, content_type, content_text, estimated_minutes, position, is_published)
         VALUES (?, ?, ?, ?, 'Lesson 1: Multi-Tenant Request Lifecycle', 'Understanding JWT auth and tenant-scoped SQL queries.', 'TEXT', 'Every authenticated request carries a signed JWT containing user ID, role, and organizationId.', 20, 1, 1)`
      )
      .run('l1000000-0000-0000-0000-000000000001', 'm1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', org1Id);

    sqlite
      .prepare(
        `INSERT OR IGNORE INTO assessments (id, course_id, organization_id, title, description, duration_minutes, passing_score, max_attempts, is_published)
         VALUES (?, ?, ?, 'Architecture Foundations Quiz', 'Assess your understanding of REST APIs and tenant isolation.', 30, 70, 3, 1)`
      )
      .run('a1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', org1Id);
 seedLearnerExperience(sqlite);
  }
}

// Phase 2 demo content. Inserted with deterministic ids and INSERT OR IGNORE,
// so a normal restart never duplicates rows or overwrites the learner's edits.
function seedLearnerExperience(sqlite) {
 const orgId = '11111111-1111-1111-1111-111111111111';
 const learnerId = '10000000-0000-0000-0000-000000000004';
 const instructorId = '10000000-0000-0000-0000-000000000002';
 const courseId = 'c1000000-0000-0000-0000-000000000001';
 const lessonId = 'l1000000-0000-0000-0000-000000000001';
 const assessmentId = 'a1000000-0000-0000-0000-000000000001';
 const today = new Date().toISOString().slice(0, 10);
 const addDays = (days) => new Date(Date.parse(today + 'T00:00:00.000Z') + days * 86400000).toISOString().slice(0, 10);
 const weekStart = (() => {
  const date = new Date(today + 'T00:00:00.000Z');
  const day = date.getUTCDay();
  return addDays(day === 0 ? -6 : 1 - day);
 })();
 const nowSql = new Date().toISOString().slice(0, 19).replace('T', ' ');
 const insert = (sql, rows) => {
  const statement = sqlite.prepare(sql);
  for (const row of rows) statement.run(...row);
 };

 insert(
  "INSERT OR IGNORE INTO learner_notes (id, organization_id, learner_id, course_id, lesson_id, title, content, tags, is_favourite, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['d1000000-0000-0000-0000-000000000001', orgId, learnerId, courseId, lessonId, 'Tenant isolation checklist', 'Before shipping a query, confirm it filters by organization_id and by the authenticated learner. Test with two tenants and verify that no row from the other tenant is reachable.', JSON.stringify(['security', 'demo']), 1, nowSql, nowSql],
   ['d1000000-0000-0000-0000-000000000002', orgId, learnerId, courseId, null, 'Interview-ready summary', 'JWT carries the user, role and organization. Middleware verifies it; services never trust ids supplied in the body. Tenant scope is applied in SQL, not only in the UI.', JSON.stringify(['revision']), 0, nowSql, nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_bookmarks (id, organization_id, learner_id, bookmark_type, target_key, course_id, lesson_id, resource_id, resource_url, title_snapshot, note, timestamp_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['b1000000-0000-0000-0000-000000000001', orgId, learnerId, 'COURSE', 'course:' + courseId, courseId, null, null, null, 'Full Stack Enterprise Architecture', 'Start with the request lifecycle lesson.', null, nowSql],
   ['b1000000-0000-0000-0000-000000000002', orgId, learnerId, 'LESSON', 'lesson:' + lessonId, courseId, lessonId, null, null, 'Lesson 1: Multi-Tenant Request Lifecycle', 'Revisit the auth flow before the quiz.', null, nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_study_sessions (id, organization_id, learner_id, course_id, lesson_id, title, objective, notes, study_date, start_time, end_time, reminder_minutes, status, completed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['51000000-0000-0000-0000-000000000001', orgId, learnerId, courseId, lessonId, 'Finish the request lifecycle lesson', 'Understand JWT verification and tenant-scoped SQL.', null, today, '18:00:00', '18:45:00', 30, 'PENDING', null, nowSql, nowSql],
   ['51000000-0000-0000-0000-000000000002', orgId, learnerId, courseId, null, 'Flashcard review', 'Clear the due cards for this week.', null, addDays(1), '19:00:00', '19:20:00', 30, 'PENDING', null, nowSql, nowSql],
   ['51000000-0000-0000-0000-000000000003', orgId, learnerId, courseId, lessonId, 'Practice: architecture foundations', 'Check the concepts from module one.', null, addDays(-1), '17:00:00', '17:30:00', 15, 'COMPLETED', addDays(-1) + ' 17:28:00', nowSql, nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_study_goals (id, organization_id, learner_id, week_start, target_sessions, target_minutes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  [['91000000-0000-0000-0000-000000000001', orgId, learnerId, weekStart, 5, 240, nowSql, nowSql]]
 );


 insert(
  "INSERT OR IGNORE INTO learner_flashcard_decks (id, organization_id, learner_id, course_id, title, description, topic, last_studied_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [['f1000000-0000-0000-0000-000000000001', orgId, learnerId, courseId, 'Tenant isolation essentials', 'The five ideas that appear most often in assessments.', 'Architecture', null, nowSql, nowSql]]
 );

 insert(
  "INSERT OR IGNORE INTO learner_flashcards (id, deck_id, organization_id, learner_id, front, back, image_url, topic, ease_factor, interval_days, repetitions, due_at, last_reviewed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['f2000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', orgId, learnerId, 'What identifies the tenant on an authenticated request?', 'The organization id inside the verified JWT, also applied explicitly in every SQL query.', null, 'Security', 2.5, 1, 0, today + ' 00:00:00', null, nowSql, nowSql],
   ['f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', orgId, learnerId, 'Why should a service not trust organizationId from the request body?', 'A caller could supply another tenant. The value must come from the verified session.', null, 'Security', 2.5, 1, 0, today + ' 00:00:00', null, nowSql, nowSql],
   ['f2000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', orgId, learnerId, 'Where is RBAC enforced?', 'At the route/controller boundary, before any service or model work runs.', null, 'Security', 2.5, 1, 0, today + ' 00:00:00', null, nowSql, nowSql],
   ['f2000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', orgId, learnerId, 'What makes a SQL query tenant-safe?', 'An explicit organization_id predicate joined from the trusted session, plus ownership checks for learner data.', null, 'Security', 2.5, 1, 0, today + ' 00:00:00', null, nowSql, nowSql],
   ['f2000000-0000-0000-0000-000000000005', 'f1000000-0000-0000-0000-000000000001', orgId, learnerId, 'What should happen when a record belongs to another tenant?', 'Return not found/forbidden without leaking existence; never return the row.', null, 'Security', 2.5, 1, 0, today + ' 00:00:00', null, nowSql, nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_discussion_threads (id, organization_id, course_id, lesson_id, author_id, title, body, is_pinned, is_removed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [['71000000-0000-0000-0000-000000000001', orgId, courseId, lessonId, learnerId, 'How do you test tenant isolation locally?', 'I am following the request lifecycle lesson. What is a quick way to prove two tenants cannot see each other without setting up a second database?', 0, 0, nowSql, nowSql]]
 );

 insert(
  "INSERT OR IGNORE INTO learner_discussion_replies (id, thread_id, organization_id, author_id, parent_reply_id, body, is_removed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['72000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001', orgId, instructorId, null, 'Seed a second organization and learner, then sign in as each. Every list and detail request should only return rows for the active organization.', 0, nowSql, nowSql],
   ['72000000-0000-0000-0000-000000000002', '71000000-0000-0000-0000-000000000001', orgId, learnerId, null, 'That worked for me. I also checked that changing an id in the URL returns not found rather than another tenant record.', 0, nowSql, nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_video_bookmarks (id, organization_id, learner_id, lesson_id, course_id, timestamp_seconds, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  [['73000000-0000-0000-0000-000000000001', orgId, learnerId, lessonId, courseId, 42, 'JWT verification starts here', nowSql]]
 );

 insert(
  "INSERT OR IGNORE INTO learner_course_feedback (id, organization_id, learner_id, course_id, course_rating, experience_rating, content_rating, instructor_rating, comments, suggestions, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [['fb000000-0000-0000-0000-000000000001', orgId, learnerId, courseId, 5, 4, 4, 5, 'Clear explanations and a useful request lifecycle walkthrough.', 'Add one more worked example for cross-tenant queries.', nowSql, nowSql]]
 );

 insert(
  "INSERT OR IGNORE INTO learner_search_history (id, organization_id, learner_id, term, created_at) VALUES (?, ?, ?, ?, ?)",
  [['74000000-0000-0000-0000-000000000001', orgId, learnerId, 'tenant isolation', nowSql]]
 );

 insert(
  "INSERT OR IGNORE INTO learner_leaderboard_settings (user_id, organization_id, is_enabled, display_mode, display_name, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
  [[learnerId, orgId, 1, 'NAME', null, nowSql]]
 );

 insert(
  "INSERT OR IGNORE INTO learner_activity_days (id, organization_id, learner_id, activity_date, activity_units, sources, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['75000000-0000-0000-0000-000000000001', orgId, learnerId, today, 2, JSON.stringify(['lesson', 'practice']), nowSql, nowSql],
   ['75000000-0000-0000-0000-000000000002', orgId, learnerId, addDays(-1), 1, JSON.stringify(['practice']), nowSql, nowSql],
   ['75000000-0000-0000-0000-000000000003', orgId, learnerId, addDays(-2), 1, JSON.stringify(['lesson']), nowSql, nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_achievements (id, organization_id, learner_id, achievement_code, earned_at) VALUES (?, ?, ?, ?, ?)",
  [
   ['76000000-0000-0000-0000-000000000001', orgId, learnerId, 'FIRST_LESSON', nowSql],
   ['76000000-0000-0000-0000-000000000002', orgId, learnerId, 'FIRST_STUDY_PLAN', nowSql],
   ['76000000-0000-0000-0000-000000000003', orgId, learnerId, 'FIRST_ASSESSMENT_PASSED', nowSql],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO learner_practice_sessions (id, organization_id, learner_id, course_id, mode, topic, difficulty, is_timed, duration_minutes, question_count, correct_count, score, status, started_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [['55000000-0000-0000-0000-000000000001', orgId, learnerId, courseId, 'QUICK', 'Architecture foundations', 'MIXED', 0, null, 3, 3, 100, 'COMPLETED', addDays(-1) + ' 17:00:00', addDays(-1) + ' 17:12:00']]
 );

 insert(
  "INSERT OR IGNORE INTO learner_practice_questions (id, session_id, organization_id, learner_id, position, question_text, question_type, options, correct_option_index, explanation, source, source_question_id, answered, selected_option_index, is_correct, answered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['55100000-0000-0000-0000-000000000001', '55000000-0000-0000-0000-000000000001', orgId, learnerId, 1, 'Which claim should a tenant-scoped service trust?', 'MULTIPLE_CHOICE', JSON.stringify(['organizationId from the request body', 'organizationId from the verified JWT', 'A query-string override', 'A header supplied by the browser']), 1, 'The session is signed; body and headers are caller-controlled.', 'ASSESSMENT', '61000000-0000-0000-0000-000000000001', 1, 1, 1, addDays(-1) + ' 17:01:00'],
   ['55100000-0000-0000-0000-000000000002', '55000000-0000-0000-0000-000000000001', orgId, learnerId, 2, 'What is the safest response for a record from another tenant?', 'MULTIPLE_CHOICE', JSON.stringify(['Return it', 'Return only the title', 'Return not found without leaking existence', 'Hide it only in the UI']), 2, 'Never confirm that a cross-tenant record exists.', 'ASSESSMENT', '61000000-0000-0000-0000-000000000002', 1, 2, 1, addDays(-1) + ' 17:04:00'],
   ['55100000-0000-0000-0000-000000000003', '55000000-0000-0000-0000-000000000001', orgId, learnerId, 3, 'Where should course access be checked?', 'MULTIPLE_CHOICE', JSON.stringify(['Only in React', 'In the API before reading course data', 'In a database trigger only', 'After the response is sent']), 1, 'The API must enforce enrollment and tenant scope server-side.', 'ASSESSMENT', '61000000-0000-0000-0000-000000000003', 1, 1, 1, addDays(-1) + ' 17:08:00'],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO assessment_questions (id, assessment_id, organization_id, question_text, question_type, options, correct_option_index, explanation, points, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [
   ['61000000-0000-0000-0000-000000000001', assessmentId, orgId, 'Which claim should a tenant-scoped service trust?', 'MULTIPLE_CHOICE', JSON.stringify(['organizationId from the request body', 'organizationId from the verified JWT', 'A query-string override', 'A header supplied by the browser']), 1, 'The session is signed; body and headers are caller-controlled.', 1, 1],
   ['61000000-0000-0000-0000-000000000002', assessmentId, orgId, 'What is the safest response for a record from another tenant?', 'MULTIPLE_CHOICE', JSON.stringify(['Return it', 'Return only the title', 'Return not found without leaking existence', 'Hide it only in the UI']), 2, 'Never confirm that a cross-tenant record exists.', 1, 2],
   ['61000000-0000-0000-0000-000000000003', assessmentId, orgId, 'Where should course access be checked?', 'MULTIPLE_CHOICE', JSON.stringify(['Only in React', 'In the API before reading course data', 'In a database trigger only', 'After the response is sent']), 1, 'The API must enforce enrollment and tenant scope server-side.', 1, 3],
   ['61000000-0000-0000-0000-000000000004', assessmentId, orgId, 'What does RBAC protect?', 'MULTIPLE_CHOICE', JSON.stringify(['Colors and layout', 'Which role may call an endpoint', 'Database backups', 'Email delivery']), 1, 'Role checks happen before controller logic.', 1, 4],
   ['61000000-0000-0000-0000-000000000005', assessmentId, orgId, 'Why scope every SQL query by organization_id?', 'MULTIPLE_CHOICE', JSON.stringify(['To improve fonts', 'To prevent cross-tenant reads and writes', 'To avoid writing tests', 'To cache responses']), 1, 'Tenant predicates are the last line of defence in the data layer.', 1, 5],
  ]
 );

 insert(
  "INSERT OR IGNORE INTO assessment_attempts (id, assessment_id, user_id, organization_id, status, started_at, submitted_at, expires_at, score, passed, earned_points, total_points) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [['56000000-0000-0000-0000-000000000001', assessmentId, learnerId, orgId, 'SUBMITTED', addDays(-1) + ' 16:00:00', addDays(-1) + ' 16:20:00', addDays(-1) + ' 16:30:00', 80, 1, 4, 5]]
 );

 insert(
  "INSERT OR IGNORE INTO lesson_progress (id, user_id, lesson_id, course_id, organization_id, status, last_position_seconds, completed_at, last_accessed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  [['57000000-0000-0000-0000-000000000001', learnerId, lessonId, courseId, orgId, 'COMPLETED', 600, nowSql, nowSql, nowSql]]
 );
}

/**
 * Translate PostgreSQL-style $1, $2 parameters, ::casts, and common PG functions to SQLite3.
 */
function translatePgToSqlite(text, params = [], sqlite = null) {
  const orderedParams = [];
  let sql = text.replace(/\$(\d+)/g, (_match, indexStr) => {
    const idx = parseInt(indexStr, 10) - 1;
    const val = params[idx];
    orderedParams.push(typeof val === 'boolean' ? (val ? 1 : 0) : val === undefined ? null : val);
    return '?';
  });

  sql = sql
    // Strip PostgreSQL ::type casts (e.g., COUNT(*)::int, o.id::text, '{}'::jsonb)
    .replace(/::[a-zA-Z0-9_]+(\[\])?/g, '')
    .replace(/SELECT\s+DISTINCT\s+ON\s*\([^)]+\)/gi, 'SELECT')
    .replace(/\bNOW\(\)/gi, "datetime('now')")
    .replace(/\bGREATEST\(/gi, 'MAX(')
    .replace(/\bLEAST\(/gi, 'MIN(')
    .replace(/\bBOOL_OR\(/gi, 'MAX(')
    .replace(/\bBOOL_AND\(/gi, 'MIN(')
    .replace(/\bILIKE\b/gi, 'LIKE')
    .replace(/\bTRUE\b/gi, '1')
    .replace(/\bFALSE\b/gi, '0')
    .replace(/\bLEFT\(([^,]+),\s*(\d+)\)/gi, 'SUBSTR($1, 1, $2)')
    .replace(/CONCAT\(([^,]+),\s*' ',\s*([^)]+)\)/gi, "($1 || ' ' || $2)")
 .replace(/\bbool_or\s*\(/gi, 'MAX(');
 // SQLite rejects PostgreSQL-style aliases on DELETE targets, for example
 // DELETE FROM lessons l WHERE l.id = ... . Rewrite only the alias that is
 // declared by the DELETE itself.
 const deleteAlias = sql.match(/^\s*DELETE\s+FROM\s+(\w+)\s+([a-z]\w*)\b/i);
 if (deleteAlias && !/^(WHERE|RETURNING)$/i.test(deleteAlias[2])) {
 const [, table, alias] = deleteAlias;
 sql = sql.replace(
 new RegExp('^\\s*DELETE\\s+FROM\\s+' + table + '\\s+' + alias + '\\b', 'i'),
 'DELETE FROM ' + table
 );
 sql = sql.replace(new RegExp('\\b' + alias + '\\.', 'g'), '');
 }

  const insertMatch = sql.match(/^\s*INSERT\s+INTO\s+(\w+)/i);
 let insertTableHasId = false;
 if (insertMatch && sqlite) {
 const columns = sqlite.prepare('PRAGMA table_info(' + insertMatch[1] + ')').all();
 insertTableHasId = columns.some((entry) => entry.name === 'id');
 }
 if (insertMatch && !/\(\s*id\s*,/i.test(sql) && insertTableHasId) {
 const uuid = crypto.randomUUID();
 sql = sql.replace(/INSERT\s+INTO\s+(\w+)\s*\(/i, 'INSERT INTO $1 (id, ');
 sql = sql.replace(/VALUES\s*\(/i, 'VALUES (?, ');
 orderedParams.unshift(uuid);
 }

  return { sql, params: orderedParams };
}

/**
 * Execute a pg-compatible query against the active SQLite3 demo database.
 */
export function sqliteQuery(text, params = []) {
  const sqlite = getSqliteDb(config.demoDbMode);
  const { sql, params: boundParams } = translatePgToSqlite(text, params, sqlite);
  const stmt = sqlite.prepare(sql);

  const isReader = /^\s*(SELECT|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);
  if (isReader) {
    const rows = stmt.all(...boundParams).map((row) => {
      if ('isActive' in row) row.isActive = Boolean(row.isActive);
      if ('isRead' in row) row.isRead = Boolean(row.isRead);
      if ('isArchived' in row) row.isArchived = Boolean(row.isArchived);
      if ('isFlagged' in row) row.isFlagged = Boolean(row.isFlagged);
      return row;
    });
    return { rows, rowCount: rows.length };
  }

  const info = stmt.run(...boundParams);
  return { rows: [], rowCount: info.changes };
}
