import { query } from '../config/db.js';

export const userModel = {
  async findByEmail(email, client = null) {
    const runner = client || { query };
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
      WHERE LOWER(email) = LOWER($1)
    `;
    const result = await runner.query(sql, [email.trim()]);
    return result.rows[0] || null;
  },

  async findById(id, client = null) {
    const runner = client || { query };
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
    const result = await runner.query(sql, [id]);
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

  async create({ email, passwordHash, firstName, lastName, role = 'LEARNER', organizationId }, client = null) {
    const runner = client || { query };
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
    const result = await runner.query(sql, [
      email.trim().toLowerCase(),
      passwordHash,
      firstName.trim(),
      lastName.trim(),
      role,
      organizationId,
    ]);
    return result.rows[0];
  },
};
