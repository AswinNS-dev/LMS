import { query } from '../config/db.js';

export const userModel = {
  async findByEmail(email) {
    const sql = `
      SELECT
        id,
        email,
        password_hash AS "passwordHash",
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        is_active AS "isActive",
        created_at AS "createdAt"
      FROM users
      WHERE email = $1
    `;
    const result = await query(sql, [email.toLowerCase()]);
    return result.rows[0] || null;
  },

  async findById(id) {
    const sql = `
      SELECT
        id,
        email,
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        is_active AS "isActive",
        created_at AS "createdAt"
      FROM users
      WHERE id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },

  // Tenant-isolated: only returns users belonging to the given organizationId
  async findByOrganization(organizationId) {
    const sql = `
      SELECT
        id,
        email,
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        is_active AS "isActive",
        created_at AS "createdAt"
      FROM users
      WHERE organization_id = $1
      ORDER BY created_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async create({ email, passwordHash, firstName, lastName, role = 'LEARNER', organizationId }) {
    const sql = `
      INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        email,
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        is_active AS "isActive",
        created_at AS "createdAt"
    `;
    const result = await query(sql, [
      email.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      role,
      organizationId,
    ]);
    return result.rows[0];
  },
};
