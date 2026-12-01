import { pool, query } from '../../../config/db.js';

export const courseContentModel = {
  /**
   * Verify course ownership by instructorId & organizationId.
   */
  async verifyCourseOwnership(courseId, instructorId, organizationId) {
    const sql = `
      SELECT id, title, description, category, duration, level, status,
             course_code AS "courseCode", thumbnail_url AS "thumbnailUrl",
             organization_id AS "organizationId", instructor_id AS "instructorId",
             created_at AS "createdAt", updated_at AS "updatedAt"
      FROM courses
      WHERE id = $1 AND instructor_id = $2 AND organization_id = $3
    `;
    const res = await query(sql, [courseId, instructorId, organizationId]);
    return res.rows[0] || null;
  },

  /**
   * Verify module ownership via parent course.
   */
  async findModuleOwnedByInstructor(moduleId, instructorId, organizationId) {
    const sql = `
      SELECT
        m.id,
        m.course_id AS "courseId",
        m.organization_id AS "organizationId",
        m.title,
        m.description,
        m.sort_order AS "sortOrder",
        m.is_published AS "isPublished",
        m.created_at AS "createdAt",
        m.updated_at AS "updatedAt"
      FROM course_modules m
      INNER JOIN courses c ON m.course_id = c.id
      WHERE m.id = $1
        AND m.organization_id = $3
        AND c.instructor_id = $2
        AND c.organization_id = $3
    `;
    const res = await query(sql, [moduleId, instructorId, organizationId]);
    return res.rows[0] || null;
  },

  /**
   * Verify lesson ownership via parent module & course.
   */
  async findLessonOwnedByInstructor(lessonId, instructorId, organizationId) {
    const sql = `
      SELECT
        l.id,
        l.module_id AS "moduleId",
        l.course_id AS "courseId",
        l.organization_id AS "organizationId",
        l.title,
        l.description,
        l.sort_order AS "sortOrder",
        l.is_published AS "isPublished",
        l.created_at AS "createdAt",
        l.updated_at AS "updatedAt"
      FROM course_lessons l
      INNER JOIN course_modules m ON l.module_id = m.id
      INNER JOIN courses c ON m.course_id = c.id
      WHERE l.id = $1
        AND l.organization_id = $3
        AND c.instructor_id = $2
        AND c.organization_id = $3
    `;
    const res = await query(sql, [lessonId, instructorId, organizationId]);
    return res.rows[0] || null;
  },

  /**
   * Verify resource ownership via parent lesson, module & course.
   */
  async findResourceOwnedByInstructor(resourceId, instructorId, organizationId) {
    const sql = `
      SELECT
        r.id,
        r.lesson_id AS "lessonId",
        r.course_id AS "courseId",
        r.organization_id AS "organizationId",
        r.title,
        r.resource_type AS "resourceType",
        r.resource_url AS "resourceUrl",
        r.storage_key AS "storageKey",
        r.file_name AS "fileName",
        r.mime_type AS "mimeType",
        r.file_size AS "fileSize",
        r.sort_order AS "sortOrder",
        r.is_published AS "isPublished",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"
      FROM learning_resources r
      INNER JOIN course_lessons l ON r.lesson_id = l.id
      INNER JOIN course_modules m ON l.module_id = m.id
      INNER JOIN courses c ON m.course_id = c.id
      WHERE r.id = $1
        AND r.organization_id = $3
        AND c.instructor_id = $2
        AND c.organization_id = $3
    `;
    const res = await query(sql, [resourceId, instructorId, organizationId]);
    return res.rows[0] || null;
  },

  // ─── Curriculum Read ────────────────────────────────────────────────────────
  async getCourseCurriculum(courseId, organizationId) {
    const [modulesRes, lessonsRes, resourcesRes] = await Promise.all([
      query(
        `SELECT id, course_id AS "courseId", title, description, sort_order AS "sortOrder",
                is_published AS "isPublished", created_at AS "createdAt", updated_at AS "updatedAt"
         FROM course_modules
         WHERE course_id = $1 AND organization_id = $2
         ORDER BY sort_order ASC, created_at ASC`,
        [courseId, organizationId]
      ),
      query(
        `SELECT id, module_id AS "moduleId", course_id AS "courseId", title, description,
                sort_order AS "sortOrder", is_published AS "isPublished",
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM course_lessons
         WHERE course_id = $1 AND organization_id = $2
         ORDER BY sort_order ASC, created_at ASC`,
        [courseId, organizationId]
      ),
      query(
        `SELECT id, lesson_id AS "lessonId", course_id AS "courseId", title,
                resource_type AS "resourceType", resource_url AS "resourceUrl",
                storage_key AS "storageKey", file_name AS "fileName",
                mime_type AS "mimeType", file_size AS "fileSize",
                sort_order AS "sortOrder", is_published AS "isPublished",
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM learning_resources
         WHERE course_id = $1 AND organization_id = $2
         ORDER BY sort_order ASC, created_at ASC`,
        [courseId, organizationId]
      ),
    ]);

    const resourcesByLesson = new Map();
    for (const r of resourcesRes.rows) {
      if (!resourcesByLesson.has(r.lessonId)) resourcesByLesson.set(r.lessonId, []);
      resourcesByLesson.get(r.lessonId).push(r);
    }

    const lessonsByModule = new Map();
    for (const l of lessonsRes.rows) {
      if (!lessonsByModule.has(l.moduleId)) lessonsByModule.set(l.moduleId, []);
      lessonsByModule.get(l.moduleId).push({
        ...l,
        resources: resourcesByLesson.get(l.id) || [],
      });
    }

    return modulesRes.rows.map((m) => ({
      ...m,
      lessons: lessonsByModule.get(m.id) || [],
    }));
  },

  // ─── Modules CRUD ───────────────────────────────────────────────────────────
  async createModule({ courseId, organizationId, title, description }) {
    const orderRes = await query(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM course_modules WHERE course_id = $1 AND organization_id = $2',
      [courseId, organizationId]
    );
    const sortOrder = orderRes.rows[0].next_order;

    const res = await query(
      `INSERT INTO course_modules (course_id, organization_id, title, description, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, course_id AS "courseId", title, description, sort_order AS "sortOrder",
                 is_published AS "isPublished", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [courseId, organizationId, title, description || '', sortOrder]
    );
    return { ...res.rows[0], lessons: [] };
  },

  async updateModule(moduleId, organizationId, { title, description }) {
    const res = await query(
      `UPDATE course_modules
       SET title = $1, description = $2, updated_at = NOW()
       WHERE id = $3 AND organization_id = $4
       RETURNING id, course_id AS "courseId", title, description, sort_order AS "sortOrder",
                 is_published AS "isPublished", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [title, description ?? '', moduleId, organizationId]
    );
    return res.rows[0] || null;
  },

  async countModuleLessons(moduleId, organizationId) {
    const res = await query(
      'SELECT COUNT(*) AS count FROM course_lessons WHERE module_id = $1 AND organization_id = $2',
      [moduleId, organizationId]
    );
    return parseInt(res.rows[0].count, 10) || 0;
  },

  async deleteModule(moduleId, organizationId) {
    const res = await query(
      'DELETE FROM course_modules WHERE id = $1 AND organization_id = $2 RETURNING id',
      [moduleId, organizationId]
    );
    return res.rows[0] || null;
  },

  async setModulePublished(moduleId, organizationId, isPublished) {
    const res = await query(
      `UPDATE course_modules
       SET is_published = $1, updated_at = NOW()
       WHERE id = $2 AND organization_id = $3
       RETURNING id, course_id AS "courseId", title, is_published AS "isPublished", updated_at AS "updatedAt"`,
      [isPublished, moduleId, organizationId]
    );
    return res.rows[0] || null;
  },

  async reorderModule(moduleId, courseId, organizationId, direction) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const listRes = await client.query(
        `SELECT id, sort_order FROM course_modules
         WHERE course_id = $1 AND organization_id = $2
         ORDER BY sort_order ASC, created_at ASC
         FOR UPDATE`,
        [courseId, organizationId]
      );
      const items = listRes.rows;
      const idx = items.findIndex((m) => m.id === moduleId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;

      if (idx !== -1 && swapIdx >= 0 && swapIdx < items.length) {
        const [moved] = items.splice(idx, 1);
        items.splice(swapIdx, 0, moved);
        for (let i = 0; i < items.length; i += 1) {
          await client.query(
            'UPDATE course_modules SET sort_order = $1, updated_at = NOW() WHERE id = $2',
            [i, items[i].id]
          );
        }
      }
      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  // ─── Lessons CRUD ───────────────────────────────────────────────────────────
  async createLesson({ moduleId, courseId, organizationId, title, description }) {
    const orderRes = await query(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM course_lessons WHERE module_id = $1 AND organization_id = $2',
      [moduleId, organizationId]
    );
    const sortOrder = orderRes.rows[0].next_order;

    const res = await query(
      `INSERT INTO course_lessons (module_id, course_id, organization_id, title, description, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, module_id AS "moduleId", course_id AS "courseId", title, description,
                 sort_order AS "sortOrder", is_published AS "isPublished",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [moduleId, courseId, organizationId, title, description || '', sortOrder]
    );
    return { ...res.rows[0], resources: [] };
  },

  async updateLesson(lessonId, organizationId, { title, description }) {
    const res = await query(
      `UPDATE course_lessons
       SET title = $1, description = $2, updated_at = NOW()
       WHERE id = $3 AND organization_id = $4
       RETURNING id, module_id AS "moduleId", course_id AS "courseId", title, description,
                 sort_order AS "sortOrder", is_published AS "isPublished",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [title, description ?? '', lessonId, organizationId]
    );
    return res.rows[0] || null;
  },

  async countLessonResources(lessonId, organizationId) {
    const res = await query(
      'SELECT COUNT(*) AS count FROM learning_resources WHERE lesson_id = $1 AND organization_id = $2',
      [lessonId, organizationId]
    );
    return parseInt(res.rows[0].count, 10) || 0;
  },

  async deleteLesson(lessonId, organizationId) {
    const res = await query(
      'DELETE FROM course_lessons WHERE id = $1 AND organization_id = $2 RETURNING id',
      [lessonId, organizationId]
    );
    return res.rows[0] || null;
  },

  async setLessonPublished(lessonId, organizationId, isPublished) {
    const res = await query(
      `UPDATE course_lessons
       SET is_published = $1, updated_at = NOW()
       WHERE id = $2 AND organization_id = $3
       RETURNING id, module_id AS "moduleId", title, is_published AS "isPublished", updated_at AS "updatedAt"`,
      [isPublished, lessonId, organizationId]
    );
    return res.rows[0] || null;
  },

  async reorderLesson(lessonId, moduleId, organizationId, direction) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const listRes = await client.query(
        `SELECT id, sort_order FROM course_lessons
         WHERE module_id = $1 AND organization_id = $2
         ORDER BY sort_order ASC, created_at ASC
         FOR UPDATE`,
        [moduleId, organizationId]
      );
      const items = listRes.rows;
      const idx = items.findIndex((l) => l.id === lessonId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;

      if (idx !== -1 && swapIdx >= 0 && swapIdx < items.length) {
        const [moved] = items.splice(idx, 1);
        items.splice(swapIdx, 0, moved);
        for (let i = 0; i < items.length; i += 1) {
          await client.query(
            'UPDATE course_lessons SET sort_order = $1, updated_at = NOW() WHERE id = $2',
            [i, items[i].id]
          );
        }
      }
      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  // ─── Learning Resources CRUD ────────────────────────────────────────────────
  async listResourcesByLesson(lessonId, organizationId) {
    const res = await query(
      `SELECT id, lesson_id AS "lessonId", course_id AS "courseId", title,
              resource_type AS "resourceType", resource_url AS "resourceUrl",
              storage_key AS "storageKey", file_name AS "fileName",
              mime_type AS "mimeType", file_size AS "fileSize",
              sort_order AS "sortOrder", is_published AS "isPublished",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM learning_resources
       WHERE lesson_id = $1 AND organization_id = $2
       ORDER BY sort_order ASC, created_at ASC`,
      [lessonId, organizationId]
    );
    return res.rows;
  },

  async createResource({
    lessonId,
    courseId,
    organizationId,
    title,
    resourceType,
    resourceUrl,
    storageKey = null,
    fileName = null,
    mimeType = null,
    fileSize = null,
    isPublished = true,
  }) {
    const orderRes = await query(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM learning_resources WHERE lesson_id = $1 AND organization_id = $2',
      [lessonId, organizationId]
    );
    const sortOrder = orderRes.rows[0].next_order;

    const res = await query(
      `INSERT INTO learning_resources
         (lesson_id, course_id, organization_id, title, resource_type, resource_url,
          storage_key, file_name, mime_type, file_size, sort_order, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id, lesson_id AS "lessonId", course_id AS "courseId", title,
                 resource_type AS "resourceType", resource_url AS "resourceUrl",
                 storage_key AS "storageKey", file_name AS "fileName",
                 mime_type AS "mimeType", file_size AS "fileSize",
                 sort_order AS "sortOrder", is_published AS "isPublished",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        lessonId,
        courseId,
        organizationId,
        title,
        resourceType,
        resourceUrl || null,
        storageKey,
        fileName,
        mimeType,
        fileSize,
        sortOrder,
        isPublished,
      ]
    );
    return res.rows[0];
  },

  async updateResource(
    resourceId,
    organizationId,
    { title, resourceType, resourceUrl, fileName, mimeType, fileSize, isPublished }
  ) {
    const res = await query(
      `UPDATE learning_resources
       SET title = $1,
           resource_type = $2,
           resource_url = $3,
           file_name = $4,
           mime_type = $5,
           file_size = $6,
           is_published = $7,
           updated_at = NOW()
       WHERE id = $8 AND organization_id = $9
       RETURNING id, lesson_id AS "lessonId", course_id AS "courseId", title,
                 resource_type AS "resourceType", resource_url AS "resourceUrl",
                 storage_key AS "storageKey", file_name AS "fileName",
                 mime_type AS "mimeType", file_size AS "fileSize",
                 sort_order AS "sortOrder", is_published AS "isPublished",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        title,
        resourceType,
        resourceUrl || null,
        fileName || null,
        mimeType || null,
        fileSize ?? null,
        Boolean(isPublished),
        resourceId,
        organizationId,
      ]
    );
    return res.rows[0] || null;
  },

  async deleteResource(resourceId, organizationId) {
    const res = await query(
      'DELETE FROM learning_resources WHERE id = $1 AND organization_id = $2 RETURNING id',
      [resourceId, organizationId]
    );
    return res.rows[0] || null;
  },
};
