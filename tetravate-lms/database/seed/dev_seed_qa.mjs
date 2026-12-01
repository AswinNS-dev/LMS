/**
 * TETRAVATE LMS V1.0 — Idempotent Development & QA Seed Script
 *
 * Safe to re-run: uses ON CONFLICT DO NOTHING and deterministic UUIDs so
 * production/existing records are never overwritten.
 * Uses the project's scrypt password hashing (backend/utils/auth.js).
 *
 * Usage:
 *   node tetravate-lms/database/seed/dev_seed_qa.mjs
 */
import { pool } from '../../backend/config/db.js';
import { hashPassword } from '../../backend/utils/auth.js';

const IDS = {
  org1: '11111111-1111-1111-1111-111111111111',
  org2: '22222222-2222-2222-2222-222222222222',
  platform: '10000000-0000-0000-0000-000000000000',
  admin1: '10000000-0000-0000-0000-000000000001',
  admin2: '20000000-0000-0000-0000-000000000001',
  inst1A: '10000000-0000-0000-0000-000000000002',
  inst1B: '10000000-0000-0000-0000-000000000003',
  inst2A: '20000000-0000-0000-0000-000000000002',
  learner1A: '10000000-0000-0000-0000-000000000004',
  learner1B: '10000000-0000-0000-0000-000000000005',
  learner2A: '20000000-0000-0000-0000-000000000004',
  course1A: 'c1000000-0000-0000-0000-000000000001',
  course1B: 'c1000000-0000-0000-0000-000000000002',
  course2A: 'c2000000-0000-0000-0000-000000000001',
  enr1A: 'e1000000-0000-0000-0000-000000000001',
  enr1B: 'e1000000-0000-0000-0000-000000000002',
  enr2A: 'e2000000-0000-0000-0000-000000000001',
  mod1: 'a1000000-0000-0000-0000-000000000001',
  les1: 'b1000000-0000-0000-0000-000000000001',
  asg1: 'd1000000-0000-0000-0000-000000000001',
  quiz1: 'f1000000-0000-0000-0000-000000000001',
  cls1: '71000000-0000-0000-0000-000000000001',
  ann1: '81000000-0000-0000-0000-000000000001',
};

async function run() {
  const passwordHash = hashPassword('Tetravate@123');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Organizations
    await client.query(
      `INSERT INTO organizations (id, name, slug, domain, is_active)
       VALUES
         ($1, 'Tetravate Academy', 'tetravate-academy', 'academy.tetravate.local', TRUE),
         ($2, 'Horizon Tech Institute', 'horizon-tech', 'horizon.tetravate.local', TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [IDS.org1, IDS.org2]
    );

    // 2. Users (Admins, Instructors, Learners)
    await client.query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id)
       VALUES
         ($1, 'admin1@tetravate.local', $11, 'Alice', 'Admin', 'ORG_ADMIN', $9),
         ($2, 'instructor1a@tetravate.local', $11, 'Ada', 'Lovelace', 'INSTRUCTOR', $9),
         ($3, 'instructor1b@tetravate.local', $11, 'Alan', 'Turing', 'INSTRUCTOR', $9),
         ($4, 'learner1a@tetravate.local', $11, 'Grace', 'Hopper', 'LEARNER', $9),
         ($5, 'learner1b@tetravate.local', $11, 'Linus', 'Torvalds', 'LEARNER', $9),
         ($6, 'admin2@horizon.local', $11, 'Bob', 'Admin', 'ORG_ADMIN', $10),
         ($7, 'instructor2a@horizon.local', $11, 'Tim', 'Berners', 'INSTRUCTOR', $10),
         ($8, 'learner2a@horizon.local', $11, 'Margaret', 'Hamilton', 'LEARNER', $10),
         ($12, 'platform@tetravate.local', $13, 'Aarav', 'Mehta', 'PLATFORM_ADMIN', $9)
       ON CONFLICT (email) DO NOTHING`,
      [
        IDS.admin1, IDS.inst1A, IDS.inst1B, IDS.learner1A, IDS.learner1B,
        IDS.admin2, IDS.inst2A, IDS.learner2A,
        IDS.org1, IDS.org2, passwordHash,
        IDS.platform, hashPassword('Platform@2026'),
      ]
    );

    // 3. Courses
    await client.query(
      `INSERT INTO courses (id, title, description, category, duration, level, status, organization_id, instructor_id)
       VALUES
         ($1, 'Full Stack Web Engineering', 'React, Node.js, and PostgreSQL architecture.', 'Engineering', '6 Weeks', 'Intermediate', 'PUBLISHED', $4, $6),
         ($2, 'Distributed Systems Foundations', 'Consensus, replication, and fault tolerance.', 'Systems', '8 Weeks', 'Advanced', 'PUBLISHED', $4, $7),
         ($3, 'Horizon Cloud Security', 'Multi-tenant IAM and Zero Trust.', 'Security', '4 Weeks', 'Intermediate', 'PUBLISHED', $5, $8)
       ON CONFLICT (id) DO NOTHING`,
      [IDS.course1A, IDS.course1B, IDS.course2A, IDS.org1, IDS.org2, IDS.inst1A, IDS.inst1B, IDS.inst2A]
    );

    // 4. Enrollments
    await client.query(
      `INSERT INTO enrollments (id, user_id, course_id, organization_id, progress)
       VALUES
         ($1, $4, $7, $9, 65.00),
         ($2, $5, $7, $9, 15.00),
         ($3, $6, $8, $10, 40.00)
       ON CONFLICT (user_id, course_id) DO NOTHING`,
      [IDS.enr1A, IDS.enr1B, IDS.enr2A, IDS.learner1A, IDS.learner1B, IDS.learner2A, IDS.course1A, IDS.course2A, IDS.org1, IDS.org2]
    );

    // 5. Module & Lesson
    await client.query(
      `INSERT INTO course_modules (id, course_id, organization_id, title, description, sort_order, is_published)
       VALUES ($1, $2, $3, 'Module 1: Core Architecture', 'Client-server foundations', 0, TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [IDS.mod1, IDS.course1A, IDS.org1]
    );
    await client.query(
      `INSERT INTO course_lessons (id, module_id, course_id, organization_id, title, description, sort_order, is_published)
       VALUES ($1, $2, $3, $4, 'Lesson 1: REST APIs', 'Designing clean endpoints', 0, TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [IDS.les1, IDS.mod1, IDS.course1A, IDS.org1]
    );

    // 6. Assignment
    await client.query(
      `INSERT INTO assignments (id, course_id, organization_id, created_by, title, description, instructions, max_marks, due_date, status, is_published)
       VALUES ($1, $2, $3, $4, 'REST API Design Lab', 'Design a multi-tenant REST API.', 'Submit an OpenAPI spec URL.', 100, NOW() + INTERVAL '7 days', 'PUBLISHED', TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [IDS.asg1, IDS.course1A, IDS.org1, IDS.inst1A]
    );

    // 7. Quiz
    await client.query(
      `INSERT INTO quizzes (id, course_id, organization_id, created_by, title, description, duration_minutes, passing_percentage, max_attempts, total_marks, status, is_published)
       VALUES ($1, $2, $3, $4, 'Architecture Checkpoint Quiz', 'Covers HTTP and PostgreSQL.', 30, 60, 2, 10, 'PUBLISHED', TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [IDS.quiz1, IDS.course1A, IDS.org1, IDS.inst1A]
    );

    // 8. Class Session & Announcement
    await client.query(
      `INSERT INTO class_sessions (id, organization_id, course_id, instructor_id, title, description, start_time, end_time, class_type, location, status)
       VALUES ($1, $2, $3, $4, 'Live Architecture Q&A', 'Weekly office hours', NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 1 hour', 'ONLINE', 'Virtual Room A', 'SCHEDULED')
       ON CONFLICT (id) DO NOTHING`,
      [IDS.cls1, IDS.org1, IDS.course1A, IDS.inst1A]
    );
    await client.query(
      `INSERT INTO announcements (id, organization_id, course_id, instructor_id, title, content, priority, status, published_at)
       VALUES ($1, $2, $3, $4, 'Welcome to Full Stack Web Engineering', 'Please review Module 1 before our first live session.', 'IMPORTANT', 'PUBLISHED', NOW())
       ON CONFLICT (id) DO NOTHING`,
      [IDS.ann1, IDS.org1, IDS.course1A, IDS.inst1A]
    );

    await client.query('COMMIT');
    console.log('QA seed completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('QA seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
