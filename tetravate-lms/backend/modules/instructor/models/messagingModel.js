import { query, withTransaction } from '../../../config/db.js';

export const messagingModel = {
  async findAuthorizedRecipients(instructorId, organizationId, { courseId, search } = {}) {
    const conditions = [
      'c.instructor_id = $1',
      'c.organization_id = $2',
      'e.organization_id = $2',
      'u.organization_id = $2',
      "u.role = 'LEARNER'",
      "e.status = 'ACTIVE'",
    ];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId) {
      conditions.push(`c.id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }

    if (search && search.trim()) {
      conditions.push(
        `(CONCAT(u.first_name, ' ', u.last_name) ILIKE $${idx} OR u.email ILIKE $${idx} OR c.title ILIKE $${idx})`
      );
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const res = await query(
      `SELECT
         u.id AS "learnerId",
         CONCAT(u.first_name, ' ', u.last_name) AS "learnerName",
         u.email AS "learnerEmail",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM enrollments e
       INNER JOIN courses c ON e.course_id = c.id
       INNER JOIN users u ON e.user_id = u.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.first_name ASC, u.last_name ASC, c.title ASC`,
      params
    );
    return res.rows;
  },

  async verifyAuthorizedLearnerCourse(instructorId, organizationId, learnerId, courseId) {
    const res = await query(
      `SELECT
         u.id AS "learnerId",
         CONCAT(u.first_name, ' ', u.last_name) AS "learnerName",
         u.email AS "learnerEmail",
         c.id AS "courseId",
         c.title AS "courseTitle"
       FROM enrollments e
       INNER JOIN courses c ON e.course_id = c.id
       INNER JOIN users u ON e.user_id = u.id
       WHERE c.instructor_id = $1
         AND c.organization_id = $2
         AND e.organization_id = $2
         AND u.organization_id = $2
         AND u.id = $3
         AND c.id = $4
         AND u.role = 'LEARNER'
         AND e.status = 'ACTIVE'
       LIMIT 1`,
      [instructorId, organizationId, learnerId, courseId]
    );
    return res.rows[0] || null;
  },

  async getUnreadSummary(userId, organizationId) {
    const res = await query(
      `SELECT
         COALESCE(SUM(unread_cnt), 0)::int AS "unreadCount",
         COUNT(*) FILTER (WHERE unread_cnt > 0)::int AS "unreadConversations"
       FROM (
         SELECT
           c.id,
           (
             SELECT COUNT(*)::int
             FROM messages m
             WHERE m.conversation_id = c.id
               AND m.organization_id = $2
               AND m.sender_id <> $1
               AND m.created_at > COALESCE(cp.last_read_at, TO_TIMESTAMP(0))
           ) AS unread_cnt
         FROM conversation_participants cp
         INNER JOIN conversations c ON cp.conversation_id = c.id
         WHERE cp.user_id = $1
           AND cp.organization_id = $2
           AND c.organization_id = $2
           AND c.status = 'ACTIVE'
       ) sub`,
      [userId, organizationId]
    );
    return res.rows[0] || { unreadCount: 0, unreadConversations: 0 };
  },

  async getConversationSummary(userId, organizationId) {
    const res = await query(
      `SELECT
         COUNT(*) FILTER (WHERE c.status = 'ACTIVE')::int AS "totalActive",
         COUNT(*) FILTER (WHERE c.status = 'ARCHIVED')::int AS "totalArchived"
       FROM conversation_participants cp
       INNER JOIN conversations c ON cp.conversation_id = c.id
       WHERE cp.user_id = $1
         AND cp.organization_id = $2
         AND c.organization_id = $2`,
      [userId, organizationId]
    );
    const unread = await this.getUnreadSummary(userId, organizationId);
    return {
      totalActive: res.rows[0]?.totalActive || 0,
      totalArchived: res.rows[0]?.totalArchived || 0,
      totalUnreadMessages: unread.unreadCount || 0,
      unreadConversations: unread.unreadConversations || 0,
    };
  },

  async findConversations(
    userId,
    organizationId,
    { status = 'ACTIVE', courseId, search, unreadOnly, sort = 'recent', page = 1, limit = 20 } = {}
  ) {
    const conditions = ['cp.user_id = $1', 'cp.organization_id = $2', 'c.organization_id = $2'];
    const params = [userId, organizationId];
    let idx = 3;

    if (status && status !== 'ALL') {
      conditions.push(`c.status = $${idx}`);
      params.push(status);
      idx += 1;
    }

    if (courseId && courseId !== 'ALL') {
      conditions.push(`c.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }

    if (unreadOnly) {
      conditions.push(`(
        SELECT COUNT(*)
        FROM messages m
        WHERE m.conversation_id = c.id
          AND m.organization_id = $2
          AND m.sender_id <> $1
          AND m.created_at > COALESCE(cp.last_read_at, TO_TIMESTAMP(0))
      ) > 0`);
    }

    if (search && search.trim()) {
      conditions.push(`(
        COALESCE(c.subject, '') ILIKE $${idx}
        OR COALESCE(co.title, '') ILIKE $${idx}
        OR EXISTS (
          SELECT 1
          FROM conversation_participants cp2
          INNER JOIN users u2 ON cp2.user_id = u2.id
          WHERE cp2.conversation_id = c.id
            AND cp2.user_id <> $1
            AND (
              CONCAT(u2.first_name, ' ', u2.last_name) ILIKE $${idx}
              OR u2.email ILIKE $${idx}
            )
        )
        OR EXISTS (
          SELECT 1
          FROM messages m2
          WHERE m2.conversation_id = c.id
            AND m2.content ILIKE $${idx}
        )
      )`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const whereClause = conditions.join(' AND ');

    const countRes = await query(
      `SELECT COUNT(*)::int AS total
       FROM conversation_participants cp
       INNER JOIN conversations c ON cp.conversation_id = c.id
       LEFT JOIN courses co ON c.course_id = co.id
       WHERE ${whereClause}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    const orderMap = {
      recent: 'c.last_message_at DESC, c.created_at DESC',
      oldest: 'c.last_message_at ASC, c.created_at ASC',
      unread: '"unreadCount" DESC, c.last_message_at DESC',
    };
    const orderBy = orderMap[sort] || orderMap.recent;
    const offset = (page - 1) * limit;

    const listParams = [...params, limit, offset];
    const limitIdx = idx;
    const offsetIdx = idx + 1;

    const res = await query(
      `SELECT
         c.id,
         c.subject,
         c.status,
         c.course_id AS "courseId",
         co.title AS "courseTitle",
         c.last_message_at AS "lastMessageAt",
         c.created_at AS "createdAt",
         c.updated_at AS "updatedAt",
         cp.last_read_at AS "lastReadAt",
         (
           SELECT COUNT(*)::int
           FROM messages m
           WHERE m.conversation_id = c.id
             AND m.organization_id = $2
             AND m.sender_id <> $1
             AND m.created_at > COALESCE(cp.last_read_at, TO_TIMESTAMP(0))
         ) AS "unreadCount",
         lm.id AS "latestMessageId",
         lm.content AS "latestMessageContent",
         lm.sender_id AS "latestMessageSenderId",
         lm.sender_name AS "latestMessageSenderName",
         lm.created_at AS "latestMessageCreatedAt",
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'userId', u_other.id,
                 'name', CONCAT(u_other.first_name, ' ', u_other.last_name),
                 'email', u_other.email,
                 'role', cp_other.participant_role
               )
               ORDER BY cp_other.joined_at ASC
             )
             FROM conversation_participants cp_other
             INNER JOIN users u_other ON cp_other.user_id = u_other.id
             WHERE cp_other.conversation_id = c.id
               AND cp_other.user_id <> $1
           ),
           '[]'::json
         ) AS participants
       FROM conversation_participants cp
       INNER JOIN conversations c ON cp.conversation_id = c.id
       LEFT JOIN courses co ON c.course_id = co.id
       LEFT JOIN LATERAL (
         SELECT
           m.id,
           m.content,
           m.sender_id,
           CONCAT(u_s.first_name, ' ', u_s.last_name) AS sender_name,
           m.created_at
         FROM messages m
         INNER JOIN users u_s ON m.sender_id = u_s.id
         WHERE m.conversation_id = c.id
         ORDER BY m.created_at DESC, m.id DESC
         LIMIT 1
       ) lm ON TRUE
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams
    );

    const conversations = res.rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      status: r.status,
      courseId: r.courseId,
      courseTitle: r.courseTitle,
      lastMessageAt: r.lastMessageAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      lastReadAt: r.lastReadAt,
      unreadCount: r.unreadCount,
      participants: Array.isArray(r.participants) ? r.participants : [],
      latestMessage: r.latestMessageId
        ? {
            id: r.latestMessageId,
            content: r.latestMessageContent,
            senderId: r.latestMessageSenderId,
            senderName: r.latestMessageSenderName,
            createdAt: r.latestMessageCreatedAt,
          }
        : null,
    }));

    return {
      conversations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async findConversationMembership(conversationId, userId, organizationId) {
    const res = await query(
      `SELECT
         c.id,
         c.organization_id AS "organizationId",
         c.course_id AS "courseId",
         co.title AS "courseTitle",
         c.subject,
         c.status,
         c.created_by AS "createdBy",
         c.last_message_at AS "lastMessageAt",
         c.created_at AS "createdAt",
         c.updated_at AS "updatedAt",
         cp.participant_role AS "myRole",
         cp.last_read_at AS "lastReadAt",
         (
           SELECT COUNT(*)::int
           FROM messages m
           WHERE m.conversation_id = c.id
             AND m.organization_id = $3
             AND m.sender_id <> $2
             AND m.created_at > COALESCE(cp.last_read_at, TO_TIMESTAMP(0))
         ) AS "unreadCount"
       FROM conversation_participants cp
       INNER JOIN conversations c ON cp.conversation_id = c.id
       LEFT JOIN courses co ON c.course_id = co.id
       WHERE c.id = $1
         AND cp.user_id = $2
         AND cp.organization_id = $3
         AND c.organization_id = $3
       LIMIT 1`,
      [conversationId, userId, organizationId]
    );
    if (!res.rows[0]) return null;

    const participantsRes = await query(
      `SELECT
         cp.user_id AS "userId",
         CONCAT(u.first_name, ' ', u.last_name) AS name,
         u.email,
         cp.participant_role AS role,
         cp.last_read_at AS "lastReadAt",
         cp.joined_at AS "joinedAt"
       FROM conversation_participants cp
       INNER JOIN users u ON cp.user_id = u.id
       WHERE cp.conversation_id = $1 AND cp.organization_id = $2
       ORDER BY cp.joined_at ASC`,
      [conversationId, organizationId]
    );

    return {
      ...res.rows[0],
      participants: participantsRes.rows,
    };
  },

  async findMessagesPage(conversationId, organizationId, { page = 1, limit = 30 } = {}) {
    const countRes = await query(
      `SELECT COUNT(*)::int AS total
       FROM messages
       WHERE conversation_id = $1 AND organization_id = $2`,
      [conversationId, organizationId]
    );
    const total = countRes.rows[0]?.total || 0;
    const offset = (page - 1) * limit;

    // Fetch newest-first slice for pagination, then reverse to chronological ASC for UI
    const res = await query(
      `SELECT * FROM (
         SELECT
           m.id,
           m.conversation_id AS "conversationId",
           m.sender_id AS "senderId",
           CONCAT(u.first_name, ' ', u.last_name) AS "senderName",
           cp.participant_role AS "senderRole",
           m.content,
           m.created_at AS "createdAt",
           m.updated_at AS "updatedAt"
         FROM messages m
         INNER JOIN users u ON m.sender_id = u.id
         LEFT JOIN conversation_participants cp
           ON cp.conversation_id = m.conversation_id AND cp.user_id = m.sender_id
         WHERE m.conversation_id = $1 AND m.organization_id = $2
         ORDER BY m.created_at DESC, m.id DESC
         LIMIT $3 OFFSET $4
       ) recent
       ORDER BY recent."createdAt" ASC, recent.id ASC`,
      [conversationId, organizationId, limit, offset]
    );

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      messages: res.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    };
  },

  async createOrAppendConversation({
    organizationId,
    instructorId,
    learnerId,
    courseId,
    subject,
    initialMessage,
  }) {
    return withTransaction(async (client) => {
      // Reuse existing ACTIVE 1:1 conversation for same (instructor, learner, course) if present
      const existingRes = await client.query(
        `SELECT c.id
         FROM conversations c
         INNER JOIN conversation_participants cp1
           ON cp1.conversation_id = c.id AND cp1.user_id = $2
         INNER JOIN conversation_participants cp2
           ON cp2.conversation_id = c.id AND cp2.user_id = $3
         WHERE c.organization_id = $1
           AND c.course_id = $4
           AND c.status = 'ACTIVE'
           AND (SELECT COUNT(*) FROM conversation_participants cp3 WHERE cp3.conversation_id = c.id) = 2
         ORDER BY c.last_message_at DESC
         LIMIT 1`,
        [organizationId, instructorId, learnerId, courseId]
      );

      let conversationId = existingRes.rows[0]?.id;
      let created = false;

      if (!conversationId) {
        const convRes = await client.query(
          `INSERT INTO conversations
             (organization_id, course_id, subject, status, created_by, last_message_at)
           VALUES ($1, $2, $3, 'ACTIVE', $4, NOW())
           RETURNING id`,
          [organizationId, courseId, subject || null, instructorId]
        );
        conversationId = convRes.rows[0].id;
        created = true;

        await client.query(
          `INSERT INTO conversation_participants
             (conversation_id, organization_id, user_id, participant_role, last_read_at)
           VALUES
             ($1, $2, $3, 'INSTRUCTOR', NOW()),
             ($1, $2, $4, 'LEARNER', NULL)`,
          [conversationId, organizationId, instructorId, learnerId]
        );
      } else {
        await client.query(
          `UPDATE conversations
           SET last_message_at = NOW(), updated_at = NOW()
           WHERE id = $1 AND organization_id = $2`,
          [conversationId, organizationId]
        );
        await client.query(
          `UPDATE conversation_participants
           SET last_read_at = NOW()
           WHERE conversation_id = $1 AND user_id = $2 AND organization_id = $3`,
          [conversationId, instructorId, organizationId]
        );
      }

      const msgRes = await client.query(
        `INSERT INTO messages (conversation_id, organization_id, sender_id, content)
         VALUES ($1, $2, $3, $4)
         RETURNING id, conversation_id AS "conversationId", sender_id AS "senderId",
                   content, created_at AS "createdAt", updated_at AS "updatedAt"`,
        [conversationId, organizationId, instructorId, initialMessage]
      );

      return { conversationId, created, message: msgRes.rows[0] };
    });
  },

  async createMessage({ conversationId, organizationId, senderId, content }) {
    return withTransaction(async (client) => {
      const msgRes = await client.query(
        `INSERT INTO messages (conversation_id, organization_id, sender_id, content)
         VALUES ($1, $2, $3, $4)
         RETURNING id, conversation_id AS "conversationId", sender_id AS "senderId",
                   content, created_at AS "createdAt", updated_at AS "updatedAt"`,
        [conversationId, organizationId, senderId, content]
      );

      await client.query(
        `UPDATE conversations
         SET last_message_at = NOW(), updated_at = NOW()
         WHERE id = $1 AND organization_id = $2`,
        [conversationId, organizationId]
      );

      await client.query(
        `UPDATE conversation_participants
         SET last_read_at = NOW()
         WHERE conversation_id = $1 AND user_id = $2 AND organization_id = $3`,
        [conversationId, senderId, organizationId]
      );

      const senderRes = await client.query(
        `SELECT CONCAT(u.first_name, ' ', u.last_name) AS "senderName",
                cp.participant_role AS "senderRole"
         FROM users u
         LEFT JOIN conversation_participants cp
           ON cp.conversation_id = $2 AND cp.user_id = u.id
         WHERE u.id = $1`,
        [senderId, conversationId]
      );

      return {
        ...msgRes.rows[0],
        senderName: senderRes.rows[0]?.senderName || 'Instructor',
        senderRole: senderRes.rows[0]?.senderRole || 'INSTRUCTOR',
      };
    });
  },

  async markConversationRead(conversationId, userId, organizationId) {
    const res = await query(
      `UPDATE conversation_participants
       SET last_read_at = NOW()
       WHERE conversation_id = $1 AND user_id = $2 AND organization_id = $3
       RETURNING last_read_at AS "lastReadAt"`,
      [conversationId, userId, organizationId]
    );
    return res.rows[0] || null;
  },

  async setConversationStatus(conversationId, organizationId, status) {
    const res = await query(
      `UPDATE conversations
       SET status = $1, updated_at = NOW()
       WHERE id = $2 AND organization_id = $3
       RETURNING id, status, updated_at AS "updatedAt"`,
      [status, conversationId, organizationId]
    );
    return res.rows[0] || null;
  },
};
