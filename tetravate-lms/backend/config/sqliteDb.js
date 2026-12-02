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
  db.exec('PRAGMA foreign_keys = ON;');

  // Full Multi-Tenant Schema (Replica of 001–008)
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
      contact_person TEXT,
      contact_email TEXT,
      contact_number TEXT,
      website TEXT,
      address TEXT,
      country TEXT,
      state TEXT,
      city TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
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

  seedDemoData(db, targetMode);
  logger.info(`SQLite3 Demo DB ${targetMode} ready at ${dbPath}`);
  return db;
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
  }
}

/**
 * Translate PostgreSQL-style $1, $2 parameters, ::casts, and common PG functions to SQLite3.
 */
function translatePgToSqlite(text, params = []) {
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
    .replace(/CONCAT\(([^,]+),\s*' ',\s*([^)]+)\)/gi, "($1 || ' ' || $2)");

  if (/^\s*INSERT\s+INTO\s+/i.test(sql) && !/\(\s*id\s*,/i.test(sql)) {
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
  const { sql, params: boundParams } = translatePgToSqlite(text, params);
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
