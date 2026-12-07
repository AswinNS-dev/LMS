/**
 * TETRAVATE LMS — Centralized, Interconnected Complete Demo Dataset Seed
 *
 * Safe & idempotent:
 * - Refuses to run when NODE_ENV=production unless --force is passed.
 * - Uses deterministic UUIDs and ON CONFLICT DO NOTHING so existing/real
 *   records are never overwritten or duplicated.
 * - Looks up existing seeded user/course IDs by email/slug so all foreign
 *   keys across Organization, Instructor, Learner, and Platform Admin match.
 *
 * Usage:
 *   node tetravate-lms/database/seed/012_complete_lms_demo_seed.mjs
 */
import { pool } from '../../backend/config/db.js';
import { hashPassword } from '../../backend/utils/auth.js';

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.log('Skipping demo seed in production (pass --force to override).');
  process.exit(0);
}

const ORG1 = '11111111-1111-1111-1111-111111111111';
const ORG2 = '22222222-2222-2222-2222-222222222222';

const uid = (group, n) =>
  `d1200000-0000-4000-${String(group).padStart(4, '0')}-${String(n).padStart(12, '0')}`;

async function upsertUser(client, { id, email, password, firstName, lastName, role, orgId, phone }) {
  const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  if (existing.rows.length > 0) return existing.rows[0].id;
  await client.query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, phone, is_active, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, 'ACTIVE')
     ON CONFLICT (email) DO NOTHING`,
    [id, email, hashPassword(password), firstName, lastName, role, orgId, phone]
  );
  const res = await client.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  return res.rows[0].id;
}

async function upsertCourse(client, { id, title, description, category, duration, level, status, orgId, instructorId, code }) {
  const existing = await client.query('SELECT id FROM courses WHERE id = $1', [id]);
  if (existing.rows.length > 0) return existing.rows[0].id;
  await client.query(
    `INSERT INTO courses (id, title, description, category, duration, level, status, organization_id, instructor_id, course_code)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (id) DO NOTHING`,
    [id, title, description, category, duration, level, status, orgId, instructorId, code]
  );
  return id;
}

async function upsertEnrollment(client, { id, userId, courseId, orgId, progress, status = 'ACTIVE', completed = false }) {
  const existing = await client.query(
    'SELECT id FROM enrollments WHERE user_id = $1 AND course_id = $2',
    [userId, courseId]
  );
  if (existing.rows.length > 0) return existing.rows[0].id;
  await client.query(
    `INSERT INTO enrollments (id, user_id, course_id, organization_id, progress, status, completed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id, course_id) DO NOTHING`,
    [id, userId, courseId, orgId, progress, status, completed ? new Date() : null]
  );
  const res = await client.query(
    'SELECT id FROM enrollments WHERE user_id = $1 AND course_id = $2',
    [userId, courseId]
  );
  return res.rows[0].id;
}

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Organizations
    await client.query(
      `INSERT INTO organizations (id, name, slug, domain, org_code, contact_person, contact_email, status, is_active)
       VALUES
         ($1, 'Tetravate Academy', 'tetravate-academy', 'academy.tetravate.local', 'ORG-TET01', 'Alice Admin', 'admin1@tetravate.local', 'ACTIVE', TRUE),
         ($2, 'Horizon Tech Institute', 'horizon-tech', 'horizon.tetravate.local', 'ORG-HRZ02', 'Bob Admin', 'admin2@horizon.local', 'ACTIVE', TRUE)
       ON CONFLICT (slug) DO NOTHING`,
      [ORG1, ORG2]
    );

    // Link Growth/Starter subscriptions if subscription_plans exist
    const growthPlan = await client.query(`SELECT id, price FROM subscription_plans WHERE slug = 'growth' LIMIT 1`);
    const starterPlan = await client.query(`SELECT id, price FROM subscription_plans WHERE slug = 'starter' LIMIT 1`);
    if (growthPlan.rows.length > 0) {
      await client.query(
        `INSERT INTO subscriptions (id, organization_id, plan_id, expiry_date, billing_cycle, amount, payment_status, status)
         SELECT $1, $2, $3, NOW() + INTERVAL '30 days', 'MONTHLY', $4, 'PAID', 'ACTIVE'
         WHERE NOT EXISTS (SELECT 1 FROM subscriptions WHERE organization_id = $2)`,
        [uid(100, 1), ORG1, growthPlan.rows[0].id, growthPlan.rows[0].price]
      );
    }
    if (starterPlan.rows.length > 0) {
      await client.query(
        `INSERT INTO subscriptions (id, organization_id, plan_id, expiry_date, billing_cycle, amount, payment_status, status)
         SELECT $1, $2, $3, NOW() + INTERVAL '30 days', 'MONTHLY', $4, 'PAID', 'ACTIVE'
         WHERE NOT EXISTS (SELECT 1 FROM subscriptions WHERE organization_id = $2)`,
        [uid(100, 2), ORG2, starterPlan.rows[0].id, starterPlan.rows[0].price]
      );
    }

    // 2. Users (1 Platform Admin, 1 Org Admin, 3 Instructors, 8 Learners)
    const platformId = await upsertUser(client, {
      id: '10000000-0000-0000-0000-000000000000',
      email: 'platform@tetravate.local',
      password: 'Platform@2026',
      firstName: 'Aarav',
      lastName: 'Mehta',
      role: 'PLATFORM_ADMIN',
      orgId: ORG1,
      phone: '+1 (555) 100-0001',
    });

    const admin1Id = await upsertUser(client, {
      id: '10000000-0000-0000-0000-000000000001',
      email: 'admin1@tetravate.local',
      password: 'OrgAdmin@2026',
      firstName: 'Alice',
      lastName: 'Admin',
      role: 'ORG_ADMIN',
      orgId: ORG1,
      phone: '+1 (555) 100-0002',
    });

    const inst1Id = await upsertUser(client, {
      id: '10000000-0000-0000-0000-000000000002',
      email: 'instructor1a@tetravate.local',
      password: 'Instructor@2026',
      firstName: 'Ada',
      lastName: 'Lovelace',
      role: 'INSTRUCTOR',
      orgId: ORG1,
      phone: '+1 (555) 201-0001',
    });

    const inst2Id = await upsertUser(client, {
      id: '10000000-0000-0000-0000-000000000003',
      email: 'instructor1b@tetravate.local',
      password: 'Instructor@2026',
      firstName: 'Alan',
      lastName: 'Turing',
      role: 'INSTRUCTOR',
      orgId: ORG1,
      phone: '+1 (555) 201-0002',
    });

    const inst3Id = await upsertUser(client, {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'instructor@tetravate.local',
      password: 'Instructor@2026',
      firstName: 'Irene',
      lastName: 'Thornton',
      role: 'INSTRUCTOR',
      orgId: ORG1,
      phone: '+1 (555) 201-0003',
    });

    const learnerSpecs = [
      { id: '10000000-0000-0000-0000-000000000004', email: 'learner1a@tetravate.local', firstName: 'Grace', lastName: 'Hopper', phone: '+1 (555) 301-0001' },
      { id: '10000000-0000-0000-0000-000000000005', email: 'learner1b@tetravate.local', firstName: 'Linus', lastName: 'Torvalds', phone: '+1 (555) 301-0002' },
      { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', email: 'learner@tetravate.local', firstName: 'Alex', lastName: 'Morgan', phone: '+1 (555) 301-0003' },
      { id: uid(200, 4), email: 'learner1c@tetravate.local', firstName: 'Maya', lastName: 'Lin', phone: '+1 (555) 301-0004' },
      { id: uid(200, 5), email: 'learner1d@tetravate.local', firstName: 'Noah', lastName: 'Patel', phone: '+1 (555) 301-0005' },
      { id: uid(200, 6), email: 'learner1e@tetravate.local', firstName: 'Sofia', lastName: 'Reyes', phone: '+1 (555) 301-0006' },
      { id: uid(200, 7), email: 'learner1f@tetravate.local', firstName: 'Ethan', lastName: 'Brooks', phone: '+1 (555) 301-0007' },
      { id: uid(200, 8), email: 'learner1g@tetravate.local', firstName: 'Priya', lastName: 'Nair', phone: '+1 (555) 301-0008' },
    ];

    const learners = [];
    for (const l of learnerSpecs) {
      learners.push(
        await upsertUser(client, {
          ...l,
          password: 'Learner@2026',
          role: 'LEARNER',
          orgId: ORG1,
        })
      );
    }

    // 3. Courses (3 Published Courses connected to the 3 Instructors)
    const course1Id = await upsertCourse(client, {
      id: 'c1000000-0000-0000-0000-000000000001',
      title: 'Full Stack Web Engineering',
      description: 'React, Node.js, REST APIs, and PostgreSQL architecture for production apps.',
      category: 'Software Engineering',
      duration: '6 Weeks',
      level: 'Intermediate',
      status: 'PUBLISHED',
      orgId: ORG1,
      instructorId: inst1Id,
      code: 'FSWE-101',
    });

    const course2Id = await upsertCourse(client, {
      id: 'c1000000-0000-0000-0000-000000000002',
      title: 'Distributed Systems Foundations',
      description: 'Consensus protocols, replication, fault tolerance, and scalable queues.',
      category: 'Cloud & Systems',
      duration: '8 Weeks',
      level: 'Advanced',
      status: 'PUBLISHED',
      orgId: ORG1,
      instructorId: inst2Id,
      code: 'DSF-202',
    });

    const course3Id = await upsertCourse(client, {
      id: uid(300, 3),
      title: 'Enterprise Cloud Security',
      description: 'Zero Trust IAM, tenant isolation, and secure API design patterns.',
      category: 'Security',
      duration: '4 Weeks',
      level: 'Intermediate',
      status: 'PUBLISHED',
      orgId: ORG1,
      instructorId: inst3Id,
      code: 'ECS-301',
    });

    // Modules & Lessons
    const mod1Id = uid(400, 1);
    const mod2Id = uid(400, 2);
    const mod3Id = uid(400, 3);
    await client.query(
      `INSERT INTO course_modules (id, course_id, organization_id, title, description, position, sort_order, is_published)
       VALUES
         ($1, $4, $7, 'Module 1: Core Architecture', 'HTTP, Express routing, and database modeling.', 1, 0, TRUE),
         ($2, $5, $7, 'Module 1: Replication & Consensus', 'Raft, Paxos, and quorum reads/writes.', 1, 0, TRUE),
         ($3, $6, $7, 'Module 1: Multi-Tenant IAM', 'RBAC, JWTs, and tenant isolation.', 1, 0, TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [mod1Id, mod2Id, mod3Id, course1Id, course2Id, course3Id, ORG1]
    );

    await client.query(
      `INSERT INTO course_lessons (id, module_id, course_id, organization_id, title, description, sort_order, is_published)
       VALUES
         ($1, $4, $7, $10, 'Lesson 1: REST API Design', 'Designing clean resource endpoints.', 0, TRUE),
         ($2, $5, $8, $10, 'Lesson 1: Leader Election', 'Understanding Raft heartbeats and terms.', 0, TRUE),
         ($3, $6, $9, $10, 'Lesson 1: Tenant Scoping', 'Enforcing organization_id boundaries.', 0, TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [uid(410, 1), uid(410, 2), uid(410, 3), mod1Id, mod2Id, mod3Id, course1Id, course2Id, course3Id, ORG1]
    );

    // 4. Batches (2 Active Batches) & Batch Enrollments
    const batch1Id = uid(500, 1);
    const batch2Id = uid(500, 2);
    await client.query(
      `INSERT INTO batches (id, organization_id, course_id, instructor_id, name, code, start_date, end_date, max_learners, status)
       VALUES
         ($1, $3, $4, $6, 'Cohort A — Full Stack Fall', 'BATCH-FS-01', CURRENT_DATE - INTERVAL '14 days', CURRENT_DATE + INTERVAL '28 days', 30, 'ACTIVE'),
         ($2, $3, $5, $7, 'Cohort B — Distributed Systems', 'BATCH-DS-02', CURRENT_DATE - INTERVAL '7 days', CURRENT_DATE + INTERVAL '49 days', 25, 'ACTIVE')
       ON CONFLICT (id) DO NOTHING`,
      [batch1Id, batch2Id, ORG1, course1Id, course2Id, inst1Id, inst2Id]
    );

    // 5. Enrollments (10 total: 9 ACTIVE, 1 PENDING)
    const enr1 = await upsertEnrollment(client, { id: uid(600, 1), userId: learners[0], courseId: course1Id, orgId: ORG1, progress: 100, completed: true });
    const enr2 = await upsertEnrollment(client, { id: uid(600, 2), userId: learners[1], courseId: course1Id, orgId: ORG1, progress: 72 });
    const enr3 = await upsertEnrollment(client, { id: uid(600, 3), userId: learners[2], courseId: course1Id, orgId: ORG1, progress: 60 });
    const enr4 = await upsertEnrollment(client, { id: uid(600, 4), userId: learners[3], courseId: course1Id, orgId: ORG1, progress: 45 });
    const enr5 = await upsertEnrollment(client, { id: uid(600, 5), userId: learners[4], courseId: course1Id, orgId: ORG1, progress: 30 });
    const enr6 = await upsertEnrollment(client, { id: uid(600, 6), userId: learners[0], courseId: course2Id, orgId: ORG1, progress: 80 });
    const enr7 = await upsertEnrollment(client, { id: uid(600, 7), userId: learners[5], courseId: course2Id, orgId: ORG1, progress: 55 });
    const enr8 = await upsertEnrollment(client, { id: uid(600, 8), userId: learners[6], courseId: course2Id, orgId: ORG1, progress: 40 });
    const enr9 = await upsertEnrollment(client, { id: uid(600, 9), userId: learners[7], courseId: course3Id, orgId: ORG1, progress: 50 });
    await upsertEnrollment(client, { id: uid(600, 10), userId: learners[6], courseId: course3Id, orgId: ORG1, progress: 0, status: 'PENDING' });

    // Sync batch rosters with enrolled learners
    for (const lid of [learners[0], learners[1], learners[2], learners[3], learners[4]]) {
      await client.query(
        `INSERT INTO batch_enrollments (id, batch_id, user_id, organization_id)
         VALUES ($1, $2, $3, $4) ON CONFLICT (batch_id, user_id) DO NOTHING`,
        [uid(510, learners.indexOf(lid) + 1), batch1Id, lid, ORG1]
      );
    }
    for (const lid of [learners[0], learners[5], learners[6]]) {
      await client.query(
        `INSERT INTO batch_enrollments (id, batch_id, user_id, organization_id)
         VALUES ($1, $2, $3, $4) ON CONFLICT (batch_id, user_id) DO NOTHING`,
        [uid(520, learners.indexOf(lid) + 1), batch2Id, lid, ORG1]
      );
    }

    // 6. Assignments, Submissions & Evaluations
    const asg1Id = uid(700, 1);
    const asg2Id = uid(700, 2);
    const asg3Id = uid(700, 3);
    await client.query(
      `INSERT INTO assignments (id, course_id, organization_id, created_by, title, description, instructions, max_marks, due_date, status, is_published)
       VALUES
         ($1, $4, $7, $8, 'REST API Design Lab', 'Design a multi-tenant REST API.', 'Submit an OpenAPI spec summary.', 100, NOW() + INTERVAL '5 days', 'PUBLISHED', TRUE),
         ($2, $4, $7, $8, 'PostgreSQL Indexing Workshop', 'Optimize slow analytical queries.', 'Attach EXPLAIN ANALYZE output.', 100, NOW() + INTERVAL '12 days', 'PUBLISHED', TRUE),
         ($3, $5, $7, $9, 'Raft Consensus Simulation', 'Model leader election under packet loss.', 'Provide state transition logs.', 100, NOW() + INTERVAL '9 days', 'PUBLISHED', TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [asg1Id, asg2Id, asg3Id, course1Id, course2Id, ORG1, inst1Id, inst2Id]
    );

    const sub1Id = uid(710, 1);
    const sub2Id = uid(710, 2);
    await client.query(
      `INSERT INTO assignment_submissions (id, assignment_id, course_id, organization_id, learner_id, enrollment_id, submission_text, status, submitted_at)
       VALUES
         ($1, $3, $5, $7, $8, $10, 'Completed OpenAPI 3.1 specification with tenant RBAC scopes.', 'GRADED', NOW() - INTERVAL '2 days'),
         ($2, $4, $6, $7, $9, $11, 'Submitted Raft heartbeat timing analysis.', 'SUBMITTED', NOW() - INTERVAL '1 day')
       ON CONFLICT (id) DO NOTHING`,
      [sub1Id, sub2Id, asg1Id, asg3Id, course1Id, course2Id, ORG1, learners[0], learners[5], enr1, enr7]
    );

    await client.query(
      `INSERT INTO assignment_evaluations (id, submission_id, assignment_id, organization_id, evaluator_id, score, max_marks, feedback, evaluated_at)
       VALUES ($1, $2, $3, $4, $5, 94, 100, 'Excellent API versioning and tenant isolation.', NOW() - INTERVAL '1 day')
       ON CONFLICT (id) DO NOTHING`,
      [uid(720, 1), sub1Id, asg1Id, ORG1, inst1Id]
    );

    // 7. Quizzes & Questions
    const quiz1Id = uid(800, 1);
    const quiz2Id = uid(800, 2);
    await client.query(
      `INSERT INTO quizzes (id, course_id, organization_id, created_by, title, description, duration_minutes, passing_percentage, max_attempts, total_marks, status, is_published)
       VALUES
         ($1, $3, $5, $6, 'Full Stack Checkpoint Quiz', 'Covers HTTP, REST, and SQL joins.', 25, 60, 2, 20, 'PUBLISHED', TRUE),
         ($2, $4, $5, $7, 'Distributed Systems Midterm', 'Covers CAP theorem and Raft.', 30, 65, 2, 20, 'PUBLISHED', TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [quiz1Id, quiz2Id, course1Id, course2Id, ORG1, inst1Id, inst2Id]
    );

    // 8. Class Sessions & Attendance Records
    const cls1Id = uid(900, 1);
    const cls2Id = uid(900, 2);
    await client.query(
      `INSERT INTO class_sessions (id, organization_id, course_id, instructor_id, title, description, start_time, end_time, class_type, location, status)
       VALUES
         ($1, $3, $4, $6, 'Cohort A: API Architecture Review', 'Live walkthrough of multi-tenant Express routes.', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '1 hour', 'ONLINE', 'Zoom Room A', 'COMPLETED'),
         ($2, $3, $5, $7, 'Cohort B: Consensus Deep Dive', 'Interactive Q&A on Raft leader election.', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days' + INTERVAL '1 hour', 'ONLINE', 'Zoom Room B', 'SCHEDULED')
       ON CONFLICT (id) DO NOTHING`,
      [cls1Id, cls2Id, ORG1, course1Id, course2Id, inst1Id, inst2Id]
    );

    await client.query(
      `INSERT INTO attendance_records (id, organization_id, course_id, class_session_id, learner_id, enrollment_id, status, remarks, marked_by)
       VALUES
         ($1, $4, $5, $6, $7, $10, 'PRESENT', 'Joined on time', $13),
         ($2, $4, $5, $6, $8, $11, 'LATE', 'Joined 10 mins late', $13),
         ($3, $4, $5, $6, $9, $12, 'ABSENT', 'Notified in advance', $13)
       ON CONFLICT (class_session_id, learner_id) DO NOTHING`,
      [uid(910, 1), uid(910, 2), uid(910, 3), ORG1, course1Id, cls1Id, learners[0], learners[1], learners[2], enr1, enr2, enr3, inst1Id]
    );

    // 9. Certificate for 100%-completed learner (Grace Hopper on Full Stack Web Engineering)
    await client.query(
      `INSERT INTO certificates (id, user_id, course_id, organization_id, certificate_code, issued_at)
       VALUES ($1, $2, $3, $4, 'CERT-TET-FSWE-001', NOW() - INTERVAL '1 day')
       ON CONFLICT (user_id, course_id) DO NOTHING`,
      [uid(950, 1), learners[0], course1Id, ORG1]
    );

    // 10. Announcements, Calendar Events & Notifications
    await client.query(
      `INSERT INTO announcements (id, organization_id, course_id, instructor_id, title, content, priority, status, published_at)
       VALUES
         ($1, $3, $4, $5, 'Cohort A: Lab 1 Grading Open', 'Submit your REST API Design Lab before Friday.', 'IMPORTANT', 'PUBLISHED', NOW()),
         ($2, $3, NULL, NULL, 'Fall Term Academic Milestones', 'Midterm checkpoints begin next Monday across all cohorts.', 'NORMAL', 'PUBLISHED', NOW())
       ON CONFLICT (id) DO NOTHING`,
      [uid(960, 1), uid(960, 2), ORG1, course1Id, inst1Id]
    );

    await client.query(
      `INSERT INTO platform_announcements (id, organization_id, title, message, target_audience, priority, status, created_by)
       VALUES ($1, $2, 'Q4 Platform Maintenance Window', 'Scheduled zero-downtime database upgrade on Sunday 02:00 UTC.', 'ALL', 'NORMAL', 'PUBLISHED', $3)
       ON CONFLICT (id) DO NOTHING`,
      [uid(965, 1), ORG1, platformId]
    );

    await client.query(
      `INSERT INTO academic_calendar_events (id, organization_id, title, event_type, course_id, batch_id, start_date, end_date, description, created_by)
       VALUES
         ($1, $3, 'Cohort A Live Architecture Review', 'LIVE_SESSION', $4, $5, NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 1 hour', 'Weekly live coding & Q&A.', $6),
         ($2, $3, 'Distributed Systems Midterm', 'EXAM', $7, $8, NOW() + INTERVAL '6 days', NOW() + INTERVAL '6 days 2 hours', 'Timed online assessment.', $6)
       ON CONFLICT (id) DO NOTHING`,
      [uid(970, 1), uid(970, 2), ORG1, course1Id, batch1Id, admin1Id, course2Id, batch2Id]
    );

    await client.query(
      `INSERT INTO notifications (id, user_id, organization_id, title, message, is_read)
       VALUES
         ($1, $3, $5, 'Assignment Graded', 'Your REST API Design Lab submission scored 94/100.', FALSE),
         ($2, $4, $5, 'Upcoming Live Session', 'Cohort A live architecture review starts tomorrow.', FALSE)
       ON CONFLICT (id) DO NOTHING`,
      [uid(980, 1), uid(980, 2), learners[0], learners[1], ORG1]
    );

    await client.query('COMMIT');
    console.log('Complete interconnected LMS demo seed finished successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Complete LMS demo seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
