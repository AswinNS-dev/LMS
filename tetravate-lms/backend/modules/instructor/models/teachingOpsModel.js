import { pool, query } from '../../../config/db.js';

function appendSessionDateFilters(conditions, params, startIdx, { startDate, endDate, overlap = false } = {}) {
  let idx = startIdx;
  const startCol = overlap ? 'cs.end_time' : 'cs.start_time';
  const endCol = 'cs.start_time';

  if (startDate) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(startDate).trim())) {
      conditions.push(`${startCol} >= $${idx}::timestamptz`);
      params.push(`${String(startDate).trim()}T00:00:00.000Z`);
    } else {
      conditions.push(`${startCol} >= $${idx}`);
      params.push(startDate);
    }
    idx += 1;
  }
  if (endDate) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate).trim())) {
      conditions.push(`${endCol} <= $${idx}::timestamptz`);
      params.push(`${String(endDate).trim()}T23:59:59.999Z`);
    } else {
      conditions.push(`${endCol} <= $${idx}`);
      params.push(endDate);
    }
    idx += 1;
  }
  return idx;
}

export const teachingOpsModel = {
  async verifyCourseOwnership(courseId, instructorId, organizationId) {
    const res = await query(
      `SELECT id, title, organization_id AS "organizationId", instructor_id AS "instructorId"
       FROM courses
       WHERE id = $1 AND instructor_id = $2 AND organization_id = $3`,
      [courseId, instructorId, organizationId]
    );
    return res.rows[0] || null;
  },

  // ─── Schedule & Classes ─────────────────────────────────────────────────────
  async getClassSummary(instructorId, organizationId) {
    const sql = `
      SELECT
        COUNT(*) AS "totalClasses",
        COUNT(*) FILTER (WHERE cs.status = 'SCHEDULED' AND cs.end_time >= NOW()) AS "upcomingClasses",
        COUNT(*) FILTER (WHERE cs.status = 'COMPLETED') AS "completedClasses",
        COUNT(*) FILTER (WHERE cs.status = 'CANCELLED') AS "cancelledClasses",
        COUNT(*) FILTER (
          WHERE cs.status = 'SCHEDULED'
            AND cs.start_time >= DATE_TRUNC('day', NOW())
            AND cs.start_time < DATE_TRUNC('day', NOW()) + INTERVAL '1 day'
        ) AS "todayClasses",
        COUNT(*) FILTER (
          WHERE cs.status = 'SCHEDULED'
            AND cs.start_time >= DATE_TRUNC('week', NOW())
            AND cs.start_time < DATE_TRUNC('week', NOW()) + INTERVAL '7 days'
        ) AS "thisWeekClasses"
      FROM class_sessions cs
      INNER JOIN courses c ON cs.course_id = c.id
      WHERE c.instructor_id = $1 AND c.organization_id = $2 AND cs.organization_id = $2
    `;
    const res = await query(sql, [instructorId, organizationId]);
    const r = res.rows[0] || {};
    return {
      totalClasses: parseInt(r.totalClasses, 10) || 0,
      upcomingClasses: parseInt(r.upcomingClasses, 10) || 0,
      completedClasses: parseInt(r.completedClasses, 10) || 0,
      cancelledClasses: parseInt(r.cancelledClasses, 10) || 0,
      todayClasses: parseInt(r.todayClasses, 10) || 0,
      thisWeekClasses: parseInt(r.thisWeekClasses, 10) || 0,
    };
  },

  async findClasses(instructorId, organizationId, { courseId, status, search, startDate, endDate, sort } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'cs.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId && courseId !== 'ALL') {
      conditions.push(`cs.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (status && status !== 'ALL') {
      conditions.push(`cs.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (search && search.trim()) {
      conditions.push(`(cs.title ILIKE $${idx} OR c.title ILIKE $${idx} OR cs.location ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }
    idx = appendSessionDateFilters(conditions, params, idx, { startDate, endDate, overlap: true });

    const sortMap = {
      start_asc: 'cs.start_time ASC',
      start_desc: 'cs.start_time DESC',
      title_asc: 'LOWER(cs.title) ASC, cs.start_time ASC',
      course_asc: 'LOWER(c.title) ASC, cs.start_time ASC',
    };
    const orderBy = sortMap[sort] || sortMap.start_asc;

    const sql = `
      SELECT
        cs.id, cs.course_id AS "courseId", c.title AS "courseTitle",
        CONCAT(u.first_name, ' ', u.last_name) AS "instructorName",
        cs.title, cs.description, cs.instructions,
        cs.start_time AS "startTime", cs.end_time AS "endTime",
        ROUND(EXTRACT(EPOCH FROM (cs.end_time - cs.start_time)) / 60.0)::int AS "durationMinutes",
        cs.class_type AS "classType", cs.location, cs.meeting_url AS "meetingUrl",
        cs.status, cs.created_at AS "createdAt", cs.updated_at AS "updatedAt",
        COUNT(ar.id) AS "attendanceCount"
      FROM class_sessions cs
      INNER JOIN courses c ON cs.course_id = c.id
      INNER JOIN users u ON cs.instructor_id = u.id
      LEFT JOIN attendance_records ar ON ar.class_session_id = cs.id AND ar.organization_id = $2
      WHERE ${conditions.join(' AND ')}
      GROUP BY cs.id, c.title, u.first_name, u.last_name
      ORDER BY ${orderBy}
    `;
    const res = await query(sql, params);
    return res.rows.map((r) => ({
      ...r,
      durationMinutes: parseInt(r.durationMinutes, 10) || 0,
      attendanceCount: parseInt(r.attendanceCount, 10) || 0,
    }));
  },

  async findClassById(classId, instructorId, organizationId) {
    const res = await query(
      `SELECT
         cs.id, cs.course_id AS "courseId", c.title AS "courseTitle",
         cs.organization_id AS "organizationId", cs.instructor_id AS "instructorId",
         CONCAT(u.first_name, ' ', u.last_name) AS "instructorName",
         cs.title, cs.description, cs.instructions,
         cs.start_time AS "startTime", cs.end_time AS "endTime",
         ROUND(EXTRACT(EPOCH FROM (cs.end_time - cs.start_time)) / 60.0)::int AS "durationMinutes",
         cs.class_type AS "classType", cs.location, cs.meeting_url AS "meetingUrl",
         cs.status, cs.created_at AS "createdAt", cs.updated_at AS "updatedAt"
       FROM class_sessions cs
       INNER JOIN courses c ON cs.course_id = c.id
       INNER JOIN users u ON cs.instructor_id = u.id
       WHERE cs.id = $1 AND c.instructor_id = $2 AND c.organization_id = $3 AND cs.organization_id = $3`,
      [classId, instructorId, organizationId]
    );
    if (!res.rows[0]) return null;
    return {
      ...res.rows[0],
      durationMinutes: parseInt(res.rows[0].durationMinutes, 10) || 0,
    };
  },

  async findConflictingClasses(instructorId, organizationId, startTime, endTime, excludeClassId = null) {
    const params = [instructorId, organizationId, startTime, endTime];
    let excludeSql = '';
    if (excludeClassId) {
      params.push(excludeClassId);
      excludeSql = `AND cs.id <> $5`;
    }
    const res = await query(
      `SELECT cs.id, cs.title, c.title AS "courseTitle",
              cs.start_time AS "startTime", cs.end_time AS "endTime"
       FROM class_sessions cs
       INNER JOIN courses c ON cs.course_id = c.id
       WHERE c.instructor_id = $1
         AND c.organization_id = $2
         AND cs.organization_id = $2
         AND cs.status = 'SCHEDULED'
         AND cs.start_time < $4
         AND cs.end_time > $3
         ${excludeSql}
       ORDER BY cs.start_time ASC`,
      params
    );
    return res.rows;
  },

  async createClass(payload) {
    const res = await query(
      `INSERT INTO class_sessions
         (organization_id, course_id, instructor_id, title, description, instructions,
          start_time, end_time, class_type, location, meeting_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'SCHEDULED')
       RETURNING id, course_id AS "courseId", title, description, instructions,
                 start_time AS "startTime", end_time AS "endTime",
                 class_type AS "classType", location, meeting_url AS "meetingUrl",
                 status, created_at AS "createdAt"`,
      [
        payload.organizationId,
        payload.courseId,
        payload.instructorId,
        payload.title,
        payload.description || '',
        payload.instructions || '',
        payload.startTime,
        payload.endTime,
        payload.classType || 'ONLINE',
        payload.location || '',
        payload.meetingUrl || null,
      ]
    );
    return res.rows[0];
  },

  async updateClass(classId, organizationId, payload) {
    const res = await query(
      `UPDATE class_sessions
       SET title = $1, description = $2, instructions = $3,
           start_time = $4, end_time = $5, class_type = $6,
           location = $7, meeting_url = $8, updated_at = NOW()
       WHERE id = $9 AND organization_id = $10
       RETURNING id, course_id AS "courseId", title, description, instructions,
                 start_time AS "startTime", end_time AS "endTime",
                 class_type AS "classType", location, meeting_url AS "meetingUrl",
                 status, updated_at AS "updatedAt"`,
      [
        payload.title,
        payload.description ?? '',
        payload.instructions ?? '',
        payload.startTime,
        payload.endTime,
        payload.classType,
        payload.location ?? '',
        payload.meetingUrl || null,
        classId,
        organizationId,
      ]
    );
    return res.rows[0] || null;
  },

  async cancelClass(classId, organizationId) {
    const res = await query(
      `UPDATE class_sessions SET status = 'CANCELLED', updated_at = NOW()
       WHERE id = $1 AND organization_id = $2
       RETURNING id, status, updated_at AS "updatedAt"`,
      [classId, organizationId]
    );
    return res.rows[0] || null;
  },

  async completeClass(classId, organizationId) {
    const res = await query(
      `UPDATE class_sessions SET status = 'COMPLETED', updated_at = NOW()
       WHERE id = $1 AND organization_id = $2
       RETURNING id, status, updated_at AS "updatedAt"`,
      [classId, organizationId]
    );
    return res.rows[0] || null;
  },

  async findCourseEnrollments(courseId, organizationId) {
    const res = await query(
      `SELECT e.id AS "enrollmentId", u.id AS "learnerId",
              u.first_name AS "firstName", u.last_name AS "lastName", u.email
       FROM enrollments e
       INNER JOIN users u ON e.user_id = u.id
       WHERE e.course_id = $1 AND e.organization_id = $2 AND e.status = 'ACTIVE' AND u.organization_id = $2
       ORDER BY u.first_name ASC, u.last_name ASC`,
      [courseId, organizationId]
    );
    return res.rows;
  },

  // ─── Attendance ─────────────────────────────────────────────────────────────
  async getAttendanceSummary(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const conditions = [
      'c.instructor_id = $1',
      'c.organization_id = $2',
      'ar.organization_id = $2',
      "cs.status <> 'CANCELLED'",
    ];
    const params = [instructorId, organizationId];
    let idx = 3;
    if (courseId && courseId !== 'ALL') {
      conditions.push(`ar.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    idx = appendSessionDateFilters(conditions, params, idx, { startDate, endDate });

    const sql = `
      SELECT
        COUNT(DISTINCT ar.class_session_id) AS "totalSessions",
        COUNT(ar.id) AS "totalRecords",
        COUNT(ar.id) FILTER (WHERE ar.status = 'PRESENT') AS "presentCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'ABSENT') AS "absentCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'LATE') AS "lateCount",
        COUNT(ar.id) FILTER (WHERE ar.status = 'EXCUSED') AS "excusedCount"
      FROM attendance_records ar
      INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
      INNER JOIN courses c ON ar.course_id = c.id
      WHERE ${conditions.join(' AND ')}
    `;
    const res = await query(sql, params);
    const r = res.rows[0] || {};
    const total = parseInt(r.totalRecords, 10) || 0;
    const present = parseInt(r.presentCount, 10) || 0;
    const late = parseInt(r.lateCount, 10) || 0;
    const attendancePercentage = total > 0 ? Math.round(((present + late) / total) * 10000) / 100 : null;
    return {
      totalSessions: parseInt(r.totalSessions, 10) || 0,
      totalRecords: total,
      presentCount: present,
      absentCount: parseInt(r.absentCount, 10) || 0,
      lateCount: late,
      excusedCount: parseInt(r.excusedCount, 10) || 0,
      attendancePercentage,
    };
  },

  async findSessionAttendanceOverview(instructorId, organizationId, { courseId, startDate, endDate } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'cs.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;
    if (courseId && courseId !== 'ALL') {
      conditions.push(`cs.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    idx = appendSessionDateFilters(conditions, params, idx, { startDate, endDate });

    const res = await query(
      `SELECT
         cs.id AS "classSessionId", cs.title AS "classTitle",
         cs.course_id AS "courseId", c.title AS "courseTitle",
         cs.start_time AS "startTime", cs.status AS "classStatus",
         COUNT(ar.id) AS "totalMarked",
         COUNT(ar.id) FILTER (WHERE ar.status = 'PRESENT') AS "presentCount",
         COUNT(ar.id) FILTER (WHERE ar.status = 'ABSENT') AS "absentCount",
         COUNT(ar.id) FILTER (WHERE ar.status = 'LATE') AS "lateCount",
         COUNT(ar.id) FILTER (WHERE ar.status = 'EXCUSED') AS "excusedCount"
       FROM class_sessions cs
       INNER JOIN courses c ON cs.course_id = c.id
       LEFT JOIN attendance_records ar ON ar.class_session_id = cs.id AND ar.organization_id = $2
       WHERE ${conditions.join(' AND ')}
       GROUP BY cs.id, c.title
       ORDER BY cs.start_time DESC`,
      params
    );
    return res.rows.map((r) => ({
      ...r,
      totalMarked: parseInt(r.totalMarked, 10) || 0,
      presentCount: parseInt(r.presentCount, 10) || 0,
      absentCount: parseInt(r.absentCount, 10) || 0,
      lateCount: parseInt(r.lateCount, 10) || 0,
      excusedCount: parseInt(r.excusedCount, 10) || 0,
    }));
  },

  async findClassAttendanceRoster(classId, courseId, organizationId) {
    const res = await query(
      `SELECT
         e.id AS "enrollmentId",
         u.id AS "learnerId",
         u.first_name AS "firstName",
         u.last_name AS "lastName",
         u.email,
         ar.id AS "attendanceId",
         ar.status,
         ar.remarks,
         ar.marked_at AS "markedAt"
       FROM enrollments e
       INNER JOIN users u ON e.user_id = u.id
       LEFT JOIN attendance_records ar
         ON ar.class_session_id = $1 AND ar.learner_id = u.id AND ar.organization_id = $3
       WHERE e.course_id = $2 AND e.organization_id = $3 AND u.organization_id = $3
       ORDER BY u.first_name ASC, u.last_name ASC`,
      [classId, courseId, organizationId]
    );
    return res.rows;
  },

  async saveBulkAttendanceTransaction({ classSession, organizationId, instructorId, records }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const enrRes = await client.query(
        `SELECT id AS "enrollmentId", user_id AS "learnerId"
         FROM enrollments
         WHERE course_id = $1 AND organization_id = $2`,
        [classSession.courseId, organizationId]
      );
      const enrMap = new Map(enrRes.rows.map((r) => [r.learnerId, r.enrollmentId]));

      for (const rec of records) {
        const enrollmentId = enrMap.get(rec.learnerId);
        if (!enrollmentId) {
          const err = new Error(`Learner ${rec.learnerId} is not enrolled in this course`);
          err.statusCode = 400;
          err.code = 'LEARNER_NOT_ENROLLED';
          throw err;
        }

        await client.query(
          `INSERT INTO attendance_records
             (organization_id, course_id, class_session_id, learner_id, enrollment_id,
              status, remarks, marked_by, marked_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
           ON CONFLICT (class_session_id, learner_id) DO UPDATE
           SET status = EXCLUDED.status,
               remarks = EXCLUDED.remarks,
               marked_by = EXCLUDED.marked_by,
               marked_at = NOW(),
               updated_at = NOW()`,
          [
            organizationId,
            classSession.courseId,
            classSession.id,
            rec.learnerId,
            enrollmentId,
            rec.status,
            rec.remarks || '',
            instructorId,
          ]
        );
      }

      await client.query('COMMIT');
      return { savedCount: records.length };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findAttendanceHistory(instructorId, organizationId, { courseId, status, search, startDate, endDate } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'ar.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId && courseId !== 'ALL') {
      conditions.push(`ar.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (status && status !== 'ALL') {
      conditions.push(`ar.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (search && search.trim()) {
      conditions.push(`(u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx} OR u.email ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }
    idx = appendSessionDateFilters(conditions, params, idx, { startDate, endDate });

    const res = await query(
      `SELECT
         ar.id, ar.class_session_id AS "classSessionId", cs.title AS "classTitle",
         cs.start_time AS "startTime", ar.course_id AS "courseId", c.title AS "courseTitle",
         ar.learner_id AS "learnerId", u.first_name AS "firstName",
         u.last_name AS "lastName", u.email,
         ar.status, ar.remarks, ar.marked_at AS "markedAt"
       FROM attendance_records ar
       INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
       INNER JOIN courses c ON ar.course_id = c.id
       INNER JOIN users u ON ar.learner_id = u.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY cs.start_time DESC, u.first_name ASC`,
      params
    );
    return res.rows;
  },

  async findLearnerAttendanceDetails(learnerId, instructorId, organizationId) {
    const learnerRes = await query(
      `SELECT DISTINCT u.id, u.first_name AS "firstName", u.last_name AS "lastName", u.email
       FROM users u
       INNER JOIN enrollments e ON e.user_id = u.id
       INNER JOIN courses c ON e.course_id = c.id
       WHERE u.id = $1 AND u.organization_id = $3 AND e.organization_id = $3
         AND e.status = 'ACTIVE'
         AND c.instructor_id = $2 AND c.organization_id = $3`,
      [learnerId, instructorId, organizationId]
    );
    if (!learnerRes.rows[0]) return null;

    const recordsRes = await query(
      `SELECT
         ar.id, ar.class_session_id AS "classSessionId", cs.title AS "classTitle",
         cs.start_time AS "startTime", ar.course_id AS "courseId", c.title AS "courseTitle",
         ar.status, ar.remarks, ar.marked_at AS "markedAt"
       FROM attendance_records ar
       INNER JOIN class_sessions cs ON ar.class_session_id = cs.id
       INNER JOIN courses c ON ar.course_id = c.id
       WHERE ar.learner_id = $1 AND c.instructor_id = $2
         AND c.organization_id = $3 AND ar.organization_id = $3
         AND cs.status <> 'CANCELLED'
       ORDER BY cs.start_time DESC`,
      [learnerId, instructorId, organizationId]
    );

    const records = recordsRes.rows;
    const total = records.length;
    const present = records.filter((r) => r.status === 'PRESENT').length;
    const absent = records.filter((r) => r.status === 'ABSENT').length;
    const late = records.filter((r) => r.status === 'LATE').length;
    const excused = records.filter((r) => r.status === 'EXCUSED').length;

    return {
      learner: learnerRes.rows[0],
      summary: {
        totalSessions: total,
        presentCount: present,
        absentCount: absent,
        lateCount: late,
        excusedCount: excused,
        attendancePercentage: total > 0 ? Math.round(((present + late) / total) * 10000) / 100 : null,
      },
      records,
    };
  },

  // ─── Announcements ──────────────────────────────────────────────────────────
  async findAnnouncements(instructorId, organizationId, { courseId, status, search } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'a.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId && courseId !== 'ALL') {
      conditions.push(`a.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (status && status !== 'ALL') {
      conditions.push(`a.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (search && search.trim()) {
      conditions.push(`(a.title ILIKE $${idx} OR a.content ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const res = await query(
      `SELECT
         a.id, a.course_id AS "courseId", c.title AS "courseTitle",
         a.title, a.content, a.priority, a.status,
         a.published_at AS "publishedAt", a.created_at AS "createdAt", a.updated_at AS "updatedAt"
       FROM announcements a
       INNER JOIN courses c ON a.course_id = c.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY a.created_at DESC`,
      params
    );
    return res.rows;
  },

  async findAnnouncementById(announcementId, instructorId, organizationId) {
    const res = await query(
      `SELECT
         a.id, a.course_id AS "courseId", c.title AS "courseTitle",
         CONCAT(u.first_name, ' ', u.last_name) AS "instructorName",
         a.title, a.content, a.priority, a.status,
         a.published_at AS "publishedAt", a.created_at AS "createdAt", a.updated_at AS "updatedAt"
       FROM announcements a
       INNER JOIN courses c ON a.course_id = c.id
       INNER JOIN users u ON a.instructor_id = u.id
       WHERE a.id = $1 AND c.instructor_id = $2 AND c.organization_id = $3 AND a.organization_id = $3`,
      [announcementId, instructorId, organizationId]
    );
    return res.rows[0] || null;
  },

  async createAnnouncement(payload) {
    const publishedAt = payload.status === 'PUBLISHED' ? payload.publishedAt || new Date().toISOString() : null;
    const res = await query(
      `INSERT INTO announcements
         (organization_id, course_id, instructor_id, title, content, priority, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, course_id AS "courseId", title, content, priority, status,
                 published_at AS "publishedAt", created_at AS "createdAt"`,
      [
        payload.organizationId,
        payload.courseId,
        payload.instructorId,
        payload.title,
        payload.content,
        payload.priority || 'NORMAL',
        payload.status || 'DRAFT',
        publishedAt,
      ]
    );
    return res.rows[0];
  },

  async updateAnnouncement(announcementId, organizationId, payload) {
    const res = await query(
      `UPDATE announcements
       SET title = $1, content = $2, priority = $3, updated_at = NOW()
       WHERE id = $4 AND organization_id = $5
       RETURNING id, course_id AS "courseId", title, content, priority, status,
                 published_at AS "publishedAt", updated_at AS "updatedAt"`,
      [payload.title, payload.content, payload.priority, announcementId, organizationId]
    );
    return res.rows[0] || null;
  },

  async setAnnouncementStatus(announcementId, organizationId, status) {
    const res = await query(
      `UPDATE announcements
       SET status = $1,
           published_at = CASE WHEN $1 = 'PUBLISHED' AND published_at IS NULL THEN NOW() ELSE published_at END,
           updated_at = NOW()
       WHERE id = $2 AND organization_id = $3
       RETURNING id, status, published_at AS "publishedAt", updated_at AS "updatedAt"`,
      [status, announcementId, organizationId]
    );
    return res.rows[0] || null;
  },
};
