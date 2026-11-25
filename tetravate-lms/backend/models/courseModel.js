import { query } from '../config/db.js';

export const courseModel = {
  // Tenant-isolated: returns courses belonging to the specified organizationId
  async findAllByOrganization(organizationId) {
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
        CONCAT(u.first_name, ' ', u.last_name) AS instructor,
        c.created_at AS "createdAt"
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE c.organization_id = $1
      ORDER BY c.created_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  // Tenant-isolated: ensures a course cannot be read across organizations
  async findByIdAndOrganization(id, organizationId) {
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
        CONCAT(u.first_name, ' ', u.last_name) AS instructor,
        c.created_at AS "createdAt"
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE c.id = $1 AND c.organization_id = $2
    `;
    const result = await query(sql, [id, organizationId]);
    return result.rows[0] || null;
  },

  async create({ title, description, category, duration, level, status = 'DRAFT', organizationId, instructorId }) {
    const sql = `
      INSERT INTO courses (title, description, category, duration, level, status, organization_id, instructor_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING
        id,
        title,
        description,
        category,
        duration,
        level,
        status,
        organization_id AS "organizationId",
        instructor_id AS "instructorId",
        created_at AS "createdAt"
    `;
    const result = await query(sql, [
      title,
      description || '',
      category || 'General',
      duration || '4 Weeks',
      level || 'Beginner',
      status,
      organizationId,
      instructorId,
    ]);
    return result.rows[0];
  },

  async updateStatus(id, organizationId, status) {
    const sql = `
      UPDATE courses
      SET status = $1, updated_at = NOW()
      WHERE id = $2 AND organization_id = $3
      RETURNING id, title, status, organization_id AS "organizationId"
    `;
    const result = await query(sql, [status, id, organizationId]);
    return result.rows[0] || null;
  },

  async remove(id, organizationId) {
    const sql = `
      DELETE FROM courses
      WHERE id = $1 AND organization_id = $2
      RETURNING id
    `;
    const result = await query(sql, [id, organizationId]);
    return result.rows[0] || null;
  },
};
