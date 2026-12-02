import { randomUUID } from 'crypto';
import { query } from '../config/db.js';

// Persistence for AI practice sets and saved learning-path snapshots. AI
// generated content is stored separately from instructor-authored material.

export const learnerAiModel = {
  async insertSet({ learnerId, organizationId, courseId, lessonId, title, difficulty, questions, aiModel }) {
    const result = await query(
      `INSERT INTO learner_ai_practice_sets
      (id, organization_id, learner_id, course_id, lesson_id, title, difficulty,
       question_count, questions, ai_model)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, created_at AS "createdAt"`,
      [
        randomUUID(),
        organizationId,
        learnerId,
        courseId,
        lessonId,
        title,
        difficulty,
        questions.length,
        JSON.stringify(questions),
        aiModel,
      ]
    );
    return result.rows[0];
  },

  async listSets(learnerId, organizationId, limit = 20) {
    const result = await query(
      `SELECT s.id, s.title, s.difficulty, s.question_count AS "questionCount",
        s.questions, s.course_id AS "courseId", c.title AS "courseTitle",
        s.created_at AS "createdAt"
      FROM learner_ai_practice_sets s
      LEFT JOIN courses c ON c.id = s.course_id AND c.organization_id = s.organization_id
      WHERE s.learner_id = $1 AND s.organization_id = $2
      ORDER BY s.created_at DESC
      LIMIT ${Math.max(1, Math.min(50, Number(limit) || 20))}`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async findSet(setId, learnerId, organizationId) {
    const result = await query(
      `SELECT s.id, s.title, s.difficulty, s.questions, s.course_id AS "courseId",
        s.lesson_id AS "lessonId", s.created_at AS "createdAt"
      FROM learner_ai_practice_sets s
      WHERE s.id = $1 AND s.learner_id = $2 AND s.organization_id = $3`,
      [setId, learnerId, organizationId]
    );
    return result.rows[0] || null;
  },

  async deleteSet(setId, learnerId, organizationId) {
    const result = await query(
      `DELETE FROM learner_ai_practice_sets
      WHERE id = $1 AND learner_id = $2 AND organization_id = $3`,
      [setId, learnerId, organizationId]
    );
    return result.rowCount > 0;
  },

  async insertLearningPath({ learnerId, organizationId, summary, steps }) {
    const result = await query(
      `INSERT INTO learner_learning_paths (id, organization_id, learner_id, summary, steps)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, generated_at AS "generatedAt"`,
      [randomUUID(), organizationId, learnerId, summary, JSON.stringify(steps)]
    );
    return result.rows[0];
  },

  // Portable aggregates (no FILTER / DISTINCT ON) so the path builder also
  // works in the SQLite demo fallback.
  async enrolledCourseProgress(learnerId, organizationId) {
    const result = await query(
      `SELECT c.id, c.title, e.progress,
        SUM(CASE WHEN l.is_published = TRUE THEN 1 ELSE 0 END) AS "lessonCount",
        SUM(CASE WHEN l.is_published = TRUE AND lp.status = 'COMPLETED' THEN 1 ELSE 0 END) AS "completedCount",
        COUNT(lp.id) AS "startedLessons",
        MAX(lp.last_accessed_at) AS "lastAccessedAt"
      FROM enrollments e
      INNER JOIN courses c ON c.id = e.course_id AND c.organization_id = e.organization_id
      LEFT JOIN lessons l ON l.course_id = c.id AND l.organization_id = c.organization_id
      LEFT JOIN lesson_progress lp
        ON lp.lesson_id = l.id AND lp.user_id = e.user_id AND lp.organization_id = e.organization_id
      WHERE e.user_id = $1 AND e.organization_id = $2
      GROUP BY c.id, c.title, e.progress
      ORDER BY COALESCE(MAX(lp.last_accessed_at), e.enrolled_at) DESC`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async nextIncompleteLessons(learnerId, organizationId, limit = 6) {
    const result = await query(
      `SELECT l.id, l.title, l.estimated_minutes AS "estimatedMinutes",
        c.id AS "courseId", c.title AS "courseTitle",
        m.title AS "moduleTitle"
      FROM lessons l
      INNER JOIN courses c ON c.id = l.course_id AND c.organization_id = l.organization_id
      INNER JOIN course_modules m ON m.id = l.module_id AND m.organization_id = l.organization_id
      INNER JOIN enrollments e
        ON e.course_id = c.id AND e.user_id = $1 AND e.organization_id = $2
      LEFT JOIN lesson_progress lp
        ON lp.lesson_id = l.id AND lp.user_id = $1 AND lp.organization_id = $2
        AND lp.status = 'COMPLETED'
      WHERE l.organization_id = $2 AND l.is_published = TRUE AND lp.id IS NULL
      ORDER BY CASE WHEN c.status = 'PUBLISHED' THEN 0 ELSE 1 END,
        COALESCE(l.estimated_minutes, 20), l.position
      LIMIT ${Math.max(1, Math.min(20, Number(limit) || 6))}`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async practiceCourseScores(learnerId, organizationId) {
    const result = await query(
      `SELECT course_id AS "courseId", ROUND(AVG(score), 1) AS "averageScore",
        COUNT(*) AS "sessions"
      FROM learner_practice_sessions
      WHERE learner_id = $1 AND organization_id = $2
        AND status = 'COMPLETED' AND course_id IS NOT NULL
      GROUP BY course_id`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async dueFlashcardCount(learnerId, organizationId) {
    const result = await query(
      `SELECT COUNT(*) AS "total" FROM learner_flashcards
      WHERE learner_id = $1 AND organization_id = $2 AND due_at <= NOW()`,
      [learnerId, organizationId]
    );
    return Number(result.rows[0]?.total || 0);
  },

  async latestLearningPath(learnerId, organizationId) {
    const result = await query(
      `SELECT id, summary, steps, generated_at AS "generatedAt"
      FROM learner_learning_paths
      WHERE learner_id = $1 AND organization_id = $2
      ORDER BY generated_at DESC
      LIMIT 1`,
      [learnerId, organizationId]
    );
    return result.rows[0] || null;
  },
};
