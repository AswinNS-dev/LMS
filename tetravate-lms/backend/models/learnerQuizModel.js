import { query, withTransaction } from '../config/db.js';

// Learner-side adapter for the instructor quiz tables. The instructor module
// owns authoring and grading; this model only exposes published quizzes to
// learners who are enrolled, and records their own attempts/responses.
export const learnerQuizModel = {
  async finalizeExpiredAttempts(userId, organizationId) {
    await query(
      `UPDATE quiz_attempts qa
       SET status = 'AUTO_GRADED',
           submitted_at = NOW(),
           auto_marks = 0,
           final_marks = 0,
           result_published = FALSE,
           updated_at = NOW()
       FROM quizzes q
       WHERE q.id = qa.quiz_id
         AND qa.learner_id = $1
         AND qa.organization_id = $2
         AND qa.status = 'IN_PROGRESS'
         AND qa.started_at + (q.duration_minutes * INTERVAL '1 minute') <= NOW()`,
      [userId, organizationId]
    );
  },

  async listQuizzes(userId, organizationId) {
    const result = await query(
      `SELECT
         q.id, q.title, q.description,
         q.duration_minutes AS "durationMinutes",
         q.passing_percentage AS "passingPercentage",
         q.max_attempts AS "maxAttempts",
         q.available_from AS "availableFrom",
         q.available_until AS "availableUntil",
         q.total_marks AS "totalMarks",
         c.id AS "courseId", c.title AS "courseTitle",
         (SELECT COUNT(*)::int FROM quiz_questions qq
            WHERE qq.quiz_id = q.id AND qq.organization_id = q.organization_id) AS "questionCount",
         (SELECT COUNT(*)::int FROM quiz_attempts qa
            WHERE qa.quiz_id = q.id AND qa.learner_id = $1 AND qa.organization_id = $2
              AND qa.status <> 'IN_PROGRESS') AS "attemptsUsed",
         (SELECT MAX(qa.final_marks) FROM quiz_attempts qa
            WHERE qa.quiz_id = q.id AND qa.learner_id = $1 AND qa.organization_id = $2
              AND qa.result_published = TRUE) AS "bestMarks",
         (SELECT bool_or(qa.final_marks >= (q.total_marks * q.passing_percentage / 100.0))
            FROM quiz_attempts qa
            WHERE qa.quiz_id = q.id AND qa.learner_id = $1 AND qa.organization_id = $2
              AND qa.result_published = TRUE) AS "passed",
         (SELECT qa.id FROM quiz_attempts qa
            WHERE qa.quiz_id = q.id AND qa.learner_id = $1 AND qa.organization_id = $2
              AND qa.status = 'IN_PROGRESS'
            ORDER BY qa.started_at DESC LIMIT 1) AS "activeAttemptId"
       FROM quizzes q
       INNER JOIN courses c ON c.id = q.course_id AND c.organization_id = q.organization_id
       INNER JOIN enrollments e
         ON e.course_id = q.course_id AND e.user_id = $1 AND e.organization_id = $2
       WHERE q.organization_id = $2 AND q.status = 'PUBLISHED' AND q.is_published = TRUE
       ORDER BY q.available_until NULLS LAST, q.title`,
      [userId, organizationId]
    );
    return result.rows;
  },

  async findQuizForLearner(quizId, userId, organizationId) {
    const result = await query(
      `SELECT
         q.id, q.title, q.description,
         q.duration_minutes AS "durationMinutes",
         q.passing_percentage AS "passingPercentage",
         q.max_attempts AS "maxAttempts",
         q.available_from AS "availableFrom",
         q.available_until AS "availableUntil",
         q.total_marks AS "totalMarks",
         q.status, q.is_published AS "isPublished",
         c.id AS "courseId", c.title AS "courseTitle",
         e.id AS "enrollmentId",
         (SELECT COUNT(*)::int FROM quiz_questions qq
            WHERE qq.quiz_id = q.id AND qq.organization_id = q.organization_id) AS "questionCount"
       FROM quizzes q
       INNER JOIN courses c ON c.id = q.course_id AND c.organization_id = q.organization_id
       INNER JOIN enrollments e
         ON e.course_id = q.course_id AND e.user_id = $2 AND e.organization_id = $3
       WHERE q.id = $1 AND q.organization_id = $3
         AND q.status = 'PUBLISHED' AND q.is_published = TRUE`,
      [quizId, userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async listQuestions(quizId, organizationId) {
    const result = await query(
      `SELECT id, question_type AS "questionType", question_text AS "questionText",
              options, expected_answer AS "expectedAnswer", explanation, marks,
              sort_order AS "sortOrder"
       FROM quiz_questions
       WHERE quiz_id = $1 AND organization_id = $2
       ORDER BY sort_order, created_at`,
      [quizId, organizationId]
    );
    return result.rows.map((row) => ({ ...row, marks: Number(row.marks) }));
  },

  async listAttempts(quizId, userId, organizationId) {
    const result = await query(
      `SELECT id, attempt_number AS "attemptNumber", status,
              started_at AS "startedAt", submitted_at AS "submittedAt",
              auto_marks AS "autoMarks", manual_marks AS "manualMarks",
              final_marks AS "finalMarks", result_published AS "resultPublished"
       FROM quiz_attempts
       WHERE quiz_id = $1 AND learner_id = $2 AND organization_id = $3
       ORDER BY attempt_number DESC`,
      [quizId, userId, organizationId]
    );
    return result.rows.map((row) => ({
      ...row,
      autoMarks: Number(row.autoMarks),
      manualMarks: Number(row.manualMarks),
      finalMarks: Number(row.finalMarks),
    }));
  },

  async findAttempt(attemptId, quizId, userId, organizationId) {
    const result = await query(
      `SELECT qa.id, qa.quiz_id AS "quizId", qa.attempt_number AS "attemptNumber",
              qa.status, qa.started_at AS "startedAt", qa.submitted_at AS "submittedAt",
              qa.auto_marks AS "autoMarks", qa.manual_marks AS "manualMarks",
              qa.final_marks AS "finalMarks", qa.result_published AS "resultPublished",
              q.title, q.total_marks AS "totalMarks",
              q.passing_percentage AS "passingPercentage",
              q.duration_minutes AS "durationMinutes",
              c.id AS "courseId", c.title AS "courseTitle"
       FROM quiz_attempts qa
       INNER JOIN quizzes q ON q.id = qa.quiz_id
       INNER JOIN courses c ON c.id = qa.course_id
       WHERE qa.id = $1 AND qa.quiz_id = $2 AND qa.learner_id = $3 AND qa.organization_id = $4`,
      [attemptId, quizId, userId, organizationId]
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      ...row,
      autoMarks: Number(row.autoMarks),
      manualMarks: Number(row.manualMarks),
      finalMarks: Number(row.finalMarks),
      totalMarks: Number(row.totalMarks),
      passingPercentage: Number(row.passingPercentage),
    };
  },

  async startAttempt({ quiz, userId, organizationId }) {
    return withTransaction(async (client) => {
      const quizResult = await client.query(
        `SELECT id, course_id AS "courseId", duration_minutes AS "durationMinutes",
                max_attempts AS "maxAttempts", available_from AS "availableFrom",
                available_until AS "availableUntil", status, is_published AS "isPublished",
                (SELECT COUNT(*)::int FROM quiz_questions qq
                   WHERE qq.quiz_id = quizzes.id AND qq.organization_id = quizzes.organization_id) AS "questionCount"
         FROM quizzes
         WHERE id = $1 AND organization_id = $2
         FOR UPDATE`,
        [quiz.id, organizationId]
      );
      const current = quizResult.rows[0];
      if (!current) {
        const error = new Error('Quiz not found');
        error.statusCode = 404;
        error.code = 'QUIZ_NOT_FOUND';
        throw error;
      }
      if (current.status !== 'PUBLISHED' || current.isPublished !== true) {
        const error = new Error('This quiz is not currently available');
        error.statusCode = 409;
        error.code = 'QUIZ_NOT_AVAILABLE';
        throw error;
      }
      const now = Date.now();
      if (current.availableFrom && new Date(current.availableFrom).getTime() > now) {
        const error = new Error('This quiz is not open yet');
        error.statusCode = 409;
        error.code = 'QUIZ_NOT_AVAILABLE';
        throw error;
      }
      if (current.availableUntil && new Date(current.availableUntil).getTime() < now) {
        const error = new Error('The availability window for this quiz has closed');
        error.statusCode = 409;
        error.code = 'QUIZ_NOT_AVAILABLE';
        throw error;
      }
      if (Number(current.questionCount) === 0) {
        const error = new Error('This quiz has no questions yet');
        error.statusCode = 409;
        error.code = 'QUIZ_EMPTY';
        throw error;
      }

      const enrollment = await client.query(
        'SELECT id FROM enrollments WHERE user_id = $1 AND course_id = $2 AND organization_id = $3',
        [userId, current.courseId, organizationId]
      );
      if (!enrollment.rows[0]) {
        const error = new Error('You are not enrolled in this course');
        error.statusCode = 403;
        error.code = 'COURSE_ACCESS_DENIED';
        throw error;
      }

      const activeResult = await client.query(
        `SELECT id, started_at AS "startedAt",
                (started_at + ($3 * INTERVAL '1 minute') <= NOW()) AS expired
         FROM quiz_attempts
         WHERE quiz_id = $1 AND learner_id = $2 AND organization_id = $4
           AND status = 'IN_PROGRESS'
         ORDER BY started_at DESC LIMIT 1
         FOR UPDATE`,
        [current.id, userId, current.durationMinutes, organizationId]
      );
      const active = activeResult.rows[0];
      if (active) {
        if (!active.expired) {
          return {
            attemptId: active.id,
            startedAt: active.startedAt,
            resumed: true,
          };
        }
        await client.query(
          `UPDATE quiz_attempts
           SET status = 'AUTO_GRADED', submitted_at = NOW(),
               auto_marks = 0, final_marks = 0, updated_at = NOW()
           WHERE id = $1`,
          [active.id]
        );
      }

      const countResult = await client.query(
        `SELECT COUNT(*)::int AS used, COALESCE(MAX(attempt_number), 0) AS last
         FROM quiz_attempts
         WHERE quiz_id = $1 AND learner_id = $2 AND organization_id = $3
           AND status <> 'IN_PROGRESS'`,
        [current.id, userId, organizationId]
      );
      const used = Number(countResult.rows[0].used);
      if (current.maxAttempts !== null && used >= Number(current.maxAttempts)) {
        const error = new Error('You have used all attempts for this quiz');
        error.statusCode = 409;
        error.code = 'ATTEMPT_LIMIT_REACHED';
        throw error;
      }
      const attemptNumber = Number(countResult.rows[0].last) + 1;
      const created = await client.query(
        `INSERT INTO quiz_attempts
           (quiz_id, course_id, organization_id, learner_id, enrollment_id, attempt_number)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, started_at AS "startedAt"`,
        [current.id, current.courseId, organizationId, userId, enrollment.rows[0].id, attemptNumber]
      );
      return {
        attemptId: created.rows[0].id,
        startedAt: created.rows[0].startedAt,
        resumed: false,
      };
    });
  },

  async submitAttempt({ attemptId, quizId, userId, organizationId, answers }) {
    return withTransaction(async (client) => {
      const attemptResult = await client.query(
        `SELECT qa.id, qa.quiz_id AS "quizId", qa.course_id AS "courseId", qa.status,
                qa.started_at AS "startedAt",
                q.duration_minutes AS "durationMinutes", q.total_marks AS "totalMarks",
                (qa.started_at + (q.duration_minutes * INTERVAL '1 minute') <= NOW()) AS expired
         FROM quiz_attempts qa
         INNER JOIN quizzes q ON q.id = qa.quiz_id
         WHERE qa.id = $1 AND qa.quiz_id = $2 AND qa.learner_id = $3 AND qa.organization_id = $4
         FOR UPDATE OF qa`,
        [attemptId, quizId, userId, organizationId]
      );
      const attempt = attemptResult.rows[0];
      if (!attempt) {
        const error = new Error('Quiz attempt not found');
        error.statusCode = 404;
        error.code = 'ATTEMPT_NOT_FOUND';
        throw error;
      }
      if (attempt.status !== 'IN_PROGRESS') {
        const error = new Error('This quiz attempt has already been submitted');
        error.statusCode = 409;
        error.code = 'ATTEMPT_ALREADY_SUBMITTED';
        throw error;
      }
      const expired = attempt.expired === true || Number(attempt.expired) === 1;
      const accepted = expired ? [] : answers;
      const answerMap = new Map();
      for (const answer of accepted) {
        answerMap.set(String(answer.questionId), answer);
      }

      const questionsResult = await client.query(
        `SELECT id, question_type AS "questionType", options,
                correct_answers AS "correctAnswers", marks
         FROM quiz_questions
         WHERE quiz_id = $1 AND organization_id = $2
         ORDER BY sort_order, created_at`,
        [quizId, organizationId]
      );

      const normalize = (values) =>
        [...new Set((Array.isArray(values) ? values : []).map(String))].sort();
      let autoMarks = 0;
      let totalMarks = 0;
      let requiresManual = false;

      for (const question of questionsResult.rows) {
        const marks = Number(question.marks) || 0;
        totalMarks += marks;
        const answer = answerMap.get(String(question.id));
        const isDescriptive = question.questionType === 'DESCRIPTIVE';
        const selectedAnswers = isDescriptive ? [] : normalize(answer?.selectedAnswers);
        const descriptiveAnswer = isDescriptive
          ? String(answer?.descriptiveAnswer || '').trim().slice(0, 10000)
          : '';
        const correctAnswers = normalize(question.correctAnswers);
        let isCorrect = null;
        let awarded = 0;
        let manual = false;
        if (isDescriptive) {
          manual = true;
          requiresManual = true;
        } else {
          isCorrect =
            selectedAnswers.length === correctAnswers.length &&
            selectedAnswers.every((value, index) => value === correctAnswers[index]);
          awarded = isCorrect ? marks : 0;
          autoMarks += awarded;
        }
        await client.query(
          `INSERT INTO quiz_responses
             (attempt_id, quiz_id, course_id, organization_id, question_id,
              selected_answers, descriptive_answer, is_correct, marks_awarded,
              requires_manual_grading)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10)
           ON CONFLICT (attempt_id, question_id) DO NOTHING`,
          [
            attemptId,
            quizId,
            attempt.courseId,
            organizationId,
            question.id,
            JSON.stringify(selectedAnswers),
            descriptiveAnswer,
            isCorrect,
            awarded,
            manual,
          ]
        );
      }

      const status = requiresManual ? 'PENDING_EVALUATION' : 'AUTO_GRADED';
      const updated = await client.query(
        `UPDATE quiz_attempts
         SET status = $1, submitted_at = NOW(), auto_marks = $2,
             final_marks = $2, updated_at = NOW()
         WHERE id = $3
         RETURNING id, status, submitted_at AS "submittedAt"`,
        [status, autoMarks, attemptId]
      );
      return {
        ...updated.rows[0],
        autoMarks,
        totalMarks,
        requiresManual,
        expired,
      };
    });
  },
};