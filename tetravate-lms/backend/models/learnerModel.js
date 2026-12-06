import { randomUUID } from 'crypto';
import { query, withTransaction } from '../config/db.js';

// All queries in this model are tenant-scoped by organization_id and, where
// relevant, by the authenticated learner's user_id. Never accept either value
// from client input - the controller always passes req.user values.

export const learnerModel = {
  async findEnrollment(userId, courseId, organizationId) {
    const result = await query(
      `SELECT
         e.id,
         e.user_id AS "userId",
         e.course_id AS "courseId",
         e.organization_id AS "organizationId",
         e.progress,
         e.enrolled_at AS "enrolledAt",
         c.title AS "courseTitle",
         c.description,
         c.category,
         c.duration,
         c.level,
         c.status AS "courseStatus",
         c.instructor_id AS "instructorId",
         CONCAT(i.first_name, ' ', i.last_name) AS instructor
       FROM enrollments e
       INNER JOIN courses c ON c.id = e.course_id AND c.organization_id = e.organization_id
       LEFT JOIN users i ON i.id = c.instructor_id
       WHERE e.user_id = $1 AND e.course_id = $2 AND e.organization_id = $3`,
      [userId, courseId, organizationId]
    );
    return result.rows[0] || null;
  },

  // Instructor-authored curriculum lives in course_lessons, while the learner
  // pages read lessons. Mirror only instructor lessons for courses the learner
  // is enrolled in, using the learner-owned row so progress keeps its existing
  // foreign keys. The marker lets us remove the mirror if the source is deleted.
  async syncInstructorLessons(userId, organizationId) {
    const marker = 'tetravate://instructor/course-lesson';
    await query(
      `INSERT INTO lessons
         (id, module_id, course_id, organization_id, title, description,
          content_type, content_url, content_text, estimated_minutes, position,
          is_published, created_at, updated_at)
       SELECT cl.id, cl.module_id, cl.course_id, cl.organization_id, cl.title, cl.description,
              'TEXT', $3, cl.description, NULL, cl.sort_order + 1,
              cl.is_published, cl.created_at, cl.updated_at
       FROM course_lessons cl
       INNER JOIN enrollments e
         ON e.course_id = cl.course_id AND e.user_id = $1 AND e.organization_id = $2
       WHERE cl.organization_id = $2
       ON CONFLICT (id) DO UPDATE SET
         module_id = EXCLUDED.module_id,
         course_id = EXCLUDED.course_id,
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         position = EXCLUDED.position,
         is_published = EXCLUDED.is_published,
         updated_at = EXCLUDED.updated_at
       WHERE lessons.content_url = $3`,
      [userId, organizationId, marker]
    );

    await query(
      `DELETE FROM lessons l
       WHERE l.content_url = $2
         AND l.organization_id = $1
         AND NOT EXISTS (SELECT 1 FROM course_lessons cl WHERE cl.id = l.id)`,
      [organizationId, marker]
    );
  },

  async listAvailableCourses(userId, organizationId) {
    const result = await query(
      `SELECT
         c.id,
         c.title,
         c.description,
         c.category,
         c.duration,
         c.level,
         c.status,
         CONCAT(i.first_name, ' ', i.last_name) AS instructor,
         (SELECT COUNT(*)::int FROM (
            SELECT l.id FROM lessons l
              WHERE l.course_id = c.id AND l.organization_id = c.organization_id
                AND l.is_published = TRUE
            UNION
            SELECT cl.id FROM course_lessons cl
              WHERE cl.course_id = c.id AND cl.organization_id = c.organization_id
                AND cl.is_published = TRUE
          ) course_lessons) AS "lessonCount",
         ((SELECT COUNT(*) FROM assessments a
             WHERE a.course_id = c.id AND a.organization_id = c.organization_id
               AND a.status = 'PUBLISHED')
          +
          (SELECT COUNT(*) FROM quizzes q
             WHERE q.course_id = c.id AND q.organization_id = c.organization_id
               AND q.status = 'PUBLISHED'))::int AS "assessmentCount"
       FROM courses c
       LEFT JOIN users i ON i.id = c.instructor_id
       WHERE c.organization_id = $2
         AND c.status = 'PUBLISHED'
         AND NOT EXISTS (
           SELECT 1 FROM enrollments e
           WHERE e.user_id = $1 AND e.course_id = c.id AND e.organization_id = $2
         )
       ORDER BY c.created_at DESC, c.title`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async listEnrolledCourses(userId, organizationId) {
    const result = await query(
      `SELECT
         c.id,
         c.title,
         c.description,
         c.category,
         c.duration,
         c.level,
         c.status,
         e.progress,
         e.enrolled_at AS "enrolledAt",
         CONCAT(i.first_name, ' ', i.last_name) AS instructor,
         (COUNT(CASE WHEN l.is_published THEN 1 END))::int AS "lessonCount",
         (COUNT(CASE WHEN lp.status = 'COMPLETED' AND l.is_published THEN 1 END))::int AS "completedLessons",
         MAX(lp.last_accessed_at) AS "lastAccessedAt",
         MAX(lp.completed_at) AS "lastCompletedAt"
       FROM enrollments e
       INNER JOIN courses c ON c.id = e.course_id AND c.organization_id = e.organization_id
       LEFT JOIN users i ON i.id = c.instructor_id
       LEFT JOIN lessons l ON l.course_id = c.id AND l.organization_id = c.organization_id
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id AND lp.user_id = e.user_id AND lp.organization_id = e.organization_id
       WHERE e.user_id = $1 AND e.organization_id = $2
       GROUP BY c.id, e.progress, e.enrolled_at, i.first_name, i.last_name
       ORDER BY COALESCE(MAX(lp.last_accessed_at), e.enrolled_at) DESC`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async listLastLessons(userId, organizationId) {
    const result = await query(
      `SELECT "courseId", "lessonId", "lessonTitle", "lastAccessedAt"
FROM (
 SELECT
 lp.course_id AS "courseId",
 l.id AS "lessonId",
 l.title AS "lessonTitle",
 lp.last_accessed_at AS "lastAccessedAt",
 ROW_NUMBER() OVER (PARTITION BY lp.course_id ORDER BY lp.last_accessed_at DESC) AS rn
 FROM lesson_progress lp
 INNER JOIN lessons l ON l.id = lp.lesson_id AND l.organization_id = lp.organization_id
 WHERE lp.user_id = $1 AND lp.organization_id = $2 AND l.is_published = TRUE
) ranked
WHERE rn = 1
ORDER BY "lastAccessedAt" DESC`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async listContinueLessons(userId, organizationId) {
    const result = await query(
      `SELECT "courseId", "lessonId", "lessonTitle"
FROM (
 SELECT
 l.course_id AS "courseId",
 l.id AS "lessonId",
 l.title AS "lessonTitle",
 ROW_NUMBER() OVER (PARTITION BY l.course_id
 ORDER BY CASE WHEN EXISTS (
 SELECT 1 FROM course_lessons cl
 WHERE cl.course_id = l.course_id AND cl.organization_id = l.organization_id
 ) THEN m.sort_order ELSE m.position END, l.position) AS rn
 FROM lessons l
 INNER JOIN course_modules m ON m.id = l.module_id AND m.organization_id = l.organization_id
 INNER JOIN enrollments e
 ON e.course_id = l.course_id AND e.user_id = $1 AND e.organization_id = $2
 LEFT JOIN lesson_progress lp
 ON lp.lesson_id = l.id AND lp.user_id = $1 AND lp.organization_id = $2 AND lp.status = 'COMPLETED'
 WHERE l.organization_id = $2 AND l.is_published = TRUE AND lp.id IS NULL
) ranked
WHERE rn = 1
ORDER BY "courseId"`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async findNextIncompleteLesson(courseId, userId, organizationId) {
    const result = await query(
      `SELECT l.id, l.title
       FROM lessons l
       INNER JOIN course_modules m ON m.id = l.module_id AND m.organization_id = l.organization_id
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id AND lp.user_id = $2 AND lp.organization_id = $3 AND lp.status = 'COMPLETED'
       WHERE l.course_id = $1 AND l.organization_id = $3 AND l.is_published = TRUE AND lp.id IS NULL
       ORDER BY CASE WHEN EXISTS (
         SELECT 1 FROM course_lessons cl
         WHERE cl.course_id = $1 AND cl.organization_id = $3
       ) THEN m.sort_order ELSE m.position END,
       l.position
       LIMIT 1`,
      [courseId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async getCourseModules(courseId, organizationId) {
    const result = await query(
      `SELECT id, title, description,
              CASE WHEN EXISTS (
                SELECT 1 FROM course_lessons cl
                WHERE cl.course_id = $1 AND cl.organization_id = $2
              ) THEN sort_order + 1 ELSE position END AS position
       FROM course_modules
       WHERE course_id = $1 AND organization_id = $2
       ORDER BY CASE WHEN EXISTS (
         SELECT 1 FROM course_lessons cl
         WHERE cl.course_id = $1 AND cl.organization_id = $2
       ) THEN sort_order ELSE position END, title`,
      [courseId, organizationId]
    );
    return result.rows;
  },

  async getCourseLessons(courseId, userId, organizationId) {
    const result = await query(
      `SELECT
         l.id,
         l.module_id AS "moduleId",
         l.title,
         l.content_type AS "contentType",
         l.estimated_minutes AS "estimatedMinutes",
         l.position,
         (lp.status = 'COMPLETED') AS "isCompleted"
       FROM lessons l
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id AND lp.user_id = $2 AND lp.organization_id = $3
       WHERE l.course_id = $1 AND l.organization_id = $3 AND l.is_published = TRUE
       ORDER BY l.position`,
      [courseId, userId, organizationId]
    );
    return result.rows;
  },

  async findLessonForLearner(lessonId, userId, organizationId) {
    const result = await query(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.content_type AS "contentType",
         l.content_url AS "contentUrl",
         l.content_text AS "contentText",
         l.estimated_minutes AS "estimatedMinutes",
         l.position,
         m.id AS "moduleId",
         m.title AS "moduleTitle",
         m.position AS "modulePosition",
         c.id AS "courseId",
         c.title AS "courseTitle",
         e.id AS "enrollmentId",
         l.transcript_text AS "transcript",
 lp.status AS "progressStatus",
         COALESCE(lp.last_position_seconds, 0) AS "lastPositionSeconds",
         lp.last_accessed_at AS "lastAccessedAt",
         lp.completed_at AS "completedAt"
       FROM lessons l
       INNER JOIN course_modules m ON m.id = l.module_id AND m.organization_id = l.organization_id
       INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
       INNER JOIN enrollments e
         ON e.course_id = c.id AND e.user_id = $2 AND e.organization_id = $3
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id AND lp.user_id = $2 AND lp.organization_id = $3
       WHERE l.id = $1 AND l.organization_id = $3 AND l.is_published = TRUE`,
      [lessonId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listLessonResources(lessonId, organizationId) {
    const result = await query(
      `SELECT id, title, resource_type AS "resourceType", url, is_downloadable AS "isDownloadable"
       FROM lesson_resources
       WHERE lesson_id = $1 AND organization_id = $2
       ORDER BY created_at`,
      [lessonId, organizationId]
    );
    return result.rows;
  },

  // Instructor resources remain in their own table. Read them only for a
  // lesson the learner has already been authorized to open, so the learner UI
  // can show published handouts and links without duplicating or modifying them.
  async listInstructorLessonResources(lessonId, courseId, organizationId) {
    const result = await query(
      `SELECT
         id,
         title,
         CASE
           WHEN resource_type = 'VIDEO' THEN 'VIDEO'
           WHEN resource_type = 'EXTERNAL_URL' THEN 'LINK'
           ELSE 'DOCUMENT'
         END AS "resourceType",
         resource_url AS url,
         FALSE AS "isDownloadable"
       FROM learning_resources
       WHERE lesson_id = $1
         AND course_id = $2
         AND organization_id = $3
         AND is_published = TRUE
         AND resource_url IS NOT NULL
         AND resource_url <> ''
       ORDER BY sort_order, created_at`,
      [lessonId, courseId, organizationId]
    );
    return result.rows;
  },

  async listLessonSequence(courseId, userId, organizationId) {
    const result = await query(
      `SELECT
         l.id,
         l.title,
         m.position AS "modulePosition",
         l.position,
         (lp.status = 'COMPLETED') AS "isCompleted"
       FROM lessons l
       INNER JOIN course_modules m ON m.id = l.module_id AND m.organization_id = l.organization_id
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id AND lp.user_id = $2 AND lp.organization_id = $3
       WHERE l.course_id = $1 AND l.organization_id = $3 AND l.is_published = TRUE
       ORDER BY CASE WHEN EXISTS (
         SELECT 1 FROM course_lessons cl
         WHERE cl.course_id = $1 AND cl.organization_id = $3
       ) THEN m.sort_order ELSE m.position END,
       l.position`,
      [courseId, userId, organizationId]
    );
    return result.rows;
  },

  async touchLessonProgress({ userId, lessonId, courseId, organizationId, positionSeconds = 0 }) {
    const result = await query(
      `INSERT INTO lesson_progress
         (user_id, lesson_id, course_id, organization_id, status, last_position_seconds, last_accessed_at)
       VALUES ($1, $2, $3, $4, 'IN_PROGRESS', $5, NOW())
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         last_position_seconds = CASE
           WHEN $5 > 0 THEN $5
           ELSE lesson_progress.last_position_seconds
         END,
         last_accessed_at = NOW()
       RETURNING status, last_position_seconds AS "lastPositionSeconds"`,
      [userId, lessonId, courseId, organizationId, Math.max(0, Math.floor(positionSeconds || 0))]
    );
    return result.rows[0];
  },

  async saveLessonPosition({ userId, lessonId, courseId, organizationId, positionSeconds }) {
    const result = await query(
      `INSERT INTO lesson_progress
         (user_id, lesson_id, course_id, organization_id, status, last_position_seconds, last_accessed_at)
       VALUES ($1, $2, $3, $4, 'IN_PROGRESS', $5, NOW())
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         last_position_seconds = $5,
         last_accessed_at = NOW()
       RETURNING last_position_seconds AS "lastPositionSeconds"`,
      [userId, lessonId, courseId, organizationId, Math.max(0, Math.floor(positionSeconds || 0))]
    );
    return result.rows[0];
  },

  async completeLesson({ userId, lessonId, courseId, organizationId }) {
    const result = await query(
      `INSERT INTO lesson_progress
         (user_id, lesson_id, course_id, organization_id, status, completed_at, last_accessed_at)
       VALUES ($1, $2, $3, $4, 'COMPLETED', NOW(), NOW())
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         status = 'COMPLETED',
         completed_at = COALESCE(lesson_progress.completed_at, NOW()),
         last_accessed_at = NOW()
       RETURNING id, status, completed_at AS "completedAt"`,
      [userId, lessonId, courseId, organizationId]
    );
    return result.rows[0];
  },

  async recalculateCourseProgress(userId, courseId, organizationId) {
    const result = await query(
      `WITH totals AS (
         SELECT
           COUNT(l.id)::int AS total,
           COUNT(CASE WHEN lp.status = 'COMPLETED' THEN 1 END)::int AS completed
         FROM lessons l
         LEFT JOIN lesson_progress lp
           ON lp.lesson_id = l.id AND lp.user_id = $1 AND lp.organization_id = $3
         WHERE l.course_id = $2 AND l.organization_id = $3 AND l.is_published = TRUE
       )
       UPDATE enrollments e
       SET progress = CASE
         WHEN totals.total = 0 THEN 0
         ELSE ROUND((totals.completed::numeric / totals.total::numeric) * 100, 2)
       END
       FROM totals
       WHERE e.user_id = $1 AND e.course_id = $2 AND e.organization_id = $3
       RETURNING e.progress, totals.total AS "lessonCount", totals.completed AS "completedLessons"`,
      [userId, courseId, organizationId]
    );
    return result.rows[0] || null;
  },

  async issueCertificate({ userId, courseId, organizationId }) {
    const certificateNumber = `TV-${new Date().getFullYear()}-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    const result = await query(
      `INSERT INTO certificates (user_id, course_id, organization_id, certificate_number, status)
       VALUES ($1, $2, $3, $4, 'ISSUED')
       ON CONFLICT (user_id, course_id) DO NOTHING
       RETURNING id, certificate_number AS "certificateNumber", issued_at AS "issuedAt", status`,
      [userId, courseId, organizationId, certificateNumber]
    );
    return result.rows[0] || null;
  },

  async findCertificateForCourse(userId, courseId, organizationId) {
    const result = await query(
      `SELECT id, certificate_number AS "certificateNumber", issued_at AS "issuedAt", status
       FROM certificates
       WHERE user_id = $1 AND course_id = $2 AND organization_id = $3`,
      [userId, courseId, organizationId]
    );
    return result.rows[0] || null;
  },

  async countCourseAssessments(courseId, organizationId) {
    const result = await query(
      `SELECT (
         (SELECT COUNT(*) FROM assessments
            WHERE course_id = $1 AND organization_id = $2 AND status = 'PUBLISHED')
         +
         (SELECT COUNT(*) FROM quizzes
            WHERE course_id = $1 AND organization_id = $2 AND status = 'PUBLISHED')
       )::int AS total`,
      [courseId, organizationId]
    );
    return result.rows[0]?.total || 0;
  },

  async listAssessments(userId, organizationId) {
    const result = await query(
      `SELECT
         a.id,
         a.title,
         a.instructions,
         a.duration_minutes AS "durationMinutes",
         a.passing_score AS "passingScore",
         a.max_attempts AS "maxAttempts",
         a.available_from AS "availableFrom",
         a.due_at AS "dueAt",
         a.status,
         c.id AS "courseId",
         c.title AS "courseTitle",
         (SELECT COUNT(*)::int FROM assessment_questions q WHERE q.assessment_id = a.id AND q.organization_id = a.organization_id) AS "questionCount",
         (SELECT COUNT(*)::int FROM assessment_attempts at
            WHERE at.assessment_id = a.id AND at.user_id = $1 AND at.status = 'SUBMITTED') AS "attemptsUsed",
         (SELECT MAX(at.score) FROM assessment_attempts at
            WHERE at.assessment_id = a.id AND at.user_id = $1 AND at.status = 'SUBMITTED') AS "bestScore",
         (SELECT bool_or(at.passed) FROM assessment_attempts at
            WHERE at.assessment_id = a.id AND at.user_id = $1 AND at.status = 'SUBMITTED') AS "passed",
         (SELECT at.id FROM assessment_attempts at
            WHERE at.assessment_id = a.id AND at.user_id = $1 AND at.status = 'IN_PROGRESS'
              AND (at.expires_at IS NULL OR at.expires_at > NOW())
            ORDER BY at.started_at DESC LIMIT 1) AS "activeAttemptId"
       FROM assessments a
       INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
       INNER JOIN enrollments e
         ON e.course_id = a.course_id AND e.user_id = $1 AND e.organization_id = $2
       WHERE a.organization_id = $2 AND a.status = 'PUBLISHED'
       ORDER BY a.due_at NULLS LAST, a.title`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async findAssessmentForLearner(assessmentId, userId, organizationId) {
    const result = await query(
      `SELECT
         a.id,
         a.title,
         a.instructions,
         a.duration_minutes AS "durationMinutes",
         a.passing_score AS "passingScore",
         a.max_attempts AS "maxAttempts",
         a.available_from AS "availableFrom",
         a.due_at AS "dueAt",
         a.status,
         c.id AS "courseId",
         c.title AS "courseTitle",
         (SELECT COUNT(*)::int FROM assessment_questions q WHERE q.assessment_id = a.id AND q.organization_id = a.organization_id) AS "questionCount"
       FROM assessments a
       INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
       INNER JOIN enrollments e
         ON e.course_id = a.course_id AND e.user_id = $2 AND e.organization_id = $3
       WHERE a.id = $1 AND a.organization_id = $3 AND a.status = 'PUBLISHED'`,
      [assessmentId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listQuestions(assessmentId, organizationId) {
    const result = await query(
      `SELECT
         id,
         question_text AS "questionText",
         question_type AS "questionType",
         options,
         correct_option_index AS "correctOptionIndex",
         explanation,
         points,
         position
       FROM assessment_questions
       WHERE assessment_id = $1 AND organization_id = $2
       ORDER BY position`,
      [assessmentId, organizationId]
    );
    return result.rows;
  },

  async listAttempts(assessmentId, userId, organizationId) {
    const result = await query(
      `SELECT
         id,
         status,
         started_at AS "startedAt",
         submitted_at AS "submittedAt",
         expires_at AS "expiresAt",
         score,
         passed
       FROM assessment_attempts
       WHERE assessment_id = $1 AND user_id = $2 AND organization_id = $3
       ORDER BY started_at DESC`,
      [assessmentId, userId, organizationId]
    );
    return result.rows;
  },

  async findActiveAttempt(assessmentId, userId, organizationId) {
    const result = await query(
      `SELECT
         id,
         status,
         started_at AS "startedAt",
         expires_at AS "expiresAt"
       FROM assessment_attempts
       WHERE assessment_id = $1 AND user_id = $2 AND organization_id = $3
         AND status = 'IN_PROGRESS'
         AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY started_at DESC
       LIMIT 1`,
      [assessmentId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  // Timed attempts whose server-side deadline has passed but which were never
  // submitted (browser closed, network lost, tab suspended). The service
  // finalizes these with the answers it actually received before expiry.
  async listExpiredAttempts(userId, organizationId, limit = 10) {
    const result = await query(
      `SELECT
         at.id,
         at.assessment_id AS "assessmentId",
         at.expires_at AS "expiresAt"
       FROM assessment_attempts at
       WHERE at.user_id = $1 AND at.organization_id = $2
         AND at.status = 'IN_PROGRESS'
         AND at.expires_at IS NOT NULL
         AND at.expires_at <= NOW()
       ORDER BY at.started_at
       LIMIT $3`,
      [userId, organizationId, limit]
    );
    return result.rows;
  },

  async createAttempt({ assessmentId, userId, organizationId, durationMinutes }) {
    const result = await query(
      `INSERT INTO assessment_attempts
         (assessment_id, user_id, organization_id, status, expires_at)
       VALUES ($1, $2, $3, 'IN_PROGRESS',
         CASE WHEN $4::int IS NULL THEN NULL ELSE NOW() + ($4::int * INTERVAL '1 minute') END)
       RETURNING id, started_at AS "startedAt", expires_at AS "expiresAt"`,
      [assessmentId, userId, organizationId, durationMinutes || null]
    );
    return result.rows[0];
  },

  async findAttempt(attemptId, userId, organizationId) {
    const result = await query(
      `SELECT
         at.id,
         at.assessment_id AS "assessmentId",
         at.organization_id AS "organizationId",
         at.status,
         at.started_at AS "startedAt",
         at.submitted_at AS "submittedAt",
         at.expires_at AS "expiresAt",
         at.score,
         at.passed,
         at.earned_points AS "earnedPoints",
         at.total_points AS "totalPoints",
         a.title AS "assessmentTitle",
         a.passing_score AS "passingScore",
         a.duration_minutes AS "durationMinutes",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM assessment_attempts at
       INNER JOIN assessments a ON a.id = at.assessment_id AND a.organization_id = at.organization_id
       INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
       WHERE at.id = $1 AND at.user_id = $2 AND at.organization_id = $3`,
      [attemptId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listAttemptAnswers(attemptId) {
    const result = await query(
      `SELECT
         question_id AS "questionId",
         selected_option_index AS "selectedOptionIndex",
         is_correct AS "isCorrect",
         points_awarded AS "pointsAwarded"
       FROM assessment_answers
       WHERE attempt_id = $1
       ORDER BY question_id`,
      [attemptId]
    );
    return result.rows;
  },

  async submitAttempt({ attemptId, userId, organizationId, answers }) {
    return withTransaction(async (client) => {
      const attemptResult = await client.query(
        `SELECT
           at.id,
           at.assessment_id AS "assessmentId",
           at.status,
           at.expires_at AS "expiresAt",
           (at.expires_at IS NOT NULL AND at.expires_at <= NOW()) AS "isExpired",
           a.passing_score AS "passingScore",
           a.duration_minutes AS "durationMinutes"
         FROM assessment_attempts at
         INNER JOIN assessments a ON a.id = at.assessment_id AND a.organization_id = at.organization_id
         WHERE at.id = $1 AND at.user_id = $2 AND at.organization_id = $3
         FOR UPDATE OF at`,
        [attemptId, userId, organizationId]
      );

      const attempt = attemptResult.rows[0];
      if (!attempt) {
        const err = new Error('Assessment attempt not found');
        err.statusCode = 404;
        err.code = 'ATTEMPT_NOT_FOUND';
        throw err;
      }

      if (attempt.status === 'SUBMITTED') {
        const err = new Error('This attempt has already been submitted');
        err.statusCode = 409;
        err.code = 'ATTEMPT_ALREADY_SUBMITTED';
        throw err;
      }

      // The browser timer is only a convenience. Expiry is decided here from
      // the database clock while the attempt row is locked. A submission that
      // arrives after the server deadline is finalized without accepting any
      // late answers.
      const expired = attempt.isExpired === true || Number(attempt.isExpired) === 1;
      const acceptedAnswers = expired ? [] : answers;

      const questionsResult = await client.query(
        `SELECT id, correct_option_index AS "correctOptionIndex", points
         FROM assessment_questions
         WHERE assessment_id = $1 AND organization_id = $2
         ORDER BY position`,
        [attempt.assessmentId, organizationId]
      );

      const answerMap = new Map();
      for (const answer of acceptedAnswers) {
        answerMap.set(String(answer.questionId), answer.selectedOptionIndex);
      }

      let earnedPoints = 0;
      let totalPoints = 0;
      const graded = [];

      for (const question of questionsResult.rows) {
        const points = Number(question.points) || 0;
        totalPoints += points;
        const raw = answerMap.get(String(question.id));
        const selectedOptionIndex =
          raw === null || raw === undefined || raw === '' ? null : Number(raw);
        const isCorrect =
          selectedOptionIndex !== null &&
          Number.isInteger(selectedOptionIndex) &&
          selectedOptionIndex === question.correctOptionIndex;
        const awarded = isCorrect ? points : 0;
        earnedPoints += awarded;
        graded.push({ questionId: question.id, selectedOptionIndex, isCorrect, pointsAwarded: awarded });
      }

      const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 10000) / 100 : 0;
      const passed = score >= Number(attempt.passingScore);

      for (const row of graded) {
        await client.query(
          `INSERT INTO assessment_answers
             (attempt_id, question_id, selected_option_index, is_correct, points_awarded)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (attempt_id, question_id) DO NOTHING`,
          [attemptId, row.questionId, row.selectedOptionIndex, row.isCorrect, row.pointsAwarded]
        );
      }

      const updateResult = await client.query(
        `UPDATE assessment_attempts
         SET status = 'SUBMITTED',
             submitted_at = CASE WHEN $5 THEN COALESCE(expires_at, NOW()) ELSE NOW() END,
             score = $1,
             passed = $2,
             earned_points = $3,
             total_points = $4
         WHERE id = $6
         RETURNING id, status, submitted_at AS "submittedAt", expires_at AS "expiresAt", score, passed,
           earned_points AS "earnedPoints", total_points AS "totalPoints"`,
        [score, passed, earnedPoints, totalPoints, expired, attemptId]
      );

      return {
        attempt: updateResult.rows[0],
        answers: graded,
        totalPoints,
        expired,
        expiresAt: attempt.expiresAt,
      };
    });
  },

  async listCertificates(userId, organizationId) {
    const result = await query(
      `SELECT
         cert.id,
         cert.certificate_number AS "certificateNumber",
         cert.status,
         cert.issued_at AS "issuedAt",
         cert.download_url AS "downloadUrl",
         c.id AS "courseId",
         c.title AS "courseTitle",
         c.category,
         CONCAT(i.first_name, ' ', i.last_name) AS instructor
       FROM certificates cert
       INNER JOIN courses c ON c.id = cert.course_id AND c.organization_id = cert.organization_id
       LEFT JOIN users i ON i.id = c.instructor_id
       WHERE cert.user_id = $1 AND cert.organization_id = $2
       ORDER BY cert.issued_at DESC`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async listNotifications(userId, organizationId, unreadOnly = false) {
    const result = await query(
      `SELECT
         id,
         type,
         title,
         message,
         link,
         is_read AS "isRead",
         created_at AS "createdAt",
         read_at AS "readAt"
       FROM notifications
       WHERE user_id = $1 AND organization_id = $2
         AND ($3::boolean = FALSE OR is_read = FALSE)
       ORDER BY created_at DESC
       LIMIT 100`,
      [userId, organizationId, unreadOnly]
    );
    return result.rows;
  },

  async countUnreadNotifications(userId, organizationId) {
    const result = await query(
      `SELECT COUNT(*)::int AS total
       FROM notifications
       WHERE user_id = $1 AND organization_id = $2 AND is_read = FALSE`,
      [userId, organizationId]
    );
    return result.rows[0]?.total || 0;
  },

  async markNotificationRead(notificationId, userId, organizationId) {
    const result = await query(
      `UPDATE notifications
       SET is_read = TRUE, read_at = COALESCE(read_at, NOW())
       WHERE id = $1 AND user_id = $2 AND organization_id = $3
       RETURNING id, is_read AS "isRead", read_at AS "readAt"`,
      [notificationId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async markAllNotificationsRead(userId, organizationId) {
    const result = await query(
      `UPDATE notifications
       SET is_read = TRUE, read_at = COALESCE(read_at, NOW())
       WHERE user_id = $1 AND organization_id = $2 AND is_read = FALSE
       RETURNING id`,
      [userId, organizationId]
    );
    return result.rowCount;
  },

  async getProfile(userId, organizationId) {
    const result = await query(
      `SELECT
         u.id,
         u.email,
         u.first_name AS "firstName",
         u.last_name AS "lastName",
         u.role,
         u.created_at AS "createdAt",
         o.id AS "organizationId",
         o.name AS "organizationName",
         o.slug AS "organizationSlug"
       FROM users u
       INNER JOIN organizations o ON o.id = u.organization_id
       WHERE u.id = $1 AND u.organization_id = $2`,
      [userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async updateProfile(userId, organizationId, { firstName, lastName }) {
    const result = await query(
      `UPDATE users
       SET first_name = $1, last_name = $2, updated_at = NOW()
       WHERE id = $3 AND organization_id = $4
       RETURNING id, email, first_name AS "firstName", last_name AS "lastName", role`,
      [firstName, lastName, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async getPreferences(userId, organizationId) {
    await query(
      `INSERT INTO learner_preferences (user_id, organization_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId, organizationId]
    );
    const result = await query(
      `SELECT
         email_notifications AS "emailNotifications",
         deadline_reminders AS "deadlineReminders",
         course_updates AS "courseUpdates",
         theme
       FROM learner_preferences
       WHERE user_id = $1 AND organization_id = $2`,
      [userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async updatePreferences(userId, organizationId, preferences) {
    const result = await query(
      `INSERT INTO learner_preferences
         (user_id, organization_id, email_notifications, deadline_reminders, course_updates, theme)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET
         organization_id = $2,
         email_notifications = $3,
         deadline_reminders = $4,
         course_updates = $5,
         theme = $6,
         updated_at = NOW()
       RETURNING
         email_notifications AS "emailNotifications",
         deadline_reminders AS "deadlineReminders",
         course_updates AS "courseUpdates",
         theme`,
      [
        userId,
        organizationId,
        preferences.emailNotifications,
        preferences.deadlineReminders,
        preferences.courseUpdates,
        preferences.theme,
      ]
    );
    return result.rows[0];
  },

  async listRecentActivity(userId, organizationId, limit = 10) {
    const result = await query(
      `SELECT * FROM (
         SELECT
           'LESSON_COMPLETED' AS type,
           lp.id,
           l.title AS title,
           c.id AS "courseId",
           c.title AS "courseTitle",
           lp.completed_at AS "occurredAt",
           l.id AS "referenceId"
         FROM lesson_progress lp
         INNER JOIN lessons l ON l.id = lp.lesson_id AND l.organization_id = lp.organization_id
         INNER JOIN courses c ON c.id = lp.course_id AND c.organization_id = lp.organization_id
         WHERE lp.user_id = $1 AND lp.organization_id = $2
           AND lp.status = 'COMPLETED' AND lp.completed_at IS NOT NULL
         UNION ALL
         SELECT
           'ASSESSMENT_SUBMITTED',
           at.id,
           a.title,
           c.id,
           c.title,
           at.submitted_at,
           at.assessment_id
         FROM assessment_attempts at
         INNER JOIN assessments a ON a.id = at.assessment_id AND a.organization_id = at.organization_id
         INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
         WHERE at.user_id = $1 AND at.organization_id = $2 AND at.status = 'SUBMITTED'
         UNION ALL
         SELECT
           'ENROLLMENT',
           e.id,
           c.title,
           c.id,
           c.title,
           e.enrolled_at,
           NULL::uuid
         FROM enrollments e
         INNER JOIN courses c ON c.id = e.course_id AND c.organization_id = e.organization_id
         WHERE e.user_id = $1 AND e.organization_id = $2
       ) activity
       WHERE activity."occurredAt" IS NOT NULL
       ORDER BY activity."occurredAt" DESC
       LIMIT $3`,
      [userId, organizationId, limit]
    );
    return result.rows;
  },

  async listLessonCompletionHistory(userId, organizationId, limit = 500) {
    const result = await query(
      `SELECT
         lp.id,
         lp.completed_at AS "completedAt",
         l.id AS "lessonId",
         l.title AS "lessonTitle",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM lesson_progress lp
       INNER JOIN lessons l ON l.id = lp.lesson_id AND l.organization_id = lp.organization_id
       INNER JOIN courses c ON c.id = lp.course_id AND c.organization_id = lp.organization_id
       WHERE lp.user_id = $1 AND lp.organization_id = $2
         AND lp.status = 'COMPLETED'
         AND lp.completed_at IS NOT NULL
         AND l.is_published = TRUE
       ORDER BY lp.completed_at DESC
       LIMIT $3`,
      [userId, organizationId, limit]
    );
    return result.rows;
  },

  async listAttemptHistory(userId, organizationId, limit = 10) {
    const result = await query(
      `SELECT
         at.id,
         at.score,
         at.passed,
         at.submitted_at AS "submittedAt",
         at.expires_at AS "expiresAt",
         a.id AS "assessmentId",
         a.title AS "assessmentTitle",
         a.passing_score AS "passingScore",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM assessment_attempts at
       INNER JOIN assessments a ON a.id = at.assessment_id AND a.organization_id = at.organization_id
       INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
       WHERE at.user_id = $1 AND at.organization_id = $2
         AND at.status = 'SUBMITTED'
         AND at.submitted_at IS NOT NULL
       ORDER BY at.submitted_at DESC
       LIMIT $3`,
      [userId, organizationId, limit]
    );
    return result.rows;
  },

  async listPublishedLessonsForAi(userId, organizationId, courseId = null) {
    const result = await query(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.content_text AS "contentText",
         l.content_type AS "contentType",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM lessons l
       INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
       INNER JOIN enrollments e
         ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
       WHERE l.organization_id = $2
         AND l.is_published = TRUE
         AND ($3::uuid IS NULL OR l.course_id = $3)
       ORDER BY c.title, l.position
       LIMIT 40`,
      [userId, organizationId, courseId]
    );
    return result.rows;
  },

  async searchCourseMaterials(userId, organizationId, { query: searchTerm, courseId = null }) {
    const pattern = `%${searchTerm}%`;
    const result = await query(
      `SELECT
         l.id AS "lessonId",
         l.title AS "lessonTitle",
         l.description,
         l.content_text AS "contentText",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM lessons l
       INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
       INNER JOIN enrollments e
         ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
       WHERE l.organization_id = $2
         AND l.is_published = TRUE
         AND ($3::uuid IS NULL OR l.course_id = $3)
         AND (l.title ILIKE $4 OR l.description ILIKE $4 OR l.content_text ILIKE $4)
       ORDER BY c.title, l.position
       LIMIT 15`,
      [userId, organizationId, courseId, pattern]
    );
    return result.rows;
  },
};
