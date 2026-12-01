import { pool, query } from '../../../config/db.js';

export const assessmentModel = {
  async verifyCourseOwnership(courseId, instructorId, organizationId) {
    const res = await query(
      `SELECT id, title, organization_id AS "organizationId", instructor_id AS "instructorId"
       FROM courses
       WHERE id = $1 AND instructor_id = $2 AND organization_id = $3`,
      [courseId, instructorId, organizationId]
    );
    return res.rows[0] || null;
  },

  async getSummary(instructorId, organizationId) {
    const sql = `
      WITH owned_quizzes AS (
        SELECT q.id, q.is_published, q.status, q.total_marks, q.passing_percentage
        FROM quizzes q
        INNER JOIN courses c ON q.course_id = c.id
        WHERE c.instructor_id = $1 AND c.organization_id = $2 AND q.organization_id = $2
      ),
      owned_attempts AS (
        SELECT a.id, a.status, a.final_marks, oq.total_marks, oq.passing_percentage
        FROM quiz_attempts a
        INNER JOIN owned_quizzes oq ON a.quiz_id = oq.id
        WHERE a.organization_id = $2
      )
      SELECT
        (SELECT COUNT(*) FROM owned_quizzes) AS "totalQuizzes",
        (SELECT COUNT(*) FROM owned_quizzes WHERE is_published = TRUE AND status = 'PUBLISHED') AS "publishedQuizzes",
        (SELECT COUNT(*) FROM owned_attempts) AS "totalAttempts",
        (SELECT COUNT(*) FROM owned_attempts WHERE status IN ('AUTO_GRADED', 'PENDING_EVALUATION', 'GRADED', 'SUBMITTED')) AS "completedAttempts",
        (SELECT COUNT(*) FROM owned_attempts WHERE status = 'PENDING_EVALUATION') AS "pendingEvaluations",
        (SELECT ROUND(AVG(final_marks), 2) FROM owned_attempts WHERE status IN ('AUTO_GRADED', 'GRADED')) AS "averageScore",
        (SELECT ROUND(
          100.0 * COUNT(*) FILTER (
            WHERE total_marks > 0 AND (final_marks / total_marks) * 100 >= passing_percentage
          ) / NULLIF(COUNT(*), 0), 2
        ) FROM owned_attempts WHERE status IN ('AUTO_GRADED', 'GRADED')) AS "passRate"
    `;
    const res = await query(sql, [instructorId, organizationId]);
    const row = res.rows[0] || {};
    return {
      totalQuizzes: parseInt(row.totalQuizzes, 10) || 0,
      publishedQuizzes: parseInt(row.publishedQuizzes, 10) || 0,
      totalAttempts: parseInt(row.totalAttempts, 10) || 0,
      completedAttempts: parseInt(row.completedAttempts, 10) || 0,
      pendingEvaluations: parseInt(row.pendingEvaluations, 10) || 0,
      averageScore: row.averageScore !== null ? Number(row.averageScore) : null,
      passRate: row.passRate !== null ? Number(row.passRate) : null,
    };
  },

  async findQuizzes(instructorId, organizationId, { search, courseId, status, sort } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'q.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (search && search.trim()) {
      conditions.push(`(q.title ILIKE $${idx} OR c.title ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }
    if (courseId && courseId !== 'ALL') {
      conditions.push(`q.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (status && status !== 'ALL') {
      conditions.push(`q.status = $${idx}`);
      params.push(status);
      idx += 1;
    }

    const sortMap = {
      created_desc: 'q.created_at DESC',
      created_asc: 'q.created_at ASC',
      title_asc: 'LOWER(q.title) ASC, q.created_at DESC',
      marks_desc: 'q.total_marks DESC, q.created_at DESC',
      attempts_desc: '"attemptCount" DESC, q.created_at DESC',
    };
    const orderBy = sortMap[sort] || sortMap.created_desc;

    const sql = `
      SELECT
        q.id,
        q.course_id AS "courseId",
        c.title AS "courseTitle",
        q.title,
        q.description,
        q.duration_minutes AS "durationMinutes",
        q.passing_percentage AS "passingPercentage",
        q.max_attempts AS "maxAttempts",
        q.available_from AS "availableFrom",
        q.available_until AS "availableUntil",
        q.total_marks AS "totalMarks",
        q.status,
        q.is_published AS "isPublished",
        q.created_at AS "createdAt",
        q.updated_at AS "updatedAt",
        (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS "questionCount",
        (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id) AS "attemptCount",
        (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.status = 'PENDING_EVALUATION') AS "pendingEvaluations",
        (SELECT ROUND(AVG(qa.final_marks), 2) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.status IN ('AUTO_GRADED', 'GRADED')) AS "averageScore"
      FROM quizzes q
      INNER JOIN courses c ON q.course_id = c.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `;
    const res = await query(sql, params);
    return res.rows.map((r) => ({
      ...r,
      passingPercentage: Number(r.passingPercentage),
      totalMarks: Number(r.totalMarks),
      questionCount: parseInt(r.questionCount, 10) || 0,
      attemptCount: parseInt(r.attemptCount, 10) || 0,
      pendingEvaluations: parseInt(r.pendingEvaluations, 10) || 0,
      averageScore: r.averageScore !== null ? Number(r.averageScore) : null,
    }));
  },

  async findQuizById(quizId, instructorId, organizationId) {
    const sql = `
      SELECT
        q.id,
        q.course_id AS "courseId",
        c.title AS "courseTitle",
        q.organization_id AS "organizationId",
        q.title,
        q.description,
        q.duration_minutes AS "durationMinutes",
        q.passing_percentage AS "passingPercentage",
        q.max_attempts AS "maxAttempts",
        q.available_from AS "availableFrom",
        q.available_until AS "availableUntil",
        q.total_marks AS "totalMarks",
        q.status,
        q.is_published AS "isPublished",
        q.created_at AS "createdAt",
        q.updated_at AS "updatedAt",
        (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS "questionCount",
        (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id) AS "attemptCount",
        (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.status = 'PENDING_EVALUATION') AS "pendingEvaluations"
      FROM quizzes q
      INNER JOIN courses c ON q.course_id = c.id
      WHERE q.id = $1 AND c.instructor_id = $2 AND c.organization_id = $3 AND q.organization_id = $3
    `;
    const res = await query(sql, [quizId, instructorId, organizationId]);
    if (!res.rows[0]) return null;
    const r = res.rows[0];
    return {
      ...r,
      passingPercentage: Number(r.passingPercentage),
      totalMarks: Number(r.totalMarks),
      questionCount: parseInt(r.questionCount, 10) || 0,
      attemptCount: parseInt(r.attemptCount, 10) || 0,
      pendingEvaluations: parseInt(r.pendingEvaluations, 10) || 0,
    };
  },

  async createQuiz(payload) {
    const res = await query(
      `INSERT INTO quizzes
         (course_id, organization_id, created_by, title, description,
          duration_minutes, passing_percentage, max_attempts, available_from, available_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, course_id AS "courseId", title, description, duration_minutes AS "durationMinutes",
                 passing_percentage AS "passingPercentage", max_attempts AS "maxAttempts",
                 available_from AS "availableFrom", available_until AS "availableUntil",
                 total_marks AS "totalMarks", status, is_published AS "isPublished",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        payload.courseId,
        payload.organizationId,
        payload.createdBy,
        payload.title,
        payload.description || '',
        payload.durationMinutes,
        payload.passingPercentage,
        payload.maxAttempts,
        payload.availableFrom || null,
        payload.availableUntil || null,
      ]
    );
    return res.rows[0];
  },

  async updateQuiz(quizId, organizationId, payload) {
    const res = await query(
      `UPDATE quizzes
       SET title = $1, description = $2, duration_minutes = $3, passing_percentage = $4,
           max_attempts = $5, available_from = $6, available_until = $7, updated_at = NOW()
       WHERE id = $8 AND organization_id = $9
       RETURNING id, course_id AS "courseId", title, description, duration_minutes AS "durationMinutes",
                 passing_percentage AS "passingPercentage", max_attempts AS "maxAttempts",
                 available_from AS "availableFrom", available_until AS "availableUntil",
                 total_marks AS "totalMarks", status, is_published AS "isPublished", updated_at AS "updatedAt"`,
      [
        payload.title,
        payload.description ?? '',
        payload.durationMinutes,
        payload.passingPercentage,
        payload.maxAttempts,
        payload.availableFrom || null,
        payload.availableUntil || null,
        quizId,
        organizationId,
      ]
    );
    return res.rows[0] || null;
  },

  async setQuizPublished(quizId, organizationId, isPublished) {
    const status = isPublished ? 'PUBLISHED' : 'DRAFT';
    const res = await query(
      `UPDATE quizzes SET is_published = $1, status = $2, updated_at = NOW()
       WHERE id = $3 AND organization_id = $4
       RETURNING id, status, is_published AS "isPublished", updated_at AS "updatedAt"`,
      [isPublished, status, quizId, organizationId]
    );
    return res.rows[0] || null;
  },

  async countQuizAttempts(quizId, organizationId) {
    const res = await query(
      'SELECT COUNT(*) AS count FROM quiz_attempts WHERE quiz_id = $1 AND organization_id = $2',
      [quizId, organizationId]
    );
    return parseInt(res.rows[0].count, 10) || 0;
  },

  async archiveQuiz(quizId, organizationId) {
    const res = await query(
      `UPDATE quizzes SET status = 'ARCHIVED', is_published = FALSE, updated_at = NOW()
       WHERE id = $1 AND organization_id = $2
       RETURNING id, status, is_published AS "isPublished"`,
      [quizId, organizationId]
    );
    return res.rows[0] || null;
  },

  async deleteQuiz(quizId, organizationId) {
    const res = await query(
      'DELETE FROM quizzes WHERE id = $1 AND organization_id = $2 RETURNING id',
      [quizId, organizationId]
    );
    return res.rows[0] || null;
  },

  // ─── Quiz Questions ─────────────────────────────────────────────────────────
  async findQuestionsByQuiz(quizId, organizationId) {
    const res = await query(
      `SELECT id, quiz_id AS "quizId", course_id AS "courseId", bank_question_id AS "bankQuestionId",
              question_type AS "questionType", question_text AS "questionText",
              options, correct_answers AS "correctAnswers", expected_answer AS "expectedAnswer",
              explanation, marks, sort_order AS "sortOrder", created_at AS "createdAt"
       FROM quiz_questions
       WHERE quiz_id = $1 AND organization_id = $2
       ORDER BY sort_order ASC, created_at ASC`,
      [quizId, organizationId]
    );
    return res.rows.map((r) => ({ ...r, marks: Number(r.marks) }));
  },

  async findQuestionOwnedByInstructor(questionId, instructorId, organizationId) {
    const res = await query(
      `SELECT qq.id, qq.quiz_id AS "quizId", qq.course_id AS "courseId",
              qq.organization_id AS "organizationId", qq.question_type AS "questionType",
              qq.question_text AS "questionText", qq.options, qq.correct_answers AS "correctAnswers",
              qq.expected_answer AS "expectedAnswer", qq.explanation, qq.marks, qq.sort_order AS "sortOrder"
       FROM quiz_questions qq
       INNER JOIN quizzes q ON qq.quiz_id = q.id
       INNER JOIN courses c ON q.course_id = c.id
       WHERE qq.id = $1 AND qq.organization_id = $3 AND c.instructor_id = $2 AND c.organization_id = $3`,
      [questionId, instructorId, organizationId]
    );
    return res.rows[0] ? { ...res.rows[0], marks: Number(res.rows[0].marks) } : null;
  },

  async addQuestionToQuiz({
    quizId,
    courseId,
    organizationId,
    bankQuestionId = null,
    questionType,
    questionText,
    options,
    correctAnswers,
    expectedAnswer,
    explanation,
    marks,
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const orderRes = await client.query(
        'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM quiz_questions WHERE quiz_id = $1 AND organization_id = $2',
        [quizId, organizationId]
      );
      const sortOrder = orderRes.rows[0].next_order;

      const insRes = await client.query(
        `INSERT INTO quiz_questions
           (quiz_id, course_id, organization_id, bank_question_id, question_type, question_text,
            options, correct_answers, expected_answer, explanation, marks, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, $11, $12)
         RETURNING id, quiz_id AS "quizId", question_type AS "questionType", question_text AS "questionText",
                   options, correct_answers AS "correctAnswers", expected_answer AS "expectedAnswer",
                   explanation, marks, sort_order AS "sortOrder"`,
        [
          quizId,
          courseId,
          organizationId,
          bankQuestionId,
          questionType,
          questionText,
          JSON.stringify(options || []),
          JSON.stringify(correctAnswers || []),
          expectedAnswer || '',
          explanation || '',
          marks,
          sortOrder,
        ]
      );

      await client.query(
        `UPDATE quizzes
         SET total_marks = (SELECT COALESCE(SUM(marks), 0) FROM quiz_questions WHERE quiz_id = $1 AND organization_id = $2),
             updated_at = NOW()
         WHERE id = $1 AND organization_id = $2`,
        [quizId, organizationId]
      );

      await client.query('COMMIT');
      return { ...insRes.rows[0], marks: Number(insRes.rows[0].marks) };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async updateQuestion(questionId, quizId, organizationId, payload) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE quiz_questions
         SET question_type = $1, question_text = $2, options = $3::jsonb,
             correct_answers = $4::jsonb, expected_answer = $5, explanation = $6,
             marks = $7, updated_at = NOW()
         WHERE id = $8 AND quiz_id = $9 AND organization_id = $10
         RETURNING id, quiz_id AS "quizId", question_type AS "questionType", question_text AS "questionText",
                   options, correct_answers AS "correctAnswers", expected_answer AS "expectedAnswer",
                   explanation, marks, sort_order AS "sortOrder"`,
        [
          payload.questionType,
          payload.questionText,
          JSON.stringify(payload.options || []),
          JSON.stringify(payload.correctAnswers || []),
          payload.expectedAnswer || '',
          payload.explanation || '',
          payload.marks,
          questionId,
          quizId,
          organizationId,
        ]
      );

      await client.query(
        `UPDATE quizzes
         SET total_marks = (SELECT COALESCE(SUM(marks), 0) FROM quiz_questions WHERE quiz_id = $1 AND organization_id = $2),
             updated_at = NOW()
         WHERE id = $1 AND organization_id = $2`,
        [quizId, organizationId]
      );

      await client.query('COMMIT');
      return res.rows[0] ? { ...res.rows[0], marks: Number(res.rows[0].marks) } : null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async countQuestionResponses(questionId, organizationId) {
    const res = await query(
      'SELECT COUNT(*) AS count FROM quiz_responses WHERE question_id = $1 AND organization_id = $2',
      [questionId, organizationId]
    );
    return parseInt(res.rows[0].count, 10) || 0;
  },

  async deleteQuestion(questionId, quizId, organizationId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'DELETE FROM quiz_questions WHERE id = $1 AND quiz_id = $2 AND organization_id = $3',
        [questionId, quizId, organizationId]
      );
      await client.query(
        `UPDATE quizzes
         SET total_marks = (SELECT COALESCE(SUM(marks), 0) FROM quiz_questions WHERE quiz_id = $1 AND organization_id = $2),
             updated_at = NOW()
         WHERE id = $1 AND organization_id = $2`,
        [quizId, organizationId]
      );
      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async reorderQuestion(questionId, quizId, organizationId, direction) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const listRes = await client.query(
        `SELECT id, sort_order FROM quiz_questions
         WHERE quiz_id = $1 AND organization_id = $2
         ORDER BY sort_order ASC, created_at ASC FOR UPDATE`,
        [quizId, organizationId]
      );
      const items = listRes.rows;
      const idx = items.findIndex((q) => q.id === questionId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx !== -1 && swapIdx >= 0 && swapIdx < items.length) {
        const [moved] = items.splice(idx, 1);
        items.splice(swapIdx, 0, moved);
        for (let i = 0; i < items.length; i += 1) {
          await client.query(
            'UPDATE quiz_questions SET sort_order = $1, updated_at = NOW() WHERE id = $2',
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

  // ─── Question Bank ──────────────────────────────────────────────────────────
  async findQuestionBank(instructorId, organizationId, { courseId, questionType, search } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'qb.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (courseId && courseId !== 'ALL') {
      conditions.push(`qb.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (questionType && questionType !== 'ALL') {
      conditions.push(`qb.question_type = $${idx}`);
      params.push(questionType);
      idx += 1;
    }
    if (search && search.trim()) {
      conditions.push(`(qb.question_text ILIKE $${idx} OR qb.topic ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const res = await query(
      `SELECT qb.id, qb.course_id AS "courseId", c.title AS "courseTitle",
              qb.topic, qb.question_type AS "questionType", qb.question_text AS "questionText",
              qb.options, qb.correct_answers AS "correctAnswers", qb.expected_answer AS "expectedAnswer",
              qb.explanation, qb.marks, qb.created_at AS "createdAt"
       FROM question_bank qb
       INNER JOIN courses c ON qb.course_id = c.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY qb.created_at DESC`,
      params
    );
    return res.rows.map((r) => ({ ...r, marks: Number(r.marks) }));
  },

  async findBankQuestionOwned(questionId, instructorId, organizationId) {
    const res = await query(
      `SELECT qb.id, qb.course_id AS "courseId", qb.organization_id AS "organizationId",
              qb.topic, qb.question_type AS "questionType", qb.question_text AS "questionText",
              qb.options, qb.correct_answers AS "correctAnswers", qb.expected_answer AS "expectedAnswer",
              qb.explanation, qb.marks
       FROM question_bank qb
       INNER JOIN courses c ON qb.course_id = c.id
       WHERE qb.id = $1 AND qb.organization_id = $3 AND c.instructor_id = $2 AND c.organization_id = $3`,
      [questionId, instructorId, organizationId]
    );
    return res.rows[0] ? { ...res.rows[0], marks: Number(res.rows[0].marks) } : null;
  },

  async createBankQuestion(payload) {
    const res = await query(
      `INSERT INTO question_bank
         (course_id, organization_id, created_by, topic, question_type, question_text,
          options, correct_answers, expected_answer, explanation, marks)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, $11)
       RETURNING id, course_id AS "courseId", topic, question_type AS "questionType",
                 question_text AS "questionText", options, correct_answers AS "correctAnswers",
                 expected_answer AS "expectedAnswer", explanation, marks, created_at AS "createdAt"`,
      [
        payload.courseId,
        payload.organizationId,
        payload.createdBy,
        payload.topic || '',
        payload.questionType,
        payload.questionText,
        JSON.stringify(payload.options || []),
        JSON.stringify(payload.correctAnswers || []),
        payload.expectedAnswer || '',
        payload.explanation || '',
        payload.marks,
      ]
    );
    return { ...res.rows[0], marks: Number(res.rows[0].marks) };
  },

  async updateBankQuestion(questionId, organizationId, payload) {
    const res = await query(
      `UPDATE question_bank
       SET topic = $1, question_type = $2, question_text = $3, options = $4::jsonb,
           correct_answers = $5::jsonb, expected_answer = $6, explanation = $7,
           marks = $8, updated_at = NOW()
       WHERE id = $9 AND organization_id = $10
       RETURNING id, course_id AS "courseId", topic, question_type AS "questionType",
                 question_text AS "questionText", options, correct_answers AS "correctAnswers",
                 expected_answer AS "expectedAnswer", explanation, marks, updated_at AS "updatedAt"`,
      [
        payload.topic || '',
        payload.questionType,
        payload.questionText,
        JSON.stringify(payload.options || []),
        JSON.stringify(payload.correctAnswers || []),
        payload.expectedAnswer || '',
        payload.explanation || '',
        payload.marks,
        questionId,
        organizationId,
      ]
    );
    return res.rows[0] ? { ...res.rows[0], marks: Number(res.rows[0].marks) } : null;
  },

  // ─── Attempts, Grading & Results ────────────────────────────────────────────
  async findAttempts({
    instructorId,
    organizationId,
    quizId,
    courseId,
    status,
    publishedFilter,
    search,
    sort,
  } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'qa.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (quizId && quizId !== 'ALL') {
      conditions.push(`qa.quiz_id = $${idx}`);
      params.push(quizId);
      idx += 1;
    }
    if (courseId && courseId !== 'ALL') {
      conditions.push(`qa.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }
    if (status && status !== 'ALL') {
      conditions.push(`qa.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (publishedFilter === 'PUBLISHED') {
      conditions.push('qa.result_published = TRUE');
    } else if (publishedFilter === 'UNPUBLISHED') {
      conditions.push('qa.result_published = FALSE');
    }
    if (search && search.trim()) {
      conditions.push(
        `(CONCAT(u.first_name, ' ', u.last_name) ILIKE $${idx} OR u.email ILIKE $${idx} OR q.title ILIKE $${idx} OR c.title ILIKE $${idx})`
      );
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const sortMap = {
      started_desc: 'qa.started_at DESC',
      started_asc: 'qa.started_at ASC',
      submitted_desc: 'qa.submitted_at DESC NULLS LAST, qa.started_at DESC',
      score_desc: 'qa.final_marks DESC, qa.started_at DESC',
      score_asc: 'qa.final_marks ASC, qa.started_at DESC',
      learner_asc: 'LOWER(u.first_name) ASC, LOWER(u.last_name) ASC, qa.started_at DESC',
    };
    const orderBy = sortMap[sort] || sortMap.started_desc;

    const res = await query(
      `SELECT
         qa.id, qa.quiz_id AS "quizId", q.title AS "quizTitle", q.total_marks AS "totalMarks",
         q.passing_percentage AS "passingPercentage",
         qa.course_id AS "courseId", c.title AS "courseTitle",
         qa.learner_id AS "learnerId", u.first_name AS "learnerFirstName",
         u.last_name AS "learnerLastName", u.email AS "learnerEmail",
         qa.attempt_number AS "attemptNumber", qa.status,
         qa.started_at AS "startedAt", qa.submitted_at AS "submittedAt",
         EXTRACT(EPOCH FROM (qa.submitted_at - qa.started_at)) AS "durationSeconds",
         qa.auto_marks AS "autoMarks", qa.manual_marks AS "manualMarks",
         qa.final_marks AS "finalMarks", qa.result_published AS "resultPublished",
         qa.published_at AS "publishedAt"
       FROM quiz_attempts qa
       INNER JOIN quizzes q ON qa.quiz_id = q.id
       INNER JOIN courses c ON qa.course_id = c.id
       INNER JOIN users u ON qa.learner_id = u.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ${orderBy}`,
      params
    );
    return res.rows.map((r) => ({
      ...r,
      totalMarks: Number(r.totalMarks),
      passingPercentage: Number(r.passingPercentage),
      durationSeconds: r.durationSeconds !== null ? Math.max(0, Math.round(Number(r.durationSeconds))) : null,
      autoMarks: Number(r.autoMarks),
      manualMarks: Number(r.manualMarks),
      finalMarks: Number(r.finalMarks),
    }));
  },

  async findAttemptById(attemptId, instructorId, organizationId) {
    const res = await query(
      `SELECT
         qa.id, qa.quiz_id AS "quizId", q.title AS "quizTitle", q.total_marks AS "totalMarks",
         q.passing_percentage AS "passingPercentage",
         qa.course_id AS "courseId", c.title AS "courseTitle",
         qa.organization_id AS "organizationId",
         qa.learner_id AS "learnerId", u.first_name AS "learnerFirstName",
         u.last_name AS "learnerLastName", u.email AS "learnerEmail",
         qa.attempt_number AS "attemptNumber", qa.status,
         qa.started_at AS "startedAt", qa.submitted_at AS "submittedAt",
         EXTRACT(EPOCH FROM (qa.submitted_at - qa.started_at)) AS "durationSeconds",
         qa.auto_marks AS "autoMarks", qa.manual_marks AS "manualMarks",
         qa.final_marks AS "finalMarks", qa.result_published AS "resultPublished",
         qa.published_at AS "publishedAt"
       FROM quiz_attempts qa
       INNER JOIN quizzes q ON qa.quiz_id = q.id
       INNER JOIN courses c ON qa.course_id = c.id
       INNER JOIN users u ON qa.learner_id = u.id
       WHERE qa.id = $1 AND c.instructor_id = $2 AND c.organization_id = $3 AND qa.organization_id = $3`,
      [attemptId, instructorId, organizationId]
    );
    if (!res.rows[0]) return null;
    const r = res.rows[0];
    return {
      ...r,
      totalMarks: Number(r.totalMarks),
      passingPercentage: Number(r.passingPercentage),
      durationSeconds: r.durationSeconds !== null ? Math.max(0, Math.round(Number(r.durationSeconds))) : null,
      autoMarks: Number(r.autoMarks),
      manualMarks: Number(r.manualMarks),
      finalMarks: Number(r.finalMarks),
    };
  },

  async findAttemptResponses(attemptId, organizationId) {
    const res = await query(
      `SELECT
         qr.id, qr.question_id AS "questionId",
         qq.question_type AS "questionType", qq.question_text AS "questionText",
         qq.options, qq.correct_answers AS "correctAnswers",
         qq.expected_answer AS "expectedAnswer", qq.marks AS "maxMarks",
         qr.selected_answers AS "selectedAnswers", qr.descriptive_answer AS "descriptiveAnswer",
         qr.is_correct AS "isCorrect", qr.marks_awarded AS "marksAwarded",
         qr.feedback, qr.requires_manual_grading AS "requiresManualGrading"
       FROM quiz_responses qr
       INNER JOIN quiz_questions qq ON qr.question_id = qq.id
       WHERE qr.attempt_id = $1 AND qr.organization_id = $2
       ORDER BY qq.sort_order ASC`,
      [attemptId, organizationId]
    );
    return res.rows.map((r) => ({
      ...r,
      maxMarks: Number(r.maxMarks),
      marksAwarded: Number(r.marksAwarded),
    }));
  },

  async findAttemptEvaluations(attemptId, organizationId) {
    const res = await query(
      `SELECT qe.id, qe.evaluator_id AS "evaluatorId",
              CONCAT(u.first_name, ' ', u.last_name) AS "evaluatorName",
              qe.question_scores AS "questionScores", qe.manual_marks AS "manualMarks",
              qe.final_marks AS "finalMarks", qe.feedback, qe.action,
              qe.is_latest AS "isLatest", qe.evaluated_at AS "evaluatedAt"
       FROM quiz_evaluations qe
       INNER JOIN users u ON qe.evaluator_id = u.id
       WHERE qe.attempt_id = $1 AND qe.organization_id = $2
       ORDER BY qe.evaluated_at DESC`,
      [attemptId, organizationId]
    );
    return res.rows.map((r) => ({
      ...r,
      manualMarks: Number(r.manualMarks),
      finalMarks: Number(r.finalMarks),
    }));
  },

  async saveAttemptEvaluation({
    attemptId,
    quizId,
    courseId,
    organizationId,
    evaluatorId,
    questionScores,
    autoMarks,
    manualMarks,
    finalMarks,
    attemptStatus = 'GRADED',
    feedback,
    resultPublished = null,
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const qs of questionScores) {
        await client.query(
          `UPDATE quiz_responses
           SET marks_awarded = $1, feedback = $2, requires_manual_grading = FALSE, updated_at = NOW()
           WHERE attempt_id = $3 AND question_id = $4 AND organization_id = $5`,
          [qs.marksAwarded, qs.feedback || '', attemptId, qs.questionId, organizationId]
        );
      }

      await client.query(
        'UPDATE quiz_evaluations SET is_latest = FALSE WHERE attempt_id = $1 AND organization_id = $2 AND is_latest = TRUE',
        [attemptId, organizationId]
      );

      const evRes = await client.query(
        `INSERT INTO quiz_evaluations
           (attempt_id, quiz_id, course_id, organization_id, evaluator_id,
            question_scores, manual_marks, final_marks, feedback, action, is_latest)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, 'GRADED', TRUE)
         RETURNING id, manual_marks AS "manualMarks", final_marks AS "finalMarks", feedback, action, is_latest AS "isLatest", evaluated_at AS "evaluatedAt"`,
        [
          attemptId,
          quizId,
          courseId,
          organizationId,
          evaluatorId,
          JSON.stringify(questionScores),
          manualMarks,
          finalMarks,
          feedback || '',
        ]
      );

      if (resultPublished === null) {
        await client.query(
          `UPDATE quiz_attempts
           SET auto_marks = $1,
               manual_marks = $2,
               final_marks = $3,
               status = $4,
               updated_at = NOW()
           WHERE id = $5 AND organization_id = $6`,
          [autoMarks, manualMarks, finalMarks, attemptStatus, attemptId, organizationId]
        );
      } else {
        await client.query(
          `UPDATE quiz_attempts
           SET auto_marks = $1,
               manual_marks = $2,
               final_marks = $3,
               status = $4,
               result_published = $5,
               published_at = CASE WHEN $5 = TRUE THEN COALESCE(published_at, NOW()) ELSE NULL END,
               updated_at = NOW()
           WHERE id = $6 AND organization_id = $7`,
          [autoMarks, manualMarks, finalMarks, attemptStatus, resultPublished, attemptId, organizationId]
        );
      }

      await client.query('COMMIT');
      return {
        ...evRes.rows[0],
        manualMarks: Number(evRes.rows[0].manualMarks),
        finalMarks: Number(evRes.rows[0].finalMarks),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async publishAttemptResult(attemptId, organizationId, { evaluatorId = null, resultPublished = true } = {}) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query(
        `SELECT id, quiz_id AS "quizId", course_id AS "courseId",
                manual_marks AS "manualMarks", final_marks AS "finalMarks",
                result_published AS "resultPublished"
         FROM quiz_attempts
         WHERE id = $1 AND organization_id = $2
         FOR UPDATE`,
        [attemptId, organizationId]
      );
      const existing = existingRes.rows[0];
      if (!existing) {
        await client.query('ROLLBACK');
        return null;
      }

      const updateRes = await client.query(
        `UPDATE quiz_attempts
         SET result_published = $3,
             published_at = CASE WHEN $3 = TRUE THEN COALESCE(published_at, NOW()) ELSE NULL END,
             updated_at = NOW()
         WHERE id = $1 AND organization_id = $2
         RETURNING id, result_published AS "resultPublished", published_at AS "publishedAt"`,
        [attemptId, organizationId, Boolean(resultPublished)]
      );

      if (resultPublished && !existing.resultPublished && evaluatorId) {
        const latestRes = await client.query(
          `SELECT question_scores AS "questionScores", feedback
           FROM quiz_evaluations
           WHERE attempt_id = $1 AND organization_id = $2 AND is_latest = TRUE
           LIMIT 1`,
          [attemptId, organizationId]
        );
        const latest = latestRes.rows[0];
        await client.query(
          `UPDATE quiz_evaluations
           SET is_latest = FALSE
           WHERE attempt_id = $1 AND organization_id = $2 AND is_latest = TRUE`,
          [attemptId, organizationId]
        );
        await client.query(
          `INSERT INTO quiz_evaluations
             (attempt_id, quiz_id, course_id, organization_id, evaluator_id,
              question_scores, manual_marks, final_marks, feedback, action, is_latest)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, 'RESULT_PUBLISHED', TRUE)`,
          [
            attemptId,
            existing.quizId,
            existing.courseId,
            organizationId,
            evaluatorId,
            JSON.stringify(latest?.questionScores || []),
            Number(existing.manualMarks),
            Number(existing.finalMarks),
            latest?.feedback || '',
          ]
        );
      }

      await client.query('COMMIT');
      return updateRes.rows[0] || null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getQuizQuestionAnalysis(quizId, organizationId) {
    const res = await query(
      `SELECT
         qq.id AS "questionId",
         qq.question_text AS "questionText",
         qq.question_type AS "questionType",
         qq.marks,
         COUNT(qr.id) AS "responseCount",
         COUNT(qr.id) FILTER (WHERE qr.is_correct = TRUE) AS "correctCount",
         COUNT(qr.id) FILTER (WHERE qr.is_correct = FALSE) AS "incorrectCount",
         COUNT(qr.id) FILTER (WHERE qr.requires_manual_grading = TRUE) AS "pendingCount",
         ROUND(AVG(qr.marks_awarded), 2) AS "averageMarks"
       FROM quiz_questions qq
       LEFT JOIN quiz_responses qr
         ON qr.question_id = qq.id AND qr.organization_id = $2
       WHERE qq.quiz_id = $1 AND qq.organization_id = $2
       GROUP BY qq.id
       ORDER BY qq.sort_order ASC`,
      [quizId, organizationId]
    );
    return res.rows.map((r) => {
      const total = parseInt(r.responseCount, 10) || 0;
      const correct = parseInt(r.correctCount, 10) || 0;
      const incorrect = parseInt(r.incorrectCount, 10) || 0;
      const pending = parseInt(r.pendingCount, 10) || 0;
      const isDescriptive = r.questionType === 'DESCRIPTIVE';
      return {
        questionId: r.questionId,
        questionText: r.questionText,
        questionType: r.questionType,
        marks: Number(r.marks),
        responseCount: total,
        correctCount: isDescriptive ? null : correct,
        incorrectCount: isDescriptive ? null : incorrect,
        pendingCount: isDescriptive ? pending : 0,
        averageMarks: total > 0 && r.averageMarks !== null ? Number(r.averageMarks) : null,
        correctPercentage:
          !isDescriptive && total > 0 ? Math.round((correct / total) * 10000) / 100 : null,
        incorrectPercentage:
          !isDescriptive && total > 0 ? Math.round((incorrect / total) * 10000) / 100 : null,
      };
    });
  },
};
