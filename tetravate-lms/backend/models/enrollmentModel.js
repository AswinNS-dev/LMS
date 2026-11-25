import { query } from '../config/db.js';

export const enrollmentModel = {
  async findByUserAndOrganization(userId, organizationId) {
    const sql = `
      SELECT
        e.id,
        e.user_id AS "userId",
        e.course_id AS "courseId",
        e.organization_id AS "organizationId",
        e.progress,
        e.enrolled_at AS "enrolledAt",
        c.title AS "courseTitle",
        c.category,
        c.duration,
        c.status AS "courseStatus"
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      WHERE e.user_id = $1 AND e.organization_id = $2
      ORDER BY e.enrolled_at DESC
    `;
    const result = await query(sql, [userId, organizationId]);
    return result.rows;
  },

  async enroll({ userId, courseId, organizationId }) {
    const sql = `
      INSERT INTO enrollments (user_id, course_id, organization_id)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, course_id) DO NOTHING
      RETURNING id, user_id AS "userId", course_id AS "courseId", progress, enrolled_at AS "enrolledAt"
    `;
    const result = await query(sql, [userId, courseId, organizationId]);
    return result.rows[0] || null;
  },
};
