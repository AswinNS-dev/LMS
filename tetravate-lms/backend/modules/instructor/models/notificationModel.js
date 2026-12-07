import crypto from 'node:crypto';
import { query, getDbMode } from '../../../config/db.js';

async function safeQuery(sql, params = []) {
  try {
    return await query(sql, params);
  } catch {
    return { rows: [] };
  }
}

async function insertNotificationIfNew({
  userId,
  organizationId,
  type,
  title,
  message,
  link,
  relatedEntityType,
  relatedEntityId,
  eventKey,
  createdAt,
}) {
  const isSqlite = getDbMode() === 'sqlite';
  if (isSqlite) {
    const existing = await safeQuery(
      `SELECT id FROM notifications
       WHERE user_id = $1 AND organization_id = $2 AND type = $3 AND link = $4
       LIMIT 1`,
      [userId, organizationId, type, link]
    );
    if (existing.rows.length > 0) return false;
    await safeQuery(
      `INSERT INTO notifications (id, user_id, organization_id, type, title, message, link, is_read, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0, COALESCE($8, CURRENT_TIMESTAMP))`,
      [crypto.randomUUID(), userId, organizationId, type, title, message, link, createdAt || null]
    );
    return true;
  }

  try {
    const res = await query(
      `INSERT INTO notifications (
         id, user_id, organization_id, type, title, message, link,
         related_entity_type, related_entity_id, event_key, created_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11, NOW()))
       ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING
       RETURNING id`,
      [
        crypto.randomUUID(),
        userId,
        organizationId,
        type,
        title,
        message,
        link,
        relatedEntityType || null,
        relatedEntityId || null,
        eventKey || null,
        createdAt || null,
      ]
    );
    return res.rows.length > 0;
  } catch {
    // Fallback if optional 011_instructor_notifications.sql columns are not yet applied
    const existing = await safeQuery(
      `SELECT id FROM notifications
       WHERE user_id = $1 AND organization_id = $2 AND type = $3 AND link = $4
       LIMIT 1`,
      [userId, organizationId, type, link]
    );
    if (existing.rows.length > 0) return false;
    await safeQuery(
      `INSERT INTO notifications (id, user_id, organization_id, type, title, message, link, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, NOW()))`,
      [crypto.randomUUID(), userId, organizationId, type, title, message, link, createdAt || null]
    );
    return true;
  }
}

export const notificationModel = {
  /**
   * Synchronize real domain events into the notifications table idempotently.
   * Ensures both PostgreSQL (even before trigger backfill) and SQLite reflect
   * genuine enrollments, pending submissions, quiz attempts, messages, and classes.
   */
  async syncFromDomainEvents(instructorId, organizationId) {
    const [enrollmentsRes, submissionsRes, attemptsRes, messagesRes, classesRes] = await Promise.all([
      safeQuery(
        `SELECT e.id, e.user_id AS "learnerId", e.enrolled_at AS "createdAt",
                u.first_name || ' ' || u.last_name AS "learnerName",
                c.title AS "courseTitle"
         FROM enrollments e
         INNER JOIN courses c ON c.id = e.course_id
         INNER JOIN users u ON u.id = e.user_id
         WHERE c.instructor_id = $1 AND e.organization_id = $2
           AND COALESCE(e.status, 'ACTIVE') = 'ACTIVE'
         ORDER BY e.enrolled_at DESC
         LIMIT 15`,
        [instructorId, organizationId]
      ),
      safeQuery(
        `SELECT s.id, s.status, s.submitted_at AS "createdAt",
                u.first_name || ' ' || u.last_name AS "learnerName",
                a.title AS "assignmentTitle"
         FROM assignment_submissions s
         INNER JOIN assignments a ON a.id = s.assignment_id
         INNER JOIN courses c ON c.id = a.course_id
         INNER JOIN users u ON u.id = s.learner_id
         WHERE (a.created_by = $1 OR c.instructor_id = $1)
           AND s.organization_id = $2
           AND s.status IN ('SUBMITTED', 'RESUBMITTED')
         ORDER BY s.submitted_at DESC
         LIMIT 15`,
        [instructorId, organizationId]
      ),
      safeQuery(
        `SELECT qa.id, qa.submitted_at AS "createdAt",
                u.first_name || ' ' || u.last_name AS "learnerName",
                q.title AS "quizTitle"
         FROM quiz_attempts qa
         INNER JOIN quizzes q ON q.id = qa.quiz_id
         INNER JOIN courses c ON c.id = q.course_id
         INNER JOIN users u ON u.id = qa.learner_id
         WHERE (q.created_by = $1 OR c.instructor_id = $1)
           AND qa.organization_id = $2
           AND qa.status IN ('SUBMITTED', 'COMPLETED')
         ORDER BY qa.submitted_at DESC
         LIMIT 15`,
        [instructorId, organizationId]
      ),
      safeQuery(
        `SELECT m.id, m.conversation_id AS "conversationId", m.body, m.created_at AS "createdAt",
                u.first_name || ' ' || u.last_name AS "senderName",
                conv.subject
         FROM messages m
         INNER JOIN conversations conv ON conv.id = m.conversation_id
         INNER JOIN conversation_participants cp
           ON cp.conversation_id = m.conversation_id AND cp.user_id = $1 AND cp.organization_id = $2
         INNER JOIN users u ON u.id = m.sender_id
         WHERE m.organization_id = $2
           AND m.sender_id <> $1
         ORDER BY m.created_at DESC
         LIMIT 15`,
        [instructorId, organizationId]
      ),
      safeQuery(
        `SELECT cs.id, cs.title, cs.status, cs.updated_at AS "createdAt", c.title AS "courseTitle"
         FROM class_sessions cs
         INNER JOIN courses c ON c.id = cs.course_id
         WHERE cs.instructor_id = $1 AND cs.organization_id = $2
           AND cs.status = 'CANCELLED'
         ORDER BY cs.updated_at DESC
         LIMIT 10`,
        [instructorId, organizationId]
      ),
    ]);

    const inserts = [];

    for (const row of enrollmentsRes.rows) {
      inserts.push(
        insertNotificationIfNew({
          userId: instructorId,
          organizationId,
          type: 'NEW_ENROLLMENT',
          title: 'New learner enrolled',
          message: `${(row.learnerName || 'A learner').trim()} enrolled in "${row.courseTitle || 'your course'}".`,
          link: `/instructor/learners/${row.learnerId}`,
          relatedEntityType: 'ENROLLMENT',
          relatedEntityId: row.id,
          eventKey: `enrollment:${row.id}`,
          createdAt: row.createdAt,
        })
      );
    }

    for (const row of submissionsRes.rows) {
      inserts.push(
        insertNotificationIfNew({
          userId: instructorId,
          organizationId,
          type: 'ASSIGNMENT_SUBMISSION',
          title: 'Assignment requires grading',
          message: `${(row.learnerName || 'A learner').trim()} submitted "${row.assignmentTitle || 'assignment'}".`,
          link: `/instructor/submissions/${row.id}`,
          relatedEntityType: 'ASSIGNMENT_SUBMISSION',
          relatedEntityId: row.id,
          eventKey: `assignment_submission:${row.id}:${row.status}`,
          createdAt: row.createdAt,
        })
      );
    }

    for (const row of attemptsRes.rows) {
      inserts.push(
        insertNotificationIfNew({
          userId: instructorId,
          organizationId,
          type: 'ASSESSMENT_SUBMISSION',
          title: 'Quiz attempt submitted',
          message: `${(row.learnerName || 'A learner').trim()} completed "${row.quizTitle || 'quiz'}".`,
          link: `/instructor/attempts/${row.id}`,
          relatedEntityType: 'QUIZ_ATTEMPT',
          relatedEntityId: row.id,
          eventKey: `quiz_attempt:${row.id}`,
          createdAt: row.createdAt,
        })
      );
    }

    for (const row of messagesRes.rows) {
      const preview = String(row.body || '').trim().slice(0, 100);
      inserts.push(
        insertNotificationIfNew({
          userId: instructorId,
          organizationId,
          type: 'NEW_MESSAGE',
          title: `New message from ${(row.senderName || 'Learner').trim()}`,
          message: `${row.subject ? `${row.subject}: ` : ''}${preview || 'Sent you a message.'}`,
          link: `/instructor/messages?conversationId=${row.conversationId}`,
          relatedEntityType: 'MESSAGE',
          relatedEntityId: row.id,
          eventKey: `message:${row.id}`,
          createdAt: row.createdAt,
        })
      );
    }

    for (const row of classesRes.rows) {
      inserts.push(
        insertNotificationIfNew({
          userId: instructorId,
          organizationId,
          type: 'CLASS_UPDATED',
          title: 'Class session cancelled',
          message: `"${row.title}" (${row.courseTitle || 'Course'}) was marked as cancelled.`,
          link: `/instructor/classes/${row.id}`,
          relatedEntityType: 'CLASS_SESSION',
          relatedEntityId: row.id,
          eventKey: `class_cancelled:${row.id}`,
          createdAt: row.createdAt,
        })
      );
    }

    await Promise.all(inserts);
  },

  async list(instructorId, organizationId, { type = 'ALL', unreadOnly = false, search = '', page = 1, limit = 15 } = {}) {
    const conditions = ['user_id = $1', 'organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (type && type !== 'ALL') {
      conditions.push(`type = $${idx++}`);
      params.push(type);
    }

    if (unreadOnly) {
      conditions.push(getDbMode() === 'sqlite' ? 'is_read = 0' : 'is_read = FALSE');
    }

    if (search && search.trim()) {
      conditions.push(`(LOWER(title) LIKE LOWER($${idx}) OR LOWER(message) LIKE LOWER($${idx}))`);
      params.push(`%${search.trim()}%`);
      idx++;
    }

    const whereClause = conditions.join(' AND ');
    const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 50);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const [itemsRes, totalRes, unreadRes] = await Promise.all([
      query(
        `SELECT id,
                user_id AS "userId",
                organization_id AS "organizationId",
                type,
                title,
                message,
                link,
                is_read AS "isRead",
                created_at AS "createdAt",
                read_at AS "readAt"
         FROM notifications
         WHERE ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, safeLimit, offset]
      ),
      query(`SELECT COUNT(*) AS count FROM notifications WHERE ${whereClause}`, params),
      query(
        `SELECT COUNT(*) AS count FROM notifications
         WHERE user_id = $1 AND organization_id = $2 AND ${getDbMode() === 'sqlite' ? 'is_read = 0' : 'is_read = FALSE'}`,
        [instructorId, organizationId]
      ),
    ]);

    return {
      items: itemsRes.rows.map((r) => ({ ...r, isRead: Boolean(r.isRead) })),
      total: Number(totalRes.rows[0]?.count || 0),
      unreadCount: Number(unreadRes.rows[0]?.count || 0),
      page: safePage,
      limit: safeLimit,
    };
  },

  async getUnreadCount(instructorId, organizationId) {
    const res = await query(
      `SELECT COUNT(*) AS count FROM notifications
       WHERE user_id = $1 AND organization_id = $2 AND ${getDbMode() === 'sqlite' ? 'is_read = 0' : 'is_read = FALSE'}`,
      [instructorId, organizationId]
    );
    return Number(res.rows[0]?.count || 0);
  },

  async markAsRead(notificationId, instructorId, organizationId) {
    const isSqlite = getDbMode() === 'sqlite';
    const res = await query(
      `UPDATE notifications
       SET is_read = ${isSqlite ? '1' : 'TRUE'},
           read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
       WHERE id = $1 AND user_id = $2 AND organization_id = $3
       RETURNING id, type, title, message, link, is_read AS "isRead", created_at AS "createdAt", read_at AS "readAt"`,
      [notificationId, instructorId, organizationId]
    );
    const row = res.rows[0];
    return row ? { ...row, isRead: Boolean(row.isRead) } : null;
  },

  async markAllAsRead(instructorId, organizationId) {
    const isSqlite = getDbMode() === 'sqlite';
    const res = await query(
      `UPDATE notifications
       SET is_read = ${isSqlite ? '1' : 'TRUE'},
           read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
       WHERE user_id = $1 AND organization_id = $2 AND ${isSqlite ? 'is_read = 0' : 'is_read = FALSE'}
       RETURNING id`,
      [instructorId, organizationId]
    );
    return { updatedCount: res.rows.length };
  },
};
