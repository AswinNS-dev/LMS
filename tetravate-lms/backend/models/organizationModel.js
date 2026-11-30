import { query } from '../config/db.js';

export const organizationModel = {
  async findAll() {
    const sql = `
      SELECT id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
      FROM organizations
      ORDER BY created_at DESC
    `;
    const result = await query(sql);
    return result.rows;
  },

  async findById(id, client = null) {
    const runner = client || { query };
    const sql = `
      SELECT id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
      FROM organizations
      WHERE id = $1
    `;
    const result = await runner.query(sql, [id]);
    return result.rows[0] || null;
  },

  async findBySlug(slug, client = null) {
    const runner = client || { query };
    const sql = `
      SELECT id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
      FROM organizations
      WHERE slug = $1
    `;
    const result = await runner.query(sql, [slug]);
    return result.rows[0] || null;
  },

  async findByName(name, client = null) {
    const runner = client || { query };
    const sql = `
      SELECT id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
      FROM organizations
      WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))
    `;
    const result = await runner.query(sql, [name]);
    return result.rows[0] || null;
  },

  async create({ name, slug, domain = null, contactEmail = null }, client = null) {
    const runner = client || { query };
    const sql = `
      INSERT INTO organizations (name, slug, domain)
      VALUES ($1, $2, $3)
      RETURNING id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
    `;
    const result = await runner.query(sql, [name.trim(), slug, domain]);
    const org = result.rows[0];
    if (contactEmail) {
      // Best-effort update if 007/008 contact_email column exists
      try {
        await runner.query(`UPDATE organizations SET contact_email = $1 WHERE id = $2`, [contactEmail, org.id]);
      } catch {
        // Ignore if optional extension column is not migrated yet
      }
    }
    return org;
  },
};
