import { query, getDbMode } from '../../../config/db.js';

export const dashboardModel = {
  /**
   * Aggregate dashboard KPIs for a given instructor within their organization.
   * All values are scoped to instructor_id + organization_id from verified JWT context.
   */
  async getKPIs(instructorId, organizationId) {
    if (getDbMode() === 'sqlite') {
      const sql = `
        SELECT
          (SELECT COUNT(*) FROM courses WHERE instructor_id = $1 AND organization_id = $2) AS "assignedCourses",
          (SELECT COUNT(*) FROM courses WHERE instructor_id = $1 AND organization_id = $2 AND status = 'PUBLISHED') AS "activeCourses",
          (SELECT COUNT(*) FROM courses WHERE instructor_id = $1 AND organization_id = $2 AND status = 'DRAFT') AS "draftCourses",
          (SELECT COUNT(DISTINCT e.user_id)
           FROM enrollments e
           INNER JOIN courses c ON e.course_id = c.id
           WHERE c.instructor_id = $1 AND c.organization_id = $2 AND e.organization_id = $2) AS "totalLearners"
      `;
      const result = await query(sql, [instructorId, organizationId]);
      const row = result.rows[0] || {};
      return {
        assignedCourses: parseInt(row.assignedCourses, 10) || 0,
        totalLearners: parseInt(row.totalLearners, 10) || 0,
        activeCourses: parseInt(row.activeCourses, 10) || 0,
        draftCourses: parseInt(row.draftCourses, 10) || 0,
        pendingEvaluations: 0,
        pendingQuizEvaluations: 0,
        upcomingClasses: 0,
      };
    }

    const sql = `
      WITH instructor_courses AS (
        SELECT id, status
        FROM courses
        WHERE instructor_id = $1 AND organization_id = $2
      ),
      enrolled AS (
        SELECT COUNT(DISTINCT e.user_id) AS total_learners
        FROM enrollments e
        INNER JOIN instructor_courses ic ON e.course_id = ic.id
        WHERE e.organization_id = $2
          AND e.status = 'ACTIVE'
      ),
      pending_subs AS (
        SELECT COUNT(*) AS pending_evals
        FROM assignment_submissions s
        INNER JOIN instructor_courses ic ON s.course_id = ic.id
        WHERE s.organization_id = $2
          AND s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')
          AND s.result_published = FALSE
      ),
      pending_quizzes AS (
        SELECT COUNT(*) AS pending_quiz_evals
        FROM quiz_attempts qa
        INNER JOIN instructor_courses ic ON qa.course_id = ic.id
        WHERE qa.organization_id = $2
          AND qa.status = 'PENDING_EVALUATION'
          AND qa.result_published = FALSE
      ),
      upcoming_cls AS (
        SELECT COUNT(*) AS upcoming_classes
        FROM class_sessions cs
        INNER JOIN instructor_courses ic ON cs.course_id = ic.id
        WHERE cs.organization_id = $2
          AND cs.status = 'SCHEDULED'
          AND cs.end_time >= NOW()
      )
      SELECT
        (SELECT COUNT(*) FROM instructor_courses)                               AS "assignedCourses",
        (SELECT COUNT(*) FROM instructor_courses WHERE status = 'PUBLISHED')    AS "activeCourses",
        (SELECT COUNT(*) FROM instructor_courses WHERE status = 'DRAFT')        AS "draftCourses",
        (SELECT total_learners FROM enrolled)                                   AS "totalLearners",
        (SELECT pending_evals FROM pending_subs)                                AS "pendingEvaluations",
        (SELECT pending_quiz_evals FROM pending_quizzes)                        AS "pendingQuizEvaluations",
        (SELECT upcoming_classes FROM upcoming_cls)                             AS "upcomingClasses"
    `;
    const result = await query(sql, [instructorId, organizationId]);
    const row = result.rows[0] || {};
    return {
      assignedCourses: parseInt(row.assignedCourses, 10) || 0,
      totalLearners: parseInt(row.totalLearners, 10) || 0,
      activeCourses: parseInt(row.activeCourses, 10) || 0,
      draftCourses: parseInt(row.draftCourses, 10) || 0,
      pendingEvaluations: parseInt(row.pendingEvaluations, 10) || 0,
      pendingQuizEvaluations: parseInt(row.pendingQuizEvaluations, 10) || 0,
      upcomingClasses: parseInt(row.upcomingClasses, 10) || 0,
    };
  },

  /**
   * Courses assigned to this instructor with their active enrolled learner count.
   * Excludes REMOVED enrollments and avoids duplicate courses via GROUP BY c.id.
   */
  async getAssignedCourses(instructorId, organizationId) {
    if (getDbMode() === 'sqlite') {
      const sql = `
        SELECT
          c.id,
          c.title,
          c.description,
          c.category,
          c.duration,
          c.level,
          c.status,
          c.created_at AS "createdAt",
          c.updated_at AS "updatedAt",
          COUNT(DISTINCT e.id) AS "enrolledCount"
        FROM courses c
        LEFT JOIN enrollments e
          ON e.course_id = c.id AND e.organization_id = $2
        WHERE c.instructor_id = $1 AND c.organization_id = $2
        GROUP BY c.id
        ORDER BY c.created_at DESC
      `;
      const result = await query(sql, [instructorId, organizationId]);
      return result.rows.map((r) => ({
        ...r,
        enrolledCount: parseInt(r.enrolledCount, 10) || 0,
      }));
    }

    const sql = `
      SELECT
        c.id,
        c.title,
        c.description,
        c.category,
        c.duration,
        c.level,
        c.status,
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'ACTIVE') AS "enrolledCount"
      FROM courses c
      LEFT JOIN enrollments e
        ON e.course_id = c.id AND e.organization_id = $2
      WHERE c.instructor_id = $1 AND c.organization_id = $2
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `;
    const result = await query(sql, [instructorId, organizationId]);
    return result.rows.map((r) => ({
      ...r,
      enrolledCount: parseInt(r.enrolledCount, 10) || 0,
    }));
  },

  /**
   * Pending assignment submissions awaiting grading or review, including resubmissions.
   * Scoped strictly to instructor + organization; excludes published/graded rows.
   */
  async getPendingEvaluations(instructorId, organizationId, limit = 6) {
    if (getDbMode() === 'sqlite') {
      return [];
    }

    const sql = `
      SELECT
        s.id,
        s.assignment_id AS "assignmentId",
        a.title AS "assignmentTitle",
        a.max_marks AS "maxMarks",
        s.course_id AS "courseId",
        c.title AS "courseTitle",
        s.learner_id AS "learnerId",
        CONCAT(u.first_name, ' ', u.last_name) AS "learnerName",
        u.email AS "learnerEmail",
        s.attempt_number AS "attemptNumber",
        s.status,
        s.is_late AS "isLate",
        s.submitted_at AS "submittedAt"
      FROM assignment_submissions s
      INNER JOIN assignments a ON s.assignment_id = a.id
      INNER JOIN courses c ON s.course_id = c.id
      INNER JOIN users u ON s.learner_id = u.id
      WHERE c.instructor_id = $1
        AND c.organization_id = $2
        AND s.organization_id = $2
        AND a.organization_id = $2
        AND s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')
        AND s.result_published = FALSE
      ORDER BY s.submitted_at DESC
      LIMIT $3
    `;
    const result = await query(sql, [instructorId, organizationId, limit]);
    return result.rows.map((r) => ({
      ...r,
      maxMarks: Number(r.maxMarks),
      attemptNumber: parseInt(r.attemptNumber, 10) || 1,
    }));
  },

  /**
   * Upcoming scheduled class sessions for this instructor, sorted chronologically.
   * Excludes CANCELLED, COMPLETED, and elapsed sessions.
   */
  async getUpcomingClasses(instructorId, organizationId, limit = 6) {
    if (getDbMode() === 'sqlite') {
      return [];
    }

    const sql = `
      SELECT
        cs.id,
        cs.course_id AS "courseId",
        c.title AS "courseTitle",
        cs.title,
        cs.start_time AS "startTime",
        cs.end_time AS "endTime",
        cs.class_type AS "classType",
        cs.location,
        cs.meeting_url AS "meetingUrl",
        cs.status
      FROM class_sessions cs
      INNER JOIN courses c ON cs.course_id = c.id
      WHERE c.instructor_id = $1
        AND c.organization_id = $2
        AND cs.organization_id = $2
        AND cs.status = 'SCHEDULED'
        AND cs.end_time >= NOW()
      ORDER BY cs.start_time ASC
      LIMIT $3
    `;
    const result = await query(sql, [instructorId, organizationId, limit]);
    return result.rows;
  },

  /**
   * Genuine timestamped activity across instructor courses (active enrollments,
   * assignment submissions/resubmissions, and submitted quiz attempts).
   */
  async getRecentActivity(instructorId, organizationId, limit = 8) {
    if (getDbMode() === 'sqlite') {
      const sql = `
        SELECT
          e.id,
          'ENROLLMENT' AS type,
          (u.first_name || ' ' || u.last_name) AS actor,
          c.title AS subject,
          e.enrolled_at AS "occurredAt"
        FROM enrollments e
        INNER JOIN courses c ON e.course_id = c.id
        INNER JOIN users u ON e.user_id = u.id
        WHERE c.instructor_id = $1
          AND c.organization_id = $2
          AND e.organization_id = $2
        ORDER BY e.enrolled_at DESC
        LIMIT $3
      `;
      const result = await query(sql, [instructorId, organizationId, limit]);
      return result.rows;
    }

    const sql = `
      SELECT * FROM (
        SELECT
          e.id::text AS id,
          'ENROLLMENT' AS type,
          CONCAT(u.first_name, ' ', u.last_name) AS actor,
          c.title AS subject,
          '/instructor/learners/' || u.id::text AS link,
          e.enrolled_at AS "occurredAt"
        FROM enrollments e
        INNER JOIN courses c ON e.course_id = c.id
        INNER JOIN users u ON e.user_id = u.id
        WHERE c.instructor_id = $1
          AND c.organization_id = $2
          AND e.organization_id = $2
          AND e.status = 'ACTIVE'

        UNION ALL

        SELECT
          s.id::text AS id,
          CASE WHEN s.status = 'RESUBMITTED' OR s.attempt_number > 1 THEN 'RESUBMISSION' ELSE 'SUBMISSION' END AS type,
          CONCAT(u.first_name, ' ', u.last_name) AS actor,
          a.title || ' · ' || c.title AS subject,
          '/instructor/submissions/' || s.id::text AS link,
          s.submitted_at AS "occurredAt"
        FROM assignment_submissions s
        INNER JOIN assignments a ON s.assignment_id = a.id
        INNER JOIN courses c ON s.course_id = c.id
        INNER JOIN users u ON s.learner_id = u.id
        WHERE c.instructor_id = $1
          AND c.organization_id = $2
          AND s.organization_id = $2

        UNION ALL

        SELECT
          qa.id::text AS id,
          'QUIZ_ATTEMPT' AS type,
          CONCAT(u.first_name, ' ', u.last_name) AS actor,
          q.title || ' · ' || c.title AS subject,
          '/instructor/attempts/' || qa.id::text AS link,
          qa.submitted_at AS "occurredAt"
        FROM quiz_attempts qa
        INNER JOIN quizzes q ON qa.quiz_id = q.id
        INNER JOIN courses c ON qa.course_id = c.id
        INNER JOIN users u ON qa.learner_id = u.id
        WHERE c.instructor_id = $1
          AND c.organization_id = $2
          AND qa.organization_id = $2
          AND qa.submitted_at IS NOT NULL
      ) activity
      ORDER BY "occurredAt" DESC
      LIMIT $3
    `;
    const result = await query(sql, [instructorId, organizationId, limit]);
    return result.rows;
  },
};
