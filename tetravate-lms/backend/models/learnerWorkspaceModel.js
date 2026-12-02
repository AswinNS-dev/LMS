import { randomUUID } from 'crypto';
import { query, withTransaction } from '../config/db.js';
import { isMissingTableError } from '../services/learnerExperienceHelpers.js';

// Data access for the study planner, notes, bookmarks, calendar and personal
// goals. Every statement is scoped by organization_id and by the authenticated
// learner's user_id; neither value is ever taken from client input.

const STUDY_SESSION_COLUMNS = `
  s.id,
  s.title,
  s.objective,
  s.notes,
  s.study_date AS "studyDate",
  s.start_time AS "startTime",
  s.end_time AS "endTime",
  s.reminder_minutes AS "reminderMinutes",
  s.status,
  s.completed_at AS "completedAt",
  s.created_at AS "createdAt",
  s.updated_at AS "updatedAt",
  s.course_id AS "courseId",
  c.title AS "courseTitle",
  s.lesson_id AS "lessonId",
  l.title AS "lessonTitle"
`;

const STUDY_SESSION_JOINS = `
  FROM learner_study_sessions s
  LEFT JOIN courses c ON c.id = s.course_id AND c.organization_id = s.organization_id
  LEFT JOIN lessons l ON l.id = s.lesson_id AND l.organization_id = s.organization_id
`;

export const learnerWorkspaceModel = {
  // -------------------------------------------------------------------------
  // Study planner
  // -------------------------------------------------------------------------
  async listStudySessions({ learnerId, organizationId, from = null, to = null, courseId = null, status = null }) {
    const result = await query(
      `SELECT ${STUDY_SESSION_COLUMNS}
      ${STUDY_SESSION_JOINS}
      WHERE s.learner_id = $1
        AND s.organization_id = $2
        AND ($3::date IS NULL OR s.study_date >= $3)
        AND ($4::date IS NULL OR s.study_date <= $4)
        AND ($5::uuid IS NULL OR s.course_id = $5)
        AND ($6::text IS NULL OR s.status = $6)
      ORDER BY s.study_date, s.start_time`,
      [learnerId, organizationId, from, to, courseId, status]
    );
    return result.rows;
  },

  async findStudySession(sessionId, learnerId, organizationId) {
    const result = await query(
      `SELECT ${STUDY_SESSION_COLUMNS}
      ${STUDY_SESSION_JOINS}
      WHERE s.id = $1 AND s.learner_id = $2 AND s.organization_id = $3`,
      [sessionId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  // Returns pending sessions whose time range intersects the requested slot.
  // Times are compared as time values, so an overlap is detected regardless of
  // which session was created first.
  async listConflictingSessions({ learnerId, organizationId, studyDate, startTime, endTime, excludeId = null }) {
    const result = await query(
      `SELECT s.id, s.title, s.study_date AS "studyDate",
        s.start_time AS "startTime", s.end_time AS "endTime"
      FROM learner_study_sessions s
      WHERE s.learner_id = $1
        AND s.organization_id = $2
        AND s.study_date = $3
        AND s.status = 'PENDING'
        AND s.start_time < $5
        AND s.end_time > $4
        AND ($6::uuid IS NULL OR s.id <> $6)
      ORDER BY s.start_time`,
      [learnerId, organizationId, studyDate, startTime, endTime, excludeId]
    );
    return result.rows;
  },

  async insertStudySession(session) {
    const result = await query(
      `INSERT INTO learner_study_sessions
      (id, organization_id, learner_id, course_id, lesson_id, title, objective, notes,
       study_date, start_time, end_time, reminder_minutes, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'PENDING')
      RETURNING id`,
      [
        randomUUID(),
        session.organizationId,
        session.learnerId,
        session.courseId,
        session.lessonId,
        session.title,
        session.objective,
        session.notes,
        session.studyDate,
        session.startTime,
        session.endTime,
        session.reminderMinutes,
      ]
    );
    return result.rows[0].id;
  },

  async updateStudySession({ sessionId, learnerId, organizationId, changes }) {
    const allowed = [
      ['title', 'title'],
      ['objective', 'objective'],
      ['notes', 'notes'],
      ['courseId', 'course_id'],
      ['lessonId', 'lesson_id'],
      ['studyDate', 'study_date'],
      ['startTime', 'start_time'],
      ['endTime', 'end_time'],
      ['reminderMinutes', 'reminder_minutes'],
      ['status', 'status'],
      ['completedAt', 'completed_at'],
    ];
    const sets = [];
    const params = [];
    for (const [key, column] of allowed) {
      if (!Object.prototype.hasOwnProperty.call(changes, key)) continue;
      params.push(changes[key]);
      sets.push(column + ' = $' + params.length);
    }
    if (sets.length === 0) return false;
    params.push(sessionId, learnerId, organizationId);
    const result = await query(
      `UPDATE learner_study_sessions
      SET ${sets.join(', ')}, updated_at = NOW()
      WHERE id = $${params.length - 2}
        AND learner_id = $${params.length - 1}
        AND organization_id = $${params.length}`,
      params
    );
    return result.rowCount > 0;
  },

  async deleteStudySession(sessionId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_study_sessions
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [sessionId, learnerId, organizationId]
    );
    return result.rowCount > 0;
  },

  async getWeekGoal(learnerId, weekStart) {
    const result = await query(
      `SELECT id, week_start AS "weekStart", target_sessions AS "targetSessions",
        target_minutes AS "targetMinutes", updated_at AS "updatedAt"
      FROM learner_study_goals
      WHERE learner_id = $1 AND week_start = $2`,
      [learnerId, weekStart]
    );
    return result.rows[0] || null;
  },

  async saveWeekGoal({ learnerId, organizationId, weekStart, targetSessions, targetMinutes }) {
    const result = await query(
      `INSERT INTO learner_study_goals
      (id, organization_id, learner_id, week_start, target_sessions, target_minutes)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (learner_id, week_start) DO UPDATE SET
        target_sessions = EXCLUDED.target_sessions,
        target_minutes = EXCLUDED.target_minutes,
        updated_at = NOW()
      RETURNING week_start AS "weekStart", target_sessions AS "targetSessions",
        target_minutes AS "targetMinutes", updated_at AS "updatedAt"`,
      [randomUUID(), organizationId, learnerId, weekStart, targetSessions, targetMinutes]
    );
    return result.rows[0];
  },

  async findCourseForLearner(courseId, learnerId, organizationId) {
    const result = await query(
      `SELECT c.id, c.title, c.status
      FROM courses c
      INNER JOIN enrollments e
        ON e.course_id = c.id AND e.user_id = $2 AND e.organization_id = $3
      WHERE c.id = $1 AND c.organization_id = $3`,
      [courseId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async findLessonResource(resourceId, lessonId, organizationId) {
    const result = await query(
      `SELECT id, title, resource_type AS "resourceType", url
      FROM lesson_resources
      WHERE id = $1 AND lesson_id = $2 AND organization_id = $3`,
      [resourceId, lessonId, organizationId]
    );
    return result.rows[0] || null;
  },

  // -------------------------------------------------------------------------
  // Notes
  // -------------------------------------------------------------------------
  async listNotes({ learnerId, organizationId, search = null, courseId = null, lessonId = null, favouriteOnly = false, limit = 200 }) {
    const result = await query(
      `SELECT n.id, n.title, n.content, n.tags, n.is_favourite AS "isFavourite",
        n.course_id AS "courseId", c.title AS "courseTitle",
        n.lesson_id AS "lessonId", l.title AS "lessonTitle",
        n.created_at AS "createdAt", n.updated_at AS "updatedAt"
      FROM learner_notes n
      LEFT JOIN courses c ON c.id = n.course_id AND c.organization_id = n.organization_id
      LEFT JOIN lessons l ON l.id = n.lesson_id AND l.organization_id = n.organization_id
      WHERE n.learner_id = $1
        AND n.organization_id = $2
        AND ($3::uuid IS NULL OR n.course_id = $3)
        AND ($4::uuid IS NULL OR n.lesson_id = $4)
        AND ($5::boolean IS NULL OR n.is_favourite = $5)
        AND ($6::text IS NULL OR n.title ILIKE $6 OR n.content ILIKE $6)
      ORDER BY n.updated_at DESC
      LIMIT ${Math.max(1, Math.min(500, Number(limit) || 200))}`,
      [learnerId, organizationId, courseId, lessonId, favouriteOnly ? true : null, search ? '%' + search + '%' : null]
    );
    return result.rows;
  },

  async findNote(noteId, learnerId, organizationId) {
    const result = await query(
      `SELECT n.id, n.title, n.content, n.tags, n.is_favourite AS "isFavourite",
        n.course_id AS "courseId", c.title AS "courseTitle",
        n.lesson_id AS "lessonId", l.title AS "lessonTitle",
        n.created_at AS "createdAt", n.updated_at AS "updatedAt"
      FROM learner_notes n
      LEFT JOIN courses c ON c.id = n.course_id AND c.organization_id = n.organization_id
      LEFT JOIN lessons l ON l.id = n.lesson_id AND l.organization_id = n.organization_id
      WHERE n.id = $1 AND n.learner_id = $2 AND n.organization_id = $3`,
      [noteId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async insertNote({ learnerId, organizationId, courseId, lessonId, title, content, tags, isFavourite }) {
    const result = await query(
      `INSERT INTO learner_notes
      (id, organization_id, learner_id, course_id, lesson_id, title, content, tags, is_favourite)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id`,
      [randomUUID(), organizationId, learnerId, courseId, lessonId, title, content, tags, isFavourite]
    );
    return result.rows[0].id;
  },

  async updateNote({ noteId, learnerId, organizationId, changes }) {
    const allowed = [
      ['title', 'title'],
      ['content', 'content'],
      ['tags', 'tags'],
      ['isFavourite', 'is_favourite'],
      ['courseId', 'course_id'],
      ['lessonId', 'lesson_id'],
    ];
    const sets = [];
    const params = [];
    for (const [key, column] of allowed) {
      if (!Object.prototype.hasOwnProperty.call(changes, key)) continue;
      params.push(changes[key]);
      sets.push(column + ' = $' + params.length);
    }
    if (sets.length === 0) return false;
    params.push(noteId, learnerId, organizationId);
    const result = await query(
      `UPDATE learner_notes
      SET ${sets.join(', ')}, updated_at = NOW()
      WHERE id = $${params.length - 2}
        AND learner_id = $${params.length - 1}
        AND organization_id = $${params.length}`,
      params
    );
    return result.rowCount > 0;
  },

  async deleteNote(noteId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_notes
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [noteId, learnerId, organizationId]
    );
    return result.rowCount > 0;
  },

  // -------------------------------------------------------------------------
  // Bookmarks
  // -------------------------------------------------------------------------
  async listBookmarks({ learnerId, organizationId, bookmarkType = null, search = null }) {
    const result = await query(
      `SELECT b.id, b.bookmark_type AS "bookmarkType", b.target_key AS "targetKey",
        b.course_id AS "courseId", c.title AS "courseTitle", c.status AS "courseStatus",
        b.lesson_id AS "lessonId", l.title AS "lessonTitle",
        b.resource_id AS "resourceId", b.resource_url AS "resourceUrl",
        b.title_snapshot AS "title", b.note, b.timestamp_seconds AS "timestampSeconds",
        b.created_at AS "createdAt"
      FROM learner_bookmarks b
      LEFT JOIN courses c ON c.id = b.course_id AND c.organization_id = b.organization_id
      LEFT JOIN lessons l ON l.id = b.lesson_id AND l.organization_id = b.organization_id
      WHERE b.learner_id = $1
        AND b.organization_id = $2
        AND ($3::text IS NULL OR b.bookmark_type = $3)
        AND ($4::text IS NULL OR b.title_snapshot ILIKE $4 OR COALESCE(b.note, '') ILIKE $4)
      ORDER BY b.created_at DESC`,
      [learnerId, organizationId, bookmarkType, search ? '%' + search + '%' : null]
    );
    return result.rows;
  },

  async findBookmarkByKey(learnerId, targetKey) {
    const result = await query(
      `SELECT id FROM learner_bookmarks WHERE learner_id = $1 AND target_key = $2`,
      [learnerId, targetKey]
    );
    return result.rows[0] || null;
  },

  async insertBookmark(bookmark) {
    const result = await query(
      `INSERT INTO learner_bookmarks
      (id, organization_id, learner_id, bookmark_type, target_key, course_id, lesson_id,
       resource_id, resource_url, title_snapshot, note, timestamp_seconds)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (learner_id, target_key) DO UPDATE SET
        note = EXCLUDED.note,
        title_snapshot = EXCLUDED.title_snapshot
      RETURNING id`,
      [
        randomUUID(),
        bookmark.organizationId,
        bookmark.learnerId,
        bookmark.bookmarkType,
        bookmark.targetKey,
        bookmark.courseId,
        bookmark.lessonId,
        bookmark.resourceId,
        bookmark.resourceUrl,
        bookmark.title,
        bookmark.note,
        bookmark.timestampSeconds,
      ]
    );
    return result.rows[0].id;
  },

  async deleteBookmark(bookmarkId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_bookmarks
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [bookmarkId, learnerId, organizationId]
    );
    return result.rowCount > 0;
  },

  // -------------------------------------------------------------------------
  // Calendar sources (read-only, tenant + enrollment scoped)
  // -------------------------------------------------------------------------
  async listAssessmentEvents(learnerId, organizationId, from, to) {
    const result = await query(
      `SELECT a.id, a.title, a.due_at AS "dueAt", c.title AS "courseTitle", c.id AS "courseId"
      FROM assessments a
      INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
      INNER JOIN enrollments e
        ON e.course_id = a.course_id AND e.user_id = $1 AND e.organization_id = $2
      WHERE a.organization_id = $2
        AND a.status = 'PUBLISHED'
        AND a.due_at IS NOT NULL
        AND a.due_at >= $3
        AND a.due_at <= $4
      ORDER BY a.due_at`,
      [learnerId, organizationId, from, to]
    );
    return result.rows;
  },

  async listAssignmentEvents(learnerId, organizationId, from, to) {
    try {
      const result = await query(
        `SELECT a.id, a.title, a.due_date AS "dueAt", c.title AS "courseTitle", c.id AS "courseId"
        FROM assignments a
        INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
        INNER JOIN enrollments e
          ON e.course_id = a.course_id AND e.user_id = $1 AND e.organization_id = $2
        WHERE a.organization_id = $2
          AND a.is_published = TRUE
          AND a.due_date >= $3
          AND a.due_date <= $4
        ORDER BY a.due_date`,
        [learnerId, organizationId, from, to]
      );
      return result.rows;
    } catch (error) {
      if (isMissingTableError(error)) return [];
      throw error;
    }
  },
};
