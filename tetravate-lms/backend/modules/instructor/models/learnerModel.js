import { query, getDbMode } from '../../../config/db.js';

function deriveCompletionStatus(progress) {
  const pct = Number(progress) || 0;
  if (pct >= 100) return 'COMPLETED';
  if (pct > 0) return 'IN_PROGRESS';
  return 'NOT_STARTED';
}

/**
 * Explicit, data-backed At-Risk evaluation rule.
 * Primary rule (preserved): course progress < 25%.
 * Supporting rules ONLY trigger when real database records exist (never on missing/unavailable data).
 */
export function evaluateLearnerRisk({
  progress,
  averageAssignmentPct = null,
  gradedAssignmentCount = 0,
  missedOverdueCount = 0,
  averageQuizPct = null,
  gradedQuizCount = 0,
  attendancePct = null,
  attendanceSessionCount = 0,
}) {
  const indicators = [];
  const pct = Number(progress) || 0;

  if (pct < 25) {
    indicators.push(`Course progress below 25% (${Math.round(pct)}%)`);
  }
  if (gradedAssignmentCount > 0 && averageAssignmentPct !== null && averageAssignmentPct < 50) {
    indicators.push(`Low assignment average (${Math.round(averageAssignmentPct)}% < 50%)`);
  }
  if (missedOverdueCount >= 2) {
    indicators.push(`${missedOverdueCount} overdue assignments without submission`);
  }
  if (gradedQuizCount > 0 && averageQuizPct !== null && averageQuizPct < 50) {
    indicators.push(`Low quiz average (${Math.round(averageQuizPct)}% < 50%)`);
  }
  if (attendanceSessionCount >= 2 && attendancePct !== null && attendancePct < 60) {
    indicators.push(`Low attendance (${Math.round(attendancePct)}% < 60%)`);
  }

  return {
    isAtRisk: indicators.length > 0,
    riskIndicators: indicators,
    riskReason: indicators.join(' · ') || null,
  };
}

function buildMetricsJoinSql() {
  return `
    LEFT JOIN LATERAL (
      SELECT
        COUNT(DISTINCT s.assignment_id) FILTER (WHERE s.id IS NOT NULL) AS submitted_assignments,
        COUNT(ev.id) FILTER (WHERE ev.action = 'GRADED' AND a.max_marks > 0) AS graded_assignment_count,
        ROUND(AVG(CASE WHEN ev.action = 'GRADED' AND a.max_marks > 0 THEN (ev.marks_awarded / a.max_marks) * 100 ELSE NULL END), 2) AS avg_asg_pct,
        MAX(s.submitted_at) AS last_sub_at
      FROM assignment_submissions s
      INNER JOIN assignments a ON s.assignment_id = a.id AND a.organization_id = $2
      LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id AND ev.is_latest = TRUE
      WHERE s.learner_id = u.id
        AND s.course_id = c.id
        AND s.organization_id = $2
    ) asg_m ON TRUE
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*) AS total_published_assignments,
        COUNT(*) FILTER (
          WHERE a.due_date < NOW()
            AND NOT EXISTS (
              SELECT 1 FROM assignment_submissions sub
              WHERE sub.assignment_id = a.id AND sub.learner_id = u.id AND sub.organization_id = $2
            )
        ) AS missed_overdue_count
      FROM assignments a
      WHERE a.course_id = c.id
        AND a.organization_id = $2
        AND a.status = 'PUBLISHED'
    ) asg_due ON TRUE
    LEFT JOIN LATERAL (
      SELECT
        COUNT(DISTINCT qa.quiz_id) AS attempted_quizzes,
        COUNT(*) FILTER (WHERE qa.status IN ('AUTO_GRADED', 'GRADED') AND q.total_marks > 0) AS graded_quiz_count,
        ROUND(AVG(CASE WHEN qa.status IN ('AUTO_GRADED', 'GRADED') AND q.total_marks > 0 THEN (qa.final_marks / q.total_marks) * 100 ELSE NULL END), 2) AS avg_quiz_pct,
        MAX(COALESCE(qa.submitted_at, qa.started_at)) AS last_quiz_at
      FROM quiz_attempts qa
      INNER JOIN quizzes q ON qa.quiz_id = q.id AND q.organization_id = $2
      WHERE qa.learner_id = u.id
        AND qa.course_id = c.id
        AND qa.organization_id = $2
    ) qz_m ON TRUE
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*) AS att_sessions,
        ROUND(100.0 * COUNT(*) FILTER (WHERE ar.status IN ('PRESENT', 'LATE')) / NULLIF(COUNT(*), 0), 2) AS att_pct,
        MAX(ar.marked_at) AS last_att_at
      FROM attendance_records ar
      INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
      WHERE ar.learner_id = u.id
        AND ar.course_id = c.id
        AND ar.organization_id = $2
        AND cs.status <> 'CANCELLED'
    ) att_m ON TRUE
    LEFT JOIN LATERAL (
      SELECT
        MAX(COALESCE(lp.completed_at, lp.last_accessed_at)) AS last_lesson_at
      FROM lesson_progress lp
      WHERE lp.user_id = u.id
        AND lp.course_id = c.id
        AND lp.organization_id = $2
    ) lp_m ON TRUE
  `;
}

function mapLearnerMetricRow(row) {
  const progress = Number(row.progress) || 0;
  const averageAssignmentPct =
    row.averageAssignmentPct !== null && row.averageAssignmentPct !== undefined
      ? Number(row.averageAssignmentPct)
      : null;
  const averageQuizPct =
    row.averageQuizPct !== null && row.averageQuizPct !== undefined
      ? Number(row.averageQuizPct)
      : null;
  const attendancePct =
    row.attendancePct !== null && row.attendancePct !== undefined
      ? Number(row.attendancePct)
      : null;

  const gradedAssignmentCount = parseInt(row.gradedAssignmentCount, 10) || 0;
  const missedOverdueCount = parseInt(row.missedOverdueCount, 10) || 0;
  const gradedQuizCount = parseInt(row.gradedQuizCount, 10) || 0;
  const attendanceSessionCount = parseInt(row.attendanceSessionCount, 10) || 0;

  const risk = evaluateLearnerRisk({
    progress,
    averageAssignmentPct,
    gradedAssignmentCount,
    missedOverdueCount,
    averageQuizPct,
    gradedQuizCount,
    attendancePct,
    attendanceSessionCount,
  });

  return {
    enrollmentId: row.enrollmentId,
    learnerId: row.learnerId,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    avatarUrl: row.avatarUrl || null,
    userStatus: row.userStatus || 'ACTIVE',
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    courseStatus: row.courseStatus,
    enrollmentStatus: row.enrollmentStatus || 'ACTIVE',
    progress,
    enrolledAt: row.enrolledAt,
    completionStatus: deriveCompletionStatus(progress),
    submittedAssignments: parseInt(row.submittedAssignments, 10) || 0,
    totalAssignments: parseInt(row.totalAssignments, 10) || 0,
    averageAssignmentPct,
    missedOverdueCount,
    attemptedQuizzes: parseInt(row.attemptedQuizzes, 10) || 0,
    averageQuizPct,
    attendanceSessionCount,
    attendancePct,
    lastActivityAt: row.lastActivityAt || null,
    ...risk,
  };
}

export const learnerModel = {
  /**
   * Summary counts scoped strictly to active enrollments in courses owned by instructorId in organizationId.
   */
  async getSummary(instructorId, organizationId) {
    if (getDbMode() === 'sqlite') {
      const sql = `
        SELECT
          COUNT(DISTINCT e.user_id) AS "uniqueLearners",
          COUNT(e.id) AS "totalEnrollments",
          SUM(CASE WHEN e.progress >= 100 THEN 1 ELSE 0 END) AS "completedEnrollments",
          SUM(CASE WHEN e.progress > 0 AND e.progress < 100 THEN 1 ELSE 0 END) AS "inProgressEnrollments",
          SUM(CASE WHEN e.progress = 0 THEN 1 ELSE 0 END) AS "notStartedEnrollments",
          COUNT(DISTINCT CASE WHEN e.progress < 25 THEN e.user_id ELSE NULL END) AS "atRiskLearners",
          ROUND(AVG(e.progress), 1) AS "averageProgress"
        FROM enrollments e
        INNER JOIN courses c ON e.course_id = c.id
        INNER JOIN users u ON e.user_id = u.id
        WHERE c.instructor_id = $1
          AND c.organization_id = $2
          AND e.organization_id = $2
          AND u.organization_id = $2
      `;
      const res = await query(sql, [instructorId, organizationId]);
      const row = res.rows[0] || {};
      return {
        uniqueLearners: parseInt(row.uniqueLearners, 10) || 0,
        totalEnrollments: parseInt(row.totalEnrollments, 10) || 0,
        completedEnrollments: parseInt(row.completedEnrollments, 10) || 0,
        inProgressEnrollments: parseInt(row.inProgressEnrollments, 10) || 0,
        notStartedEnrollments: parseInt(row.notStartedEnrollments, 10) || 0,
        atRiskLearners: parseInt(row.atRiskLearners, 10) || 0,
        averageProgress: row.averageProgress !== null && row.averageProgress !== undefined ? Number(row.averageProgress) : null,
      };
    }

    const activeRows = await this.findEnrolledLearners(instructorId, organizationId, {
      enrollmentStatus: 'ACTIVE',
    });

    const uniqueLearnersSet = new Set();
    const atRiskLearnersSet = new Set();
    let completedEnrollments = 0;
    let inProgressEnrollments = 0;
    let notStartedEnrollments = 0;
    let progressSum = 0;

    for (const r of activeRows) {
      uniqueLearnersSet.add(r.learnerId);
      progressSum += r.progress;
      if (r.completionStatus === 'COMPLETED') completedEnrollments += 1;
      else if (r.completionStatus === 'IN_PROGRESS') inProgressEnrollments += 1;
      else notStartedEnrollments += 1;

      if (r.isAtRisk) atRiskLearnersSet.add(r.learnerId);
    }

    const totalEnrollments = activeRows.length;
    return {
      uniqueLearners: uniqueLearnersSet.size,
      totalEnrollments,
      completedEnrollments,
      inProgressEnrollments,
      notStartedEnrollments,
      atRiskLearners: atRiskLearnersSet.size,
      averageProgress:
        totalEnrollments > 0 ? Math.round((progressSum / totalEnrollments) * 10) / 10 : null,
    };
  },

  /**
   * List enrollments for learners in courses taught by instructorId within organizationId.
   * Defaults to ACTIVE enrollments so removed enrollments are never mixed into active rosters.
   */
  async findEnrolledLearners(
    instructorId,
    organizationId,
    {
      search,
      courseId,
      status = 'ALL',
      enrollmentStatus = 'ACTIVE',
      progressRange = 'ALL',
      riskFilter = 'ALL',
      sort = 'date_desc',
    } = {}
  ) {
    const isSqlite = getDbMode() === 'sqlite';
    const conditions = [
      'c.instructor_id = $1',
      'c.organization_id = $2',
      'e.organization_id = $2',
      'u.organization_id = $2',
    ];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (!isSqlite) {
      if (enrollmentStatus === 'ACTIVE' || !enrollmentStatus) {
        conditions.push("e.status = 'ACTIVE'");
      } else if (enrollmentStatus === 'REMOVED') {
        conditions.push("e.status = 'REMOVED'");
      }
    }

    if (search && search.trim()) {
      conditions.push(
        isSqlite
          ? `(LOWER(u.first_name) LIKE LOWER($${idx}) OR LOWER(u.last_name) LIKE LOWER($${idx}) OR LOWER(u.first_name || ' ' || u.last_name) LIKE LOWER($${idx}) OR LOWER(u.email) LIKE LOWER($${idx}))`
          : `(u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx} OR CONCAT(u.first_name, ' ', u.last_name) ILIKE $${idx} OR u.email ILIKE $${idx})`
      );
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    if (courseId && courseId !== 'ALL') {
      conditions.push(`c.id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }

    if (status === 'COMPLETED') {
      conditions.push('e.progress >= 100');
    } else if (status === 'IN_PROGRESS') {
      conditions.push('e.progress > 0 AND e.progress < 100');
    } else if (status === 'NOT_STARTED') {
      conditions.push('e.progress = 0');
    }

    if (progressRange === 'BELOW_25') {
      conditions.push('e.progress < 25');
    } else if (progressRange === '25_TO_74') {
      conditions.push('e.progress >= 25 AND e.progress < 75');
    } else if (progressRange === '75_TO_99') {
      conditions.push('e.progress >= 75 AND e.progress < 100');
    } else if (progressRange === '100') {
      conditions.push('e.progress >= 100');
    }

    if (isSqlite) {
      const sortMap = {
        name_asc: 'u.first_name ASC, u.last_name ASC',
        name_desc: 'u.first_name DESC, u.last_name DESC',
        date_asc: 'e.enrolled_at ASC',
        date_desc: 'e.enrolled_at DESC',
        progress_desc: 'e.progress DESC, u.first_name ASC',
        progress_asc: 'e.progress ASC, u.first_name ASC',
      };
      const orderBy = sortMap[sort] || sortMap.date_desc;

      const sql = `
        SELECT
          e.id AS "enrollmentId",
          u.id AS "learnerId",
          u.first_name AS "firstName",
          u.last_name AS "lastName",
          u.email,
          c.id AS "courseId",
          c.title AS "courseTitle",
          c.status AS "courseStatus",
          e.progress,
          e.enrolled_at AS "enrolledAt"
        FROM enrollments e
        INNER JOIN courses c ON e.course_id = c.id
        INNER JOIN users u ON e.user_id = u.id
        WHERE ${conditions.join(' AND ')}
        ORDER BY ${orderBy}
      `;
      const res = await query(sql, params);
      let rows = res.rows.map((r) => mapLearnerMetricRow(r));
      if (status === 'AT_RISK' || riskFilter === 'AT_RISK') {
        rows = rows.filter((r) => r.isAtRisk);
      } else if (riskFilter === 'ON_TRACK') {
        rows = rows.filter((r) => !r.isAtRisk);
      }
      return rows;
    }

    const sortMap = {
      name_asc: 'u.first_name ASC, u.last_name ASC',
      name_desc: 'u.first_name DESC, u.last_name DESC',
      date_asc: 'e.enrolled_at ASC',
      date_desc: 'e.enrolled_at DESC',
      progress_desc: 'e.progress DESC, u.first_name ASC',
      progress_asc: 'e.progress ASC, u.first_name ASC',
      activity_desc: '"lastActivityAt" DESC NULLS LAST, e.enrolled_at DESC',
    };
    const orderBy = sortMap[sort] || sortMap.date_desc;

    const sql = `
      SELECT
        e.id AS "enrollmentId",
        u.id AS "learnerId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
        u.avatar_url AS "avatarUrl",
        u.status AS "userStatus",
        c.id AS "courseId",
        c.title AS "courseTitle",
        c.status AS "courseStatus",
        e.status AS "enrollmentStatus",
        e.progress,
        e.enrolled_at AS "enrolledAt",
        COALESCE(asg_m.submitted_assignments, 0) AS "submittedAssignments",
        COALESCE(asg_due.total_published_assignments, 0) AS "totalAssignments",
        asg_m.graded_assignment_count AS "gradedAssignmentCount",
        asg_m.avg_asg_pct AS "averageAssignmentPct",
        COALESCE(asg_due.missed_overdue_count, 0) AS "missedOverdueCount",
        COALESCE(qz_m.attempted_quizzes, 0) AS "attemptedQuizzes",
        qz_m.graded_quiz_count AS "gradedQuizCount",
        qz_m.avg_quiz_pct AS "averageQuizPct",
        COALESCE(att_m.att_sessions, 0) AS "attendanceSessionCount",
        att_m.att_pct AS "attendancePct",
        NULLIF(
          GREATEST(
            COALESCE(asg_m.last_sub_at, '-infinity'::timestamptz),
            COALESCE(qz_m.last_quiz_at, '-infinity'::timestamptz),
            COALESCE(att_m.last_att_at, '-infinity'::timestamptz),
            COALESCE(lp_m.last_lesson_at, '-infinity'::timestamptz)
          ),
          '-infinity'::timestamptz
        ) AS "lastActivityAt"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      INNER JOIN users u ON e.user_id = u.id
      ${buildMetricsJoinSql()}
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `;

    const res = await query(sql, params);
    let rows = res.rows.map(mapLearnerMetricRow);

    if (status === 'AT_RISK' || riskFilter === 'AT_RISK') {
      rows = rows.filter((r) => r.isAtRisk);
    } else if (riskFilter === 'ON_TRACK') {
      rows = rows.filter((r) => !r.isAtRisk);
    }

    return rows;
  },

  /**
   * Fetch an authorized learner profile + real enrollments, lesson progress, assignments,
   * assessments, attendance, and genuine activity timeline within instructor scope.
   */
  async findAuthorizedLearnerDetails(learnerId, instructorId, organizationId) {
    const isSqlite = getDbMode() === 'sqlite';

    const profileSql = `
      SELECT DISTINCT
        u.id,
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
        ${isSqlite ? 'NULL AS "avatarUrl", \'ACTIVE\' AS "userStatus",' : 'u.avatar_url AS "avatarUrl", u.status AS "userStatus",'}
        u.created_at AS "joinedAt",
        o.name AS "organizationName"
      FROM users u
      INNER JOIN organizations o ON u.organization_id = o.id
      INNER JOIN enrollments e ON e.user_id = u.id
      INNER JOIN courses c ON e.course_id = c.id
      WHERE u.id = $1
        AND u.organization_id = $3
        AND e.organization_id = $3
        AND c.organization_id = $3
        AND c.instructor_id = $2
        ${isSqlite ? '' : "AND e.status = 'ACTIVE'"}
    `;

    const profileRes = await query(profileSql, [learnerId, instructorId, organizationId]);
    if (!profileRes.rows[0]) return null;

    if (isSqlite) {
      const enrollRes = await query(
        `SELECT
           e.id AS "enrollmentId", c.id AS "courseId", c.title AS "courseTitle",
           c.category AS "courseCategory", c.status AS "courseStatus",
           e.progress, e.enrolled_at AS "enrolledAt"
         FROM enrollments e
         INNER JOIN courses c ON e.course_id = c.id
         WHERE e.user_id = $1 AND c.instructor_id = $2 AND c.organization_id = $3 AND e.organization_id = $3
         ORDER BY e.enrolled_at DESC`,
        [learnerId, instructorId, organizationId]
      );
      const enrollments = enrollRes.rows.map((r) => ({
        ...mapLearnerMetricRow({ ...r, learnerId, firstName: '', lastName: '', email: '' }),
        courseCategory: r.courseCategory,
        lessonProgress: {
          completedLessons: 0,
          inProgressLessons: 0,
          trackedLessonTotal: 0,
          instructorModulesCount: 0,
          instructorLessonsCount: 0,
          lessonTrackingAvailable: false,
        },
      }));
      return {
        learner: profileRes.rows[0],
        enrollments,
        assignments: [],
        assessments: [],
        attendance: { summary: { totalSessions: 0, presentCount: 0, absentCount: 0, lateCount: 0, excusedCount: 0, attendancePercentage: null }, records: [] },
        activity: [],
      };
    }

    const enrollmentsSql = `
      SELECT
        e.id AS "enrollmentId",
        u.id AS "learnerId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
        c.id AS "courseId",
        c.title AS "courseTitle",
        c.category AS "courseCategory",
        c.level AS "courseLevel",
        c.duration AS "courseDuration",
        c.status AS "courseStatus",
        e.status AS "enrollmentStatus",
        e.progress,
        e.enrolled_at AS "enrolledAt",
        COALESCE(asg_m.submitted_assignments, 0) AS "submittedAssignments",
        COALESCE(asg_due.total_published_assignments, 0) AS "totalAssignments",
        asg_m.graded_assignment_count AS "gradedAssignmentCount",
        asg_m.avg_asg_pct AS "averageAssignmentPct",
        COALESCE(asg_due.missed_overdue_count, 0) AS "missedOverdueCount",
        COALESCE(qz_m.attempted_quizzes, 0) AS "attemptedQuizzes",
        qz_m.graded_quiz_count AS "gradedQuizCount",
        qz_m.avg_quiz_pct AS "averageQuizPct",
        COALESCE(att_m.att_sessions, 0) AS "attendanceSessionCount",
        att_m.att_pct AS "attendancePct",
        NULLIF(
          GREATEST(
            COALESCE(asg_m.last_sub_at, '-infinity'::timestamptz),
            COALESCE(qz_m.last_quiz_at, '-infinity'::timestamptz),
            COALESCE(att_m.last_att_at, '-infinity'::timestamptz),
            COALESCE(lp_m.last_lesson_at, '-infinity'::timestamptz)
          ),
          '-infinity'::timestamptz
        ) AS "lastActivityAt",
        (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.course_id = c.id AND lp.organization_id = $2 AND lp.status = 'COMPLETED')::int AS "completedLessons",
        (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.course_id = c.id AND lp.organization_id = $2 AND lp.status = 'IN_PROGRESS')::int AS "inProgressLessons",
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.organization_id = $2)::int AS "trackedLessonTotal",
        (SELECT COUNT(*) FROM course_modules cm WHERE cm.course_id = c.id AND cm.organization_id = $2)::int AS "instructorModulesCount",
        (SELECT COUNT(*) FROM course_lessons cl WHERE cl.course_id = c.id AND cl.organization_id = $2)::int AS "instructorLessonsCount"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      INNER JOIN users u ON e.user_id = u.id
      ${buildMetricsJoinSql()}
      WHERE e.user_id = $3
        AND c.instructor_id = $1
        AND c.organization_id = $2
        AND e.organization_id = $2
        AND e.status = 'ACTIVE'
      ORDER BY e.enrolled_at DESC
    `;

    const enrollRes = await query(enrollmentsSql, [instructorId, organizationId, learnerId]);
    const enrollments = enrollRes.rows.map((r) => ({
      ...mapLearnerMetricRow(r),
      courseCategory: r.courseCategory,
      courseLevel: r.courseLevel,
      courseDuration: r.courseDuration,
      lessonProgress: {
        completedLessons: parseInt(r.completedLessons, 10) || 0,
        inProgressLessons: parseInt(r.inProgressLessons, 10) || 0,
        trackedLessonTotal: parseInt(r.trackedLessonTotal, 10) || 0,
        instructorModulesCount: parseInt(r.instructorModulesCount, 10) || 0,
        instructorLessonsCount: parseInt(r.instructorLessonsCount, 10) || 0,
        lessonTrackingAvailable: (parseInt(r.trackedLessonTotal, 10) || 0) > 0,
      },
    }));

    const [assignments, assessments, attendance, activity] = await Promise.all([
      this.findLearnerAssignments(learnerId, instructorId, organizationId),
      this.findLearnerAssessments(learnerId, instructorId, organizationId),
      this.findLearnerAttendance(learnerId, instructorId, organizationId),
      this.findLearnerActivity(learnerId, instructorId, organizationId),
    ]);

    return {
      learner: profileRes.rows[0],
      enrollments,
      assignments,
      assessments,
      attendance,
      activity,
    };
  },

  async findLearnerAssignments(learnerId, instructorId, organizationId) {
    if (getDbMode() === 'sqlite') return [];
    const sql = `
      SELECT
        a.id AS "assignmentId",
        a.title,
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        c.id AS "courseId",
        c.title AS "courseTitle",
        s.id AS "submissionId",
        s.attempt_number AS "attemptNumber",
        s.status AS "submissionStatus",
        s.is_late AS "isLate",
        s.submitted_at AS "submittedAt",
        s.result_published AS "resultPublished",
        s.published_at AS "publishedAt",
        ev.marks_awarded AS "marksAwarded",
        ev.feedback,
        ev.action AS "evaluationAction"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      INNER JOIN assignments a ON a.course_id = c.id AND a.organization_id = $3 AND a.status = 'PUBLISHED'
      LEFT JOIN LATERAL (
        SELECT sub.*
        FROM assignment_submissions sub
        WHERE sub.assignment_id = a.id
          AND sub.learner_id = $1
          AND sub.organization_id = $3
        ORDER BY sub.attempt_number DESC, sub.submitted_at DESC
        LIMIT 1
      ) s ON TRUE
      LEFT JOIN assignment_evaluations ev
        ON ev.submission_id = s.id AND ev.is_latest = TRUE
      WHERE e.user_id = $1
        AND e.organization_id = $3
        AND e.status = 'ACTIVE'
        AND c.instructor_id = $2
        AND c.organization_id = $3
      ORDER BY a.due_date DESC
    `;
    const res = await query(sql, [learnerId, instructorId, organizationId]);
    return res.rows.map((r) => ({
      ...r,
      maxMarks: Number(r.maxMarks),
      attemptNumber: r.attemptNumber !== null ? parseInt(r.attemptNumber, 10) : null,
      marksAwarded: r.marksAwarded !== null ? Number(r.marksAwarded) : null,
    }));
  },

  async findLearnerAssessments(learnerId, instructorId, organizationId) {
    if (getDbMode() === 'sqlite') return [];
    const sql = `
      SELECT
        q.id AS "quizId",
        q.title AS "quizTitle",
        q.total_marks AS "totalMarks",
        q.passing_percentage AS "passingPercentage",
        q.available_until AS "availableUntil",
        c.id AS "courseId",
        c.title AS "courseTitle",
        COALESCE(att_agg.attempt_count, 0)::int AS "attemptCount",
        latest.id AS "latestAttemptId",
        latest.attempt_number AS "latestAttemptNumber",
        latest.status AS "latestStatus",
        latest.started_at AS "startedAt",
        latest.submitted_at AS "submittedAt",
        latest.auto_marks AS "autoMarks",
        latest.manual_marks AS "manualMarks",
        latest.final_marks AS "finalMarks",
        latest.result_published AS "resultPublished",
        EXISTS (
          SELECT 1 FROM quiz_questions qq
          WHERE qq.quiz_id = q.id AND qq.organization_id = $3 AND qq.question_type = 'DESCRIPTIVE'
        ) AS "hasDescriptiveQuestions"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      INNER JOIN quizzes q ON q.course_id = c.id AND q.organization_id = $3 AND q.status = 'PUBLISHED'
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS attempt_count
        FROM quiz_attempts qa
        WHERE qa.quiz_id = q.id AND qa.learner_id = $1 AND qa.organization_id = $3
      ) att_agg ON TRUE
      LEFT JOIN LATERAL (
        SELECT qa.*
        FROM quiz_attempts qa
        WHERE qa.quiz_id = q.id AND qa.learner_id = $1 AND qa.organization_id = $3
        ORDER BY qa.attempt_number DESC, qa.started_at DESC
        LIMIT 1
      ) latest ON TRUE
      WHERE e.user_id = $1
        AND e.organization_id = $3
        AND e.status = 'ACTIVE'
        AND c.instructor_id = $2
        AND c.organization_id = $3
      ORDER BY q.created_at DESC
    `;
    const res = await query(sql, [learnerId, instructorId, organizationId]);
    return res.rows.map((r) => {
      const totalMarks = Number(r.totalMarks) || 0;
      const finalMarks = r.finalMarks !== null ? Number(r.finalMarks) : null;
      const isScored = ['AUTO_GRADED', 'GRADED'].includes(r.latestStatus);
      const pendingDescriptiveEvaluation = r.latestStatus === 'PENDING_EVALUATION';
      return {
        ...r,
        totalMarks,
        passingPercentage: Number(r.passingPercentage) || 0,
        autoMarks: r.autoMarks !== null ? Number(r.autoMarks) : null,
        manualMarks: r.manualMarks !== null ? Number(r.manualMarks) : null,
        finalMarks,
        percentage:
          isScored && totalMarks > 0 && finalMarks !== null
            ? Math.round((finalMarks / totalMarks) * 1000) / 10
            : null,
        isScored,
        pendingDescriptiveEvaluation,
      };
    });
  },

  async findLearnerAttendance(learnerId, instructorId, organizationId) {
    if (getDbMode() === 'sqlite') {
      return {
        summary: { totalSessions: 0, presentCount: 0, absentCount: 0, lateCount: 0, excusedCount: 0, attendancePercentage: null },
        records: [],
      };
    }

    const sql = `
      SELECT
        ar.id,
        ar.class_session_id AS "classSessionId",
        cs.title AS "classTitle",
        cs.start_time AS "startTime",
        cs.class_type AS "classType",
        ar.course_id AS "courseId",
        c.title AS "courseTitle",
        ar.status,
        ar.remarks,
        ar.marked_at AS "markedAt"
      FROM attendance_records ar
      INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
      INNER JOIN courses c ON ar.course_id = c.id
      INNER JOIN enrollments e ON e.id = ar.enrollment_id
      WHERE ar.learner_id = $1
        AND c.instructor_id = $2
        AND c.organization_id = $3
        AND ar.organization_id = $3
        AND e.status = 'ACTIVE'
        AND cs.status <> 'CANCELLED'
      ORDER BY cs.start_time DESC
    `;
    const res = await query(sql, [learnerId, instructorId, organizationId]);
    const records = res.rows;
    const total = records.length;
    const present = records.filter((r) => r.status === 'PRESENT').length;
    const absent = records.filter((r) => r.status === 'ABSENT').length;
    const late = records.filter((r) => r.status === 'LATE').length;
    const excused = records.filter((r) => r.status === 'EXCUSED').length;

    return {
      summary: {
        totalSessions: total,
        presentCount: present,
        absentCount: absent,
        lateCount: late,
        excusedCount: excused,
        attendancePercentage: total > 0 ? Math.round(((present + late) / total) * 1000) / 10 : null,
      },
      records: records.slice(0, 15),
    };
  },

  async findLearnerActivity(learnerId, instructorId, organizationId, limit = 20) {
    if (getDbMode() === 'sqlite') return [];
    const sql = `
      SELECT * FROM (
        SELECT
          e.id::text AS id,
          'ENROLLMENT' AS type,
          'Enrolled in course' AS title,
          c.title AS description,
          c.title AS "courseTitle",
          '/instructor/courses/' || c.id::text AS link,
          e.enrolled_at AS "occurredAt"
        FROM enrollments e
        INNER JOIN courses c ON e.course_id = c.id
        WHERE e.user_id = $1
          AND c.instructor_id = $2
          AND c.organization_id = $3
          AND e.organization_id = $3
          AND e.status = 'ACTIVE'

        UNION ALL

        SELECT
          lp.id::text AS id,
          'LESSON_COMPLETED' AS type,
          'Completed lesson' AS title,
          l.title AS description,
          c.title AS "courseTitle",
          '/instructor/courses/' || c.id::text || '/content' AS link,
          COALESCE(lp.completed_at, lp.last_accessed_at) AS "occurredAt"
        FROM lesson_progress lp
        INNER JOIN lessons l ON lp.lesson_id = l.id
        INNER JOIN courses c ON lp.course_id = c.id
        WHERE lp.user_id = $1
          AND c.instructor_id = $2
          AND c.organization_id = $3
          AND lp.organization_id = $3
          AND lp.status = 'COMPLETED'

        UNION ALL

        SELECT
          s.id::text AS id,
          CASE WHEN s.status = 'RESUBMITTED' OR s.attempt_number > 1 THEN 'ASSIGNMENT_RESUBMISSION' ELSE 'ASSIGNMENT_SUBMISSION' END AS type,
          CASE WHEN s.status = 'RESUBMITTED' OR s.attempt_number > 1 THEN 'Resubmitted assignment' ELSE 'Submitted assignment' END AS title,
          a.title || ' (Attempt #' || s.attempt_number || ')' AS description,
          c.title AS "courseTitle",
          '/instructor/submissions/' || s.id::text AS link,
          s.submitted_at AS "occurredAt"
        FROM assignment_submissions s
        INNER JOIN assignments a ON s.assignment_id = a.id
        INNER JOIN courses c ON s.course_id = c.id
        WHERE s.learner_id = $1
          AND c.instructor_id = $2
          AND c.organization_id = $3
          AND s.organization_id = $3

        UNION ALL

        SELECT
          qa.id::text AS id,
          CASE WHEN qa.submitted_at IS NOT NULL THEN 'ASSESSMENT_COMPLETED' ELSE 'QUIZ_ATTEMPT' END AS type,
          CASE WHEN qa.submitted_at IS NOT NULL THEN 'Completed assessment' ELSE 'Started quiz attempt' END AS title,
          q.title || ' (Attempt #' || qa.attempt_number || ')' AS description,
          c.title AS "courseTitle",
          '/instructor/attempts/' || qa.id::text AS link,
          COALESCE(qa.submitted_at, qa.started_at) AS "occurredAt"
        FROM quiz_attempts qa
        INNER JOIN quizzes q ON qa.quiz_id = q.id
        INNER JOIN courses c ON qa.course_id = c.id
        WHERE qa.learner_id = $1
          AND c.instructor_id = $2
          AND c.organization_id = $3
          AND qa.organization_id = $3

        UNION ALL

        SELECT
          ar.id::text AS id,
          'ATTENDANCE' AS type,
          'Class attendance: ' || ar.status AS title,
          cs.title AS description,
          c.title AS "courseTitle",
          '/instructor/classes/' || cs.id::text AS link,
          ar.marked_at AS "occurredAt"
        FROM attendance_records ar
        INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
        INNER JOIN courses c ON ar.course_id = c.id
        WHERE ar.learner_id = $1
          AND c.instructor_id = $2
          AND c.organization_id = $3
          AND ar.organization_id = $3
          AND cs.status <> 'CANCELLED'
      ) timeline
      ORDER BY "occurredAt" DESC
      LIMIT $4
    `;
    const res = await query(sql, [learnerId, instructorId, organizationId, limit]);
    return res.rows;
  },
};
