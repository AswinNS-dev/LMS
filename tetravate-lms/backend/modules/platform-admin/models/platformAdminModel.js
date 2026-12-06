import { query } from '../../../config/db.js';

export const platformAdminModel = {
  // ---------------- ORGANIZATIONS ----------------
  async listOrganizations({ search = '', status = '', planId = '', dateFrom = '', dateTo = '' } = {}) {
    const conditions = [];
    const params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(o.name ILIKE $${idx} OR o.org_code ILIKE $${idx} OR o.contact_email ILIKE $${idx} OR o.contact_person ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx += 1;
    }
    if (status) {
      conditions.push(`o.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (planId) {
      conditions.push(`o.subscription_plan_id = $${idx}`);
      params.push(planId);
      idx += 1;
    }
    if (dateFrom) {
      conditions.push(`o.created_at >= $${idx}`);
      params.push(dateFrom);
      idx += 1;
    }
    if (dateTo) {
      conditions.push(`o.created_at <= $${idx}`);
      params.push(dateTo);
      idx += 1;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        o.id,
        COALESCE(o.org_code, 'ORG-' || UPPER(LEFT(o.id::text, 6))) AS "orgCode",
        o.name,
        o.slug,
        o.domain,
        o.logo_url AS "logoUrl",
        o.description,
        o.contact_person AS "contactPerson",
        o.contact_email AS "contactEmail",
        o.contact_number AS "contactNumber",
        o.website,
        o.address,
        o.country,
        o.state,
        o.city,
        COALESCE(o.status, CASE WHEN o.is_active THEN 'ACTIVE' ELSE 'INACTIVE' END) AS status,
        o.is_active AS "isActive",
        o.subscription_plan_id AS "subscriptionPlanId",
        sp.name AS "planName",
        (SELECT COUNT(*)::int FROM users u WHERE u.organization_id = o.id) AS "totalUsers",
        (SELECT COUNT(*)::int FROM courses c WHERE c.organization_id = o.id) AS "totalCourses",
        o.created_at AS "createdAt",
        o.updated_at AS "updatedAt"
      FROM organizations o
      LEFT JOIN subscription_plans sp ON sp.id = o.subscription_plan_id
      ${whereClause}
      ORDER BY o.created_at DESC
    `;
    const result = await query(sql, params);
    return result.rows;
  },

  async getOrganizationById(id) {
    const sql = `
      SELECT
        o.id,
        COALESCE(o.org_code, 'ORG-' || UPPER(LEFT(o.id::text, 6))) AS "orgCode",
        o.name,
        o.slug,
        o.domain,
        o.logo_url AS "logoUrl",
        o.description,
        o.contact_person AS "contactPerson",
        o.contact_email AS "contactEmail",
        o.contact_number AS "contactNumber",
        o.website,
        o.address,
        o.country,
        o.state,
        o.city,
        COALESCE(o.status, CASE WHEN o.is_active THEN 'ACTIVE' ELSE 'INACTIVE' END) AS status,
        o.is_active AS "isActive",
        o.subscription_plan_id AS "subscriptionPlanId",
        sp.name AS "planName",
        (SELECT COUNT(*)::int FROM users u WHERE u.organization_id = o.id) AS "totalUsers",
        (SELECT COUNT(*)::int FROM courses c WHERE c.organization_id = o.id) AS "totalCourses",
        o.created_at AS "createdAt",
        o.updated_at AS "updatedAt"
      FROM organizations o
      LEFT JOIN subscription_plans sp ON sp.id = o.subscription_plan_id
      WHERE o.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },

  async createOrganization(payload) {
    const orgCode = payload.orgCode || `ORG-${Math.floor(1000 + Math.random() * 9000)}`;
    const slug = (payload.slug || payload.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + '-' + Math.floor(100 + Math.random() * 900);
    const status = payload.status || 'ACTIVE';
    const isActive = status === 'ACTIVE';

    const sql = `
      INSERT INTO organizations (
        org_code, name, slug, domain, logo_url, description,
        contact_person, contact_email, contact_number, website,
        address, country, state, city, status, is_active, subscription_plan_id
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
      RETURNING id
    `;
    const res = await query(sql, [
      orgCode,
      payload.name,
      slug,
      payload.domain || `${slug}.tetravate.edu`,
      payload.logoUrl || null,
      payload.description || null,
      payload.contactPerson || null,
      payload.contactEmail || null,
      payload.contactNumber || null,
      payload.website || null,
      payload.address || null,
      payload.country || null,
      payload.state || null,
      payload.city || null,
      status,
      isActive,
      payload.subscriptionPlanId || null,
    ]);
    return this.getOrganizationById(res.rows[0].id);
  },

  async updateOrganization(id, payload) {
    const sql = `
      UPDATE organizations
      SET
        name = COALESCE($1, name),
        logo_url = COALESCE($2, logo_url),
        description = COALESCE($3, description),
        contact_person = COALESCE($4, contact_person),
        contact_email = COALESCE($5, contact_email),
        contact_number = COALESCE($6, contact_number),
        website = COALESCE($7, website),
        address = COALESCE($8, address),
        country = COALESCE($9, country),
        state = COALESCE($10, state),
        city = COALESCE($11, city),
        subscription_plan_id = COALESCE($12, subscription_plan_id),
        updated_at = NOW()
      WHERE id = $13
      RETURNING id
    `;
    const res = await query(sql, [
      payload.name ?? null,
      payload.logoUrl ?? null,
      payload.description ?? null,
      payload.contactPerson ?? null,
      payload.contactEmail ?? null,
      payload.contactNumber ?? null,
      payload.website ?? null,
      payload.address ?? null,
      payload.country ?? null,
      payload.state ?? null,
      payload.city ?? null,
      payload.subscriptionPlanId ?? null,
      id,
    ]);
    if (!res.rows[0]) return null;
    return this.getOrganizationById(id);
  },

  async updateOrganizationStatus(id, status) {
    const isActive = status === 'ACTIVE';
    const sql = `
      UPDATE organizations
      SET status = $1, is_active = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING id
    `;
    const res = await query(sql, [status, isActive, id]);
    if (!res.rows[0]) return null;
    return this.getOrganizationById(id);
  },

  async deleteOrganization(id) {
    const res = await query(`DELETE FROM organizations WHERE id = $1 RETURNING id`, [id]);
    return res.rows[0] || null;
  },

  // ---------------- USERS ----------------
  async listUsers({ search = '', organizationId = '', role = '', status = '' } = {}) {
    const conditions = [];
    const params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx} OR u.email ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx += 1;
    }
    if (organizationId) {
      conditions.push(`u.organization_id = $${idx}`);
      params.push(organizationId);
      idx += 1;
    }
    if (role) {
      conditions.push(`u.role = $${idx}`);
      params.push(role);
      idx += 1;
    }
    if (status) {
      conditions.push(`COALESCE(u.status, CASE WHEN u.is_active THEN 'ACTIVE' ELSE 'INACTIVE' END) = $${idx}`);
      params.push(status);
      idx += 1;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        u.id,
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
        u.role,
        u.organization_id AS "organizationId",
        o.name AS "organizationName",
        COALESCE(u.status, CASE WHEN u.is_active THEN 'ACTIVE' ELSE 'INACTIVE' END) AS status,
        u.is_active AS "isActive",
        u.phone,
        u.avatar_url AS "avatarUrl",
        u.last_active_at AS "lastActiveAt",
        u.created_at AS "createdAt"
      FROM users u
      LEFT JOIN organizations o ON o.id = u.organization_id
      ${whereClause}
      ORDER BY u.created_at DESC
    `;
    const res = await query(sql, params);
    return res.rows;
  },

  async getUserById(id) {
    const sql = `
      SELECT
        u.id,
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
        u.role,
        u.organization_id AS "organizationId",
        o.name AS "organizationName",
        COALESCE(u.status, CASE WHEN u.is_active THEN 'ACTIVE' ELSE 'INACTIVE' END) AS status,
        u.is_active AS "isActive",
        u.phone,
        u.avatar_url AS "avatarUrl",
        u.last_active_at AS "lastActiveAt",
        u.created_at AS "createdAt"
      FROM users u
      LEFT JOIN organizations o ON o.id = u.organization_id
      WHERE u.id = $1
    `;
    const res = await query(sql, [id]);
    return res.rows[0] || null;
  },

  async updateUser(id, payload) {
    const sql = `
      UPDATE users
      SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        email = COALESCE($3, email),
        phone = COALESCE($4, phone),
        role = COALESCE($5, role),
        organization_id = COALESCE($6, organization_id),
        updated_at = NOW()
      WHERE id = $7
      RETURNING id
    `;
    const res = await query(sql, [
      payload.firstName ?? null,
      payload.lastName ?? null,
      payload.email ? payload.email.toLowerCase() : null,
      payload.phone ?? null,
      payload.role ?? null,
      payload.organizationId ?? null,
      id,
    ]);
    if (!res.rows[0]) return null;
    return this.getUserById(id);
  },

  async updateUserStatus(id, status) {
    const isActive = status === 'ACTIVE';
    const sql = `
      UPDATE users
      SET status = $1, is_active = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING id
    `;
    const res = await query(sql, [status, isActive, id]);
    if (!res.rows[0]) return null;
    return this.getUserById(id);
  },

  async updateUserPassword(id, passwordHash) {
    const res = await query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING id`,
      [passwordHash, id]
    );
    return res.rows[0] || null;
  },

  // ---------------- COURSES ----------------
  async listCourses({ search = '', organizationId = '', category = '', status = '' } = {}) {
    const conditions = [];
    const params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(c.title ILIKE $${idx} OR c.course_code ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx += 1;
    }
    if (organizationId) {
      conditions.push(`c.organization_id = $${idx}`);
      params.push(organizationId);
      idx += 1;
    }
    if (category) {
      conditions.push(`c.category = $${idx}`);
      params.push(category);
      idx += 1;
    }
    if (status) {
      conditions.push(`c.status = $${idx}`);
      params.push(status);
      idx += 1;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        c.id,
        COALESCE(c.course_code, 'CRS-' || UPPER(LEFT(c.id::text, 5))) AS "courseCode",
        c.title,
        c.description,
        c.category,
        c.duration,
        c.level,
        c.status,
        c.thumbnail_url AS "thumbnailUrl",
        c.organization_id AS "organizationId",
        o.name AS "organizationName",
        c.instructor_id AS "instructorId",
        CONCAT(u.first_name, ' ', u.last_name) AS "instructorName",
        (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.id) AS "enrollmentCount",
        COALESCE(c.is_flagged, FALSE) AS "isFlagged",
        c.flag_reason AS "flagReason",
        c.flagged_at AS "flaggedAt",
        c.created_at AS "createdAt"
      FROM courses c
      LEFT JOIN organizations o ON o.id = c.organization_id
      LEFT JOIN users u ON u.id = c.instructor_id
      ${whereClause}
      ORDER BY c.created_at DESC
    `;
    const res = await query(sql, params);
    return res.rows;
  },

  async getCourseById(id) {
    const sql = `
      SELECT
        c.id,
        COALESCE(c.course_code, 'CRS-' || UPPER(LEFT(c.id::text, 5))) AS "courseCode",
        c.title,
        c.description,
        c.category,
        c.duration,
        c.level,
        c.status,
        c.thumbnail_url AS "thumbnailUrl",
        c.organization_id AS "organizationId",
        o.name AS "organizationName",
        c.instructor_id AS "instructorId",
        CONCAT(u.first_name, ' ', u.last_name) AS "instructorName",
        u.email AS "instructorEmail",
        (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.id) AS "enrollmentCount",
        COALESCE(c.is_flagged, FALSE) AS "isFlagged",
        c.flag_reason AS "flagReason",
        c.flagged_at AS "flaggedAt",
        c.created_at AS "createdAt"
      FROM courses c
      LEFT JOIN organizations o ON o.id = c.organization_id
      LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.id = $1
    `;
    const res = await query(sql, [id]);
    return res.rows[0] || null;
  },

  async flagCourse(id, { isFlagged, flagReason }) {
    const sql = `
      UPDATE courses
      SET
        is_flagged = $1,
        flag_reason = $2,
        flagged_at = CASE WHEN $1 THEN NOW() ELSE NULL END,
        updated_at = NOW()
      WHERE id = $3
      RETURNING id
    `;
    const res = await query(sql, [Boolean(isFlagged), flagReason || null, id]);
    if (!res.rows[0]) return null;
    return this.getCourseById(id);
  },

  async updateCourseStatus(id, status) {
    const res = await query(
      `UPDATE courses SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id`,
      [status, id]
    );
    if (!res.rows[0]) return null;
    return this.getCourseById(id);
  },

  // ---------------- SUBSCRIPTIONS & PLANS ----------------
  async listPlans() {
    const sql = `
      SELECT
        id, name, slug, description, price::float AS price,
        billing_cycle AS "billingCycle",
        max_users AS "maxUsers",
        max_courses AS "maxCourses",
        storage_limit_gb AS "storageLimitGb",
        features, status, created_at AS "createdAt"
      FROM subscription_plans
      ORDER BY price ASC
    `;
    const res = await query(sql);
    return res.rows.map((row) => ({
      ...row,
      features: typeof row.features === 'string' ? JSON.parse(row.features || '[]') : row.features || [],
    }));
  },

  async createPlan(payload) {
    const slug = payload.slug || payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const sql = `
      INSERT INTO subscription_plans (
        name, slug, description, price, billing_cycle, max_users, max_courses, storage_limit_gb, features, status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING
        id, name, slug, description, price::float AS price,
        billing_cycle AS "billingCycle", max_users AS "maxUsers",
        max_courses AS "maxCourses", storage_limit_gb AS "storageLimitGb",
        features, status, created_at AS "createdAt"
    `;
    const res = await query(sql, [
      payload.name,
      slug,
      payload.description || '',
      Number(payload.price || 0),
      payload.billingCycle || 'MONTHLY',
      Number(payload.maxUsers || 100),
      Number(payload.maxCourses || 25),
      Number(payload.storageLimitGb || 50),
      JSON.stringify(payload.features || []),
      payload.status || 'ACTIVE',
    ]);
    return res.rows[0];
  },

  async updatePlan(id, payload) {
    const sql = `
      UPDATE subscription_plans
      SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        price = COALESCE($3, price),
        billing_cycle = COALESCE($4, billing_cycle),
        max_users = COALESCE($5, max_users),
        max_courses = COALESCE($6, max_courses),
        storage_limit_gb = COALESCE($7, storage_limit_gb),
        features = COALESCE($8, features),
        status = COALESCE($9, status),
        updated_at = NOW()
      WHERE id = $10
      RETURNING
        id, name, slug, description, price::float AS price,
        billing_cycle AS "billingCycle", max_users AS "maxUsers",
        max_courses AS "maxCourses", storage_limit_gb AS "storageLimitGb",
        features, status, created_at AS "createdAt"
    `;
    const res = await query(sql, [
      payload.name ?? null,
      payload.description ?? null,
      payload.price !== undefined ? Number(payload.price) : null,
      payload.billingCycle ?? null,
      payload.maxUsers !== undefined ? Number(payload.maxUsers) : null,
      payload.maxCourses !== undefined ? Number(payload.maxCourses) : null,
      payload.storageLimitGb !== undefined ? Number(payload.storageLimitGb) : null,
      payload.features !== undefined ? JSON.stringify(payload.features) : null,
      payload.status ?? null,
      id,
    ]);
    return res.rows[0] || null;
  },

  async listSubscriptions({ search = '', status = '', planId = '' } = {}) {
    const conditions = [];
    const params = [];
    let idx = 1;
    if (search) {
      conditions.push(`o.name ILIKE $${idx}`);
      params.push(`%${search}%`);
      idx += 1;
    }
    if (status) {
      conditions.push(`s.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (planId) {
      conditions.push(`s.plan_id = $${idx}`);
      params.push(planId);
      idx += 1;
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        s.id,
        s.organization_id AS "organizationId",
        o.name AS "organizationName",
        s.plan_id AS "planId",
        sp.name AS "planName",
        s.start_date AS "startDate",
        s.expiry_date AS "expiryDate",
        s.billing_cycle AS "billingCycle",
        s.amount::float AS amount,
        s.payment_status AS "paymentStatus",
        s.status,
        s.auto_renew AS "autoRenew",
        s.notes
      FROM subscriptions s
      JOIN organizations o ON o.id = s.organization_id
      JOIN subscription_plans sp ON sp.id = s.plan_id
      ${whereClause}
      ORDER BY s.expiry_date ASC
    `;
    const res = await query(sql, params);
    return res.rows;
  },

  // ---------------- AUDIT LOGS ----------------
  async listAuditLogs({ search = '', organizationId = '', action = '', dateFrom = '', dateTo = '' } = {}) {
    const conditions = [];
    const params = [];
    let idx = 1;
    if (search) {
      conditions.push(`(actor_name ILIKE $${idx} OR description ILIKE $${idx} OR action ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx += 1;
    }
    if (organizationId) {
      conditions.push(`organization_id = $${idx}`);
      params.push(organizationId);
      idx += 1;
    }
    if (action) {
      conditions.push(`action = $${idx}`);
      params.push(action);
      idx += 1;
    }
    if (dateFrom) {
      conditions.push(`created_at >= $${idx}`);
      params.push(dateFrom);
      idx += 1;
    }
    if (dateTo) {
      conditions.push(`created_at <= $${idx}`);
      params.push(dateTo);
      idx += 1;
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        id, actor_id AS "actorId", actor_name AS "actorName", actor_role AS "actorRole",
        organization_id AS "organizationId", organization_name AS "organizationName",
        action, entity_type AS "entityType", entity_id AS "entityId",
        description, ip_address AS "ipAddress", result, created_at AS "createdAt"
      FROM audit_logs
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT 250
    `;
    const res = await query(sql, params);
    return res.rows;
  },

  async createAuditLog({ actorId, actorName, actorRole, organizationId, organizationName, action, entityType, entityId, description, ipAddress, result = 'SUCCESS' }) {
    const sql = `
      INSERT INTO audit_logs (
        actor_id, actor_name, actor_role, organization_id, organization_name,
        action, entity_type, entity_id, description, ip_address, result
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING id, created_at AS "createdAt"
    `;
    const res = await query(sql, [
      actorId || null,
      actorName || 'Platform Admin',
      actorRole || 'PLATFORM_ADMIN',
      organizationId || null,
      organizationName || 'Global Platform',
      action,
      entityType,
      entityId ? String(entityId) : null,
      description,
      ipAddress || '127.0.0.1',
      result,
    ]);
    return res.rows[0];
  },

  // ---------------- NOTIFICATIONS ----------------
  async listNotifications({ category = '', unreadOnly = false } = {}) {
    const conditions = ['is_archived = FALSE'];
    const params = [];
    let idx = 1;
    if (category) {
      conditions.push(`category = $${idx}`);
      params.push(category);
      idx += 1;
    }
    if (unreadOnly === true || unreadOnly === 'true') {
      conditions.push(`is_read = FALSE`);
    }
    const sql = `
      SELECT
        id, category, title, message, severity,
        is_read AS "isRead", is_archived AS "isArchived",
        related_entity_type AS "relatedEntityType",
        related_entity_id AS "relatedEntityId",
        action_url AS "actionUrl",
        created_at AS "createdAt"
      FROM notifications
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
    `;
    const res = await query(sql, params);
    return res.rows;
  },

  async markNotificationRead(id) {
    const res = await query(`UPDATE notifications SET is_read = TRUE WHERE id = $1 RETURNING id`, [id]);
    return res.rows[0] || null;
  },

  async markAllNotificationsRead() {
    await query(`UPDATE notifications SET is_read = TRUE WHERE is_read = FALSE`);
    return true;
  },

  async archiveNotification(id) {
    const res = await query(`UPDATE notifications SET is_archived = TRUE WHERE id = $1 RETURNING id`, [id]);
    return res.rows[0] || null;
  },

  // ---------------- SETTINGS ----------------
  async getSettings() {
    const res = await query(`SELECT key, category, value FROM platform_settings`);
    const result = {};
    for (const row of res.rows) {
      let parsed = row.value;
      if (typeof parsed === 'string') {
        try {
          parsed = JSON.parse(parsed);
        } catch {
          parsed = {};
        }
      }
      result[row.key] = parsed;
    }
    return result;
  },

  async updateSettings(key, category, value, updatedBy = null) {
    const sql = `
      INSERT INTO platform_settings (key, category, value, updated_by, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()
      RETURNING key, value
    `;
    const res = await query(sql, [key, category.toUpperCase(), JSON.stringify(value), updatedBy]);
    return res.rows[0];
  },

  // ---------------- PLATFORM ANNOUNCEMENTS ----------------
  async listAnnouncements() {
    const sql = `
      SELECT
        pa.id, pa.title, pa.message,
        pa.target_audience AS "targetAudience",
        pa.priority, pa.status,
        pa.published_at AS "publishedAt",
        pa.created_at AS "createdAt",
        COALESCE(u.first_name || ' ' || u.last_name, 'Platform Admin') AS "createdBy"
      FROM platform_announcements pa
      LEFT JOIN users u ON u.id = pa.created_by
      ORDER BY pa.created_at DESC
    `;
    const res = await query(sql);
    return res.rows;
  },

  async createAnnouncement(payload, createdBy = null) {
    const audienceMap = { ALL_USERS: 'ALL', ALL: 'ALL', ORG_ADMINS: 'ORG_ADMINS', INSTRUCTORS: 'INSTRUCTORS', LEARNERS: 'LEARNERS' };
    const priorityMap = { INFO: 'NORMAL', NORMAL: 'NORMAL', LOW: 'LOW', HIGH: 'HIGH', URGENT: 'URGENT', WARNING: 'HIGH', CRITICAL: 'URGENT' };
    const targetAudience = audienceMap[payload.targetAudience] || 'ALL';
    const priority = priorityMap[payload.priority] || 'NORMAL';
    const status = payload.status || 'DRAFT';
    const publishedAt = status === 'PUBLISHED' ? new Date().toISOString() : null;

    const sql = `
      INSERT INTO platform_announcements (title, message, target_audience, priority, status, published_at, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id, title, message,
        target_audience AS "targetAudience",
        priority, status,
        published_at AS "publishedAt",
        created_at AS "createdAt"
    `;
    const res = await query(sql, [
      payload.title,
      payload.message,
      targetAudience,
      priority,
      status,
      publishedAt,
      createdBy,
    ]);
    return res.rows[0];
  },

  async updateAnnouncement(id, payload) {
    const status = payload.status ?? null;
    const publishedAt = status === 'PUBLISHED' ? new Date().toISOString() : null;
    const sql = `
      UPDATE platform_announcements
      SET
        title = COALESCE($1, title),
        message = COALESCE($2, message),
        target_audience = COALESCE($3, target_audience),
        priority = COALESCE($4, priority),
        status = COALESCE($5, status),
        published_at = COALESCE($6, published_at),
        updated_at = NOW()
      WHERE id = $7
      RETURNING
        id, title, message,
        target_audience AS "targetAudience",
        priority, status,
        published_at AS "publishedAt",
        created_at AS "createdAt"
    `;
    const res = await query(sql, [
      payload.title ?? null,
      payload.message ?? null,
      payload.targetAudience ?? null,
      payload.priority ?? null,
      status,
      publishedAt,
      id,
    ]);
    return res.rows[0] || null;
  },

  async deleteAnnouncement(id) {
    const res = await query(`DELETE FROM platform_announcements WHERE id = $1 RETURNING id, title`, [id]);
    return res.rows[0] || null;
  },
};
