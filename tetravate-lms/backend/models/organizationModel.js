import { query } from '../config/db.js';
import { hashPassword } from '../utils/auth.js';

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
      SELECT
        id,
        name,
        slug,
        domain,
        contact_email AS "contactEmail",
        contact_person AS "contactPerson",
        contact_number AS "contactNumber",
        website,
        address,
        country,
        state,
        city,
        description,
        brand_theme AS "brandTheme",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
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

  async create({ name, slug, domain = null, contactEmail = null }, client = null) {
    const runner = client || { query };
    const sql = `
      INSERT INTO organizations (name, slug, domain, contact_email)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, slug, domain, contact_email AS "contactEmail", is_active AS "isActive", created_at AS "createdAt"
    `;
    const result = await runner.query(sql, [name, slug, domain, contactEmail]);
    return result.rows[0];
  },

  async updateSettings(organizationId, fields) {
    const allowed = {
      name: 'name',
      domain: 'domain',
      contactEmail: 'contact_email',
      contactPerson: 'contact_person',
      contactNumber: 'contact_number',
      website: 'website',
      address: 'address',
      country: 'country',
      state: 'state',
      city: 'city',
      description: 'description',
      brandTheme: 'brand_theme',
    };

    const sets = [];
    const params = [];
    let idx = 1;

    for (const [key, col] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        sets.push(`${col} = $${idx++}`);
        params.push(fields[key]);
      }
    }

    if (sets.length === 0) {
      return this.findById(organizationId);
    }

    sets.push(`updated_at = NOW()`);
    params.push(organizationId);

    const sql = `
      UPDATE organizations
      SET ${sets.join(', ')}
      WHERE id = $${idx}
      RETURNING
        id, name, slug, domain,
        contact_email AS "contactEmail",
        contact_person AS "contactPerson",
        contact_number AS "contactNumber",
        website, address, country, state, city, description,
        brand_theme AS "brandTheme",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  },

  async getDashboardStats(organizationId) {
    const [countsRes, coursePerfRes, recentEnrollmentsRes] = await Promise.all([
      query(
        `SELECT
          (SELECT COUNT(*)::int FROM users WHERE organization_id = $1) AS "totalUsers",
          (SELECT COUNT(*)::int FROM users WHERE organization_id = $1 AND role = 'INSTRUCTOR') AS "totalInstructors",
          (SELECT COUNT(*)::int FROM users WHERE organization_id = $1 AND role = 'LEARNER') AS "totalLearners",
          (SELECT COUNT(*)::int FROM courses WHERE organization_id = $1) AS "totalCourses",
          (SELECT COUNT(*)::int FROM courses WHERE organization_id = $1 AND status = 'PUBLISHED') AS "publishedCourses",
          (SELECT COUNT(*)::int FROM batches WHERE organization_id = $1) AS "totalBatches",
          (SELECT COUNT(*)::int FROM enrollments WHERE organization_id = $1 AND COALESCE(status, 'ACTIVE') <> 'REMOVED') AS "totalEnrollments",
          (SELECT COUNT(*)::int FROM enrollments WHERE organization_id = $1 AND status = 'PENDING') AS "pendingEnrollments",
          (SELECT COALESCE(ROUND(AVG(progress)::numeric, 1), 0)::float FROM enrollments WHERE organization_id = $1 AND COALESCE(status, 'ACTIVE') <> 'REMOVED') AS "avgCompletion"`,
        [organizationId]
      ),
      query(
        `SELECT
          c.id,
          c.title,
          c.category,
          c.status,
          COUNT(e.id)::int AS enrolled,
          COALESCE(ROUND(AVG(e.progress)::numeric, 1), 0)::float AS completion
         FROM courses c
         LEFT JOIN enrollments e ON e.course_id = c.id AND COALESCE(e.status, 'ACTIVE') <> 'REMOVED'
         WHERE c.organization_id = $1
         GROUP BY c.id
         ORDER BY enrolled DESC, c.created_at DESC
         LIMIT 6`,
        [organizationId]
      ),
      query(
        `SELECT
          e.id,
          u.first_name || ' ' || u.last_name AS "learnerName",
          c.title AS "courseTitle",
          COALESCE(e.status, 'ACTIVE') AS status,
          e.enrolled_at AS "enrolledAt"
         FROM enrollments e
         INNER JOIN users u ON u.id = e.user_id
         INNER JOIN courses c ON c.id = e.course_id
         WHERE e.organization_id = $1
         ORDER BY e.enrolled_at DESC
         LIMIT 8`,
        [organizationId]
      ),
    ]);

    return {
      kpis: countsRes.rows[0] || {},
      coursePerformance: coursePerfRes.rows,
      recentEnrollments: recentEnrollmentsRes.rows,
    };
  },

  // --- Users / Instructors / Learners ---
  async listUsers(organizationId, { role = null, search = null } = {}) {
    const conditions = ['organization_id = $1'];
    const params = [organizationId];
    let idx = 2;

    if (role && role !== 'ALL') {
      conditions.push(`role = $${idx++}`);
      params.push(role);
    }

    if (search && search.trim()) {
      conditions.push(
        `(LOWER(first_name || ' ' || last_name) LIKE LOWER($${idx}) OR LOWER(email) LIKE LOWER($${idx}))`
      );
      params.push(`%${search.trim()}%`);
      idx++;
    }

    const sql = `
      SELECT
        id,
        email,
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        COALESCE(status, CASE WHEN is_active THEN 'ACTIVE' ELSE 'INACTIVE' END) AS status,
        is_active AS "isActive",
        phone,
        created_at AS "createdAt"
      FROM users
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
    `;
    const result = await query(sql, params);
    return result.rows;
  },

  async createUser(organizationId, { email, password, firstName, lastName, role = 'LEARNER', phone = null }) {
    const passwordHash = hashPassword(password);
    const sql = `
      INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id, phone, status, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', TRUE)
      RETURNING
        id, email,
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        status,
        is_active AS "isActive",
        phone,
        created_at AS "createdAt"
    `;
    const result = await query(sql, [
      email.toLowerCase().trim(),
      passwordHash,
      firstName.trim(),
      lastName.trim(),
      role,
      organizationId,
      phone,
    ]);
    return result.rows[0];
  },

  async updateUser(organizationId, userId, fields) {
    const allowed = {
      firstName: 'first_name',
      lastName: 'last_name',
      email: 'email',
      role: 'role',
      phone: 'phone',
      status: 'status',
      isActive: 'is_active',
    };
    const sets = [];
    const params = [];
    let idx = 1;

    for (const [key, col] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        sets.push(`${col} = $${idx++}`);
        params.push(key === 'email' ? fields[key].toLowerCase().trim() : fields[key]);
      }
    }

    if (sets.length === 0) return null;

    sets.push('updated_at = NOW()');
    params.push(userId, organizationId);

    const sql = `
      UPDATE users
      SET ${sets.join(', ')}
      WHERE id = $${idx++} AND organization_id = $${idx}
      RETURNING
        id, email,
        first_name AS "firstName",
        last_name AS "lastName",
        role,
        organization_id AS "organizationId",
        status,
        is_active AS "isActive",
        phone,
        created_at AS "createdAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  },

  async deleteUser(organizationId, userId) {
    const result = await query(
      `DELETE FROM users WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [userId, organizationId]
    );
    return result.rows[0] || null;
  },

  // --- Courses ---
  async listCourses(organizationId) {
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
        c.organization_id AS "organizationId",
        c.instructor_id AS "instructorId",
        COALESCE(u.first_name || ' ' || u.last_name, 'Unassigned') AS instructor,
        (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.id AND COALESCE(e.status, 'ACTIVE') <> 'REMOVED') AS enrolled,
        (SELECT COALESCE(ROUND(AVG(e.progress)::numeric, 1), 0)::float FROM enrollments e WHERE e.course_id = c.id AND COALESCE(e.status, 'ACTIVE') <> 'REMOVED') AS completion,
        (SELECT COUNT(*)::int FROM course_modules m WHERE m.course_id = c.id) AS "modulesCount",
        c.created_at AS "createdAt"
      FROM courses c
      LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.organization_id = $1
      ORDER BY c.created_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async createCourse(organizationId, { title, description, category, duration, level, status = 'DRAFT', instructorId, courseCode = null }) {
    const sql = `
      INSERT INTO courses (title, description, category, duration, level, status, course_code, organization_id, instructor_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING
        id, title, description, category, duration, level, status,
        course_code AS "courseCode",
        organization_id AS "organizationId",
        instructor_id AS "instructorId",
        created_at AS "createdAt"
    `;
    const result = await query(sql, [
      title.trim(),
      description || '',
      category || 'General',
      duration || '4 Weeks',
      level || 'Beginner',
      status,
      courseCode,
      organizationId,
      instructorId,
    ]);
    return result.rows[0];
  },

  async updateCourse(organizationId, courseId, fields) {
    const allowed = {
      title: 'title',
      description: 'description',
      category: 'category',
      duration: 'duration',
      level: 'level',
      status: 'status',
      instructorId: 'instructor_id',
      courseCode: 'course_code',
    };
    const sets = [];
    const params = [];
    let idx = 1;

    for (const [key, col] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        sets.push(`${col} = $${idx++}`);
        params.push(fields[key]);
      }
    }

    if (sets.length === 0) return null;
    sets.push('updated_at = NOW()');
    params.push(courseId, organizationId);

    const sql = `
      UPDATE courses
      SET ${sets.join(', ')}
      WHERE id = $${idx++} AND organization_id = $${idx}
      RETURNING
        id, title, description, category, duration, level, status,
        course_code AS "courseCode",
        organization_id AS "organizationId",
        instructor_id AS "instructorId",
        created_at AS "createdAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  },

  async deleteCourse(organizationId, courseId) {
    const result = await query(
      `DELETE FROM courses WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [courseId, organizationId]
    );
    return result.rows[0] || null;
  },

  // --- Batches ---
  async listBatches(organizationId) {
    const sql = `
      SELECT
        b.id,
        b.name,
        b.code,
        b.course_id AS "courseId",
        c.title AS "courseTitle",
        b.instructor_id AS "instructorId",
        COALESCE(u.first_name || ' ' || u.last_name, 'Unassigned') AS "instructorName",
        b.start_date AS "startDate",
        b.end_date AS "endDate",
        b.max_learners AS "maxLearners",
        b.status,
        (SELECT COUNT(*)::int FROM batch_enrollments be WHERE be.batch_id = b.id) AS "enrolledCount",
        b.created_at AS "createdAt"
      FROM batches b
      LEFT JOIN courses c ON c.id = b.course_id
      LEFT JOIN users u ON u.id = b.instructor_id
      WHERE b.organization_id = $1
      ORDER BY b.created_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async getBatchById(organizationId, batchId) {
    const [batchRes, membersRes] = await Promise.all([
      query(
        `SELECT
          b.id, b.name, b.code,
          b.course_id AS "courseId", c.title AS "courseTitle",
          b.instructor_id AS "instructorId",
          COALESCE(u.first_name || ' ' || u.last_name, 'Unassigned') AS "instructorName",
          b.start_date AS "startDate", b.end_date AS "endDate",
          b.max_learners AS "maxLearners", b.status,
          b.created_at AS "createdAt"
         FROM batches b
         LEFT JOIN courses c ON c.id = b.course_id
         LEFT JOIN users u ON u.id = b.instructor_id
         WHERE b.id = $1 AND b.organization_id = $2`,
        [batchId, organizationId]
      ),
      query(
        `SELECT
          be.id, be.user_id AS "userId", be.enrolled_at AS "enrolledAt",
          u.first_name AS "firstName", u.last_name AS "lastName", u.email
         FROM batch_enrollments be
         INNER JOIN users u ON u.id = be.user_id
         WHERE be.batch_id = $1 AND be.organization_id = $2
         ORDER BY be.enrolled_at DESC`,
        [batchId, organizationId]
      ),
    ]);

    if (!batchRes.rows[0]) return null;
    return { ...batchRes.rows[0], members: membersRes.rows };
  },

  async createBatch(organizationId, { name, code = null, courseId = null, instructorId = null, startDate = null, endDate = null, maxLearners = 50, status = 'UPCOMING' }) {
    const sql = `
      INSERT INTO batches (organization_id, name, code, course_id, instructor_id, start_date, end_date, max_learners, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING
        id, name, code,
        course_id AS "courseId",
        instructor_id AS "instructorId",
        start_date AS "startDate",
        end_date AS "endDate",
        max_learners AS "maxLearners",
        status,
        created_at AS "createdAt"
    `;
    const result = await query(sql, [
      organizationId,
      name.trim(),
      code,
      courseId || null,
      instructorId || null,
      startDate || null,
      endDate || null,
      maxLearners,
      status,
    ]);
    return result.rows[0];
  },

  async updateBatch(organizationId, batchId, fields) {
    const allowed = {
      name: 'name',
      code: 'code',
      courseId: 'course_id',
      instructorId: 'instructor_id',
      startDate: 'start_date',
      endDate: 'end_date',
      maxLearners: 'max_learners',
      status: 'status',
    };
    const sets = [];
    const params = [];
    let idx = 1;

    for (const [key, col] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        sets.push(`${col} = $${idx++}`);
        params.push(fields[key] === '' ? null : fields[key]);
      }
    }

    if (sets.length === 0) return null;
    sets.push('updated_at = NOW()');
    params.push(batchId, organizationId);

    const sql = `
      UPDATE batches
      SET ${sets.join(', ')}
      WHERE id = $${idx++} AND organization_id = $${idx}
      RETURNING id, name, code, course_id AS "courseId", instructor_id AS "instructorId", status
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  },

  async deleteBatch(organizationId, batchId) {
    const result = await query(
      `DELETE FROM batches WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [batchId, organizationId]
    );
    return result.rows[0] || null;
  },

  async addBatchMember(organizationId, batchId, userId) {
    const sql = `
      INSERT INTO batch_enrollments (batch_id, user_id, organization_id)
      VALUES ($1, $2, $3)
      ON CONFLICT (batch_id, user_id) DO NOTHING
      RETURNING id, batch_id AS "batchId", user_id AS "userId", enrolled_at AS "enrolledAt"
    `;
    const result = await query(sql, [batchId, userId, organizationId]);
    return result.rows[0] || { batchId, userId };
  },

  async removeBatchMember(organizationId, batchId, userId) {
    const result = await query(
      `DELETE FROM batch_enrollments WHERE batch_id = $1 AND user_id = $2 AND organization_id = $3 RETURNING id`,
      [batchId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  // --- Enrollments ---
  async listEnrollments(organizationId) {
    const sql = `
      SELECT
        e.id,
        e.user_id AS "userId",
        u.first_name || ' ' || u.last_name AS "learnerName",
        u.email AS "learnerEmail",
        e.course_id AS "courseId",
        c.title AS "courseTitle",
        e.progress::float AS progress,
        COALESCE(e.status, 'ACTIVE') AS status,
        e.enrolled_at AS "enrolledAt"
      FROM enrollments e
      INNER JOIN users u ON u.id = e.user_id
      INNER JOIN courses c ON c.id = e.course_id
      WHERE e.organization_id = $1 AND COALESCE(e.status, 'ACTIVE') <> 'REMOVED'
      ORDER BY e.enrolled_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async createEnrollment(organizationId, { userId, courseId, status = 'ACTIVE' }) {
    const sql = `
      INSERT INTO enrollments (user_id, course_id, organization_id, status)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, course_id) DO UPDATE SET status = EXCLUDED.status, removed_at = NULL
      RETURNING id, user_id AS "userId", course_id AS "courseId", progress::float AS progress, status, enrolled_at AS "enrolledAt"
    `;
    const result = await query(sql, [userId, courseId, organizationId, status]);
    return result.rows[0];
  },

  async updateEnrollmentStatus(organizationId, enrollmentId, status) {
    const sql = `
      UPDATE enrollments
      SET status = $1,
          removed_at = CASE WHEN $1 = 'REMOVED' THEN NOW() ELSE NULL END
      WHERE id = $2 AND organization_id = $3
      RETURNING id, user_id AS "userId", course_id AS "courseId", status
    `;
    const result = await query(sql, [status, enrollmentId, organizationId]);
    return result.rows[0] || null;
  },

  // --- Announcements ---
  async listAnnouncements(organizationId) {
    const [courseAnn, orgAnn] = await Promise.all([
      query(
        `SELECT
          a.id, a.title, a.content, a.priority, a.status,
          a.course_id AS "courseId", c.title AS "courseTitle",
          a.published_at AS "publishedAt", a.created_at AS "createdAt"
         FROM announcements a
         LEFT JOIN courses c ON c.id = a.course_id
         WHERE a.organization_id = $1
         ORDER BY a.created_at DESC`,
        [organizationId]
      ),
      query(
        `SELECT
          id, title, message AS content, priority, status,
          NULL AS "courseId", NULL AS "courseTitle",
          published_at AS "publishedAt", created_at AS "createdAt"
         FROM platform_announcements
         WHERE organization_id = $1
         ORDER BY created_at DESC`,
        [organizationId]
      ),
    ]);
    return [...orgAnn.rows, ...courseAnn.rows].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  },

  async createAnnouncement(organizationId, { title, content, priority = 'NORMAL', status = 'PUBLISHED', courseId = null, instructorId = null }) {
    const publishedAt = status === 'PUBLISHED' ? new Date().toISOString() : null;
    if (!courseId) {
      const sql = `
        INSERT INTO platform_announcements (organization_id, title, message, target_audience, priority, status, published_at, created_by)
        VALUES ($1, $2, $3, 'ALL', $4, $5, $6, $7)
        RETURNING id, title, message AS content, priority, status, NULL AS "courseId", published_at AS "publishedAt", created_at AS "createdAt"
      `;
      const result = await query(sql, [
        organizationId,
        title.trim(),
        content.trim(),
        priority,
        status,
        publishedAt,
        instructorId || null,
      ]);
      return result.rows[0];
    }

    const sql = `
      INSERT INTO announcements (organization_id, course_id, instructor_id, title, content, priority, status, published_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, title, content, priority, status, course_id AS "courseId", published_at AS "publishedAt", created_at AS "createdAt"
    `;
    const result = await query(sql, [
      organizationId,
      courseId,
      instructorId || null,
      title.trim(),
      content.trim(),
      priority,
      status,
      publishedAt,
    ]);
    return result.rows[0];
  },

  async updateAnnouncement(organizationId, announcementId, fields) {
    const allowed = { title: 'title', content: 'content', priority: 'priority', status: 'status' };
    const sets = [];
    const params = [];
    let idx = 1;
    for (const [key, col] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        sets.push(`${col} = $${idx++}`);
        params.push(fields[key]);
      }
    }
    if (sets.length === 0) return null;
    sets.push('updated_at = NOW()');
    params.push(announcementId, organizationId);

    const sql = `
      UPDATE announcements
      SET ${sets.join(', ')}
      WHERE id = $${idx++} AND organization_id = $${idx}
      RETURNING id, title, content, priority, status, published_at AS "publishedAt"
    `;
    const result = await query(sql, params);
    if (result.rows[0]) return result.rows[0];

    const orgRes = await query(
      `UPDATE platform_announcements
       SET title = COALESCE($1, title), message = COALESCE($2, message), priority = COALESCE($3, priority), status = COALESCE($4, status), updated_at = NOW()
       WHERE id = $5 AND organization_id = $6
       RETURNING id, title, message AS content, priority, status, published_at AS "publishedAt"`,
      [fields.title ?? null, fields.content ?? null, fields.priority ?? null, fields.status ?? null, announcementId, organizationId]
    );
    return orgRes.rows[0] || null;
  },

  async deleteAnnouncement(organizationId, announcementId) {
    const result = await query(
      `DELETE FROM announcements WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [announcementId, organizationId]
    );
    if (result.rows[0]) return result.rows[0];

    const orgDel = await query(
      `DELETE FROM platform_announcements WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [announcementId, organizationId]
    );
    return orgDel.rows[0] || null;
  },

  // --- Academic Calendar ---
  async listCalendarEvents(organizationId) {
    const sql = `
      SELECT
        e.id, e.title, e.event_type AS "eventType",
        e.course_id AS "courseId", c.title AS "courseTitle",
        e.batch_id AS "batchId", b.name AS "batchName",
        e.start_date AS "startDate", e.end_date AS "endDate",
        e.description, e.created_at AS "createdAt"
      FROM academic_calendar_events e
      LEFT JOIN courses c ON c.id = e.course_id
      LEFT JOIN batches b ON b.id = e.batch_id
      WHERE e.organization_id = $1
      ORDER BY e.start_date ASC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async createCalendarEvent(organizationId, { title, eventType = 'ACADEMIC', courseId = null, batchId = null, startDate, endDate = null, description = '', createdBy = null }) {
    const sql = `
      INSERT INTO academic_calendar_events (organization_id, title, event_type, course_id, batch_id, start_date, end_date, description, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, title, event_type AS "eventType", course_id AS "courseId", batch_id AS "batchId", start_date AS "startDate", end_date AS "endDate", description
    `;
    const result = await query(sql, [
      organizationId,
      title.trim(),
      eventType,
      courseId || null,
      batchId || null,
      startDate,
      endDate || null,
      description,
      createdBy,
    ]);
    return result.rows[0];
  },

  async deleteCalendarEvent(organizationId, eventId) {
    const result = await query(
      `DELETE FROM academic_calendar_events WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [eventId, organizationId]
    );
    return result.rows[0] || null;
  },

  // --- Certificates & Templates ---
  async listCertificates(organizationId) {
    const sql = `
      SELECT
        cert.id,
        cert.certificate_number AS "certificateNumber",
        cert.verification_code AS "verificationCode",
        cert.status,
        cert.issued_at AS "issuedAt",
        cert.user_id AS "userId",
        u.first_name || ' ' || u.last_name AS "learnerName",
        u.email AS "learnerEmail",
        cert.course_id AS "courseId",
        c.title AS "courseTitle"
      FROM certificates cert
      INNER JOIN users u ON u.id = cert.user_id
      INNER JOIN courses c ON c.id = cert.course_id
      WHERE cert.organization_id = $1
      ORDER BY cert.issued_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async issueCertificate(organizationId, { userId, courseId }) {
    const certNumber = `CERT-${Date.now().toString(36).toUpperCase()}`;
    const verifyCode = `VER-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const sql = `
      INSERT INTO certificates (user_id, course_id, organization_id, certificate_number, verification_code, status)
      VALUES ($1, $2, $3, $4, $5, 'ISSUED')
      ON CONFLICT (user_id, course_id) DO UPDATE SET status = 'ISSUED', issued_at = NOW()
      RETURNING id, certificate_number AS "certificateNumber", verification_code AS "verificationCode", status, issued_at AS "issuedAt"
    `;
    const result = await query(sql, [userId, courseId, organizationId, certNumber, verifyCode]);
    return result.rows[0];
  },

  async revokeCertificate(organizationId, certId) {
    const result = await query(
      `UPDATE certificates SET status = 'REVOKED' WHERE id = $1 AND organization_id = $2 RETURNING id, status`,
      [certId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listTemplates(organizationId) {
    const sql = `
      SELECT id, name, description, template_type AS "templateType", template_data AS "templateData", is_default AS "isDefault", is_active AS "isActive", created_at AS "createdAt"
      FROM certificate_templates
      WHERE organization_id = $1
      ORDER BY created_at DESC
    `;
    const result = await query(sql, [organizationId]);
    return result.rows;
  },

  async createTemplate(organizationId, { name, description = '', templateType = 'COMPLETION', templateData = {} }) {
    const sql = `
      INSERT INTO certificate_templates (organization_id, name, description, template_type, template_data)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, description, template_type AS "templateType", template_data AS "templateData", is_active AS "isActive"
    `;
    const result = await query(sql, [
      organizationId,
      name.trim(),
      description,
      templateType,
      JSON.stringify(templateData),
    ]);
    return result.rows[0];
  },

  async deleteTemplate(organizationId, templateId) {
    const result = await query(
      `DELETE FROM certificate_templates WHERE id = $1 AND organization_id = $2 RETURNING id`,
      [templateId, organizationId]
    );
    return result.rows[0] || null;
  },
};
