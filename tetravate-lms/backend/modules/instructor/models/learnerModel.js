import { query } from '../../../config/db.js';

function deriveCompletionStatus(progress) {
  const pct = Number(progress) || 0;
  if (pct >= 100) return 'COMPLETED';
  if (pct > 0) return 'IN_PROGRESS';
  return 'NOT_STARTED';
}

function evaluateRisk(progress) {
  const pct = Number(progress) || 0;
  if (pct < 25) {
    return {
      isAtRisk: true,
      riskReason: 'Low course progress (< 25%)',
    };
  }
  return { isAtRisk: false, riskReason: null };
}

export const learnerModel = {
  /**
   * Summary counts scoped strictly to courses owned by instructorId in organizationId.
   * Uses COUNT(DISTINCT e.user_id) so learners enrolled in multiple courses are counted once.
   */
  async getSummary(instructorId, organizationId) {
    const sql = `
      SELECT
        COUNT(DISTINCT e.user_id) AS "uniqueLearners",
        COUNT(e.id) AS "totalEnrollments",
        COUNT(e.id) FILTER (WHERE e.progress >= 100) AS "completedEnrollments",
        COUNT(e.id) FILTER (WHERE e.progress > 0 AND e.progress < 100) AS "inProgressEnrollments",
        COUNT(e.id) FILTER (WHERE e.progress = 0) AS "notStartedEnrollments",
        COUNT(DISTINCT e.user_id) FILTER (WHERE e.progress < 25) AS "atRiskLearners"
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
    };
  },

  /**
   * List enrollments for learners in courses taught by instructorId within organizationId.
   * Supports search (name/email), courseId, derived status, and sorting.
   */
  async findEnrolledLearners(instructorId, organizationId, { search, courseId, status, sort } = {}) {
    const conditions = [
      'c.instructor_id = $1',
      'c.organization_id = $2',
      'e.organization_id = $2',
      'u.organization_id = $2',
    ];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (search && search.trim()) {
      conditions.push(
        `(u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx} OR CONCAT(u.first_name, ' ', u.last_name) ILIKE $${idx} OR u.email ILIKE $${idx})`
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
    } else if (status === 'AT_RISK') {
      conditions.push('e.progress < 25');
    }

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
    return res.rows.map((row) => {
      const progress = Number(row.progress) || 0;
      const risk = evaluateRisk(progress);
      return {
        ...row,
        progress,
        completionStatus: deriveCompletionStatus(progress),
        isAtRisk: risk.isAtRisk,
        riskReason: risk.riskReason,
      };
    });
  },

  /**
   * Fetch a learner's authorized profile & enrollments ONLY for courses taught by instructorId
   * within organizationId. Never exposes password_hash or unrelated org/course data.
   */
  async findAuthorizedLearnerDetails(learnerId, instructorId, organizationId) {
    const profileSql = `
      SELECT DISTINCT
        u.id,
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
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
    `;

    const profileRes = await query(profileSql, [learnerId, instructorId, organizationId]);
    if (!profileRes.rows[0]) return null;

    const enrollmentsSql = `
      SELECT
        e.id AS "enrollmentId",
        c.id AS "courseId",
        c.title AS "courseTitle",
        c.category AS "courseCategory",
        c.status AS "courseStatus",
        e.progress,
        e.enrolled_at AS "enrolledAt"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      WHERE e.user_id = $1
        AND c.instructor_id = $2
        AND c.organization_id = $3
        AND e.organization_id = $3
      ORDER BY e.enrolled_at DESC
    `;

    const enrollRes = await query(enrollmentsSql, [learnerId, instructorId, organizationId]);
    const enrollments = enrollRes.rows.map((row) => {
      const progress = Number(row.progress) || 0;
      const risk = evaluateRisk(progress);
      return {
        ...row,
        progress,
        completionStatus: deriveCompletionStatus(progress),
        isAtRisk: risk.isAtRisk,
        riskReason: risk.riskReason,
      };
    });

    return {
      learner: profileRes.rows[0],
      enrollments,
    };
  },
};
