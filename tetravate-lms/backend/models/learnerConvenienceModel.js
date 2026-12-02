import { randomUUID } from 'crypto';
import { query } from '../config/db.js';

// Global learning search, personal documents, accessibility preferences,
// course feedback, offline download records and recent searches.

export const learnerConvenienceModel = {
  // -------------------------------------------------------------------------
  // Global search sources. Each source is separately authorized: courses and
  // lessons require enrollment, notes/bookmarks/decks/documents are personal.
  // -------------------------------------------------------------------------
  async searchCourses(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT c.id, c.title, c.description, c.category
      FROM courses c
      INNER JOIN enrollments e
        ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
      WHERE c.organization_id = $2
        AND c.status = 'PUBLISHED'
        AND (c.title ILIKE $3 OR c.description ILIKE $3 OR c.category ILIKE $3)
      ORDER BY c.title
      LIMIT 10`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  async searchLessons(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT l.id, l.title, l.description, l.content_text AS "contentText",
        c.id AS "courseId", c.title AS "courseTitle"
      FROM lessons l
      INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
      INNER JOIN enrollments e
        ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
      WHERE l.organization_id = $2
        AND l.is_published = TRUE
        AND (l.title ILIKE $3 OR l.description ILIKE $3 OR l.content_text ILIKE $3)
      ORDER BY c.title, l.position
      LIMIT 12`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  async searchNotes(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT n.id, n.title, n.content, n.course_id AS "courseId", n.lesson_id AS "lessonId"
      FROM learner_notes n
      WHERE n.learner_id = $1 AND n.organization_id = $2
        AND (n.title ILIKE $3 OR n.content ILIKE $3)
      ORDER BY n.updated_at DESC
      LIMIT 10`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  async searchBookmarks(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT b.id, b.bookmark_type AS "bookmarkType", b.title_snapshot AS title,
        b.note, b.course_id AS "courseId", b.lesson_id AS "lessonId",
        b.resource_url AS "resourceUrl"
      FROM learner_bookmarks b
      WHERE b.learner_id = $1 AND b.organization_id = $2
        AND (b.title_snapshot ILIKE $3 OR COALESCE(b.note, '') ILIKE $3)
      ORDER BY b.created_at DESC
      LIMIT 10`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  async searchDecks(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT d.id, d.title, d.description, d.topic,
        (SELECT COUNT(*) FROM learner_flashcards f WHERE f.deck_id = d.id) AS "cardCount"
      FROM learner_flashcard_decks d
      WHERE d.learner_id = $1 AND d.organization_id = $2
        AND (d.title ILIKE $3 OR d.description ILIKE $3 OR d.topic ILIKE $3)
      ORDER BY d.updated_at DESC
      LIMIT 8`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  async searchDiscussions(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT t.id, t.title, t.body, t.course_id AS "courseId", c.title AS "courseTitle"
      FROM learner_discussion_threads t
      INNER JOIN courses c ON c.id = t.course_id AND c.organization_id = t.organization_id
      INNER JOIN enrollments e
        ON e.course_id = t.course_id AND e.user_id = $1 AND e.organization_id = $2
      WHERE t.organization_id = $2
        AND t.is_removed = FALSE
        AND (t.title ILIKE $3 OR t.body ILIKE $3)
      ORDER BY t.created_at DESC
      LIMIT 8`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  async searchAiSets(learnerId, organizationId, pattern) {
    const result = await query(
      `SELECT s.id, s.title, s.difficulty, s.question_count AS "questionCount",
        s.course_id AS "courseId"
      FROM learner_ai_practice_sets s
      WHERE s.learner_id = $1 AND s.organization_id = $2 AND s.title ILIKE $3
      ORDER BY s.created_at DESC
      LIMIT 5`,
      [learnerId, organizationId, pattern]
    );
    return result.rows;
  },

  // -------------------------------------------------------------------------
  // Recent searches (personal, bounded)
  // -------------------------------------------------------------------------
  async listRecentSearches(learnerId, organizationId, limit = 8) {
    const result = await query(
      `SELECT term, created_at AS "createdAt"
      FROM learner_search_history
      WHERE learner_id = $1 AND organization_id = $2
      ORDER BY created_at DESC
      LIMIT ${Math.max(1, Math.min(20, Number(limit) || 8))}`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async recordSearch(learnerId, organizationId, term) {
    await query(
      `INSERT INTO learner_search_history (id, organization_id, learner_id, term)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (learner_id, term) DO UPDATE SET created_at = NOW()`,
      [randomUUID(), organizationId, learnerId, term]
    );
  },

  async clearSearches(learnerId, organizationId) {
    await query(
      'DELETE FROM learner_search_history WHERE learner_id = $1 AND organization_id = $2',
      [learnerId, organizationId]
    );
  },

  // -------------------------------------------------------------------------
  // Personal documents (metadata; bytes are written by the controller)
  // -------------------------------------------------------------------------
  async listDocuments(learnerId, organizationId, search = null) {
    const result = await query(
      `SELECT d.id, d.title, d.description, d.category, d.tags,
        d.file_name AS "fileName", d.mime_type AS "mimeType", d.file_size AS "fileSize",
        d.course_id AS "courseId", c.title AS "courseTitle",
        d.created_at AS "createdAt"
      FROM learner_documents d
      LEFT JOIN courses c ON c.id = d.course_id AND c.organization_id = d.organization_id
      WHERE d.learner_id = $1 AND d.organization_id = $2
        AND ($3::text IS NULL OR d.title ILIKE $3 OR d.description ILIKE $3
          OR d.category ILIKE $3 OR d.file_name ILIKE $3)
      ORDER BY d.created_at DESC`,
      [learnerId, organizationId, search ? '%' + search + '%' : null]
    );
    return result.rows;
  },

  async findDocument(documentId, learnerId, organizationId) {
    const result = await query(
      `SELECT id, title, file_name AS "fileName", storage_key AS "storageKey",
        mime_type AS "mimeType", file_size AS "fileSize"
      FROM learner_documents
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [documentId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async insertDocument(document) {
    const result = await query(
      `INSERT INTO learner_documents
      (id, organization_id, learner_id, course_id, title, description, category, tags,
       file_name, storage_key, mime_type, file_size)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id, created_at AS "createdAt"`,
      [
        document.id,
        document.organizationId,
        document.learnerId,
        document.courseId,
        document.title,
        document.description,
        document.category,
        JSON.stringify(document.tags || []),
        document.fileName,
        document.storageKey,
        document.mimeType,
        document.fileSize,
      ]
    );
    return result.rows[0];
  },

  async deleteDocument(documentId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_documents
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3
      RETURNING storage_key AS "storageKey"`,
      [documentId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  // -------------------------------------------------------------------------
  // Accessibility preferences
  // -------------------------------------------------------------------------
  async getAccessibility(userId, organizationId) {
    const result = await query(
      `SELECT font_scale AS "fontScale", text_spacing AS "textSpacing",
        reduced_motion AS "reducedMotion", high_contrast AS "highContrast",
        captions_enabled AS "captionsEnabled", transcript_visible AS "transcriptVisible",
        updated_at AS "updatedAt"
      FROM learner_accessibility_preferences
      WHERE user_id = $1 AND organization_id = $2`,
      [userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async saveAccessibility({ userId, organizationId, preferences }) {
    const result = await query(
      `INSERT INTO learner_accessibility_preferences
      (user_id, organization_id, font_scale, text_spacing, reduced_motion, high_contrast,
       captions_enabled, transcript_visible)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (user_id) DO UPDATE SET
        font_scale = EXCLUDED.font_scale,
        text_spacing = EXCLUDED.text_spacing,
        reduced_motion = EXCLUDED.reduced_motion,
        high_contrast = EXCLUDED.high_contrast,
        captions_enabled = EXCLUDED.captions_enabled,
        transcript_visible = EXCLUDED.transcript_visible,
        updated_at = NOW()
      RETURNING font_scale AS "fontScale", text_spacing AS "textSpacing",
        reduced_motion AS "reducedMotion", high_contrast AS "highContrast",
        captions_enabled AS "captionsEnabled", transcript_visible AS "transcriptVisible",
        updated_at AS "updatedAt"`,
      [
        userId,
        organizationId,
        preferences.fontScale,
        preferences.textSpacing,
        preferences.reducedMotion,
        preferences.highContrast,
        preferences.captionsEnabled,
        preferences.transcriptVisible,
      ]
    );
    return result.rows[0];
  },

  // -------------------------------------------------------------------------
  // Course feedback
  // -------------------------------------------------------------------------
  async listFeedback(learnerId, organizationId) {
    const result = await query(
      `SELECT f.id, f.course_id AS "courseId", c.title AS "courseTitle",
        f.course_rating AS "courseRating", f.experience_rating AS "experienceRating",
        f.content_rating AS "contentRating", f.instructor_rating AS "instructorRating",
        f.comments, f.suggestions, f.created_at AS "createdAt", f.updated_at AS "updatedAt"
      FROM learner_course_feedback f
      INNER JOIN courses c ON c.id = f.course_id AND c.organization_id = f.organization_id
      WHERE f.learner_id = $1 AND f.organization_id = $2
      ORDER BY f.updated_at DESC`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async feedbackCourses(learnerId, organizationId) {
    const result = await query(
      `SELECT c.id, c.title, c.category, e.progress,
        f.id AS "feedbackId", f.course_rating AS "courseRating", f.updated_at AS "feedbackAt"
      FROM enrollments e
      INNER JOIN courses c ON c.id = e.course_id AND c.organization_id = e.organization_id
      LEFT JOIN learner_course_feedback f
        ON f.course_id = c.id AND f.learner_id = e.user_id AND f.organization_id = e.organization_id
      WHERE e.user_id = $1 AND e.organization_id = $2
      ORDER BY c.title`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async offlineCandidates(learnerId, organizationId, limit = 100) {
    const result = await query(
      `SELECT l.id, l.title, l.description, l.content_type AS "contentType",
        l.estimated_minutes AS "estimatedMinutes",
        CASE WHEN l.content_text IS NULL OR l.content_text = '' THEN FALSE ELSE TRUE END AS "hasText",
        c.id AS "courseId", c.title AS "courseTitle"
      FROM lessons l
      INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
      INNER JOIN enrollments e
        ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
      WHERE l.organization_id = $2 AND l.is_published = TRUE
      ORDER BY c.title, l.position
      LIMIT ${Math.max(1, Math.min(300, Number(limit) || 100))}`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async findFeedbackForCourse(learnerId, courseId, organizationId) {
    const result = await query(
      `SELECT id, course_rating AS "courseRating", updated_at AS "updatedAt"
      FROM learner_course_feedback
      WHERE learner_id = $1 AND course_id = $2 AND organization_id = $3`,
      [learnerId, courseId, organizationId]
    );
    return result.rows[0] || null;
  },

  async saveFeedback(feedback) {
    const result = await query(
      `INSERT INTO learner_course_feedback
      (id, organization_id, learner_id, course_id, course_rating, experience_rating,
       content_rating, instructor_rating, comments, suggestions)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (learner_id, course_id) DO UPDATE SET
        course_rating = EXCLUDED.course_rating,
        experience_rating = EXCLUDED.experience_rating,
        content_rating = EXCLUDED.content_rating,
        instructor_rating = EXCLUDED.instructor_rating,
        comments = EXCLUDED.comments,
        suggestions = EXCLUDED.suggestions,
        updated_at = NOW()
      RETURNING id, updated_at AS "updatedAt"`,
      [
        randomUUID(),
        feedback.organizationId,
        feedback.learnerId,
        feedback.courseId,
        feedback.courseRating,
        feedback.experienceRating,
        feedback.contentRating,
        feedback.instructorRating,
        feedback.comments,
        feedback.suggestions,
      ]
    );
    return result.rows[0];
  },

  // -------------------------------------------------------------------------
  // Offline download records (the bytes live in the browser cache)
  // -------------------------------------------------------------------------
  async listOfflineDownloads(learnerId, organizationId) {
    const result = await query(
      `SELECT id, resource_key AS "resourceKey", resource_type AS "resourceType",
        title, created_at AS "createdAt"
      FROM learner_offline_downloads
      WHERE learner_id = $1 AND organization_id = $2
      ORDER BY created_at DESC`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async insertOfflineDownload({ learnerId, organizationId, resourceKey, resourceType, title }) {
    const result = await query(
      `INSERT INTO learner_offline_downloads
      (id, organization_id, learner_id, resource_key, resource_type, title)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (learner_id, resource_key) DO NOTHING
      RETURNING id`,
      [randomUUID(), organizationId, learnerId, resourceKey, resourceType, title]
    );
    return result.rows[0]?.id || null;
  },

  async deleteOfflineDownload(learnerId, organizationId, resourceKey) {
    const result = await query(
      `DELETE FROM learner_offline_downloads
      WHERE learner_id = $1 AND organization_id = $2 AND resource_key = $3`,
      [learnerId, organizationId, resourceKey]
    );
    return result.rowCount > 0;
  },

  // Lessons are offline-permitted only when they belong to an enrolled,
  // published course. The client stores the returned text in IndexedDB.
  async offlineLessonPayload(learnerId, organizationId, lessonId) {
    const result = await query(
      `SELECT l.id, l.title, l.description, l.content_text AS "contentText",
        l.content_type AS "contentType", c.id AS "courseId", c.title AS "courseTitle"
      FROM lessons l
      INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
      INNER JOIN enrollments e
        ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
      WHERE l.id = $3 AND l.organization_id = $2 AND l.is_published = TRUE`,
      [learnerId, organizationId, lessonId]
    );
    return result.rows[0] || null;
  },
};
