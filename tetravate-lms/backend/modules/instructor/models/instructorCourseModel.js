import { query } from '../../../config/db.js';

export const instructorCourseModel = {
  /**
   * List courses assigned to an instructor within their organization.
   * Supports optional search, status, and category filters via parameterized SQL.
   */
  async findAssignedCourses(instructorId, organizationId, { search, status, category } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (search && search.trim()) {
      conditions.push(`c.title ILIKE $${idx}`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    if (status && status !== 'ALL') {
      conditions.push(`c.status = $${idx}`);
      params.push(status);
      idx += 1;
    }

    if (category && category !== 'ALL') {
      conditions.push(`c.category = $${idx}`);
      params.push(category);
      idx += 1;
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
        c.organization_id AS "organizationId",
        c.instructor_id AS "instructorId",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        COUNT(DISTINCT e.id) AS "enrolledCount"
      FROM courses c
      LEFT JOIN enrollments e
        ON e.course_id = c.id AND e.organization_id = $2
      WHERE ${conditions.join(' AND ')}
      GROUP BY c.id
      ORDER BY c.updated_at DESC, c.created_at DESC
    `;

    const result = await query(sql, params);
    return result.rows.map((row) => ({
      ...row,
      enrolledCount: parseInt(row.enrolledCount, 10) || 0,
    }));
  },

  /**
   * Get status counts & distinct categories for the instructor's assigned courses.
   */
  async getCourseSummary(instructorId, organizationId) {
    const sql = `
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status = 'PUBLISHED') AS published,
        COUNT(*) FILTER (WHERE status = 'DRAFT') AS draft,
        COUNT(*) FILTER (WHERE status = 'ARCHIVED') AS archived,
        ARRAY_REMOVE(ARRAY_AGG(DISTINCT category), NULL) AS categories
      FROM courses
      WHERE instructor_id = $1 AND organization_id = $2
    `;
    const result = await query(sql, [instructorId, organizationId]);
    const row = result.rows[0] || {};
    return {
      total: parseInt(row.total, 10) || 0,
      published: parseInt(row.published, 10) || 0,
      draft: parseInt(row.draft, 10) || 0,
      archived: parseInt(row.archived, 10) || 0,
      categories: row.categories || [],
    };
  },

  /**
   * Find a single course strictly owned by instructorId within organizationId.
   */
  async findAssignedCourseById(courseId, instructorId, organizationId) {
    const sql = `
      SELECT
        c.id,
        c.title,
        c.description,
        c.category,
        c.duration,
        c.level,
        c.status,
        c.organization_id AS "organizationId",
        c.instructor_id AS "instructorId",
        CONCAT(u.first_name, ' ', u.last_name) AS "instructorName",
        u.email AS "instructorEmail",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        COUNT(DISTINCT e.id) AS "enrolledCount"
      FROM courses c
      INNER JOIN users u ON c.instructor_id = u.id
      LEFT JOIN enrollments e
        ON e.course_id = c.id AND e.organization_id = $3
      WHERE c.id = $1
        AND c.instructor_id = $2
        AND c.organization_id = $3
      GROUP BY c.id, u.first_name, u.last_name, u.email
    `;
    const result = await query(sql, [courseId, instructorId, organizationId]);
    if (!result.rows[0]) return null;
    return {
      ...result.rows[0],
      enrolledCount: parseInt(result.rows[0].enrolledCount, 10) || 0,
    };
  },
};
