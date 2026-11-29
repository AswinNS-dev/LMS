import { query } from '../../../config/db.js';
import { verifyPassword, hashPassword } from '../../../utils/auth.js';

export const analyticsModel = {
  async getOverview(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const courseFilter = courseId && courseId !== 'ALL' ? 'AND c.id = $3' : '';
    const baseParams = courseId && courseId !== 'ALL'
      ? [instructorId, organizationId, courseId]
      : [instructorId, organizationId];

    const dateStartIdx = baseParams.length + 1;
    const subDateFilter = startDate && endDate
      ? `AND s.submitted_at BETWEEN $${dateStartIdx} AND $${dateStartIdx + 1}`
      : startDate
      ? `AND s.submitted_at >= $${dateStartIdx}`
      : endDate
      ? `AND s.submitted_at <= $${dateStartIdx}`
      : '';

    const attDateFilter = startDate && endDate
      ? `AND qa.started_at BETWEEN $${dateStartIdx} AND $${dateStartIdx + 1}`
      : startDate
      ? `AND qa.started_at >= $${dateStartIdx}`
      : endDate
      ? `AND qa.started_at <= $${dateStartIdx}`
      : '';

    const clsDateFilter = startDate && endDate
      ? `AND cs.start_time BETWEEN $${dateStartIdx} AND $${dateStartIdx + 1}`
      : startDate
      ? `AND cs.start_time >= $${dateStartIdx}`
      : endDate
      ? `AND cs.start_time <= $${dateStartIdx}`
      : '';

    const params = [...baseParams];
    if (startDate) params.push(startDate);
    if (endDate) params.push(endDate);

    const sql = `
      WITH owned_courses AS (
        SELECT c.id, c.status
        FROM courses c
        WHERE c.instructor_id = $1 AND c.organization_id = $2 ${courseFilter}
      ),
      enr_agg AS (
        SELECT
          COUNT(DISTINCT e.user_id) AS total_learners,
          COUNT(DISTINCT e.course_id) FILTER (WHERE e.progress >= 100) AS completed_courses,
          ROUND(AVG(e.progress), 2) AS avg_progress
        FROM enrollments e
        INNER JOIN owned_courses oc ON e.course_id = oc.id
        WHERE e.organization_id = $2
      ),
      asg_agg AS (
        SELECT COUNT(*) AS total_assignments
        FROM assignments a
        INNER JOIN owned_courses oc ON a.course_id = oc.id
        WHERE a.organization_id = $2
      ),
      sub_agg AS (
        SELECT COUNT(*) FILTER (WHERE s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')) AS pending_evals
        FROM assignment_submissions s
        INNER JOIN owned_courses oc ON s.course_id = oc.id
        WHERE s.organization_id = $2 ${subDateFilter}
      ),
      quiz_agg AS (
        SELECT COUNT(*) AS total_quizzes
        FROM quizzes q
        INNER JOIN owned_courses oc ON q.course_id = oc.id
        WHERE q.organization_id = $2
      ),
      qatt_agg AS (
        SELECT COUNT(*) AS total_attempts
        FROM quiz_attempts qa
        INNER JOIN owned_courses oc ON qa.course_id = oc.id
        WHERE qa.organization_id = $2 ${attDateFilter}
      ),
      att_agg AS (
        SELECT
          COUNT(ar.id) AS total_records,
          COUNT(ar.id) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) AS attended_records
        FROM attendance_records ar
        INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
        INNER JOIN owned_courses oc ON ar.course_id = oc.id
        WHERE ar.organization_id = $2 AND cs.status <> 'CANCELLED' ${clsDateFilter}
      )
      SELECT
        (SELECT COUNT(*) FROM owned_courses) AS "totalCourses",
        (SELECT COUNT(*) FROM owned_courses WHERE status = 'PUBLISHED') AS "publishedCourses",
        (SELECT total_learners FROM enr_agg) AS "totalLearners",
        (SELECT completed_courses FROM enr_agg) AS "completedCourses",
        (SELECT avg_progress FROM enr_agg) AS "averageProgress",
        (SELECT total_assignments FROM asg_agg) AS "totalAssignments",
        (SELECT pending_evals FROM sub_agg) AS "pendingEvaluations",
        (SELECT total_quizzes FROM quiz_agg) AS "totalQuizzes",
        (SELECT total_attempts FROM qatt_agg) AS "totalQuizAttempts",
        (SELECT CASE WHEN total_records > 0 THEN ROUND((attended_records::numeric / total_records) * 100, 2) ELSE NULL END FROM att_agg) AS "averageAttendance"
    `;

    const res = await query(sql, params);
    const r = res.rows[0] || {};
    return {
      totalCourses: parseInt(r.totalCourses, 10) || 0,
      publishedCourses: parseInt(r.publishedCourses, 10) || 0,
      totalLearners: parseInt(r.totalLearners, 10) || 0,
      completedCourses: parseInt(r.completedCourses, 10) || 0,
      averageProgress: r.averageProgress !== null ? Number(r.averageProgress) : null,
      totalAssignments: parseInt(r.totalAssignments, 10) || 0,
      pendingEvaluations: parseInt(r.pendingEvaluations, 10) || 0,
      totalQuizzes: parseInt(r.totalQuizzes, 10) || 0,
      totalQuizAttempts: parseInt(r.totalQuizAttempts, 10) || 0,
      averageAttendance: r.averageAttendance !== null ? Number(r.averageAttendance) : null,
    };
  },

  async getCoursePerformance(instructorId, organizationId, { courseId, search } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId && courseId !== 'ALL') {
      conditions.push(`c.id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (search && search.trim()) {
      conditions.push(`c.title ILIKE $${idx}`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const sql = `
      WITH enr AS (
        SELECT
          course_id,
          COUNT(DISTINCT user_id) AS enrolled_count,
          ROUND(AVG(progress), 2) AS avg_progress,
          ROUND(100.0 * COUNT(*) FILTER (WHERE progress >= 100) / NULLIF(COUNT(*), 0), 2) AS completion_pct
        FROM enrollments
        WHERE organization_id = $2
        GROUP BY course_id
      ),
      asg AS (
        SELECT
          a.course_id,
          COUNT(DISTINCT s.id) AS submission_count,
          ROUND(AVG(ev.marks_awarded), 2) AS avg_score
        FROM assignments a
        LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.organization_id = $2
        LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE AND ev.action = 'GRADED'
        WHERE a.organization_id = $2
        GROUP BY a.course_id
      ),
      qz AS (
        SELECT
          q.course_id,
          COUNT(DISTINCT qa.id) AS attempt_count,
          ROUND(AVG(qa.final_marks) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')), 2) AS avg_score
        FROM quizzes q
        LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.organization_id = $2
        WHERE q.organization_id = $2
        GROUP BY q.course_id
      ),
      att AS (
        SELECT
          ar.course_id,
          ROUND(100.0 * COUNT(*) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) / NULLIF(COUNT(*), 0), 2) AS attendance_pct
        FROM attendance_records ar
        INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
        WHERE ar.organization_id = $2 AND cs.status <> 'CANCELLED'
        GROUP BY ar.course_id
      )
      SELECT
        c.id AS "courseId",
        c.title AS "courseName",
        c.status,
        COALESCE(enr.enrolled_count, 0) AS "enrolledLearners",
        enr.completion_pct AS "completionPercentage",
        enr.avg_progress AS "averageProgress",
        COALESCE(asg.submission_count, 0) AS "assignmentSubmissions",
        asg.avg_score AS "averageAssignmentScore",
        COALESCE(qz.attempt_count, 0) AS "quizAttempts",
        qz.avg_score AS "averageQuizScore",
        att.attendance_pct AS "attendancePercentage"
      FROM courses c
      LEFT JOIN enr ON enr.course_id = c.id
      LEFT JOIN asg ON asg.course_id = c.id
      LEFT JOIN qz ON qz.course_id = c.id
      LEFT JOIN att ON att.course_id = c.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY c.title ASC
    `;

    const res = await query(sql, params);
    return res.rows.map((r) => ({
      ...r,
      enrolledLearners: parseInt(r.enrolledLearners, 10) || 0,
      completionPercentage: r.completionPercentage !== null ? Number(r.completionPercentage) : null,
      averageProgress: r.averageProgress !== null ? Number(r.averageProgress) : null,
      assignmentSubmissions: parseInt(r.assignmentSubmissions, 10) || 0,
      averageAssignmentScore: r.averageAssignmentScore !== null ? Number(r.averageAssignmentScore) : null,
      quizAttempts: parseInt(r.quizAttempts, 10) || 0,
      averageQuizScore: r.averageQuizScore !== null ? Number(r.averageQuizScore) : null,
      attendancePercentage: r.attendancePercentage !== null ? Number(r.attendancePercentage) : null,
    }));
  },

  async getLearnerPerformance(instructorId, organizationId, { courseId, search } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'e.organization_id = $2', 'u.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId && courseId !== 'ALL') {
      conditions.push(`c.id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (search && search.trim()) {
      conditions.push(`(u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx} OR u.email ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const sql = `
      WITH asg_l AS (
        SELECT
          s.learner_id,
          s.course_id,
          COUNT(DISTINCT s.assignment_id) AS submitted_assignments,
          ROUND(AVG(CASE WHEN a.max_marks > 0 AND ev.marks_awarded IS NOT NULL THEN (ev.marks_awarded / a.max_marks) * 100 ELSE NULL END), 2) AS avg_asg_pct
        FROM assignment_submissions s
        INNER JOIN assignments a ON s.assignment_id = a.id
        LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE AND ev.action = 'GRADED'
        WHERE s.organization_id = $2
        GROUP BY s.learner_id, s.course_id
      ),
      qz_l AS (
        SELECT
          qa.learner_id,
          qa.course_id,
          COUNT(DISTINCT qa.quiz_id) AS attempted_quizzes,
          ROUND(AVG(CASE WHEN q.total_marks > 0 AND qa.status IN ('AUTO_GRADED', 'GRADED') THEN (qa.final_marks / q.total_marks) * 100 ELSE NULL END), 2) AS avg_quiz_pct
        FROM quiz_attempts qa
        INNER JOIN quizzes q ON qa.quiz_id = q.id
        WHERE qa.organization_id = $2
        GROUP BY qa.learner_id, qa.course_id
      ),
      att_l AS (
        SELECT
          ar.learner_id,
          ar.course_id,
          ROUND(100.0 * COUNT(*) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) / NULLIF(COUNT(*), 0), 2) AS attendance_pct
        FROM attendance_records ar
        INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
        WHERE ar.organization_id = $2 AND cs.status <> 'CANCELLED'
        GROUP BY ar.learner_id, ar.course_id
      )
      SELECT
        u.id AS "learnerId",
        CONCAT(u.first_name, ' ', u.last_name) AS "learnerName",
        u.email,
        c.id AS "courseId",
        c.title AS "courseName",
        e.progress AS "courseProgress",
        COALESCE(asg_l.submitted_assignments, 0) AS "assignmentsSubmitted",
        asg_l.avg_asg_pct AS "averageAssignmentScore",
        COALESCE(qz_l.attempted_quizzes, 0) AS "quizzesAttempted",
        qz_l.avg_quiz_pct AS "averageQuizScore",
        att_l.attendance_pct AS "attendancePercentage"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      INNER JOIN users u ON e.user_id = u.id
      LEFT JOIN asg_l ON asg_l.learner_id = u.id AND asg_l.course_id = c.id
      LEFT JOIN qz_l ON qz_l.learner_id = u.id AND qz_l.course_id = c.id
      LEFT JOIN att_l ON att_l.learner_id = u.id AND att_l.course_id = c.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY u.first_name ASC, c.title ASC
    `;

    const res = await query(sql, params);
    return res.rows.map((r) => {
      const progress = Number(r.courseProgress) || 0;
      const asgPct = r.averageAssignmentScore !== null ? Number(r.averageAssignmentScore) : null;
      const attPct = r.attendancePercentage !== null ? Number(r.attendancePercentage) : null;

      let category = 'ON_TRACK';
      if (progress < 25 || (asgPct !== null && asgPct < 50) || (attPct !== null && attPct < 60)) {
        category = 'AT_RISK';
      } else if (progress < 60 || (asgPct !== null && asgPct < 70)) {
        category = 'NEEDS_ATTENTION';
      }

      return {
        ...r,
        courseProgress: progress,
        assignmentsSubmitted: parseInt(r.assignmentsSubmitted, 10) || 0,
        averageAssignmentScore: asgPct,
        quizzesAttempted: parseInt(r.quizzesAttempted, 10) || 0,
        averageQuizScore: r.averageQuizScore !== null ? Number(r.averageQuizScore) : null,
        attendancePercentage: attPct,
        performanceCategory: category,
      };
    });
  },

  async getAssessmentAnalytics(instructorId, organizationId, { courseId } = {}) {
    const courseFilter = courseId && courseId !== 'ALL' ? 'AND c.id = $3' : '';
    const params = courseId && courseId !== 'ALL'
      ? [instructorId, organizationId, courseId]
      : [instructorId, organizationId];

    const sql = `
      WITH owned_courses AS (
        SELECT c.id FROM courses c
        WHERE c.instructor_id = $1 AND c.organization_id = $2 ${courseFilter}
      ),
      asg_stats AS (
        SELECT
          COUNT(DISTINCT a.id) AS total_assignments,
          COUNT(DISTINCT s.id) AS submitted_assignments,
          COUNT(DISTINCT s.id) FILTER (WHERE s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')) AS pending_evaluations,
          ROUND(AVG(ev.marks_awarded) FILTER (WHERE ev.is_latest = TRUE AND ev.action = 'GRADED'), 2) AS avg_asg_marks
        FROM assignments a
        INNER JOIN owned_courses oc ON a.course_id = oc.id
        LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.organization_id = $2
        LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE
        WHERE a.organization_id = $2
      ),
      quiz_stats AS (
        SELECT
          COUNT(DISTINCT q.id) AS total_quizzes,
          COUNT(DISTINCT qa.id) AS total_attempts,
          COUNT(DISTINCT qa.id) FILTER (WHERE qa.status = 'PENDING_EVALUATION') AS descriptive_pending,
          ROUND(AVG(qa.final_marks) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')), 2) AS avg_quiz_marks,
          ROUND(100.0 * COUNT(DISTINCT qa.id) FILTER (
            WHERE qa.status IN ('AUTO_GRADED', 'GRADED') AND q.total_marks > 0 AND (qa.final_marks / q.total_marks) * 100 >= q.passing_percentage
          ) / NULLIF(COUNT(DISTINCT qa.id) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')), 0), 2) AS pass_rate
        FROM quizzes q
        INNER JOIN owned_courses oc ON q.course_id = oc.id
        LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.organization_id = $2
        WHERE q.organization_id = $2
      )
      SELECT
        asg_stats.total_assignments AS "totalAssignments",
        asg_stats.submitted_assignments AS "submittedAssignments",
        asg_stats.pending_evaluations AS "pendingEvaluations",
        asg_stats.avg_asg_marks AS "averageAssignmentMarks",
        quiz_stats.total_quizzes AS "totalQuizzes",
        quiz_stats.total_attempts AS "quizAttempts",
        quiz_stats.descriptive_pending AS "descriptivePending",
        quiz_stats.avg_quiz_marks AS "averageQuizMarks",
        quiz_stats.pass_rate AS "passRate"
      FROM asg_stats, quiz_stats
    `;
    const res = await query(sql, params);
    const r = res.rows[0] || {};
    const passRate = r.passRate !== null ? Number(r.passRate) : null;
    return {
      totalAssignments: parseInt(r.totalAssignments, 10) || 0,
      submittedAssignments: parseInt(r.submittedAssignments, 10) || 0,
      pendingEvaluations: parseInt(r.pendingEvaluations, 10) || 0,
      averageAssignmentMarks: r.averageAssignmentMarks !== null ? Number(r.averageAssignmentMarks) : null,
      totalQuizzes: parseInt(r.totalQuizzes, 10) || 0,
      quizAttempts: parseInt(r.quizAttempts, 10) || 0,
      descriptivePending: parseInt(r.descriptivePending, 10) || 0,
      averageQuizMarks: r.averageQuizMarks !== null ? Number(r.averageQuizMarks) : null,
      passRate,
      failureRate: passRate !== null ? Math.round((100 - passRate) * 100) / 100 : null,
    };
  },

  async getAttendanceAnalytics(instructorId, organizationId, { courseId } = {}) {
    const courseFilter = courseId && courseId !== 'ALL' ? 'AND c.id = $3' : '';
    const params = courseId && courseId !== 'ALL'
      ? [instructorId, organizationId, courseId]
      : [instructorId, organizationId];

    const sql = `
      WITH owned_sessions AS (
        SELECT cs.id, cs.course_id, cs.status
        FROM class_sessions cs
        INNER JOIN courses c ON cs.course_id = c.id
        WHERE c.instructor_id = $1 AND c.organization_id = $2 AND cs.organization_id = $2 ${courseFilter}
      )
      SELECT
        COUNT(DISTINCT os.id) FILTER (WHERE os.status <> 'CANCELLED') AS "totalSessions",
        COUNT(DISTINCT os.id) FILTER (WHERE os.status = 'CANCELLED') AS "cancelledSessions",
        COUNT(ar.id) AS "totalRecords",
        ROUND(100.0 * COUNT(ar.id) FILTER (WHERE ar.status = 'PRESENT') / NULLIF(COUNT(ar.id), 0), 2) AS "presentPercentage",
        ROUND(100.0 * COUNT(ar.id) FILTER (WHERE ar.status = 'ABSENT') / NULLIF(COUNT(ar.id), 0), 2) AS "absentPercentage",
        ROUND(100.0 * COUNT(ar.id) FILTER (WHERE ar.status = 'LATE') / NULLIF(COUNT(ar.id), 0), 2) AS "latePercentage",
        ROUND(100.0 * COUNT(ar.id) FILTER (WHERE ar.status = 'EXCUSED') / NULLIF(COUNT(ar.id), 0), 2) AS "excusedPercentage"
      FROM owned_sessions os
      LEFT JOIN attendance_records ar ON ar.class_session_id = os.id AND os.status <> 'CANCELLED'
    `;
    const res = await query(sql, params);
    const r = res.rows[0] || {};
    return {
      totalSessions: parseInt(r.totalSessions, 10) || 0,
      cancelledSessions: parseInt(r.cancelledSessions, 10) || 0,
      totalRecords: parseInt(r.totalRecords, 10) || 0,
      presentPercentage: r.presentPercentage !== null ? Number(r.presentPercentage) : null,
      absentPercentage: r.absentPercentage !== null ? Number(r.absentPercentage) : null,
      latePercentage: r.latePercentage !== null ? Number(r.latePercentage) : null,
      excusedPercentage: r.excusedPercentage !== null ? Number(r.excusedPercentage) : null,
    };
  },

  // ─── Profile & Password ─────────────────────────────────────────────────────
  async getProfile(instructorId, organizationId) {
    const res = await query(
      `SELECT u.id, u.first_name AS "firstName", u.last_name AS "lastName",
              u.email, u.role, u.created_at AS "createdAt", u.updated_at AS "updatedAt",
              o.name AS "organizationName"
       FROM users u
       INNER JOIN organizations o ON u.organization_id = o.id
       WHERE u.id = $1 AND u.organization_id = $2`,
      [instructorId, organizationId]
    );
    return res.rows[0] || null;
  },

  async updateProfile(instructorId, organizationId, { firstName, lastName }) {
    const res = await query(
      `UPDATE users
       SET first_name = $1, last_name = $2, updated_at = NOW()
       WHERE id = $3 AND organization_id = $4
       RETURNING id, first_name AS "firstName", last_name AS "lastName",
                 email, role, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [firstName, lastName, instructorId, organizationId]
    );
    return res.rows[0] || null;
  },

  async changePassword(instructorId, organizationId, currentPassword, newPassword) {
    const userRes = await query(
      'SELECT id, password_hash AS "passwordHash" FROM users WHERE id = $1 AND organization_id = $2',
      [instructorId, organizationId]
    );
    const user = userRes.rows[0];
    if (!user) return { ok: false, reason: 'NOT_FOUND' };

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return { ok: false, reason: 'INVALID_CURRENT_PASSWORD' };
    }

    const nextHash = hashPassword(newPassword);
    await query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 AND organization_id = $3',
      [nextHash, instructorId, organizationId]
    );
    return { ok: true };
  },
};
