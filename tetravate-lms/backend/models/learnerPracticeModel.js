import { randomUUID } from 'crypto';
import { query } from '../config/db.js';

// Data access for flashcards, the practice zone, course discussions and video
// timestamp bookmarks.
//
// Practice runs never touch assessments, assessment_attempts or grading. It
// reads published assessment questions only to build a private practice copy,
// and every answer is stored in the learner_* practice tables.

const AUTHOR_COLUMNS = `
  u.id AS "authorId",
  (u.first_name || ' ' || u.last_name) AS "authorName"
`;

export const learnerPracticeModel = {
  // -------------------------------------------------------------------------
  // Flashcards
  // -------------------------------------------------------------------------
  async listDecks(learnerId, organizationId) {
    const result = await query(
      `SELECT d.id, d.title, d.description, d.topic, d.course_id AS "courseId",
        c.title AS "courseTitle",
        d.last_studied_at AS "lastStudiedAt",
        d.created_at AS "createdAt", d.updated_at AS "updatedAt",
        (SELECT COUNT(*) FROM learner_flashcards f WHERE f.deck_id = d.id) AS "cardCount",
        (SELECT COUNT(*) FROM learner_flashcards f
          WHERE f.deck_id = d.id AND f.due_at <= NOW()) AS "dueCount",
        (SELECT COUNT(*) FROM learner_flashcards f
          WHERE f.deck_id = d.id AND f.repetitions >= 3) AS "masteredCount"
      FROM learner_flashcard_decks d
      LEFT JOIN courses c ON c.id = d.course_id AND c.organization_id = d.organization_id
      WHERE d.learner_id = $1 AND d.organization_id = $2
      ORDER BY d.updated_at DESC`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async findDeck(deckId, learnerId, organizationId) {
    const result = await query(
      `SELECT d.id, d.title, d.description, d.topic, d.course_id AS "courseId",
        c.title AS "courseTitle", d.last_studied_at AS "lastStudiedAt",
        d.created_at AS "createdAt", d.updated_at AS "updatedAt"
      FROM learner_flashcard_decks d
      LEFT JOIN courses c ON c.id = d.course_id AND c.organization_id = d.organization_id
      WHERE d.id = $1 AND d.learner_id = $2 AND d.organization_id = $3`,
      [deckId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async insertDeck({ learnerId, organizationId, courseId, title, description, topic }) {
    const result = await query(
      `INSERT INTO learner_flashcard_decks
      (id, organization_id, learner_id, course_id, title, description, topic)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id`,
      [randomUUID(), organizationId, learnerId, courseId, title, description, topic]
    );
    return result.rows[0].id;
  },

  async updateDeck({ deckId, learnerId, organizationId, changes }) {
    const allowed = [
      ['title', 'title'],
      ['description', 'description'],
      ['topic', 'topic'],
      ['courseId', 'course_id'],
      ['lastStudiedAt', 'last_studied_at'],
    ];
    const sets = [];
    const params = [];
    for (const [key, column] of allowed) {
      if (!Object.prototype.hasOwnProperty.call(changes, key)) continue;
      params.push(changes[key]);
      sets.push(column + ' = $' + params.length);
    }
    if (sets.length === 0) return false;
    params.push(deckId, learnerId, organizationId);
    const result = await query(
      `UPDATE learner_flashcard_decks
      SET ${sets.join(', ')}, updated_at = NOW()
      WHERE id = $${params.length - 2}
        AND learner_id = $${params.length - 1}
        AND organization_id = $${params.length}`,
      params
    );
    return result.rowCount > 0;
  },

  async deleteDeck(deckId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_flashcard_decks
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [deckId, learnerId, organizationId]
    );
    return result.rowCount > 0;
  },

  async listCards(deckId, learnerId, organizationId) {
    const result = await query(
      `SELECT f.id, f.deck_id AS "deckId", f.front, f.back, f.image_url AS "imageUrl",
        f.topic, f.ease_factor AS "easeFactor", f.interval_days AS "intervalDays",
        f.repetitions, f.due_at AS "dueAt", f.last_reviewed_at AS "lastReviewedAt",
        f.created_at AS "createdAt", f.updated_at AS "updatedAt"
      FROM learner_flashcards f
      WHERE f.deck_id = $1 AND f.learner_id = $2 AND f.organization_id = $3
      ORDER BY f.created_at, f.id`,
      [deckId, learnerId, organizationId]
    );
    return result.rows;
  },

  async findCard(cardId, learnerId, organizationId) {
    const result = await query(
      `SELECT f.id, f.deck_id AS "deckId", f.front, f.back, f.image_url AS "imageUrl",
        f.topic, f.ease_factor AS "easeFactor", f.interval_days AS "intervalDays",
        f.repetitions, f.due_at AS "dueAt", f.last_reviewed_at AS "lastReviewedAt"
      FROM learner_flashcards f
      WHERE f.id = $1 AND f.learner_id = $2 AND f.organization_id = $3`,
      [cardId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async insertCard({ deckId, learnerId, organizationId, front, back, imageUrl, topic }) {
    const result = await query(
      `INSERT INTO learner_flashcards
      (id, deck_id, organization_id, learner_id, front, back, image_url, topic)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id`,
      [randomUUID(), deckId, organizationId, learnerId, front, back, imageUrl, topic]
    );
    return result.rows[0].id;
  },

  async updateCard({ cardId, learnerId, organizationId, changes }) {
    const allowed = [
      ['front', 'front'],
      ['back', 'back'],
      ['imageUrl', 'image_url'],
      ['topic', 'topic'],
    ];
    const sets = [];
    const params = [];
    for (const [key, column] of allowed) {
      if (!Object.prototype.hasOwnProperty.call(changes, key)) continue;
      params.push(changes[key]);
      sets.push(column + ' = $' + params.length);
    }
    if (sets.length === 0) return false;
    params.push(cardId, learnerId, organizationId);
    const result = await query(
      `UPDATE learner_flashcards
      SET ${sets.join(', ')}, updated_at = NOW()
      WHERE id = $${params.length - 2}
        AND learner_id = $${params.length - 1}
        AND organization_id = $${params.length}`,
      params
    );
    return result.rowCount > 0;
  },

  async deleteCard(cardId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_flashcards
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [cardId, learnerId, organizationId]
    );
    return result.rowCount > 0;
  },

  async saveCardReview({ cardId, deckId, learnerId, organizationId, rating, easeFactor, intervalDays, repetitions, dueAt }) {
    await query(
      `UPDATE learner_flashcards
      SET ease_factor = $4, interval_days = $5, repetitions = $6,
        due_at = $7, last_reviewed_at = NOW(), updated_at = NOW()
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [cardId, learnerId, organizationId, easeFactor, intervalDays, repetitions, dueAt]
    );
    await query(
      `INSERT INTO learner_flashcard_reviews
      (id, card_id, deck_id, learner_id, organization_id, rating, interval_days)
      VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), cardId, deckId, learnerId, organizationId, rating, intervalDays]
    );
  },

  async dueCardsForDeck(deckId, learnerId, organizationId, limit = 40) {
    const result = await query(
      `SELECT f.id, f.front, f.back, f.image_url AS "imageUrl", f.topic,
        f.ease_factor AS "easeFactor", f.interval_days AS "intervalDays",
        f.repetitions, f.due_at AS "dueAt"
      FROM learner_flashcards f
      WHERE f.deck_id = $1 AND f.learner_id = $2 AND f.organization_id = $3
        AND f.due_at <= NOW()
      ORDER BY f.due_at
      LIMIT ${Math.max(1, Math.min(100, Number(limit) || 40))}`,
      [deckId, learnerId, organizationId]
    );
    return result.rows;
  },

  async flashcardSummary(learnerId, organizationId, weekCutoffIso) {
    const result = await query(
      `SELECT
        (SELECT COUNT(*) FROM learner_flashcards f
          WHERE f.learner_id = $1 AND f.organization_id = $2) AS "totalCards",
        (SELECT COUNT(*) FROM learner_flashcards f
          WHERE f.learner_id = $1 AND f.organization_id = $2 AND f.due_at <= NOW()) AS "dueCards",
        (SELECT COUNT(*) FROM learner_flashcard_reviews r
          WHERE r.learner_id = $1 AND r.organization_id = $2
          AND r.reviewed_at >= $3::timestamptz) AS "reviewsThisWeek"`,
      [learnerId, organizationId, weekCutoffIso]
    );
    return result.rows[0] || { totalCards: 0, dueCards: 0, reviewsThisWeek: 0 };
  },

  // -------------------------------------------------------------------------
  // Practice question sources
  // -------------------------------------------------------------------------
  async listPublishedQuestions({ learnerId, organizationId, assessmentId = null, courseId = null, limit = 10 }) {
    const result = await query(
      `SELECT q.id, q.question_text AS "questionText", q.question_type AS "questionType",
        q.options, q.correct_option_index AS "correctOptionIndex", q.explanation,
        q.points, a.id AS "assessmentId", a.title AS "assessmentTitle",
        a.course_id AS "courseId", c.title AS "courseTitle"
      FROM assessment_questions q
      INNER JOIN assessments a ON a.id = q.assessment_id AND a.organization_id = q.organization_id
      INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
      INNER JOIN enrollments e
        ON e.course_id = a.course_id AND e.user_id = $1 AND e.organization_id = $2
      WHERE q.organization_id = $2
        AND a.status = 'PUBLISHED'
        AND q.correct_option_index IS NOT NULL
        AND ($3::uuid IS NULL OR a.id = $3)
        AND ($4::uuid IS NULL OR a.course_id = $4)
      ORDER BY RANDOM()
      LIMIT ${Math.max(1, Math.min(50, Number(limit) || 10))}`,
      [learnerId, organizationId, assessmentId, courseId]
    );
    return result.rows;
  },

  async practiceTopics(learnerId, organizationId) {
    const result = await query(
      `SELECT a.id, a.title, c.id AS "courseId", c.title AS "courseTitle",
        (SELECT COUNT(*) FROM assessment_questions q
          WHERE q.assessment_id = a.id AND q.organization_id = a.organization_id) AS "questionCount"
      FROM assessments a
      INNER JOIN courses c ON c.id = a.course_id AND c.organization_id = a.organization_id
      INNER JOIN enrollments e
        ON e.course_id = a.course_id AND e.user_id = $1 AND e.organization_id = $2
      WHERE a.organization_id = $2 AND a.status = 'PUBLISHED'
      ORDER BY c.title, a.title`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  // Difficulty is derived from the learner's own practice accuracy, never from
  // an invented rating. Returns one row per assessment question seen before.
  async learnerAccuracy(learnerId, organizationId) {
    const result = await query(
      `SELECT pq.source_question_id AS "questionId",
        COUNT(*) AS "attempts",
        SUM(CASE WHEN pq.is_correct = TRUE THEN 1 ELSE 0 END) AS "correct"
      FROM learner_practice_questions pq
      WHERE pq.learner_id = $1
        AND pq.organization_id = $2
        AND pq.source = 'ASSESSMENT'
        AND pq.answered = TRUE
      GROUP BY pq.source_question_id`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async incorrectQuestionCopies(learnerId, organizationId, limit = 15) {
    const result = await query(
      `SELECT pq.question_text AS "questionText", pq.question_type AS "questionType",
        pq.options, pq.correct_option_index AS "correctOptionIndex", pq.explanation,
        pq.source_question_id AS "sourceQuestionId",
        MAX(pq.answered_at) AS "lastAnsweredAt"
      FROM learner_practice_questions pq
      WHERE pq.learner_id = $1
        AND pq.organization_id = $2
        AND pq.answered = TRUE
        AND pq.is_correct = FALSE
      GROUP BY pq.question_text, pq.question_type, pq.options,
        pq.correct_option_index, pq.explanation, pq.source_question_id
      ORDER BY "lastAnsweredAt" DESC
      LIMIT ${Math.max(1, Math.min(50, Number(limit) || 15))}`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  // -------------------------------------------------------------------------
  // Practice sessions
  // -------------------------------------------------------------------------
  async insertPracticeSession(session) {
    const result = await query(
      `INSERT INTO learner_practice_sessions
      (id, organization_id, learner_id, course_id, mode, topic, difficulty,
       is_timed, duration_minutes, question_count, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'IN_PROGRESS')
      RETURNING id, started_at AS "startedAt"`,
      [
        randomUUID(),
        session.organizationId,
        session.learnerId,
        session.courseId,
        session.mode,
        session.topic,
        session.difficulty,
        session.isTimed,
        session.durationMinutes,
        session.questions.length,
      ]
    );
    return result.rows[0];
  },

  async insertPracticeQuestions(sessionId, learnerId, organizationId, questions) {
    const rows = [];
    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index];
      const result = await query(
        `INSERT INTO learner_practice_questions
        (id, session_id, organization_id, learner_id, position, question_text, question_type,
         options, correct_option_index, explanation, source, source_question_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id`,
        [
          randomUUID(),
          sessionId,
          organizationId,
          learnerId,
          index + 1,
          question.questionText,
          question.questionType,
          JSON.stringify(question.options),
          question.correctOptionIndex,
          question.explanation,
          question.source,
          question.sourceQuestionId || null,
        ]
      );
      rows.push(result.rows[0].id);
    }
    return rows;
  },

  async listPracticeSessions(learnerId, organizationId, limit = 20) {
    const result = await query(
      `SELECT ps.id, ps.course_id AS "courseId", c.title AS "courseTitle", ps.mode, ps.topic,
        ps.difficulty, ps.is_timed AS "isTimed", ps.duration_minutes AS "durationMinutes",
        ps.question_count AS "questionCount", ps.correct_count AS "correctCount",
        ps.score, ps.status, ps.started_at AS "startedAt", ps.completed_at AS "completedAt"
      FROM learner_practice_sessions ps
      LEFT JOIN courses c ON c.id = ps.course_id AND c.organization_id = ps.organization_id
      WHERE ps.learner_id = $1 AND ps.organization_id = $2
      ORDER BY ps.started_at DESC
      LIMIT ${Math.max(1, Math.min(100, Number(limit) || 20))}`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async findPracticeSession(sessionId, learnerId, organizationId) {
    const result = await query(
      `SELECT ps.id, ps.course_id AS "courseId", c.title AS "courseTitle", ps.mode, ps.topic,
        ps.difficulty, ps.is_timed AS "isTimed", ps.duration_minutes AS "durationMinutes",
        ps.question_count AS "questionCount", ps.correct_count AS "correctCount",
        ps.score, ps.status, ps.started_at AS "startedAt", ps.completed_at AS "completedAt"
      FROM learner_practice_sessions ps
      LEFT JOIN courses c ON c.id = ps.course_id AND c.organization_id = ps.organization_id
      WHERE ps.id = $1 AND ps.learner_id = $2 AND ps.organization_id = $3`,
      [sessionId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listPracticeQuestions(sessionId, learnerId, organizationId) {
    const result = await query(
      `SELECT pq.id, pq.position, pq.question_text AS "questionText",
        pq.question_type AS "questionType", pq.options,
        pq.correct_option_index AS "correctOptionIndex", pq.explanation,
        pq.source, pq.answered, pq.selected_option_index AS "selectedOptionIndex",
        pq.is_correct AS "isCorrect", pq.answered_at AS "answeredAt"
      FROM learner_practice_questions pq
      WHERE pq.session_id = $1 AND pq.learner_id = $2 AND pq.organization_id = $3
      ORDER BY pq.position`,
      [sessionId, learnerId, organizationId]
    );
    return result.rows;
  },

  async findPracticeQuestion(questionId, sessionId, learnerId, organizationId) {
    const result = await query(
      `SELECT pq.id, pq.session_id AS "sessionId", pq.correct_option_index AS "correctOptionIndex",
        pq.answered, pq.position,
        (SELECT COUNT(*) FROM learner_practice_questions x WHERE x.session_id = pq.session_id) AS "questionCount"
      FROM learner_practice_questions pq
      WHERE pq.id = $1 AND pq.session_id = $2
        AND pq.learner_id = $3 AND pq.organization_id = $4`,
      [questionId, sessionId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async answerPracticeQuestion({ questionId, sessionId, learnerId, organizationId, selectedIndex, isCorrect }) {
    const result = await query(
      `UPDATE learner_practice_questions
      SET answered = TRUE, selected_option_index = $5, is_correct = $6, answered_at = NOW()
      WHERE id = $1 AND session_id = $2 AND learner_id = $3 AND organization_id = $4
      RETURNING position`,
      [questionId, sessionId, learnerId, organizationId, selectedIndex, isCorrect]
    );
    return result.rows[0] || null;
  },

  async practiceCounts(sessionId, learnerId, organizationId) {
    const result = await query(
      `SELECT COUNT(*) AS "total",
        SUM(CASE WHEN answered = TRUE THEN 1 ELSE 0 END) AS "answered",
        SUM(CASE WHEN is_correct = TRUE THEN 1 ELSE 0 END) AS "correct"
      FROM learner_practice_questions
      WHERE session_id = $1 AND learner_id = $2 AND organization_id = $3`,
      [sessionId, learnerId, organizationId]
    );
    return result.rows[0] || { total: 0, answered: 0, correct: 0 };
  },

  async completePracticeSession({ sessionId, learnerId, organizationId, correctCount, score }) {
    const result = await query(
      `UPDATE learner_practice_sessions
      SET status = 'COMPLETED', correct_count = $4, score = $5, completed_at = NOW()
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3
      RETURNING completed_at AS "completedAt"`,
      [sessionId, learnerId, organizationId, correctCount, score]
    );
    return result.rows[0] || null;
  },

  // -------------------------------------------------------------------------
  // Discussions
  // -------------------------------------------------------------------------
  async listThreads({ learnerId, organizationId, courseId = null, search = null, sort = 'recent' }) {
    const orderBy = sort === 'popular'
      ? '(SELECT COUNT(*) FROM learner_discussion_likes lk WHERE lk.thread_id = t.id) DESC, t.created_at DESC'
      : 't.created_at DESC';
    const result = await query(
      `SELECT t.id, t.title, t.body, t.course_id AS "courseId", c.title AS "courseTitle",
        t.lesson_id AS "lessonId", l.title AS "lessonTitle",
        t.is_pinned AS "isPinned", t.created_at AS "createdAt", t.updated_at AS "updatedAt",
        ${AUTHOR_COLUMNS},
        (SELECT COUNT(*) FROM learner_discussion_replies r
          WHERE r.thread_id = t.id AND r.is_removed = FALSE) AS "replyCount",
        (SELECT COUNT(*) FROM learner_discussion_likes lk WHERE lk.thread_id = t.id) AS "likeCount",
        EXISTS (SELECT 1 FROM learner_discussion_likes lk
          WHERE lk.thread_id = t.id AND lk.user_id = $1) AS "isLiked"
      FROM learner_discussion_threads t
      INNER JOIN users u ON u.id = t.author_id
      INNER JOIN courses c ON c.id = t.course_id AND c.organization_id = t.organization_id
      LEFT JOIN lessons l ON l.id = t.lesson_id AND l.organization_id = t.organization_id
      INNER JOIN enrollments e
        ON e.course_id = t.course_id AND e.user_id = $1 AND e.organization_id = $2
      WHERE t.organization_id = $2
        AND t.is_removed = FALSE
        AND ($3::uuid IS NULL OR t.course_id = $3)
        AND ($4::text IS NULL OR t.title ILIKE $4 OR t.body ILIKE $4)
      ORDER BY ${orderBy}`,
      [learnerId, organizationId, courseId, search ? '%' + search + '%' : null]
    );
    return result.rows;
  },

  async findThread(threadId, learnerId, organizationId) {
    const result = await query(
      `SELECT t.id, t.title, t.body, t.course_id AS "courseId", c.title AS "courseTitle",
        t.lesson_id AS "lessonId", l.title AS "lessonTitle",
        t.is_pinned AS "isPinned", t.created_at AS "createdAt", t.updated_at AS "updatedAt",
        ${AUTHOR_COLUMNS},
        (SELECT COUNT(*) FROM learner_discussion_likes lk WHERE lk.thread_id = t.id) AS "likeCount",
        EXISTS (SELECT 1 FROM learner_discussion_likes lk
          WHERE lk.thread_id = t.id AND lk.user_id = $2) AS "isLiked"
      FROM learner_discussion_threads t
      INNER JOIN users u ON u.id = t.author_id
      INNER JOIN courses c ON c.id = t.course_id AND c.organization_id = t.organization_id
      LEFT JOIN lessons l ON l.id = t.lesson_id AND l.organization_id = t.organization_id
      INNER JOIN enrollments e
        ON e.course_id = t.course_id AND e.user_id = $2 AND e.organization_id = $3
      WHERE t.id = $1 AND t.organization_id = $3 AND t.is_removed = FALSE`,
      [threadId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listReplies(threadId, learnerId) {
    const result = await query(
      `SELECT r.id, r.thread_id AS "threadId", r.parent_reply_id AS "parentReplyId",
        r.body, r.created_at AS "createdAt", r.updated_at AS "updatedAt",
        ${AUTHOR_COLUMNS},
        (SELECT COUNT(*) FROM learner_discussion_likes lk WHERE lk.reply_id = r.id) AS "likeCount",
        EXISTS (SELECT 1 FROM learner_discussion_likes lk
          WHERE lk.reply_id = r.id AND lk.user_id = $2) AS "isLiked"
      FROM learner_discussion_replies r
      INNER JOIN users u ON u.id = r.author_id
      WHERE r.thread_id = $1 AND r.is_removed = FALSE
      ORDER BY r.created_at`,
      [threadId, learnerId]
    );
    return result.rows;
  },

  async insertThread({ learnerId, organizationId, courseId, lessonId, title, body }) {
    const result = await query(
      `INSERT INTO learner_discussion_threads
      (id, organization_id, course_id, lesson_id, author_id, title, body)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id`,
      [randomUUID(), organizationId, courseId, lessonId, learnerId, title, body]
    );
    return result.rows[0].id;
  },

  async updateThread({ threadId, authorId, organizationId, title, body }) {
    const result = await query(
      `UPDATE learner_discussion_threads
      SET title = $4, body = $5, updated_at = NOW()
      WHERE id = $1 AND author_id = $2 AND organization_id = $3 AND is_removed = FALSE`,
      [threadId, authorId, organizationId, title, body]
    );
    return result.rowCount > 0;
  },

  async softDeleteThread({ threadId, authorId, organizationId }) {
    const result = await query(
      `UPDATE learner_discussion_threads
      SET is_removed = TRUE, updated_at = NOW()
      WHERE id = $1 AND author_id = $2 AND organization_id = $3`,
      [threadId, authorId, organizationId]
    );
    return result.rowCount > 0;
  },

  async insertReply({ threadId, organizationId, authorId, parentReplyId, body }) {
    const result = await query(
      `INSERT INTO learner_discussion_replies
      (id, thread_id, organization_id, author_id, parent_reply_id, body)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id`,
      [randomUUID(), threadId, organizationId, authorId, parentReplyId, body]
    );
    return result.rows[0].id;
  },

  async findReply(replyId, organizationId) {
    const result = await query(
      `SELECT r.id, r.thread_id AS "threadId", r.author_id AS "authorId",
        r.parent_reply_id AS "parentReplyId"
      FROM learner_discussion_replies r
      WHERE r.id = $1 AND r.organization_id = $2 AND r.is_removed = FALSE`,
      [replyId, organizationId]
    );
    return result.rows[0] || null;
  },

  async updateReply({ replyId, authorId, organizationId, body }) {
    const result = await query(
      `UPDATE learner_discussion_replies
      SET body = $4, updated_at = NOW()
      WHERE id = $1 AND author_id = $2 AND organization_id = $3 AND is_removed = FALSE`,
      [replyId, authorId, organizationId, body]
    );
    return result.rowCount > 0;
  },

  async softDeleteReply({ replyId, authorId, organizationId }) {
    const result = await query(
      `UPDATE learner_discussion_replies
      SET is_removed = TRUE, updated_at = NOW()
      WHERE id = $1 AND author_id = $2 AND organization_id = $3`,
      [replyId, authorId, organizationId]
    );
    return result.rowCount > 0;
  },

  async findLike(userId, targetKey) {
    const result = await query(
      `SELECT id FROM learner_discussion_likes WHERE user_id = $1 AND target_key = $2`,
      [userId, targetKey]
    );
    return result.rows[0] || null;
  },

  async insertLike({ userId, organizationId, targetKey, threadId, replyId }) {
    await query(
      `INSERT INTO learner_discussion_likes
      (id, organization_id, user_id, target_key, thread_id, reply_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (user_id, target_key) DO NOTHING`,
      [randomUUID(), organizationId, userId, targetKey, threadId, replyId]
    );
  },

  async deleteLike(userId, targetKey) {
    await query(
      'DELETE FROM learner_discussion_likes WHERE user_id = $1 AND target_key = $2',
      [userId, targetKey]
    );
  },

  async countLikes({ threadId = null, replyId = null }) {
    const result = await query(
      `SELECT COUNT(*) AS "total"
      FROM learner_discussion_likes
      WHERE ($1::uuid IS NULL OR thread_id = $1)
        AND ($2::uuid IS NULL OR reply_id = $2)`,
      [threadId, replyId]
    );
    return Number(result.rows[0]?.total || 0);
  },

  async insertReport({ organizationId, reporterId, targetKey, threadId, replyId, reason, details }) {
    const result = await query(
      `INSERT INTO learner_discussion_reports
      (id, organization_id, reporter_id, target_key, thread_id, reply_id, reason, details)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (reporter_id, target_key) DO NOTHING
      RETURNING id`,
      [randomUUID(), organizationId, reporterId, targetKey, threadId, replyId, reason, details]
    );
    return result.rows[0]?.id || null;
  },

  // -------------------------------------------------------------------------
  // Video timestamp bookmarks
  // -------------------------------------------------------------------------
  async listVideoBookmarks(learnerId, lessonId, organizationId) {
    const result = await query(
      `SELECT id, timestamp_seconds AS "timestampSeconds", label, created_at AS "createdAt"
      FROM learner_video_bookmarks
      WHERE learner_id = $1 AND lesson_id = $2 AND organization_id = $3
      ORDER BY timestamp_seconds`,
      [learnerId, lessonId, organizationId]
    );
    return result.rows;
  },

  async insertVideoBookmark({ learnerId, organizationId, lessonId, courseId, timestampSeconds, label }) {
    const result = await query(
      `INSERT INTO learner_video_bookmarks
      (id, organization_id, learner_id, lesson_id, course_id, timestamp_seconds, label)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (learner_id, lesson_id, timestamp_seconds) DO UPDATE SET label = EXCLUDED.label
      RETURNING id`,
      [randomUUID(), organizationId, learnerId, lessonId, courseId, timestampSeconds, label]
    );
    return result.rows[0].id;
  },

  async deleteVideoBookmark(bookmarkId, learnerId, organizationId, lessonId) {
    const result = await query(
      `DELETE FROM learner_video_bookmarks
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3 AND lesson_id = $4`,
      [bookmarkId, learnerId, organizationId, lessonId]
    );
    return result.rowCount > 0;
  },
};
