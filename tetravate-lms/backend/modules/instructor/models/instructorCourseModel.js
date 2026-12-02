import { query, getDbMode } from '../../../config/db.js';

const SORT_CLAUSES = {
  updated_desc: 'c.updated_at DESC, c.created_at DESC',
  newest: 'c.created_at DESC',
  title_asc: 'LOWER(c.title) ASC, c.created_at DESC',
  learners_desc: '"enrolledCount" DESC, c.updated_at DESC',
};

export const instructorCourseModel = {
  /**
   * List courses assigned to an instructor within their organization.
   * Supports search, status, category, and allowlisted sorting via parameterized SQL.
   * Excludes REMOVED enrollments from active learner counts.
   */
  async findAssignedCourses(
    instructorId,
    organizationId,
    { search, status, category, sort = 'updated_desc' } = {}
  ) {
    const isSqlite = getDbMode() === 'sqlite';
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (search && search.trim()) {
      conditions.push(isSqlite ? `LOWER(c.title) LIKE LOWER($${idx})` : `c.title ILIKE $${idx}`);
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

    const orderBy = SORT_CLAUSES[sort] || SORT_CLAUSES.updated_desc;

    if (isSqlite) {
      const sql = `
        SELECT
          c.id,
          c.title,
          c.description,
          c.category,
          c.duration,
          c.level,
          c.status,
          c.course_code AS "courseCode",
          c.thumbnail_url AS "thumbnailUrl",
          c.organization_id AS "organizationId",
          c.instructor_id AS "instructorId",
          c.created_at AS "createdAt",
          c.updated_at AS "updatedAt",
          COUNT(DISTINCT e.id) AS "enrolledCount",
          (SELECT COUNT(*) FROM course_modules m WHERE m.course_id = c.id AND m.organization_id = $2) AS "moduleCount"
        FROM courses c
        LEFT JOIN enrollments e
          ON e.course_id = c.id AND e.organization_id = $2
        WHERE ${conditions.join(' AND ')}
        GROUP BY c.id
        ORDER BY ${orderBy}
      `;
      const result = await query(sql, params);
      return result.rows.map((row) => ({
        ...row,
        enrolledCount: parseInt(row.enrolledCount, 10) || 0,
        moduleCount: parseInt(row.moduleCount, 10) || 0,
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
        c.course_code AS "courseCode",
        c.thumbnail_url AS "thumbnailUrl",
        c.organization_id AS "organizationId",
        c.instructor_id AS "instructorId",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'ACTIVE') AS "enrolledCount",
        (SELECT COUNT(*) FROM course_modules m WHERE m.course_id = c.id AND m.organization_id = $2) AS "moduleCount"
      FROM courses c
      LEFT JOIN enrollments e
        ON e.course_id = c.id AND e.organization_id = $2
      WHERE ${conditions.join(' AND ')}
      GROUP BY c.id
      ORDER BY ${orderBy}
    `;

    const result = await query(sql, params);
    return result.rows.map((row) => ({
      ...row,
      enrolledCount: parseInt(row.enrolledCount, 10) || 0,
      moduleCount: parseInt(row.moduleCount, 10) || 0,
    }));
  },

  /**
   * Get status counts, active learner count & distinct categories for the instructor's courses.
   */
  async getCourseSummary(instructorId, organizationId) {
    if (getDbMode() === 'sqlite') {
      const res = await query(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END) AS published,
           SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS draft,
           SUM(CASE WHEN status = 'ARCHIVED' THEN 1 ELSE 0 END) AS archived
         FROM courses
         WHERE instructor_id = $1 AND organization_id = $2`,
        [instructorId, organizationId]
      );
      const catsRes = await query(
        'SELECT DISTINCT category FROM courses WHERE instructor_id = $1 AND organization_id = $2 AND category IS NOT NULL',
        [instructorId, organizationId]
      );
      const enrRes = await query(
        `SELECT COUNT(DISTINCT e.user_id) AS active_learners
         FROM enrollments e
         INNER JOIN courses c ON e.course_id = c.id
         WHERE c.instructor_id = $1 AND c.organization_id = $2 AND e.organization_id = $2`,
        [instructorId, organizationId]
      );
      const row = res.rows[0] || {};
      return {
        total: parseInt(row.total, 10) || 0,
        published: parseInt(row.published, 10) || 0,
        draft: parseInt(row.draft, 10) || 0,
        archived: parseInt(row.archived, 10) || 0,
        activeLearners: parseInt(enrRes.rows[0]?.active_learners, 10) || 0,
        categories: catsRes.rows.map((r) => r.category).filter(Boolean),
      };
    }

    const sql = `
      WITH owned AS (
        SELECT id, status, category
        FROM courses
        WHERE instructor_id = $1 AND organization_id = $2
      ),
      active_enr AS (
        SELECT COUNT(DISTINCT e.user_id) AS active_learners
        FROM enrollments e
        INNER JOIN owned o ON e.course_id = o.id
        WHERE e.organization_id = $2 AND e.status = 'ACTIVE'
      )
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status = 'PUBLISHED') AS published,
        COUNT(*) FILTER (WHERE status = 'DRAFT') AS draft,
        COUNT(*) FILTER (WHERE status = 'ARCHIVED') AS archived,
        (SELECT active_learners FROM active_enr) AS "activeLearners",
        ARRAY_REMOVE(ARRAY_AGG(DISTINCT category), NULL) AS categories
      FROM owned
    `;
    const result = await query(sql, [instructorId, organizationId]);
    const row = result.rows[0] || {};
    return {
      total: parseInt(row.total, 10) || 0,
      published: parseInt(row.published, 10) || 0,
      draft: parseInt(row.draft, 10) || 0,
      archived: parseInt(row.archived, 10) || 0,
      activeLearners: parseInt(row.activeLearners, 10) || 0,
      categories: (row.categories || []).filter(Boolean),
    };
  },

  /**
   * Find a single course strictly owned by instructorId within organizationId.
   */
  async findAssignedCourseById(courseId, instructorId, organizationId) {
    const isSqlite = getDbMode() === 'sqlite';
    const enrolledExpr = isSqlite
      ? 'COUNT(DISTINCT e.id) AS "enrolledCount"'
      : `COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'ACTIVE') AS "enrolledCount"`;
    const instructorNameExpr = isSqlite
      ? `(u.first_name || ' ' || u.last_name) AS "instructorName"`
      : `CONCAT(u.first_name, ' ', u.last_name) AS "instructorName"`;

    const sql = `
      SELECT
        c.id,
        c.title,
        c.description,
        c.category,
        c.duration,
        c.level,
        c.status,
        c.course_code AS "courseCode",
        c.thumbnail_url AS "thumbnailUrl",
        c.organization_id AS "organizationId",
        c.instructor_id AS "instructorId",
        ${instructorNameExpr},
        u.email AS "instructorEmail",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        ${enrolledExpr},
        (SELECT COUNT(*) FROM course_modules m WHERE m.course_id = c.id AND m.organization_id = $3) AS "moduleCount"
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
      moduleCount: parseInt(result.rows[0].moduleCount, 10) || 0,
    };
  },

  /**
   * Update editable details of a course owned by instructorId in organizationId.
   */
  async updateCourseDetails(
    courseId,
    instructorId,
    organizationId,
    { title, description, category, duration, level, thumbnailUrl }
  ) {
    const res = await query(
      `UPDATE courses
       SET title = $1,
           description = $2,
           category = $3,
           duration = $4,
           level = $5,
           thumbnail_url = $6,
           updated_at = NOW()
       WHERE id = $7
         AND instructor_id = $8
         AND organization_id = $9
       RETURNING id`,
      [title, description, category, duration, level, thumbnailUrl, courseId, instructorId, organizationId]
    );
    if (!res.rows[0]) return null;
    return this.findAssignedCourseById(courseId, instructorId, organizationId);
  },

  /**
   * Transition status of a course strictly owned by instructorId in organizationId.
   */
  async updateCourseStatus(courseId, instructorId, organizationId, status) {
    const res = await query(
      `UPDATE courses
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
         AND instructor_id = $3
         AND organization_id = $4
       RETURNING id`,
      [status, courseId, instructorId, organizationId]
    );
    if (!res.rows[0]) return null;
    return this.findAssignedCourseById(courseId, instructorId, organizationId);
  },
};
