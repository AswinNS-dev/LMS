import { query } from '../../../config/db.js';

export const dashboardModel = {
  /**
   * Aggregate dashboard KPIs for a given instructor within their organization.
   * Single efficient query using CTEs so we hit the DB once.
   * All values are scoped to instructor_id + organization_id — never trusted from frontend.
   */
  async getKPIs(instructorId, organizationId) {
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
      )
      SELECT
        (SELECT COUNT(*) FROM instructor_courses)                                       AS "assignedCourses",
        (SELECT total_learners FROM enrolled)                                           AS "totalLearners",
        (SELECT COUNT(*) FROM instructor_courses WHERE status = 'PUBLISHED')            AS "activeCourses"
    `;
    const result = await query(sql, [instructorId, organizationId]);
    const row = result.rows[0] || {};
    return {
      assignedCourses: parseInt(row.assignedCourses, 10) || 0,
      totalLearners: parseInt(row.totalLearners, 10) || 0,
      activeCourses: parseInt(row.activeCourses, 10) || 0,
      pendingEvaluations: 0, // Will be populated from assignments table in Phase 5
    };
  },

  /**
   * Courses assigned to this instructor with their enrolled learner count.
   * Scoped to instructor_id + organization_id.
   */
  async getAssignedCourses(instructorId, organizationId) {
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
        COUNT(e.id)  AS "enrolledCount"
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
   * Recent enrollment activity for courses taught by this instructor.
   * Returns up to 10 events scoped to instructor + org.
   */
  async getRecentActivity(instructorId, organizationId) {
    const sql = `
      SELECT
        e.id,
        'ENROLLMENT'                             AS type,
        CONCAT(u.first_name, ' ', u.last_name)  AS actor,
        c.title                                  AS subject,
        e.enrolled_at                            AS "occurredAt"
      FROM enrollments e
      INNER JOIN courses c  ON e.course_id = c.id
      INNER JOIN users   u  ON e.user_id   = u.id
      WHERE c.instructor_id = $1
        AND c.organization_id = $2
        AND e.organization_id = $2
      ORDER BY e.enrolled_at DESC
      LIMIT 10
    `;
    const result = await query(sql, [instructorId, organizationId]);
    return result.rows;
  },
};
