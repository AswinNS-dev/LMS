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

  async findById(id) {
    const sql = `
      SELECT id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
      FROM organizations
      WHERE id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },

  async findBySlug(slug) {
    const sql = `
      SELECT id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
      FROM organizations
      WHERE slug = $1
    `;
    const result = await query(sql, [slug]);
    return result.rows[0] || null;
  },

  async create({ name, slug, domain = null }) {
    const sql = `
      INSERT INTO organizations (name, slug, domain)
      VALUES ($1, $2, $3)
      RETURNING id, name, slug, domain, is_active AS "isActive", created_at AS "createdAt"
    `;
    const result = await query(sql, [name, slug, domain]);
    return result.rows[0];
  },
};
