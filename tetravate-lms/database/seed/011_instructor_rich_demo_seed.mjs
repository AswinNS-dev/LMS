import { pool } from '../../backend/config/db.js';
import { hashPassword } from '../../backend/utils/auth.js';

const ORG_ID = '11111111-1111-1111-1111-111111111111';
const INSTRUCTOR_ID = '10000000-0000-0000-0000-000000000002'; // instructor1a@tetravate.local (Ada Lovelace)
const EXISTING_COURSE_ID = 'c1000000-0000-0000-0000-000000000001'; // Full Stack Web Engineering
const EXISTING_ASG_ID = 'd1000000-0000-0000-0000-000000000001';
const EXISTING_LEARNER_1A = '10000000-0000-0000-0000-000000000004';
const EXISTING_LEARNER_1B = '10000000-0000-0000-0000-000000000005';

const uuid = (group, n) =>
  `d1000000-0000-4000-${String(group).padStart(4, '0')}-${String(n).padStart(12, '0')}`;

const DEMO_LEARNERS = [
  ['Liam', 'Carter'], ['Sophia', 'Patel'], ['Noah', 'Kim'], ['Olivia', 'Brooks'],
  ['Ethan', 'Rivera'], ['Ava', 'Chen'], ['Mason', 'Foster'], ['Isabella', 'Nair'],
  ['Lucas', 'Bennett'], ['Mia', 'Sullivan'], ['Aiden', 'Wright'], ['Charlotte', 'Das'],
  ['Elijah', 'Hayes'], ['Amelia', 'Kulkarni'], ['Logan', 'Price'], ['Harper', 'Rao'],
  ['James', 'Reed'], ['Evelyn', 'Sharma'], ['Benjamin', 'Cole'], ['Abigail', 'Iyer'],
  ['Henry', 'Ward'], ['Ella', 'Menon'], ['Sebastian', 'Cruz'], ['Scarlett', 'Verma'],
];

const EXTRA_COURSES = [
  {
    id: uuid(8001, 1),
    title: 'TypeScript & Node.js Microservices',
    description: 'Production API architecture, event-driven workers, and resilient backend patterns.',
    category: 'Backend Engineering',
    duration: '6 Weeks',
    level: 'Intermediate',
    status: 'PUBLISHED',
  },
  {
    id: uuid(8001, 2),
    title: 'PostgreSQL Performance & Data Modeling',
    description: 'Indexing strategies, query plans, multi-tenant constraints, and transactional integrity.',
    category: 'Databases',
    duration: '5 Weeks',
    level: 'Intermediate',
    status: 'PUBLISHED',
  },
  {
    id: uuid(8001, 3),
    title: 'React Architecture & Design Systems',
    description: 'Scalable component libraries, state management, accessibility, and performance profiling.',
    category: 'Frontend Engineering',
    duration: '6 Weeks',
    level: 'Intermediate',
    status: 'PUBLISHED',
  },
  {
    id: uuid(8001, 4),
    title: 'Cloud DevOps & CI/CD Pipelines',
    description: 'Containerization, automated testing pipelines, observability, and zero-downtime deploys.',
    category: 'DevOps',
    duration: '4 Weeks',
    level: 'Advanced',
    status: 'PUBLISHED',
  },
  {
    id: uuid(8001, 5),
    title: 'AI Engineering & Vector Search',
    description: 'Upcoming cohort covering embeddings, hybrid retrieval, and evaluation pipelines.',
    category: 'Applied AI',
    duration: '8 Weeks',
    level: 'Advanced',
    status: 'DRAFT',
  },
];

async function run() {
  const client = await pool.connect();
  const stats = {};
  const bump = (table, key) => {
    if (!stats[table]) stats[table] = { inserted: 0, skipped: 0 };
    stats[table][key] += 1;
  };

  try {
    await client.query('BEGIN');

    // Verify target instructor & org exist
    const insCheck = await client.query(
      `SELECT id FROM users WHERE id = $1 AND organization_id = $2 AND role = 'INSTRUCTOR'`,
      [INSTRUCTOR_ID, ORG_ID]
    );
    if (!insCheck.rows[0]) {
      throw new Error('Target demo instructor1a@tetravate.local not found in Tetravate Academy.');
    }

    // 1. Seed Courses (5 new + 1 existing = 6)
    for (const c of EXTRA_COURSES) {
      const res = await client.query(
        `INSERT INTO courses (id, title, description, category, duration, level, status, organization_id, instructor_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [c.id, c.title, c.description, c.category, c.duration, c.level, c.status, ORG_ID, INSTRUCTOR_ID]
      );
      bump('courses', res.rowCount > 0 ? 'inserted' : 'skipped');
    }

    const publishedCourseIds = [
      EXISTING_COURSE_ID,
      EXTRA_COURSES[0].id,
      EXTRA_COURSES[1].id,
      EXTRA_COURSES[2].id,
      EXTRA_COURSES[3].id,
    ];
    const allCourseIds = [...publishedCourseIds, EXTRA_COURSES[4].id];

    // 2. Seed 24 Demo Learners in Org 1 (never overwrite existing passwords)
    const demoPasswordHash = hashPassword('Tetravate@123');
    const learnerIds = [EXISTING_LEARNER_1A, EXISTING_LEARNER_1B];
    for (let i = 0; i < DEMO_LEARNERS.length; i += 1) {
      const id = uuid(8002, i + 1);
      const [firstName, lastName] = DEMO_LEARNERS[i];
      const email = `demo.learner${String(i + 1).padStart(2, '0')}@tetravate.local`;
      const res = await client.query(
        `INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, is_active)
         VALUES ($1, $2, $3, $4, $5, 'LEARNER', $6, TRUE)
         ON CONFLICT (email) DO NOTHING`,
        [id, email, demoPasswordHash, firstName, lastName, ORG_ID]
      );
      bump('users', res.rowCount > 0 ? 'inserted' : 'skipped');
      const actual = await client.query(`SELECT id FROM users WHERE email = $1`, [email]);
      learnerIds.push(actual.rows[0].id);
    }

    // 3. Seed Enrollments across published courses (varied cohort sizes & progress)
    const cohortSizes = [22, 16, 14, 11, 8];
    const enrollmentMap = new Map(); // `${courseId}:${learnerId}` -> enrollmentId
    let enrIdx = 1;
    for (let cIdx = 0; cIdx < publishedCourseIds.length; cIdx += 1) {
      const cId = publishedCourseIds[cIdx];
      const count = cohortSizes[cIdx];
      for (let lIdx = 0; lIdx < count; lIdx += 1) {
        const lId = learnerIds[(lIdx + cIdx * 2) % learnerIds.length];
        const key = `${cId}:${lId}`;
        if (enrollmentMap.has(key)) continue;

        const existingEnr = await client.query(
          `SELECT id FROM enrollments WHERE user_id = $1 AND course_id = $2`,
          [lId, cId]
        );
        if (existingEnr.rows[0]) {
          enrollmentMap.set(key, existingEnr.rows[0].id);
          bump('enrollments', 'skipped');
          continue;
        }

        // Realistic progress spread: completed (100), on-track (65-95), needs attention (30-58), at-risk (10-22)
        const progressChoices = [100, 92, 84, 76, 68, 54, 42, 20, 14, 78, 88, 100, 62, 48, 18];
        const progress = progressChoices[(enrIdx + lIdx) % progressChoices.length];
        const enrId = uuid(8003, enrIdx);
        enrIdx += 1;

        const res = await client.query(
          `INSERT INTO enrollments (id, user_id, course_id, organization_id, progress, status, enrolled_at)
           VALUES ($1, $2, $3, $4, $5, 'ACTIVE', NOW() - ($6 || ' days')::interval)
           ON CONFLICT (user_id, course_id) DO NOTHING
           RETURNING id`,
          [enrId, lId, cId, ORG_ID, progress, String(10 + ((enrIdx * 3) % 45))]
        );
        if (res.rows[0]) {
          enrollmentMap.set(key, res.rows[0].id);
          bump('enrollments', 'inserted');
        } else {
          bump('enrollments', 'skipped');
        }
      }
    }

    // Helper to get active enrollments for a course
    const getCourseEnrollments = async (cId) => {
      const r = await client.query(
        `SELECT id, user_id AS "learnerId" FROM enrollments
         WHERE course_id = $1 AND organization_id = $2 AND status = 'ACTIVE'
         ORDER BY enrolled_at ASC`,
        [cId, ORG_ID]
      );
      return r.rows;
    };

    // 4. Seed Course Modules (18) & Lessons (36) + Learning Resources (18)
    let modCounter = 1;
    let lessonCounter = 1;
    let resCounter = 1;
    for (let cIdx = 0; cIdx < allCourseIds.length; cIdx += 1) {
      const cId = allCourseIds[cIdx];
      const isDraftCourse = cIdx === 5;
      for (let m = 1; m <= 3; m += 1) {
        const modId = uuid(8004, modCounter);
        modCounter += 1;
        const mRes = await client.query(
          `INSERT INTO course_modules (id, course_id, organization_id, title, description, sort_order, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [
            modId,
            cId,
            ORG_ID,
            `Module ${m + 1}: Core Concepts & Practice`,
            `Structured module ${m + 1} for cohort delivery.`,
            m + 10,
            !isDraftCourse,
          ]
        );
        bump('course_modules', mRes.rowCount > 0 ? 'inserted' : 'skipped');

        for (let l = 1; l <= 2; l += 1) {
          const lessonId = uuid(8005, lessonCounter);
          lessonCounter += 1;
          const lRes = await client.query(
            `INSERT INTO course_lessons (id, module_id, course_id, organization_id, title, description, sort_order, is_published)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (id) DO NOTHING`,
            [
              lessonId,
              modId,
              cId,
              ORG_ID,
              `Lesson ${m}.${l}: Applied Walkthrough`,
              'Hands-on walkthrough with architecture notes and exercises.',
              l,
              !isDraftCourse,
            ]
          );
          bump('course_lessons', lRes.rowCount > 0 ? 'inserted' : 'skipped');

          if (l === 1) {
            const lrId = uuid(8006, resCounter);
            resCounter += 1;
            const lrRes = await client.query(
              `INSERT INTO learning_resources (id, lesson_id, course_id, organization_id, title, resource_type, resource_url, sort_order, is_published)
               VALUES ($1, $2, $3, $4, $5, 'EXTERNAL_URL', 'https://docs.tetravate.local/guide', 1, $6)
               ON CONFLICT (id) DO NOTHING`,
              [lrId, lessonId, cId, ORG_ID, `Reference Guide ${m}.${l}`, !isDraftCourse]
            );
            bump('learning_resources', lrRes.rowCount > 0 ? 'inserted' : 'skipped');
          }
        }
      }
    }

    // 5. Seed 11 Assignments (+ 1 existing = 12) & ~70 Submissions + Evaluations
    const assignmentSpecs = [
      { id: uuid(8007, 1), courseId: publishedCourseIds[0], title: 'Frontend Component Architecture Lab', maxMarks: 100, dueDays: -14, status: 'PUBLISHED' },
      { id: uuid(8007, 2), courseId: publishedCourseIds[0], title: 'End-to-End Integration Project', maxMarks: 100, dueDays: 7, status: 'PUBLISHED' },
      { id: uuid(8007, 3), courseId: publishedCourseIds[1], title: 'Async Job Queue Service', maxMarks: 100, dueDays: -10, status: 'PUBLISHED' },
      { id: uuid(8007, 4), courseId: publishedCourseIds[1], title: 'Distributed Tracing Instrumentation', maxMarks: 50, dueDays: 5, status: 'PUBLISHED' },
      { id: uuid(8007, 5), courseId: publishedCourseIds[2], title: 'Query Plan & Composite Index Audit', maxMarks: 100, dueDays: -12, status: 'PUBLISHED' },
      { id: uuid(8007, 6), courseId: publishedCourseIds[2], title: 'Multi-Tenant Trigger Design', maxMarks: 50, dueDays: 10, status: 'PUBLISHED' },
      { id: uuid(8007, 7), courseId: publishedCourseIds[3], title: 'Accessible Design Token System', maxMarks: 100, dueDays: -8, status: 'PUBLISHED' },
      { id: uuid(8007, 8), courseId: publishedCourseIds[3], title: 'State Normalization Refactor', maxMarks: 50, dueDays: 9, status: 'PUBLISHED' },
      { id: uuid(8007, 9), courseId: publishedCourseIds[4], title: 'Multi-Stage Docker Build', maxMarks: 100, dueDays: -6, status: 'PUBLISHED' },
      { id: uuid(8007, 10), courseId: publishedCourseIds[4], title: 'Canary Rollout Runbook', maxMarks: 100, dueDays: 12, status: 'DRAFT' },
      { id: uuid(8007, 11), courseId: allCourseIds[5], title: 'Vector Chunking Benchmark (Draft)', maxMarks: 50, dueDays: 20, status: 'DRAFT' },
    ];

    for (const a of assignmentSpecs) {
      const res = await client.query(
        `INSERT INTO assignments (id, course_id, organization_id, created_by, title, description, instructions, max_marks, due_date, status, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW() + ($9 || ' days')::interval, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
        [
          a.id,
          a.courseId,
          ORG_ID,
          INSTRUCTOR_ID,
          a.title,
          `Practical evaluation for ${a.title}.`,
          'Submit your repository link or concise architectural writeup.',
          a.maxMarks,
          String(a.dueDays),
          a.status,
          a.status === 'PUBLISHED',
        ]
      );
      bump('assignments', res.rowCount > 0 ? 'inserted' : 'skipped');
    }

    const publishedAssignments = [
      { id: EXISTING_ASG_ID, courseId: publishedCourseIds[0], maxMarks: 100 },
      ...assignmentSpecs.filter((a) => a.status === 'PUBLISHED'),
    ];

    let subCounter = 1;
    let evalCounter = 1;
    const subStatuses = ['GRADED', 'GRADED', 'GRADED', 'SUBMITTED', 'LATE', 'UNDER_REVIEW', 'GRADED', 'RESUBMITTED', 'RESUBMISSION_REQUESTED', 'GRADED'];
    for (let aIdx = 0; aIdx < publishedAssignments.length; aIdx += 1) {
      const asg = publishedAssignments[aIdx];
      const enrs = await getCourseEnrollments(asg.courseId);
      const targetSubs = Math.min(enrs.length, 7);
      for (let i = 0; i < targetSubs; i += 1) {
        const enr = enrs[i];
        const status = subStatuses[(subCounter + i) % subStatuses.length];
        const subId = uuid(8008, subCounter);
        const daysAgo = 1 + ((subCounter * 2) % 24);
        subCounter += 1;

        const isLate = status === 'LATE';
        const resultPublished = status === 'GRADED' && subCounter % 4 !== 0;

        const subRes = await client.query(
          `INSERT INTO assignment_submissions
             (id, assignment_id, course_id, organization_id, learner_id, enrollment_id, attempt_number,
              submission_text, submission_url, status, is_late, submitted_at, result_published, published_at)
           VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8, $9, $10, NOW() - ($11 || ' days')::interval, $12,
                   CASE WHEN $12 THEN NOW() - ($11 || ' days')::interval ELSE NULL END)
           ON CONFLICT (assignment_id, learner_id, attempt_number) DO NOTHING
           RETURNING id`,
          [
            subId,
            asg.id,
            asg.courseId,
            ORG_ID,
            enr.learnerId,
            enr.id,
            `Submitted solution for ${asg.title || 'assignment'} covering edge cases and tests.`,
            'https://github.com/tetravate-demo/submission',
            status,
            isLate,
            String(daysAgo),
            resultPublished,
          ]
        );

        if (subRes.rows[0]) {
          bump('assignment_submissions', 'inserted');
          if (status === 'GRADED' || status === 'RESUBMISSION_REQUESTED') {
            const evId = uuid(8009, evalCounter);
            evalCounter += 1;
            const pct = [0.94, 0.86, 0.78, 0.64, 0.45, 0.91, 0.82][evalCounter % 7];
            const marks = Math.round(asg.maxMarks * pct * 100) / 100;
            const action = status === 'RESUBMISSION_REQUESTED' ? 'RESUBMISSION_REQUESTED' : 'GRADED';
            const evRes = await client.query(
              `INSERT INTO assignment_evaluations
                 (id, submission_id, assignment_id, course_id, organization_id, evaluator_id, marks_awarded, feedback, action, is_latest)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
               ON CONFLICT (id) DO NOTHING`,
              [
                evId,
                subRes.rows[0].id,
                asg.id,
                asg.courseId,
                ORG_ID,
                INSTRUCTOR_ID,
                marks,
                action === 'GRADED'
                  ? 'Clear implementation with well-structured validation.'
                  : 'Please address missing error handling and resubmit.',
                action,
              ]
            );
            bump('assignment_evaluations', evRes.rowCount > 0 ? 'inserted' : 'skipped');
          }
        } else {
          bump('assignment_submissions', 'skipped');
        }
      }
    }

    // 6. Seed 5 Quizzes (+ 1 existing = 6), Questions (20), Attempts (~40), Responses & Evaluations
    const quizSpecs = [
      { id: uuid(8010, 1), courseId: publishedCourseIds[0], title: 'HTTP, Auth & State Quiz', kind: 'OBJECTIVE', status: 'PUBLISHED', passing: 60 },
      { id: uuid(8010, 2), courseId: publishedCourseIds[1], title: 'Node.js Event Loop & Queues', kind: 'MIXED', status: 'PUBLISHED', passing: 50 },
      { id: uuid(8010, 3), courseId: publishedCourseIds[2], title: 'PostgreSQL Indexing & ACID', kind: 'MIXED', status: 'PUBLISHED', passing: 60 },
      { id: uuid(8010, 4), courseId: publishedCourseIds[3], title: 'React Rendering & Hooks Assessment', kind: 'OBJECTIVE', status: 'PUBLISHED', passing: 55 },
      { id: uuid(8010, 5), courseId: publishedCourseIds[4], title: 'CI/CD Architecture Review (Descriptive)', kind: 'DESCRIPTIVE', status: 'DRAFT', passing: 50 },
    ];

    let qCounter = 1;
    let qaCounter = 1;
    let qrCounter = 1;
    let qevCounter = 1;

    for (const qz of quizSpecs) {
      const qzRes = await client.query(
        `INSERT INTO quizzes
           (id, course_id, organization_id, created_by, title, description, duration_minutes, passing_percentage, max_attempts, total_marks, status, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, 30, $7, 2, 20, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          qz.id,
          qz.courseId,
          ORG_ID,
          INSTRUCTOR_ID,
          qz.title,
          `Assessment covering core topics in ${qz.title}.`,
          qz.passing,
          qz.status,
          qz.status === 'PUBLISHED',
        ]
      );
      bump('quizzes', qzRes.rowCount > 0 ? 'inserted' : 'skipped');

      // 4 questions * 5 marks = 20 total marks per quiz
      const qTemplates =
        qz.kind === 'OBJECTIVE'
          ? ['MULTIPLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'MULTIPLE_SELECT']
          : qz.kind === 'DESCRIPTIVE'
          ? ['DESCRIPTIVE', 'DESCRIPTIVE', 'DESCRIPTIVE', 'DESCRIPTIVE']
          : ['MULTIPLE_CHOICE', 'TRUE_FALSE', 'DESCRIPTIVE', 'DESCRIPTIVE'];

      const questionRows = [];
      for (let i = 0; i < qTemplates.length; i += 1) {
        const qId = uuid(8011, qCounter);
        qCounter += 1;
        const qType = qTemplates[i];
        const options =
          qType === 'MULTIPLE_CHOICE' || qType === 'MULTIPLE_SELECT'
            ? JSON.stringify([
                { id: 'a', text: 'Option A' },
                { id: 'b', text: 'Option B' },
                { id: 'c', text: 'Option C' },
              ])
            : JSON.stringify([]);
        const correct =
          qType === 'MULTIPLE_CHOICE'
            ? JSON.stringify(['b'])
            : qType === 'MULTIPLE_SELECT'
            ? JSON.stringify(['a', 'b'])
            : qType === 'TRUE_FALSE'
            ? JSON.stringify(['TRUE'])
            : JSON.stringify([]);

        const qqRes = await client.query(
          `INSERT INTO quiz_questions
             (id, quiz_id, course_id, organization_id, question_type, question_text, options, correct_answers, expected_answer, marks, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, 5, $10)
           ON CONFLICT (id) DO NOTHING`,
          [
            qId,
            qz.id,
            qz.courseId,
            ORG_ID,
            qType,
            `${qz.title} — Question ${i + 1} (${qType})`,
            options,
            correct,
            qType === 'DESCRIPTIVE' ? 'Explain trade-offs and failure handling.' : '',
            i + 1,
          ]
        );
        bump('quiz_questions', qqRes.rowCount > 0 ? 'inserted' : 'skipped');
        questionRows.push({ id: qId, type: qType, marks: 5 });
      }

      if (qz.status !== 'PUBLISHED') continue;

      const enrs = await getCourseEnrollments(qz.courseId);
      const attemptTarget = Math.min(enrs.length, 10);
      for (let i = 0; i < attemptTarget; i += 1) {
        const enr = enrs[i];
        const attId = uuid(8012, qaCounter);
        const daysAgo = 1 + (qaCounter % 18);
        qaCounter += 1;

        let status;
        let autoMarks = 0;
        let manualMarks = 0;
        if (qz.kind === 'OBJECTIVE') {
          status = i === attemptTarget - 1 ? 'IN_PROGRESS' : 'AUTO_GRADED';
          autoMarks = status === 'IN_PROGRESS' ? 0 : [20, 15, 10, 15, 20, 5, 15, 20, 10, 0][i % 10];
        } else {
          // Mixed quiz: 2 objective (10 marks) + 2 descriptive (10 marks)
          if (i % 4 === 0) {
            status = 'PENDING_EVALUATION';
            autoMarks = 10;
            manualMarks = 0;
          } else if (i === attemptTarget - 1) {
            status = 'IN_PROGRESS';
            autoMarks = 0;
            manualMarks = 0;
          } else {
            status = 'GRADED';
            autoMarks = i % 2 === 0 ? 10 : 5;
            manualMarks = [9, 8, 6, 4, 10, 7, 8, 5, 9, 6][i % 10];
          }
        }
        const finalMarks = autoMarks + manualMarks;
        const resultPublished = status === 'AUTO_GRADED' || (status === 'GRADED' && i % 2 === 0);

        const startedAt = new Date(Date.now() - daysAgo * 86400000);
        const submittedAt = status === 'IN_PROGRESS' ? null : new Date(startedAt.getTime() + 20 * 60000);
        const publishedAt = resultPublished ? new Date(startedAt.getTime() + 60 * 60000) : null;

        const qaRes = await client.query(
          `INSERT INTO quiz_attempts
             (id, quiz_id, course_id, organization_id, learner_id, enrollment_id, attempt_number,
              status, started_at, submitted_at, auto_marks, manual_marks, final_marks, result_published, published_at)
           VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8, $9, $10, $11, $12, $13, $14)
           ON CONFLICT (quiz_id, learner_id, attempt_number) DO NOTHING
           RETURNING id`,
          [
            attId,
            qz.id,
            qz.courseId,
            ORG_ID,
            enr.learnerId,
            enr.id,
            status,
            startedAt,
            submittedAt,
            autoMarks,
            manualMarks,
            finalMarks,
            resultPublished,
            publishedAt,
          ]
        );

        if (qaRes.rows[0]) {
          bump('quiz_attempts', 'inserted');
          if (status !== 'IN_PROGRESS') {
            let remAuto = autoMarks;
            let remManual = manualMarks;
            for (const qRow of questionRows) {
              const qrId = uuid(8013, qrCounter);
              qrCounter += 1;
              const isDesc = qRow.type === 'DESCRIPTIVE';
              let awarded = 0;
              if (!isDesc) {
                awarded = Math.min(5, remAuto);
                remAuto -= awarded;
              } else if (status === 'GRADED') {
                awarded = Math.min(5, remManual);
                remManual -= awarded;
              }
              const qrRes = await client.query(
                `INSERT INTO quiz_responses
                   (id, attempt_id, quiz_id, course_id, organization_id, question_id,
                    selected_answers, descriptive_answer, is_correct, marks_awarded, requires_manual_grading)
                 VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11)
                 ON CONFLICT (attempt_id, question_id) DO NOTHING`,
                [
                  qrId,
                  attId,
                  qz.id,
                  qz.courseId,
                  ORG_ID,
                  qRow.id,
                  isDesc ? '[]' : '["b"]',
                  isDesc ? 'Detailed learner explanation of architecture and edge cases.' : '',
                  isDesc ? null : awarded > 0,
                  awarded,
                  isDesc && status === 'PENDING_EVALUATION',
                ]
              );
              bump('quiz_responses', qrRes.rowCount > 0 ? 'inserted' : 'skipped');
            }

            if (status === 'GRADED') {
              const qevId = uuid(8014, qevCounter);
              qevCounter += 1;
              await client.query(
                `INSERT INTO quiz_evaluations
                   (id, attempt_id, quiz_id, course_id, organization_id, evaluator_id,
                    manual_marks, final_marks, feedback, action, is_latest)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Well-reasoned descriptive response.', 'GRADED', TRUE)
                 ON CONFLICT (id) DO NOTHING`,
                [qevId, attId, qz.id, qz.courseId, ORG_ID, INSTRUCTOR_ID, manualMarks, finalMarks]
              );
              bump('quiz_evaluations', 'inserted');
            }
          }
        } else {
          bump('quiz_attempts', 'skipped');
        }
      }
    }

    // 7. Seed 19 Class Sessions (+ 1 existing = 20) & Attendance Records (~320)
    const classSpecs = [];
    let clsSeq = 1;
    // 12 COMPLETED past sessions across published courses
    for (let i = 0; i < 12; i += 1) {
      const cId = publishedCourseIds[i % publishedCourseIds.length];
      classSpecs.push({
        id: uuid(8015, clsSeq++),
        courseId: cId,
        title: `Live Cohort Session ${Math.floor(i / 5) + 1}`,
        type: i % 3 === 0 ? 'OFFLINE' : 'ONLINE',
        dayOffset: -(26 - i * 2),
        status: 'COMPLETED',
      });
    }
    // 5 SCHEDULED upcoming sessions
    for (let i = 0; i < 5; i += 1) {
      const cId = publishedCourseIds[i];
      classSpecs.push({
        id: uuid(8015, clsSeq++),
        courseId: cId,
        title: `Upcoming Workshop & Q&A`,
        type: 'ONLINE',
        dayOffset: 1 + i * 2,
        status: 'SCHEDULED',
      });
    }
    // 2 CANCELLED sessions
    for (let i = 0; i < 2; i += 1) {
      classSpecs.push({
        id: uuid(8015, clsSeq++),
        courseId: publishedCourseIds[i],
        title: `Rescheduled Review Session`,
        type: 'ONLINE',
        dayOffset: -(5 + i * 7),
        status: 'CANCELLED',
      });
    }

    const completedSessionIds = [];
    for (const cs of classSpecs) {
      const csRes = await client.query(
        `INSERT INTO class_sessions
           (id, organization_id, course_id, instructor_id, title, description, class_type, location, meeting_url, start_time, end_time, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9,
                 NOW() + ($10 || ' days')::interval,
                 NOW() + ($10 || ' days')::interval + INTERVAL '90 minutes',
                 $11)
         ON CONFLICT (id) DO NOTHING`,
        [
          cs.id,
          ORG_ID,
          cs.courseId,
          INSTRUCTOR_ID,
          cs.title,
          `Interactive instructor-led session (${cs.status.toLowerCase()}).`,
          cs.type,
          cs.type === 'OFFLINE' ? 'Room 302, Tech Campus' : '',
          cs.type === 'ONLINE' ? 'https://meet.tetravate.local/cohort' : '',
          String(cs.dayOffset),
          cs.status,
        ]
      );
      bump('class_sessions', csRes.rowCount > 0 ? 'inserted' : 'skipped');
      if (cs.status === 'COMPLETED') {
        completedSessionIds.push({ id: cs.id, courseId: cs.courseId });
      }
    }

    let attCounter = 1;
    const attMix = [
      'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT',
      'LATE', 'PRESENT', 'ABSENT', 'PRESENT', 'EXCUSED', 'PRESENT', 'PRESENT', 'ABSENT',
    ];
    for (const sess of completedSessionIds) {
      const enrs = await getCourseEnrollments(sess.courseId);
      for (let i = 0; i < enrs.length; i += 1) {
        const enr = enrs[i];
        const status = attMix[(attCounter + i) % attMix.length];
        const arId = uuid(8016, attCounter);
        attCounter += 1;
        const arRes = await client.query(
          `INSERT INTO attendance_records
             (id, class_session_id, course_id, organization_id, learner_id, enrollment_id, status, remarks, marked_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (class_session_id, learner_id) DO NOTHING`,
          [
            arId,
            sess.id,
            sess.courseId,
            ORG_ID,
            enr.learnerId,
            enr.id,
            status,
            status === 'EXCUSED' ? 'Notified instructor ahead of session' : '',
            INSTRUCTOR_ID,
          ]
        );
        bump('attendance_records', arRes.rowCount > 0 ? 'inserted' : 'skipped');
      }
    }

    // 8. Seed 7 Announcements (+ 1 existing = 8)
    const announcements = [
      { id: uuid(8017, 1), courseId: publishedCourseIds[0], title: 'Project Milestone 1 Rubric Published', priority: 'IMPORTANT', status: 'PUBLISHED', daysAgo: 10 },
      { id: uuid(8017, 2), courseId: publishedCourseIds[1], title: 'Scheduled Maintenance Window Reminder', priority: 'URGENT', status: 'PUBLISHED', daysAgo: 6 },
      { id: uuid(8017, 3), courseId: publishedCourseIds[2], title: 'PostgreSQL Query Lab Office Hours', priority: 'NORMAL', status: 'PUBLISHED', daysAgo: 4 },
      { id: uuid(8017, 4), courseId: publishedCourseIds[3], title: 'Design System Peer Review Guidelines', priority: 'IMPORTANT', status: 'PUBLISHED', daysAgo: 2 },
      { id: uuid(8017, 5), courseId: publishedCourseIds[4], title: 'Docker Lab Environment Setup Notes', priority: 'NORMAL', status: 'PUBLISHED', daysAgo: 1 },
      { id: uuid(8017, 6), courseId: publishedCourseIds[0], title: 'Final Capstone Demo Schedule (Draft)', priority: 'IMPORTANT', status: 'DRAFT', daysAgo: 0 },
      { id: uuid(8017, 7), courseId: publishedCourseIds[2], title: 'Mid-Course Feedback Survey (Draft)', priority: 'NORMAL', status: 'DRAFT', daysAgo: 0 },
    ];
    for (const ann of announcements) {
      const publishedAt =
        ann.status === 'PUBLISHED' ? new Date(Date.now() - ann.daysAgo * 86400000) : null;
      const res = await client.query(
        `INSERT INTO announcements
           (id, organization_id, course_id, instructor_id, title, content, priority, status, published_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          ann.id,
          ORG_ID,
          ann.courseId,
          INSTRUCTOR_ID,
          ann.title,
          `${ann.title}: Please review the updated course schedule and assignment deadlines in your dashboard.`,
          ann.priority,
          ann.status,
          publishedAt,
        ]
      );
      bump('announcements', res.rowCount > 0 ? 'inserted' : 'skipped');
    }

    // 9. Seed 10 Conversations & ~45 Messages (read & unread states)
    let msgCounter = 1;
    for (let i = 0; i < 10; i += 1) {
      const cId = publishedCourseIds[i % publishedCourseIds.length];
      const enrs = await getCourseEnrollments(cId);
      const learnerId = enrs[i % enrs.length].learnerId;
      const convId = uuid(8018, i + 1);
      const isArchived = i >= 8;
      const isUnreadForInstructor = i < 4; // 4 unread conversations for instructor1a

      const cRes = await client.query(
        `INSERT INTO conversations (id, organization_id, course_id, subject, status, created_by, last_message_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW() - ($7 || ' hours')::interval)
         ON CONFLICT (id) DO NOTHING`,
        [
          convId,
          ORG_ID,
          cId,
          `Course Guidance & Feedback #${i + 1}`,
          isArchived ? 'ARCHIVED' : 'ACTIVE',
          INSTRUCTOR_ID,
          String(i + 1),
        ]
      );
      bump('conversations', cRes.rowCount > 0 ? 'inserted' : 'skipped');

      if (cRes.rowCount > 0) {
        // Insert participants: if unread for instructor, set instructor last_read_at before last learner message
        await client.query(
          `INSERT INTO conversation_participants (id, conversation_id, organization_id, user_id, participant_role, last_read_at)
           VALUES
             ($1, $2, $3, $4, 'INSTRUCTOR', CASE WHEN $6 THEN NOW() - INTERVAL '3 hours' ELSE NOW() END),
             ($5, $2, $3, $7, 'LEARNER', NOW() - INTERVAL '2 hours')
           ON CONFLICT (conversation_id, user_id) DO NOTHING`,
          [uuid(8019, i * 2 + 1), convId, ORG_ID, INSTRUCTOR_ID, uuid(8019, i * 2 + 2), isUnreadForInstructor, learnerId]
        );
        bump('conversation_participants', 'inserted');
        bump('conversation_participants', 'inserted');

        const exchanges = [
          { sender: INSTRUCTOR_ID, hoursAgo: 10, text: 'Hi! Checking in on your progress with this week’s module.' },
          { sender: learnerId, hoursAgo: 8, text: 'Thanks! I finished the first lab and had a quick question on error handling.' },
          { sender: INSTRUCTOR_ID, hoursAgo: 6, text: 'Great progress—focus on separating validation errors (400) from auth checks (401/403).' },
          { sender: learnerId, hoursAgo: 1, text: 'Got it, I updated the implementation and pushed the latest revision!' },
        ];
        if (i % 2 === 0) {
          exchanges.push({
            sender: isUnreadForInstructor ? learnerId : INSTRUCTOR_ID,
            hoursAgo: 0.5,
            text: isUnreadForInstructor
              ? 'Could you review my updated pull request before tomorrow’s session?'
              : 'Looks clean now—great job wrapping that up!',
          });
        }

        for (const ex of exchanges) {
          const mId = uuid(8020, msgCounter++);
          const mRes = await client.query(
            `INSERT INTO messages (id, conversation_id, organization_id, sender_id, content, created_at)
             VALUES ($1, $2, $3, $4, $5, NOW() - ($6 || ' hours')::interval)
             ON CONFLICT (id) DO NOTHING`,
            [mId, convId, ORG_ID, ex.sender, ex.text, String(ex.hoursAgo)]
          );
          bump('messages', mRes.rowCount > 0 ? 'inserted' : 'skipped');
        }
      }
    }

    await client.query('COMMIT');
    console.log(JSON.stringify({ status: 'COMMITTED', stats }, null, 2));
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('SEED_FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
