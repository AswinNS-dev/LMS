import { pool, query } from '../../../config/db.js';

export const assignmentModel = {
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
      WITH owned_assignments AS (
        SELECT a.id, a.is_published, a.status
        FROM assignments a
        INNER JOIN courses c ON a.course_id = c.id
        WHERE c.instructor_id = $1 AND c.organization_id = $2 AND a.organization_id = $2
      ),
      owned_submissions AS (
        SELECT s.id, s.status, s.is_late
        FROM assignment_submissions s
        INNER JOIN owned_assignments oa ON s.assignment_id = oa.id
        WHERE s.organization_id = $2
      )
      SELECT
        (SELECT COUNT(*) FROM owned_assignments) AS "totalAssignments",
        (SELECT COUNT(*) FROM owned_assignments WHERE is_published = TRUE AND status = 'PUBLISHED') AS "publishedAssignments",
        (SELECT COUNT(*) FROM owned_submissions) AS "totalSubmissions",
        (SELECT COUNT(*) FROM owned_submissions WHERE status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')) AS "pendingEvaluations",
        (SELECT COUNT(*) FROM owned_submissions WHERE status = 'GRADED') AS "evaluatedSubmissions",
        (SELECT COUNT(*) FROM owned_submissions WHERE is_late = TRUE) AS "lateSubmissions"
    `;
    const res = await query(sql, [instructorId, organizationId]);
    const row = res.rows[0] || {};
    return {
      totalAssignments: parseInt(row.totalAssignments, 10) || 0,
      publishedAssignments: parseInt(row.publishedAssignments, 10) || 0,
      totalSubmissions: parseInt(row.totalSubmissions, 10) || 0,
      pendingEvaluations: parseInt(row.pendingEvaluations, 10) || 0,
      evaluatedSubmissions: parseInt(row.evaluatedSubmissions, 10) || 0,
      lateSubmissions: parseInt(row.lateSubmissions, 10) || 0,
    };
  },

  async findAssignments(instructorId, organizationId, { search, courseId, status, dueFilter, sort } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 'a.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (search && search.trim()) {
      conditions.push(`(a.title ILIKE $${idx} OR c.title ILIKE $${idx})`);
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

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

    if (dueFilter === 'UPCOMING') {
      conditions.push('a.due_date >= NOW()');
    } else if (dueFilter === 'PAST_DUE') {
      conditions.push('a.due_date < NOW()');
    }

    const sortMap = {
      created_desc: 'a.created_at DESC',
      created_asc: 'a.created_at ASC',
      due_asc: 'a.due_date ASC',
      due_desc: 'a.due_date DESC',
      title_asc: 'LOWER(a.title) ASC, a.created_at DESC',
      max_marks_desc: 'a.max_marks DESC, a.created_at DESC',
    };
    const orderBy = sortMap[sort] || sortMap.created_desc;

    const sql = `
      SELECT
        a.id,
        a.course_id AS "courseId",
        c.title AS "courseTitle",
        a.title,
        a.description,
        a.instructions,
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        a.attachment_url AS "attachmentUrl",
        a.attachment_name AS "attachmentName",
        a.status,
        a.is_published AS "isPublished",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt",
        COUNT(s.id) AS "submissionCount",
        COUNT(s.id) FILTER (WHERE s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')) AS "pendingCount"
      FROM assignments a
      INNER JOIN courses c ON a.course_id = c.id
      LEFT JOIN assignment_submissions s
        ON s.assignment_id = a.id AND s.organization_id = $2
      WHERE ${conditions.join(' AND ')}
      GROUP BY a.id, c.title
      ORDER BY ${orderBy}
    `;

    const res = await query(sql, params);
    return res.rows.map((r) => ({
      ...r,
      maxMarks: Number(r.maxMarks),
      submissionCount: parseInt(r.submissionCount, 10) || 0,
      pendingCount: parseInt(r.pendingCount, 10) || 0,
    }));
  },

  async findAssignmentById(assignmentId, instructorId, organizationId) {
    const sql = `
      SELECT
        a.id,
        a.course_id AS "courseId",
        c.title AS "courseTitle",
        a.organization_id AS "organizationId",
        a.title,
        a.description,
        a.instructions,
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        a.attachment_url AS "attachmentUrl",
        a.attachment_name AS "attachmentName",
        a.status,
        a.is_published AS "isPublished",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt",
        COUNT(s.id) AS "submissionCount",
        COUNT(s.id) FILTER (WHERE s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')) AS "pendingCount"
      FROM assignments a
      INNER JOIN courses c ON a.course_id = c.id
      LEFT JOIN assignment_submissions s
        ON s.assignment_id = a.id AND s.organization_id = $3
      WHERE a.id = $1
        AND c.instructor_id = $2
        AND c.organization_id = $3
        AND a.organization_id = $3
      GROUP BY a.id, c.title
    `;
    const res = await query(sql, [assignmentId, instructorId, organizationId]);
    if (!res.rows[0]) return null;
    return {
      ...res.rows[0],
      maxMarks: Number(res.rows[0].maxMarks),
      submissionCount: parseInt(res.rows[0].submissionCount, 10) || 0,
      pendingCount: parseInt(res.rows[0].pendingCount, 10) || 0,
    };
  },

  async createAssignment({
    courseId,
    organizationId,
    createdBy,
    title,
    description,
    instructions,
    maxMarks,
    dueDate,
    attachmentUrl,
    attachmentName,
  }) {
    const sql = `
      INSERT INTO assignments
        (course_id, organization_id, created_by, title, description, instructions,
         max_marks, due_date, attachment_url, attachment_name, status, is_published)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'DRAFT', FALSE)
      RETURNING
        id, course_id AS "courseId", title, description, instructions,
        max_marks AS "maxMarks", due_date AS "dueDate",
        attachment_url AS "attachmentUrl", attachment_name AS "attachmentName",
        status, is_published AS "isPublished", created_at AS "createdAt", updated_at AS "updatedAt"
    `;
    const res = await query(sql, [
      courseId,
      organizationId,
      createdBy,
      title,
      description || '',
      instructions || '',
      maxMarks,
      dueDate,
      attachmentUrl || null,
      attachmentName || null,
    ]);
    return { ...res.rows[0], maxMarks: Number(res.rows[0].maxMarks) };
  },

  async updateAssignment(assignmentId, organizationId, payload) {
    const sql = `
      UPDATE assignments
      SET title = $1,
          description = $2,
          instructions = $3,
          max_marks = $4,
          due_date = $5,
          attachment_url = $6,
          attachment_name = $7,
          updated_at = NOW()
      WHERE id = $8 AND organization_id = $9
      RETURNING
        id, course_id AS "courseId", title, description, instructions,
        max_marks AS "maxMarks", due_date AS "dueDate",
        attachment_url AS "attachmentUrl", attachment_name AS "attachmentName",
        status, is_published AS "isPublished", created_at AS "createdAt", updated_at AS "updatedAt"
    `;
    const res = await query(sql, [
      payload.title,
      payload.description ?? '',
      payload.instructions ?? '',
      payload.maxMarks,
      payload.dueDate,
      payload.attachmentUrl || null,
      payload.attachmentName || null,
      assignmentId,
      organizationId,
    ]);
    return res.rows[0] ? { ...res.rows[0], maxMarks: Number(res.rows[0].maxMarks) } : null;
  },

  async setAssignmentPublished(assignmentId, organizationId, isPublished) {
    const status = isPublished ? 'PUBLISHED' : 'DRAFT';
    const res = await query(
      `UPDATE assignments
       SET is_published = $1, status = $2, updated_at = NOW()
       WHERE id = $3 AND organization_id = $4
       RETURNING id, status, is_published AS "isPublished", updated_at AS "updatedAt"`,
      [isPublished, status, assignmentId, organizationId]
    );
    return res.rows[0] || null;
  },

  async countSubmissions(assignmentId, organizationId) {
    const res = await query(
      'SELECT COUNT(*) AS count FROM assignment_submissions WHERE assignment_id = $1 AND organization_id = $2',
      [assignmentId, organizationId]
    );
    return parseInt(res.rows[0].count, 10) || 0;
  },

  async archiveAssignment(assignmentId, organizationId) {
    const res = await query(
      `UPDATE assignments
       SET status = 'ARCHIVED', is_published = FALSE, updated_at = NOW()
       WHERE id = $1 AND organization_id = $2
       RETURNING id, status, is_published AS "isPublished"`,
      [assignmentId, organizationId]
    );
    return res.rows[0] || null;
  },

  async deleteAssignment(assignmentId, organizationId) {
    const res = await query(
      'DELETE FROM assignments WHERE id = $1 AND organization_id = $2 RETURNING id',
      [assignmentId, organizationId]
    );
    return res.rows[0] || null;
  },

  // ─── Submissions ────────────────────────────────────────────────────────────
  async findSubmissions({
    instructorId,
    organizationId,
    assignmentId,
    status,
    courseId,
    publishedFilter,
    search,
    sort,
  } = {}) {
    const conditions = ['c.instructor_id = $1', 'c.organization_id = $2', 's.organization_id = $2'];
    const params = [instructorId, organizationId];
    let idx = 3;

    if (assignmentId && assignmentId !== 'ALL') {
      conditions.push(`s.assignment_id = $${idx}`);
      params.push(assignmentId);
      idx += 1;
    }

    if (courseId && courseId !== 'ALL') {
      conditions.push(`s.course_id = $${idx}`);
      params.push(courseId);
      idx += 1;
    }

    if (status === 'PENDING') {
      conditions.push(`s.status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'RESUBMITTED')`);
    } else if (status === 'EVALUATED' || status === 'GRADED') {
      conditions.push(`s.status = 'GRADED'`);
    } else if (status === 'LATE') {
      conditions.push('s.is_late = TRUE');
    } else if (status === 'SUBMITTED') {
      conditions.push(`s.status = 'SUBMITTED'`);
    } else if (status === 'UNDER_REVIEW') {
      conditions.push(`s.status = 'UNDER_REVIEW'`);
    } else if (status === 'RESUBMITTED') {
      conditions.push(`s.status = 'RESUBMITTED'`);
    } else if (status === 'RESUBMISSION_REQUESTED') {
      conditions.push(`s.status = 'RESUBMISSION_REQUESTED'`);
    }

    if (publishedFilter === 'PUBLISHED') {
      conditions.push('s.result_published = TRUE');
    } else if (publishedFilter === 'UNPUBLISHED') {
      conditions.push('s.result_published = FALSE');
    }

    if (search && search.trim()) {
      conditions.push(
        `(CONCAT(u.first_name, ' ', u.last_name) ILIKE $${idx} OR u.email ILIKE $${idx} OR a.title ILIKE $${idx} OR c.title ILIKE $${idx})`
      );
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    const sortMap = {
      submitted_desc: 's.submitted_at DESC',
      submitted_asc: 's.submitted_at ASC',
      marks_desc: 'ev.marks_awarded DESC NULLS LAST, s.submitted_at DESC',
      marks_asc: 'ev.marks_awarded ASC NULLS LAST, s.submitted_at DESC',
      learner_asc: 'LOWER(u.first_name) ASC, LOWER(u.last_name) ASC, s.submitted_at DESC',
    };
    const orderBy = sortMap[sort] || sortMap.submitted_desc;

    const sql = `
      SELECT
        s.id,
        s.assignment_id AS "assignmentId",
        a.title AS "assignmentTitle",
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        s.course_id AS "courseId",
        c.title AS "courseTitle",
        s.learner_id AS "learnerId",
        u.first_name AS "learnerFirstName",
        u.last_name AS "learnerLastName",
        u.email AS "learnerEmail",
        s.attempt_number AS "attemptNumber",
        s.status,
        s.is_late AS "isLate",
        s.submitted_at AS "submittedAt",
        s.result_published AS "resultPublished",
        s.published_at AS "publishedAt",
        ev.marks_awarded AS "marksAwarded",
        ev.feedback AS "latestFeedback",
        ev.action AS "latestAction",
        ev.evaluated_at AS "evaluatedAt"
      FROM assignment_submissions s
      INNER JOIN assignments a ON s.assignment_id = a.id
      INNER JOIN courses c ON s.course_id = c.id
      INNER JOIN users u ON s.learner_id = u.id
      LEFT JOIN assignment_evaluations ev
        ON ev.submission_id = s.id AND ev.is_latest = TRUE
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `;

    const res = await query(sql, params);
    return res.rows.map((r) => ({
      ...r,
      maxMarks: Number(r.maxMarks),
      marksAwarded: r.marksAwarded !== null ? Number(r.marksAwarded) : null,
    }));
  },

  async findSubmissionById(submissionId, instructorId, organizationId) {
    const sql = `
      SELECT
        s.id,
        s.assignment_id AS "assignmentId",
        a.title AS "assignmentTitle",
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        s.course_id AS "courseId",
        c.title AS "courseTitle",
        s.organization_id AS "organizationId",
        s.learner_id AS "learnerId",
        s.enrollment_id AS "enrollmentId",
        u.first_name AS "learnerFirstName",
        u.last_name AS "learnerLastName",
        u.email AS "learnerEmail",
        s.submission_text AS "submissionText",
        s.submission_url AS "submissionUrl",
        s.file_name AS "fileName",
        s.attempt_number AS "attemptNumber",
        s.status,
        s.is_late AS "isLate",
        s.submitted_at AS "submittedAt",
        s.result_published AS "resultPublished",
        s.published_at AS "publishedAt"
      FROM assignment_submissions s
      INNER JOIN assignments a ON s.assignment_id = a.id
      INNER JOIN courses c ON s.course_id = c.id
      INNER JOIN users u ON s.learner_id = u.id
      WHERE s.id = $1
        AND c.instructor_id = $2
        AND c.organization_id = $3
        AND s.organization_id = $3
    `;
    const res = await query(sql, [submissionId, instructorId, organizationId]);
    if (!res.rows[0]) return null;
    return {
      ...res.rows[0],
      maxMarks: Number(res.rows[0].maxMarks),
    };
  },

  async findLearnerAssignments(learnerId, instructorId, organizationId) {
    const sql = `
      SELECT
        a.id AS "assignmentId",
        a.title,
        a.max_marks AS "maxMarks",
        a.due_date AS "dueDate",
        c.id AS "courseId",
        c.title AS "courseTitle",
        s.id AS "submissionId",
        s.attempt_number AS "attemptNumber",
        s.status AS "submissionStatus",
        s.is_late AS "isLate",
        s.submitted_at AS "submittedAt",
        s.result_published AS "resultPublished",
        s.published_at AS "publishedAt",
        ev.marks_awarded AS "marksAwarded",
        ev.feedback
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      INNER JOIN assignments a ON a.course_id = c.id AND a.organization_id = $3 AND a.status = 'PUBLISHED'
      LEFT JOIN LATERAL (
        SELECT sub.*
        FROM assignment_submissions sub
        WHERE sub.assignment_id = a.id AND sub.learner_id = $1 AND sub.organization_id = $3
        ORDER BY sub.attempt_number DESC, sub.submitted_at DESC
        LIMIT 1
      ) s ON TRUE
      LEFT JOIN assignment_evaluations ev
        ON ev.submission_id = s.id AND ev.is_latest = TRUE
      WHERE e.user_id = $1
        AND e.organization_id = $3
        AND e.status = 'ACTIVE'
        AND c.instructor_id = $2
        AND c.organization_id = $3
      ORDER BY a.due_date DESC
    `;
    const res = await query(sql, [learnerId, instructorId, organizationId]);
    return res.rows.map((r) => ({
      ...r,
      maxMarks: Number(r.maxMarks),
      marksAwarded: r.marksAwarded !== null ? Number(r.marksAwarded) : null,
    }));
  },

  // ─── Auditable Evaluations ──────────────────────────────────────────────────
  async getEvaluationsBySubmission(submissionId, organizationId) {
    const sql = `
      SELECT
        ev.id,
        ev.submission_id AS "submissionId",
        ev.evaluator_id AS "evaluatorId",
        CONCAT(u.first_name, ' ', u.last_name) AS "evaluatorName",
        ev.marks_awarded AS "marksAwarded",
        ev.feedback,
        ev.action,
        ev.is_latest AS "isLatest",
        ev.evaluated_at AS "evaluatedAt"
      FROM assignment_evaluations ev
      INNER JOIN users u ON ev.evaluator_id = u.id
      WHERE ev.submission_id = $1 AND ev.organization_id = $2
      ORDER BY ev.evaluated_at DESC
    `;
    const res = await query(sql, [submissionId, organizationId]);
    return res.rows.map((r) => ({
      ...r,
      marksAwarded: Number(r.marksAwarded),
    }));
  },

  async saveEvaluation({
    submissionId,
    assignmentId,
    courseId,
    organizationId,
    evaluatorId,
    marksAwarded,
    feedback,
    action = 'GRADED',
    submissionStatus = 'GRADED',
    resultPublished = null,
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE assignment_evaluations
         SET is_latest = FALSE
         WHERE submission_id = $1 AND organization_id = $2 AND is_latest = TRUE`,
        [submissionId, organizationId]
      );

      const evalRes = await client.query(
        `INSERT INTO assignment_evaluations
           (submission_id, assignment_id, course_id, organization_id, evaluator_id,
            marks_awarded, feedback, action, is_latest)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
         RETURNING id, submission_id AS "submissionId", marks_awarded AS "marksAwarded",
                   feedback, action, is_latest AS "isLatest", evaluated_at AS "evaluatedAt"`,
        [submissionId, assignmentId, courseId, organizationId, evaluatorId, marksAwarded, feedback || '', action]
      );

      if (resultPublished === null) {
        await client.query(
          `UPDATE assignment_submissions
           SET status = $1, updated_at = NOW()
           WHERE id = $2 AND organization_id = $3`,
          [submissionStatus, submissionId, organizationId]
        );
      } else {
        await client.query(
          `UPDATE assignment_submissions
           SET status = $1,
               result_published = $2,
               published_at = CASE WHEN $2 = TRUE THEN COALESCE(published_at, NOW()) ELSE NULL END,
               updated_at = NOW()
           WHERE id = $3 AND organization_id = $4`,
          [submissionStatus, resultPublished, submissionId, organizationId]
        );
      }

      await client.query('COMMIT');
      return { ...evalRes.rows[0], marksAwarded: Number(evalRes.rows[0].marksAwarded) };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async publishResult(submissionId, organizationId, { evaluatorId = null, resultPublished = true } = {}) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query(
        `SELECT id, assignment_id AS "assignmentId", course_id AS "courseId", result_published AS "resultPublished"
         FROM assignment_submissions
         WHERE id = $1 AND organization_id = $2
         FOR UPDATE`,
        [submissionId, organizationId]
      );
      const existing = existingRes.rows[0];
      if (!existing) {
        await client.query('ROLLBACK');
        return null;
      }

      const updateRes = await client.query(
        `UPDATE assignment_submissions
         SET result_published = $3,
             published_at = CASE WHEN $3 = TRUE THEN COALESCE(published_at, NOW()) ELSE NULL END,
             updated_at = NOW()
         WHERE id = $1 AND organization_id = $2
         RETURNING id, result_published AS "resultPublished", published_at AS "publishedAt"`,
        [submissionId, organizationId, Boolean(resultPublished)]
      );

      if (resultPublished && !existing.resultPublished && evaluatorId) {
        const latestRes = await client.query(
          `SELECT marks_awarded AS "marksAwarded", feedback
           FROM assignment_evaluations
           WHERE submission_id = $1 AND organization_id = $2 AND is_latest = TRUE
           LIMIT 1`,
          [submissionId, organizationId]
        );
        const latest = latestRes.rows[0];
        if (latest) {
          await client.query(
            `UPDATE assignment_evaluations
             SET is_latest = FALSE
             WHERE submission_id = $1 AND organization_id = $2 AND is_latest = TRUE`,
            [submissionId, organizationId]
          );
          await client.query(
            `INSERT INTO assignment_evaluations
               (submission_id, assignment_id, course_id, organization_id, evaluator_id,
                marks_awarded, feedback, action, is_latest)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'RESULT_PUBLISHED', TRUE)`,
            [
              submissionId,
              existing.assignmentId,
              existing.courseId,
              organizationId,
              evaluatorId,
              Number(latest.marksAwarded),
              latest.feedback || '',
            ]
          );
        }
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
};
