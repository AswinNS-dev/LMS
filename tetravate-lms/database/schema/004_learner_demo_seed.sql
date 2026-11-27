-- TETRAVATE LMS V1.0 - OPTIONAL Learner Demo Seed (DEVELOPMENT ONLY)
-- Creates a demo instructor + learner, two published courses with curriculum,
-- two assessments and two enrollments so the learner portal can be explored.
-- DO NOT run this against production data.
-- Apply after 003_learner_module.sql:
--   psql -U postgres -d tetravate_lms -f database/schema/004_learner_demo_seed.sql
-- Demo credentials: learner@tetravate.local / Learner@12345
--                   instructor@tetravate.local / Learner@12345

BEGIN;

-- Demo users in the seeded organization (11111111-1111-1111-1111-111111111111)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id)
VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'instructor@tetravate.local',
  'bb2a869b7ce41091290f997206dffdc9:8d62ce409c18de90695a66b109584b57af3ce5716758202eba3d05967b5255592bb906d0074afd3815e55486e62eae4bd5ca71b9d0766a2b71419ac5c58b5769',
  'Irene',
  'Thornton',
  'INSTRUCTOR',
  '11111111-1111-1111-1111-111111111111'
) ON CONFLICT (email) DO NOTHING;

INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id)
VALUES (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'learner@tetravate.local',
  'bb2a869b7ce41091290f997206dffdc9:8d62ce409c18de90695a66b109584b57af3ce5716758202eba3d05967b5255592bb906d0074afd3815e55486e62eae4bd5ca71b9d0766a2b71419ac5c58b5769',
  'Alex',
  'Morgan',
  'LEARNER',
  '11111111-1111-1111-1111-111111111111'
) ON CONFLICT (email) DO NOTHING;

-- Published demo courses
INSERT INTO courses (id, title, description, category, duration, level, status, organization_id, instructor_id)
VALUES
  (
    'c0000000-0000-4000-8000-000000000001',
    'Introduction to Full Stack Architecture',
    'Build a clear mental model of how React, Express and PostgreSQL work together. Follow the request lifecycle from the browser to the database and back.',
    'Software Engineering',
    '4 Weeks',
    'Beginner',
    'PUBLISHED',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    'c0000000-0000-4000-8000-000000000002',
    'Multi-Tenant Systems & Data Isolation',
    'Design SaaS platforms where every organization sees only its own data. Covers tenant-aware queries, authorization and security review checklists.',
    'Cloud & Systems',
    '6 Weeks',
    'Intermediate',
    'PUBLISHED',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  )
ON CONFLICT (id) DO NOTHING;

-- Course 1 curriculum
INSERT INTO course_modules (id, course_id, organization_id, title, description, position)
VALUES
  (
    'd0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Foundations',
    'The building blocks of a full stack application.',
    1
  ),
  (
    'd0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Building the API Layer',
    'Express routes, PostgreSQL queries and the React client.',
    2
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO course_modules (id, course_id, organization_id, title, description, position)
VALUES (
  'd0000000-0000-4000-8000-000000000003',
  'c0000000-0000-4000-8000-000000000002',
  '11111111-1111-1111-1111-111111111111',
  'Tenant Foundations',
  'Why isolation is a data problem before it is a UI problem.',
  1
) ON CONFLICT (id) DO NOTHING;

INSERT INTO lessons (id, module_id, course_id, organization_id, title, description, content_type, content_url, content_text, estimated_minutes, position)
VALUES
  (
    'e0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'How the Web Works',
    'A short tour of the browser, HTTP and the server before we write any code.',
    'TEXT',
    NULL,
    'A full stack application is a conversation between three parties: the browser, the server, and the database.' || chr(10) || chr(10) || 'The browser sends an HTTP request. The Express server receives it, validates input and decides what data is required. It asks PostgreSQL for that data using a parameterized query, then returns JSON to the browser. React renders that JSON as an interface.' || chr(10) || chr(10) || 'Three ideas matter for the rest of this course:' || chr(10) || '- Every request has a method and a path.' || chr(10) || '- The server is the only place that talks to the database.' || chr(10) || '- The client must never be trusted to enforce authorization.' || chr(10) || chr(10) || 'Keep this loop in mind. Every feature in the course is a variation of it.',
    12,
    1
  ),
  (
    'e0000000-0000-4000-8000-000000000002',
    'd0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'The Request Lifecycle in Express',
    'Watch how middleware, controllers and services hand a request to one another.',
    'VIDEO',
    'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    NULL,
    18,
    2
  ),
  (
    'e0000000-0000-4000-8000-000000000003',
    'd0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Architecture Reference Notes',
    'A one-page reference you can keep beside you while building.',
    'DOCUMENT',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    NULL,
    10,
    3
  ),
  (
    'e0000000-0000-4000-8000-000000000004',
    'd0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Designing REST Endpoints',
    'Naming, validation and response envelopes.',
    'TEXT',
    NULL,
    'A good endpoint is predictable. It has a noun in the path, a method that describes the action, and a response that always uses the same envelope.' || chr(10) || chr(10) || 'Use GET for reads, POST for creates, PATCH for partial updates and DELETE for removals. Validate every input on the server, even when the client already validates it. Return a consistent shape so the frontend can handle success and failure in one place.' || chr(10) || chr(10) || 'Never put raw SQL in a React component. The browser should only know about the API contract, not the database.',
    14,
    1
  ),
  (
    'e0000000-0000-4000-8000-000000000005',
    'd0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Connecting React to Express',
    'The fetch service layer, loading states and error handling in practice.',
    'VIDEO',
    'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    NULL,
    21,
    2
  ),
  (
    'e0000000-0000-4000-8000-000000000006',
    'd0000000-0000-4000-8000-000000000003',
    'c0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Why Tenant Isolation Matters',
    'Isolation failures are data breaches, not interface bugs.',
    'TEXT',
    NULL,
    'A multi-tenant system shares infrastructure between organizations. That sharing is safe only when every read and write is scoped to the authenticated tenant.' || chr(10) || chr(10) || 'Hiding a course in the UI does not protect it. If the API accepts a course id from the client, the API must verify that the course belongs to the caller organization before returning it.' || chr(10) || chr(10) || 'The rule is simple: the organization id always comes from the verified token, never from the request body.',
    11,
    1
  ),
  (
    'e0000000-0000-4000-8000-000000000007',
    'd0000000-0000-4000-8000-000000000003',
    'c0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Partitioning Queries by Organization',
    'A walkthrough of parameterized, tenant-aware SQL.',
    'VIDEO',
    'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    NULL,
    16,
    2
  ),
  (
    'e0000000-0000-4000-8000-000000000008',
    'd0000000-0000-4000-8000-000000000003',
    'c0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Tenant Security Checklist',
    'A practical checklist for reviewing a learner-facing endpoint.',
    'DOCUMENT',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    NULL,
    9,
    3
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO lesson_resources (id, lesson_id, organization_id, title, resource_type, url, is_downloadable)
VALUES
  (
    'a3000000-0000-4000-8000-000000000001',
    'e0000000-0000-4000-8000-000000000003',
    '11111111-1111-1111-1111-111111111111',
    'Architecture reference (PDF)',
    'DOCUMENT',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    TRUE
  ),
  (
    'a3000000-0000-4000-8000-000000000002',
    'e0000000-0000-4000-8000-000000000008',
    '11111111-1111-1111-1111-111111111111',
    'Tenant security checklist (PDF)',
    'DOCUMENT',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- Assessments
INSERT INTO assessments (id, course_id, organization_id, title, instructions, duration_minutes, passing_score, max_attempts, available_from, due_at, status, created_by)
VALUES
  (
    'f0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Full Stack Foundations Check',
    'Answer all questions. You may attempt this assessment up to three times. Read each question carefully before selecting an answer.',
    15,
    60.00,
    3,
    NOW(),
    NOW() + INTERVAL '7 days',
    'PUBLISHED',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    'f0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Tenant Isolation Knowledge Check',
    'This short quiz checks the isolation rules covered in the course. Complete the lessons first for the best result.',
    10,
    70.00,
    2,
    NOW(),
    NOW() + INTERVAL '14 days',
    'PUBLISHED',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO assessment_questions (id, assessment_id, organization_id, question_text, question_type, options, correct_option_index, explanation, points, position)
VALUES
  (
    'a1000000-0000-4000-8000-000000000001',
    'f0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Which part of the stack is responsible for talking to PostgreSQL?',
    'MCQ',
    '["The React browser client", "The Express server", "The CSS stylesheet", "The browser localStorage"]'::jsonb,
    1,
    'Only the server holds database credentials and executes SQL. The browser communicates with the API.',
    1.00,
    1
  ),
  (
    'a1000000-0000-4000-8000-000000000002',
    'f0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Where should authorization be enforced?',
    'MCQ',
    '["In the React component", "In the CSS", "On the backend API", "In the browser URL"]'::jsonb,
    2,
    'Hiding an interface element is not security. The API must verify every request.',
    1.00,
    2
  ),
  (
    'a1000000-0000-4000-8000-000000000003',
    'f0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'A parameterized query helps protect against SQL injection.',
    'TRUE_FALSE',
    '["True", "False"]'::jsonb,
    0,
    'Parameterized queries keep values separate from SQL text.',
    1.00,
    3
  ),
  (
    'a1000000-0000-4000-8000-000000000004',
    'f0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Which identifier should the backend trust when scoping a tenant query?',
    'MCQ',
    '["organizationId sent in the request body", "The organization id in the verified JWT token", "A query string parameter", "The browser language header"]'::jsonb,
    1,
    'Tenant context comes from the verified token, never from client-supplied values.',
    1.00,
    1
  ),
  (
    'a1000000-0000-4000-8000-000000000005',
    'f0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'A learner can access another learner''s progress if they know the user id.',
    'TRUE_FALSE',
    '["True", "False"]'::jsonb,
    1,
    'Progress endpoints must filter by the authenticated user id as well as the tenant.',
    1.00,
    2
  )
ON CONFLICT (id) DO NOTHING;

-- Enrollments (the trigger creates enrollment notifications)
INSERT INTO enrollments (id, user_id, course_id, organization_id, progress)
VALUES
  (
    'a2000000-0000-4000-8000-000000000001',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'c0000000-0000-4000-8000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    0.00
  ),
  (
    'a2000000-0000-4000-8000-000000000002',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'c0000000-0000-4000-8000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    0.00
  )
ON CONFLICT (user_id, course_id) DO NOTHING;

COMMIT;
