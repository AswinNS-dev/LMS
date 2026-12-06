import { query } from '../../../config/db.js';
import { verifyPassword, hashPassword } from '../../../utils/auth.js';

function buildDateRangeClause(columnSql, startDate, endDate, params) {
  const clauses = [];
  if (startDate) {
    params.push(startDate);
    clauses.push(`${columnSql} >= $${params.length}::date`);
  }
  if (endDate) {
    params.push(endDate);
    clauses.push(`${columnSql} < ($${params.length}::date + INTERVAL '1 day')`);
  }
  return clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : '';
}

export const analyticsModel = {
  async getOverview(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const params = [instructorId, organizationId];
    let courseFilter = '';
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      courseFilter = `AND c.id = $${params.length}`;
    }

    const subDateFilter = buildDateRangeClause('s.submitted_at', startDate, endDate, params);
    const attDateFilter = buildDateRangeClause('qa.started_at', startDate, endDate, params);
    const clsDateFilter = buildDateRangeClause('cs.start_time', startDate, endDate, params);

    const sql = `
      WITH owned_courses AS (
        SELECT c.id, c.status
        FROM courses c
        WHERE c.instructor_id = $1 AND c.organization_id = $2 ${courseFilter}
      ),
      enr_agg AS (
        SELECT
          COUNT(DISTINCT e.user_id) AS total_learners,
          COUNT(*) AS total_enrollments,
          COUNT(*) FILTER (WHERE e.progress >= 100) AS completed_enrollments,
          ROUND(AVG(e.progress), 2) AS avg_progress,
          ROUND(100.0 * COUNT(*) FILTER (WHERE e.progress >= 100) / NULLIF(COUNT(*), 0), 2) AS completion_rate
        FROM enrollments e
        INNER JOIN owned_courses oc ON e.course_id = oc.id
        WHERE e.organization_id = $2 AND e.status = 'ACTIVE'
      ),
      asg_agg AS (
        SELECT COUNT(*) AS total_assignments
        FROM assignments a
        INNER JOIN owned_courses oc ON a.course_id = oc.id
        WHERE a.organization_id = $2 AND a.status <> 'ARCHIVED'
      ),
      asg_rate AS (
        SELECT
          COUNT(DISTINCT s.id) AS active_subs,
          COALESCE(SUM(ce.enr_cnt), 0) AS expected_subs
        FROM assignments a
        INNER JOIN owned_courses oc ON a.course_id = oc.id
        LEFT JOIN (
          SELECT course_id, COUNT(*)::int AS enr_cnt
          FROM enrollments
          WHERE organization_id = $2 AND status = 'ACTIVE'
          GROUP BY course_id
        ) ce ON ce.course_id = a.course_id
        LEFT JOIN assignment_submissions s
          ON s.assignment_id = a.id AND s.organization_id = $2 ${subDateFilter}
        WHERE a.organization_id = $2 AND a.status = 'PUBLISHED'
      ),
      sub_agg AS (
        SELECT
          COUNT(*) AS total_submissions,
          COUNT(*) FILTER (WHERE s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')) AS pending_evals,
          COUNT(*) FILTER (WHERE s.status = 'GRADED') AS graded_submissions
        FROM assignment_submissions s
        INNER JOIN owned_courses oc ON s.course_id = oc.id
        WHERE s.organization_id = $2 ${subDateFilter}
      ),
      quiz_agg AS (
        SELECT COUNT(*) AS total_quizzes
        FROM quizzes q
        INNER JOIN owned_courses oc ON q.course_id = oc.id
        WHERE q.organization_id = $2 AND q.status <> 'ARCHIVED'
      ),
      qatt_agg AS (
        SELECT
          COUNT(*) FILTER (WHERE qa.status <> 'IN_PROGRESS') AS total_attempts,
          ROUND(AVG(CASE WHEN q.total_marks > 0 AND qa.status IN ('AUTO_GRADED', 'GRADED') THEN (qa.final_marks / q.total_marks) * 100 ELSE NULL END), 2) AS avg_quiz_pct
        FROM quiz_attempts qa
        INNER JOIN quizzes q ON qa.quiz_id = q.id
        INNER JOIN owned_courses oc ON qa.course_id = oc.id
        WHERE qa.organization_id = $2 ${attDateFilter}
      ),
      att_agg AS (
        SELECT
          COUNT(DISTINCT cs.id) FILTER (WHERE cs.status <> 'CANCELLED') AS eligible_sessions,
          COUNT(ar.id) AS total_records,
          COUNT(ar.id) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) AS attended_records
        FROM class_sessions cs
        INNER JOIN owned_courses oc ON cs.course_id = oc.id
        LEFT JOIN attendance_records ar
          ON ar.class_session_id = cs.id
          AND ar.organization_id = $2
          AND cs.status <> 'CANCELLED'
        WHERE cs.organization_id = $2 ${clsDateFilter}
      )
      SELECT
        (SELECT COUNT(*) FROM owned_courses) AS "totalCourses",
        (SELECT COUNT(*) FROM owned_courses WHERE status = 'PUBLISHED') AS "publishedCourses",
        (SELECT total_learners FROM enr_agg) AS "totalLearners",
        (SELECT total_enrollments FROM enr_agg) AS "totalEnrollments",
        (SELECT completed_enrollments FROM enr_agg) AS "completedCourses",
        (SELECT completion_rate FROM enr_agg) AS "completionRate",
        (SELECT avg_progress FROM enr_agg) AS "averageProgress",
        (SELECT total_assignments FROM asg_agg) AS "totalAssignments",
        (SELECT CASE WHEN expected_subs > 0 THEN LEAST(100, ROUND((active_subs::numeric / expected_subs) * 100, 2)) ELSE NULL END FROM asg_rate) AS "assignmentSubmissionRate",
        (SELECT total_submissions FROM sub_agg) AS "totalSubmissions",
        (SELECT pending_evals FROM sub_agg) AS "pendingEvaluations",
        (SELECT graded_submissions FROM sub_agg) AS "gradedSubmissions",
        (SELECT total_quizzes FROM quiz_agg) AS "totalQuizzes",
        (SELECT total_attempts FROM qatt_agg) AS "totalQuizAttempts",
        (SELECT avg_quiz_pct FROM qatt_agg) AS "averageQuizScorePct",
        (SELECT eligible_sessions FROM att_agg) AS "eligibleSessions",
        (SELECT CASE WHEN total_records > 0 THEN ROUND((attended_records::numeric / total_records) * 100, 2) ELSE NULL END FROM att_agg) AS "averageAttendance"
    `;

    const res = await query(sql, params);
    const r = res.rows[0] || {};
    return {
      totalCourses: parseInt(r.totalCourses, 10) || 0,
      publishedCourses: parseInt(r.publishedCourses, 10) || 0,
      totalLearners: parseInt(r.totalLearners, 10) || 0,
      totalEnrollments: parseInt(r.totalEnrollments, 10) || 0,
      completedCourses: parseInt(r.completedCourses, 10) || 0,
      completionRate: r.completionRate !== null ? Number(r.completionRate) : null,
      averageProgress: r.averageProgress !== null ? Number(r.averageProgress) : null,
      totalAssignments: parseInt(r.totalAssignments, 10) || 0,
      assignmentSubmissionRate: r.assignmentSubmissionRate !== null ? Number(r.assignmentSubmissionRate) : null,
      totalSubmissions: parseInt(r.totalSubmissions, 10) || 0,
      pendingEvaluations: parseInt(r.pendingEvaluations, 10) || 0,
      gradedSubmissions: parseInt(r.gradedSubmissions, 10) || 0,
      totalQuizzes: parseInt(r.totalQuizzes, 10) || 0,
      totalQuizAttempts: parseInt(r.totalQuizAttempts, 10) || 0,
      averageQuizScorePct: r.averageQuizScorePct !== null ? Number(r.averageQuizScorePct) : null,
      eligibleSessions: parseInt(r.eligibleSessions, 10) || 0,
      averageAttendance: r.averageAttendance !== null ? Number(r.averageAttendance) : null,
    };
  },

  async getActivityTrends(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const params = [instructorId, organizationId];
    let courseFilter = '';
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      courseFilter = `AND c.id = $${params.length}`;
    }

    const subDateFilter = buildDateRangeClause('s.submitted_at', startDate, endDate, params);
    const qaDateFilter = buildDateRangeClause('qa.started_at', startDate, endDate, params);
    const clsDateFilter = buildDateRangeClause('cs.start_time', startDate, endDate, params);

    const sql = `
      WITH owned_courses AS (
        SELECT c.id FROM courses c
        WHERE c.instructor_id = $1 AND c.organization_id = $2 ${courseFilter}
      ),
      sub_days AS (
        SELECT DATE_TRUNC('week', s.submitted_at)::date AS period_start, COUNT(*)::int AS submissions
        FROM assignment_submissions s
        INNER JOIN owned_courses oc ON s.course_id = oc.id
        WHERE s.organization_id = $2 ${subDateFilter}
        GROUP BY 1
      ),
      qa_days AS (
        SELECT DATE_TRUNC('week', qa.started_at)::date AS period_start, COUNT(*)::int AS quiz_attempts
        FROM quiz_attempts qa
        INNER JOIN owned_courses oc ON qa.course_id = oc.id
        WHERE qa.organization_id = $2 AND qa.status <> 'IN_PROGRESS' ${qaDateFilter}
        GROUP BY 1
      ),
      att_days AS (
        SELECT DATE_TRUNC('week', cs.start_time)::date AS period_start,
               COUNT(ar.id) FILTER (WHERE ar.status IN ('PRESENT', 'LATE'))::int AS attended_count
        FROM class_sessions cs
        INNER JOIN owned_courses oc ON cs.course_id = oc.id
        LEFT JOIN attendance_records ar ON ar.class_session_id = cs.id AND ar.organization_id = $2
        WHERE cs.organization_id = $2 AND cs.status <> 'CANCELLED' ${clsDateFilter}
        GROUP BY 1
      ),
      all_periods AS (
        SELECT period_start FROM sub_days
        UNION
        SELECT period_start FROM qa_days
        UNION
        SELECT period_start FROM att_days
      )
      SELECT
        ap.period_start AS "periodStart",
        COALESCE(sd.submissions, 0) AS submissions,
        COALESCE(qd.quiz_attempts, 0) AS "quizAttempts",
        COALESCE(ad.attended_count, 0) AS "attendedCount"
      FROM all_periods ap
      LEFT JOIN sub_days sd ON sd.period_start = ap.period_start
      LEFT JOIN qa_days qd ON qd.period_start = ap.period_start
      LEFT JOIN att_days ad ON ad.period_start = ap.period_start
      ORDER BY ap.period_start ASC
      LIMIT 16
    `;
    const res = await query(sql, params);
    return res.rows;
  },

  async getCoursePerformance(instructorId, organizationId, { courseId, search, startDate, endDate } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2'];
    const params = [instructorId, organizationId];

    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      conditions.push(`c.id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`c.title ILIKE $${params.length}`);
    }

    const subDateFilter = buildDateRangeClause('s.submitted_at', startDate, endDate, params);
    const qaDateFilter = buildDateRangeClause('qa.started_at', startDate, endDate, params);
    const clsDateFilter = buildDateRangeClause('cs.start_time', startDate, endDate, params);

    const sql = `
      WITH enr AS (
        SELECT
          course_id,
          COUNT(DISTINCT user_id) AS enrolled_count,
          ROUND(AVG(progress), 2) AS avg_progress,
          ROUND(100.0 * COUNT(*) FILTER (WHERE progress >= 100) / NULLIF(COUNT(*), 0), 2) AS completion_pct
        FROM enrollments
        WHERE organization_id = $2 AND status = 'ACTIVE'
        GROUP BY course_id
      ),
      asg AS (
        SELECT
          a.course_id,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'PUBLISHED') AS published_assignments,
          COUNT(DISTINCT s.id) AS submission_count,
          ROUND(AVG(CASE WHEN a.max_marks > 0 AND ev.marks_awarded IS NOT NULL THEN (ev.marks_awarded / a.max_marks) * 100 ELSE NULL END), 2) AS avg_score
        FROM assignments a
        LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.organization_id = $2 ${subDateFilter}
        LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE AND ev.action = 'GRADED'
        WHERE a.organization_id = $2 AND a.status <> 'ARCHIVED'
        GROUP BY a.course_id
      ),
      qz AS (
        SELECT
          q.course_id,
          COUNT(DISTINCT qa.id) FILTER (WHERE qa.status <> 'IN_PROGRESS') AS attempt_count,
          ROUND(AVG(CASE WHEN q.total_marks > 0 AND qa.status IN ('AUTO_GRADED', 'GRADED') THEN (qa.final_marks / q.total_marks) * 100 ELSE NULL END), 2) AS avg_score
        FROM quizzes q
        LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.organization_id = $2 ${qaDateFilter}
        WHERE q.organization_id = $2 AND q.status <> 'ARCHIVED'
        GROUP BY q.course_id
      ),
      att AS (
        SELECT
          cs.course_id,
          ROUND(100.0 * COUNT(ar.id) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) / NULLIF(COUNT(ar.id), 0), 2) AS attendance_pct
        FROM class_sessions cs
        LEFT JOIN attendance_records ar ON ar.class_session_id = cs.id AND ar.organization_id = $2
        WHERE cs.organization_id = $2 AND cs.status <> 'CANCELLED' ${clsDateFilter}
        GROUP BY cs.course_id
      )
      SELECT
        c.id AS "courseId",
        c.title AS "courseName",
        c.status,
        COALESCE(enr.enrolled_count, 0) AS "enrolledLearners",
        enr.completion_pct AS "completionPercentage",
        enr.avg_progress AS "averageProgress",
        COALESCE(asg.published_assignments, 0) AS "publishedAssignments",
        COALESCE(asg.submission_count, 0) AS "assignmentSubmissions",
        CASE
          WHEN COALESCE(enr.enrolled_count, 0) > 0 AND COALESCE(asg.published_assignments, 0) > 0
          THEN LEAST(100, ROUND((COALESCE(asg.submission_count, 0)::numeric / (enr.enrolled_count * asg.published_assignments)) * 100, 2))
          ELSE NULL
        END AS "assignmentSubmissionRate",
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
      assignmentSubmissionRate: r.assignmentSubmissionRate !== null ? Number(r.assignmentSubmissionRate) : null,
      averageAssignmentScore: r.averageAssignmentScore !== null ? Number(r.averageAssignmentScore) : null,
      quizAttempts: parseInt(r.quizAttempts, 10) || 0,
      averageQuizScore: r.averageQuizScore !== null ? Number(r.averageQuizScore) : null,
      attendancePercentage: r.attendancePercentage !== null ? Number(r.attendancePercentage) : null,
    }));
  },

  async getLearnerPerformance(instructorId, organizationId, { courseId, learnerId, search, startDate, endDate } = {}) {
    const conditions = [
      'c.instructor_id = $1',
      'c.organization_id = $2',
      'e.organization_id = $2',
      'u.organization_id = $2',
      "e.status = 'ACTIVE'",
    ];
    const params = [instructorId, organizationId];

    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      conditions.push(`c.id = $${params.length}`);
    }
    if (learnerId && learnerId !== 'ALL') {
      params.push(learnerId);
      conditions.push(`u.id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(CONCAT(u.first_name, ' ', u.last_name) ILIKE $${params.length} OR u.email ILIKE $${params.length} OR c.title ILIKE $${params.length})`);
    }

    const subDateFilter = buildDateRangeClause('s.submitted_at', startDate, endDate, params);
    const qaDateFilter = buildDateRangeClause('qa.started_at', startDate, endDate, params);
    const clsDateFilter = buildDateRangeClause('cs.start_time', startDate, endDate, params);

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
        WHERE s.organization_id = $2 ${subDateFilter}
        GROUP BY s.learner_id, s.course_id
      ),
      qz_l AS (
        SELECT
          qa.learner_id,
          qa.course_id,
          COUNT(DISTINCT qa.quiz_id) FILTER (WHERE qa.status <> 'IN_PROGRESS') AS attempted_quizzes,
          ROUND(AVG(CASE WHEN q.total_marks > 0 AND qa.status IN ('AUTO_GRADED', 'GRADED') THEN (qa.final_marks / q.total_marks) * 100 ELSE NULL END), 2) AS avg_quiz_pct
        FROM quiz_attempts qa
        INNER JOIN quizzes q ON qa.quiz_id = q.id
        WHERE qa.organization_id = $2 ${qaDateFilter}
        GROUP BY qa.learner_id, qa.course_id
      ),
      att_l AS (
        SELECT
          ar.learner_id,
          ar.course_id,
          ROUND(100.0 * COUNT(*) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) / NULLIF(COUNT(*), 0), 2) AS attendance_pct
        FROM attendance_records ar
        INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
        WHERE ar.organization_id = $2 AND cs.status <> 'CANCELLED' ${clsDateFilter}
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
      const quizPct = r.averageQuizScore !== null ? Number(r.averageQuizScore) : null;
      const attPct = r.attendancePercentage !== null ? Number(r.attendancePercentage) : null;

      let category = 'ON_TRACK';
      if (
        progress < 25 ||
        (asgPct !== null && asgPct < 50) ||
        (quizPct !== null && quizPct < 50) ||
        (attPct !== null && attPct < 60)
      ) {
        category = 'AT_RISK';
      } else if (progress < 60 || (asgPct !== null && asgPct < 70) || (quizPct !== null && quizPct < 70)) {
        category = 'NEEDS_ATTENTION';
      }

      return {
        ...r,
        courseProgress: progress,
        assignmentsSubmitted: parseInt(r.assignmentsSubmitted, 10) || 0,
        averageAssignmentScore: asgPct,
        quizzesAttempted: parseInt(r.quizzesAttempted, 10) || 0,
        averageQuizScore: quizPct,
        attendancePercentage: attPct,
        performanceCategory: category,
      };
    });
  },

  async getAssignmentBreakdown(instructorId, organizationId, { courseId, startDate, endDate, search } = {}) {
    const params = [instructorId, organizationId];
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'a.organization_id = $2'];
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      conditions.push(`c.id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(a.title ILIKE $${params.length} OR c.title ILIKE $${params.length})`);
    }
    const subDateFilter = buildDateRangeClause('s.submitted_at', startDate, endDate, params);

    const sql = `
      WITH active_enr AS (
        SELECT course_id, COUNT(*)::int AS active_learners
        FROM enrollments
        WHERE organization_id = $2 AND status = 'ACTIVE'
        GROUP BY course_id
      )
      SELECT
        a.id AS "assignmentId",
        a.title,
        a.status,
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        c.id AS "courseId",
        c.title AS "courseTitle",
        COALESCE(ae.active_learners, 0) AS "enrolledLearners",
        COUNT(DISTINCT s.id)::int AS "submissionCount",
        COUNT(DISTINCT s.id) FILTER (WHERE s.is_late = TRUE OR s.status = 'LATE')::int AS "lateCount",
        COUNT(DISTINCT s.id) FILTER (WHERE s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED'))::int AS "pendingEvaluations",
        COUNT(DISTINCT s.id) FILTER (WHERE s.status = 'GRADED')::int AS "gradedCount",
        ROUND(AVG(CASE WHEN ev.is_latest = TRUE AND ev.action = 'GRADED' THEN ev.marks_awarded ELSE NULL END), 2) AS "averageMarks",
        ROUND(AVG(CASE WHEN a.max_marks > 0 AND ev.is_latest = TRUE AND ev.action = 'GRADED' THEN (ev.marks_awarded / a.max_marks) * 100 ELSE NULL END), 2) AS "averagePercentage"
      FROM assignments a
      INNER JOIN courses c ON a.course_id = c.id
      LEFT JOIN active_enr ae ON ae.course_id = c.id
      LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.organization_id = $2 ${subDateFilter}
      LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE
      WHERE ${conditions.join(' AND ')}
      GROUP BY a.id, c.id, ae.active_learners
      ORDER BY a.created_at DESC
    `;

    const res = await query(sql, params);
    return res.rows.map((r) => {
      const enrolled = r.enrolledLearners || 0;
      const subs = r.submissionCount || 0;
      return {
        ...r,
        maxMarks: Number(r.maxMarks) || 0,
        submissionRate: enrolled > 0 ? Math.min(100, Math.round((subs / enrolled) * 10000) / 100) : null,
        averageMarks: r.averageMarks !== null ? Number(r.averageMarks) : null,
        averagePercentage: r.averagePercentage !== null ? Number(r.averagePercentage) : null,
      };
    });
  },

  async getAssessmentAnalytics(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const params = [instructorId, organizationId];
    let courseFilter = '';
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      courseFilter = `AND c.id = $${params.length}`;
    }

    const subDateFilter = buildDateRangeClause('s.submitted_at', startDate, endDate, params);
    const qaDateFilter = buildDateRangeClause('qa.started_at', startDate, endDate, params);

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
        LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.organization_id = $2 ${subDateFilter}
        LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE
        WHERE a.organization_id = $2 AND a.status <> 'ARCHIVED'
      ),
      quiz_stats AS (
        SELECT
          COUNT(DISTINCT q.id) AS total_quizzes,
          COUNT(DISTINCT qa.id) FILTER (WHERE qa.status <> 'IN_PROGRESS') AS total_attempts,
          COUNT(DISTINCT qa.id) FILTER (WHERE qa.status = 'PENDING_EVALUATION') AS descriptive_pending,
          COUNT(DISTINCT qa.id) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')) AS graded_attempts,
          COUNT(DISTINCT qa.id) FILTER (
            WHERE qa.status IN ('AUTO_GRADED', 'GRADED') AND q.total_marks > 0 AND (qa.final_marks / q.total_marks) * 100 >= q.passing_percentage
          ) AS passed_attempts,
          ROUND(AVG(qa.final_marks) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')), 2) AS avg_quiz_marks,
          ROUND(100.0 * COUNT(DISTINCT qa.id) FILTER (
            WHERE qa.status IN ('AUTO_GRADED', 'GRADED') AND q.total_marks > 0 AND (qa.final_marks / q.total_marks) * 100 >= q.passing_percentage
          ) / NULLIF(COUNT(DISTINCT qa.id) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')), 0), 2) AS pass_rate
        FROM quizzes q
        INNER JOIN owned_courses oc ON q.course_id = oc.id
        LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.organization_id = $2 ${qaDateFilter}
        WHERE q.organization_id = $2 AND q.status <> 'ARCHIVED'
      )
      SELECT
        asg_stats.total_assignments AS "totalAssignments",
        asg_stats.submitted_assignments AS "submittedAssignments",
        asg_stats.pending_evaluations AS "pendingEvaluations",
        asg_stats.avg_asg_marks AS "averageAssignmentMarks",
        quiz_stats.total_quizzes AS "totalQuizzes",
        quiz_stats.total_attempts AS "quizAttempts",
        quiz_stats.descriptive_pending AS "descriptivePending",
        quiz_stats.graded_attempts AS "gradedAttempts",
        quiz_stats.passed_attempts AS "passedAttempts",
        quiz_stats.avg_quiz_marks AS "averageQuizMarks",
        quiz_stats.pass_rate AS "passRate"
      FROM asg_stats, quiz_stats
    `;
    const res = await query(sql, params);
    const r = res.rows[0] || {};
    const passRate = r.passRate !== null ? Number(r.passRate) : null;
    const gradedAttempts = parseInt(r.gradedAttempts, 10) || 0;
    const passedAttempts = parseInt(r.passedAttempts, 10) || 0;
    return {
      totalAssignments: parseInt(r.totalAssignments, 10) || 0,
      submittedAssignments: parseInt(r.submittedAssignments, 10) || 0,
      pendingEvaluations: parseInt(r.pendingEvaluations, 10) || 0,
      averageAssignmentMarks: r.averageAssignmentMarks !== null ? Number(r.averageAssignmentMarks) : null,
      totalQuizzes: parseInt(r.totalQuizzes, 10) || 0,
      quizAttempts: parseInt(r.quizAttempts, 10) || 0,
      descriptivePending: parseInt(r.descriptivePending, 10) || 0,
      gradedAttempts,
      passedAttempts,
      failedAttempts: Math.max(0, gradedAttempts - passedAttempts),
      averageQuizMarks: r.averageQuizMarks !== null ? Number(r.averageQuizMarks) : null,
      passRate,
      failureRate: passRate !== null ? Math.round((100 - passRate) * 100) / 100 : null,
    };
  },

  async getQuizBreakdown(instructorId, organizationId, { courseId, startDate, endDate, search } = {}) {
    const params = [instructorId, organizationId];
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'q.organization_id = $2'];
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      conditions.push(`c.id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(q.title ILIKE $${params.length} OR c.title ILIKE $${params.length})`);
    }
    const qaDateFilter = buildDateRangeClause('qa.started_at', startDate, endDate, params);

    const sql = `
      SELECT
        q.id AS "quizId",
        q.title,
        q.status,
        q.total_marks AS "totalMarks",
        q.passing_percentage AS "passingPercentage",
        c.id AS "courseId",
        c.title AS "courseTitle",
        COUNT(DISTINCT qa.id) FILTER (WHERE qa.status <> 'IN_PROGRESS')::int AS "attemptCount",
        COUNT(DISTINCT qa.id) FILTER (WHERE qa.status = 'PENDING_EVALUATION')::int AS "pendingEvaluation",
        COUNT(DISTINCT qa.id) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED'))::int AS "gradedCount",
        COUNT(DISTINCT qa.id) FILTER (
          WHERE qa.status IN ('AUTO_GRADED', 'GRADED') AND q.total_marks > 0 AND (qa.final_marks / q.total_marks) * 100 >= q.passing_percentage
        )::int AS "passedCount",
        ROUND(AVG(qa.final_marks) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED')), 2) AS "averageMarks",
        ROUND(AVG(CASE WHEN q.total_marks > 0 AND qa.status IN ('AUTO_GRADED', 'GRADED') THEN (qa.final_marks / q.total_marks) * 100 ELSE NULL END), 2) AS "averagePercentage"
      FROM quizzes q
      INNER JOIN courses c ON q.course_id = c.id
      LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.organization_id = $2 ${qaDateFilter}
      WHERE ${conditions.join(' AND ')}
      GROUP BY q.id, c.id
      ORDER BY q.created_at DESC
    `;

    const res = await query(sql, params);
    return res.rows.map((r) => {
      const graded = r.gradedCount || 0;
      const passed = r.passedCount || 0;
      return {
        ...r,
        totalMarks: Number(r.totalMarks) || 0,
        passingPercentage: Number(r.passingPercentage) || 0,
        passRate: graded > 0 ? Math.round((passed / graded) * 10000) / 100 : null,
        averageMarks: r.averageMarks !== null ? Number(r.averageMarks) : null,
        averagePercentage: r.averagePercentage !== null ? Number(r.averagePercentage) : null,
      };
    });
  },

  async getAttendanceAnalytics(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const params = [instructorId, organizationId];
    let courseFilter = '';
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      courseFilter = `AND c.id = $${params.length}`;
    }
    const clsDateFilter = buildDateRangeClause('cs.start_time', startDate, endDate, params);

    const sql = `
      WITH owned_sessions AS (
        SELECT cs.id, cs.course_id, cs.status
        FROM class_sessions cs
        INNER JOIN courses c ON cs.course_id = c.id
        WHERE c.instructor_id = $1 AND c.organization_id = $2 AND cs.organization_id = $2 ${courseFilter} ${clsDateFilter}
      )
      SELECT
        COUNT(DISTINCT os.id) FILTER (WHERE os.status <> 'CANCELLED') AS "totalSessions",
        COUNT(DISTINCT os.id) FILTER (WHERE os.status = 'CANCELLED') AS "cancelledSessions",
        COUNT(ar.id) AS "totalRecords",
        COUNT(ar.id) FILTER (WHERE ar.status = 'PRESENT')::int AS "presentCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'ABSENT')::int AS "absentCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'LATE')::int AS "lateCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'EXCUSED')::int AS "excusedCount",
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
      presentCount: parseInt(r.presentCount, 10) || 0,
      absentCount: parseInt(r.absentCount, 10) || 0,
      lateCount: parseInt(r.lateCount, 10) || 0,
      excusedCount: parseInt(r.excusedCount, 10) || 0,
      presentPercentage: r.presentPercentage !== null ? Number(r.presentPercentage) : null,
      absentPercentage: r.absentPercentage !== null ? Number(r.absentPercentage) : null,
      latePercentage: r.latePercentage !== null ? Number(r.latePercentage) : null,
      excusedPercentage: r.excusedPercentage !== null ? Number(r.excusedPercentage) : null,
    };
  },

  async getAttendanceByCourse(instructorId, organizationId, { courseId, startDate, endDate, search } = {}) {
    const params = [instructorId, organizationId];
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2'];
    if (courseId && courseId !== 'ALL') {
      params.push(courseId);
      conditions.push(`c.id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`c.title ILIKE $${params.length}`);
    }
    const clsDateFilter = buildDateRangeClause('cs.start_time', startDate, endDate, params);

    const sql = `
      SELECT
        c.id AS "courseId",
        c.title AS "courseTitle",
        COUNT(DISTINCT cs.id) FILTER (WHERE cs.status <> 'CANCELLED')::int AS "eligibleSessions",
        COUNT(DISTINCT cs.id) FILTER (WHERE cs.status = 'CANCELLED')::int AS "cancelledSessions",
        COUNT(ar.id)::int AS "totalRecords",
        COUNT(ar.id) FILTER (WHERE ar.status = 'PRESENT')::int AS "presentCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'LATE')::int AS "lateCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'ABSENT')::int AS "absentCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'EXCUSED')::int AS "excusedCount",
        ROUND(100.0 * COUNT(ar.id) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) / NULLIF(COUNT(ar.id), 0), 2) AS "attendancePercentage"
      FROM courses c
      LEFT JOIN class_sessions cs
        ON cs.course_id = c.id AND cs.organization_id = $2 ${clsDateFilter}
      LEFT JOIN attendance_records ar
        ON ar.class_session_id = cs.id AND ar.organization_id = $2 AND cs.status <> 'CANCELLED'
      WHERE ${conditions.join(' AND ')}
      GROUP BY c.id
      ORDER BY c.title ASC
    `;
    const res = await query(sql, params);
    return res.rows.map((r) => ({
      ...r,
      attendancePercentage: r.attendancePercentage !== null ? Number(r.attendancePercentage) : null,
    }));
  },

  // ─── Profile & Password ─────────────────────────────────────────────────────
  async getProfile(instructorId, organizationId) {
    const res = await query(
      `SELECT u.id, u.first_name AS "firstName", u.last_name AS "lastName",
              u.email, u.role, u.is_active AS "isActive",
              u.created_at AS "createdAt", u.updated_at AS "updatedAt",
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
                 email, role, is_active AS "isActive",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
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
