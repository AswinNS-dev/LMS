import { assignmentModel } from '../models/assignmentModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TITLE_LENGTH = 255;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_INSTRUCTIONS_LENGTH = 10000;
const MAX_FEEDBACK_LENGTH = 5000;

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function assertUuid(id, label) {
  if (!UUID_REGEX.test(id)) {
    throw createError(400, 'INVALID_ID', `Invalid ${label} identifier format`);
  }
}

function validateHttpUrl(url) {
  if (!url) return true; // optional
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const assignmentService = {
  async getSummary(instructorId, organizationId) {
    return assignmentModel.getSummary(instructorId, organizationId);
  },

  async listAssignments(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') {
      assertUuid(filters.courseId, 'course');
    }

    const [assignments, summary, courses] = await Promise.all([
      assignmentModel.findAssignments(instructorId, organizationId, filters),
      assignmentModel.getSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);

    return {
      assignments,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getAssignmentDetails(assignmentId, instructorId, organizationId) {
    assertUuid(assignmentId, 'assignment');
    const assignment = await assignmentModel.findAssignmentById(
      assignmentId,
      instructorId,
      organizationId
    );
    if (!assignment) {
      throw createError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found or access denied');
    }
    return assignment;
  },

  async createAssignment(instructorId, organizationId, payload) {
    const {
      courseId,
      title,
      description,
      instructions,
      maxMarks,
      dueDate,
      attachmentUrl,
      attachmentName,
    } = payload;

    if (!courseId || !UUID_REGEX.test(courseId)) {
      throw createError(400, 'VALIDATION_ERROR', 'A valid courseId is required');
    }
    const trimmedTitle = title ? String(title).trim() : '';
    if (!trimmedTitle) {
      throw createError(400, 'VALIDATION_ERROR', 'Assignment title is required');
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Title must be ${MAX_TITLE_LENGTH} characters or fewer`);
    }

    const trimmedDescription = description ? String(description).trim() : '';
    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`);
    }

    const trimmedInstructions = instructions ? String(instructions).trim() : '';
    if (trimmedInstructions.length > MAX_INSTRUCTIONS_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Instructions must be ${MAX_INSTRUCTIONS_LENGTH} characters or fewer`);
    }

    const numericMarks = Number(maxMarks);
    if (maxMarks === '' || maxMarks === null || maxMarks === undefined || !Number.isFinite(numericMarks) || numericMarks <= 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Maximum marks must be a positive number');
    }

    const parsedDate = dueDate ? new Date(dueDate) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'A valid due date is required');
    }

    const trimmedAttachmentUrl = attachmentUrl ? String(attachmentUrl).trim() : '';
    if (trimmedAttachmentUrl && !validateHttpUrl(trimmedAttachmentUrl)) {
      throw createError(400, 'VALIDATION_ERROR', 'Attachment URL must be a valid http:// or https:// URL');
    }

    const course = await assignmentModel.verifyCourseOwnership(courseId, instructorId, organizationId);
    if (!course) {
      throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or not assigned to your instructor account');
    }

    return assignmentModel.createAssignment({
      courseId,
      organizationId,
      createdBy: instructorId,
      title: trimmedTitle,
      description: trimmedDescription,
      instructions: trimmedInstructions,
      maxMarks: numericMarks,
      dueDate: parsedDate.toISOString(),
      attachmentUrl: trimmedAttachmentUrl || null,
      attachmentName: attachmentName ? String(attachmentName).trim() || null : null,
    });
  },

  async updateAssignment(assignmentId, instructorId, organizationId, payload) {
    assertUuid(assignmentId, 'assignment');
    const existing = await assignmentModel.findAssignmentById(
      assignmentId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found or access denied');
    }

    const title = payload.title !== undefined ? String(payload.title || '').trim() : existing.title;
    if (!title) {
      throw createError(400, 'VALIDATION_ERROR', 'Assignment title is required');
    }
    if (title.length > MAX_TITLE_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Title must be ${MAX_TITLE_LENGTH} characters or fewer`);
    }

    const description =
      payload.description !== undefined ? String(payload.description || '').trim() : existing.description;
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`);
    }

    const instructions =
      payload.instructions !== undefined ? String(payload.instructions || '').trim() : existing.instructions;
    if (instructions.length > MAX_INSTRUCTIONS_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Instructions must be ${MAX_INSTRUCTIONS_LENGTH} characters or fewer`);
    }

    const rawMarks = payload.maxMarks !== undefined ? payload.maxMarks : existing.maxMarks;
    const numericMarks = Number(rawMarks);
    if (rawMarks === '' || rawMarks === null || !Number.isFinite(numericMarks) || numericMarks <= 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Maximum marks must be a positive number');
    }

    const dueDate = payload.dueDate !== undefined ? new Date(payload.dueDate) : new Date(existing.dueDate);
    if (Number.isNaN(dueDate.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'A valid due date is required');
    }

    const attachmentUrl =
      payload.attachmentUrl !== undefined
        ? String(payload.attachmentUrl || '').trim()
        : existing.attachmentUrl || '';
    if (attachmentUrl && !validateHttpUrl(attachmentUrl)) {
      throw createError(400, 'VALIDATION_ERROR', 'Attachment URL must be a valid http:// or https:// URL');
    }

    const attachmentName =
      payload.attachmentName !== undefined
        ? String(payload.attachmentName || '').trim() || null
        : existing.attachmentName;

    return assignmentModel.updateAssignment(assignmentId, organizationId, {
      title,
      description,
      instructions,
      maxMarks: numericMarks,
      dueDate: dueDate.toISOString(),
      attachmentUrl: attachmentUrl || null,
      attachmentName,
    });
  },

  async togglePublish(assignmentId, instructorId, organizationId, isPublished) {
    assertUuid(assignmentId, 'assignment');
    const existing = await assignmentModel.findAssignmentById(
      assignmentId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found or access denied');
    }

    const nextPublish = typeof isPublished === 'boolean' ? isPublished : !existing.isPublished;
    if (existing.status === 'ARCHIVED' && nextPublish) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        'Archived assignments cannot be published directly. Restore to Draft first.'
      );
    }

    if (nextPublish) {
      if (!existing.title || !existing.instructions?.trim() || !(existing.maxMarks > 0) || !existing.dueDate) {
        throw createError(
          400,
          'VALIDATION_ERROR',
          'Published assignments must have a title, instructions, positive max marks, and a valid due date'
        );
      }
    }

    return assignmentModel.setAssignmentPublished(assignmentId, organizationId, nextPublish);
  },

  async deleteOrArchiveAssignment(assignmentId, instructorId, organizationId) {
    assertUuid(assignmentId, 'assignment');
    const existing = await assignmentModel.findAssignmentById(
      assignmentId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found or access denied');
    }

    const subCount = await assignmentModel.countSubmissions(assignmentId, organizationId);
    if (subCount > 0) {
      const archived = await assignmentModel.archiveAssignment(assignmentId, organizationId);
      return { action: 'ARCHIVED', assignment: archived };
    }

    await assignmentModel.deleteAssignment(assignmentId, organizationId);
    return { action: 'DELETED', assignment: { id: assignmentId } };
  },

  // ─── Submissions & Grading ──────────────────────────────────────────────────
  async listAssignmentSubmissions(
    assignmentId,
    instructorId,
    organizationId,
    { status, publishedFilter, search, sort } = {}
  ) {
    assertUuid(assignmentId, 'assignment');
    const assignment = await assignmentModel.findAssignmentById(
      assignmentId,
      instructorId,
      organizationId
    );
    if (!assignment) {
      throw createError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found or access denied');
    }

    const submissions = await assignmentModel.findSubmissions({
      instructorId,
      organizationId,
      assignmentId,
      status,
      publishedFilter,
      search,
      sort,
    });
    return { assignment, submissions };
  },

  async listGradingQueue(
    instructorId,
    organizationId,
    { status, courseId, assignmentId, publishedFilter, search, sort } = {}
  ) {
    if (courseId && courseId !== 'ALL') {
      assertUuid(courseId, 'course');
    }
    if (assignmentId && assignmentId !== 'ALL') {
      assertUuid(assignmentId, 'assignment');
    }

    const [submissions, summary, courses, assignments] = await Promise.all([
      assignmentModel.findSubmissions({
        instructorId,
        organizationId,
        status,
        courseId,
        assignmentId,
        publishedFilter,
        search,
        sort,
      }),
      assignmentModel.getSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
      assignmentModel.findAssignments(instructorId, organizationId, { courseId }),
    ]);

    return {
      submissions,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
      assignments: assignments.map((a) => ({ id: a.id, title: a.title, courseId: a.courseId })),
    };
  },

  async getSubmissionDetails(submissionId, instructorId, organizationId) {
    assertUuid(submissionId, 'submission');
    const submission = await assignmentModel.findSubmissionById(
      submissionId,
      instructorId,
      organizationId
    );
    if (!submission) {
      throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found or access denied');
    }
    const evaluations = await assignmentModel.getEvaluationsBySubmission(
      submissionId,
      organizationId
    );
    return { submission, evaluations };
  },

  async listLearnerAssignments(learnerId, instructorId, organizationId) {
    assertUuid(learnerId, 'learner');
    return assignmentModel.findLearnerAssignments(learnerId, instructorId, organizationId);
  },

  async listEvaluations(submissionId, instructorId, organizationId) {
    assertUuid(submissionId, 'submission');
    const submission = await assignmentModel.findSubmissionById(
      submissionId,
      instructorId,
      organizationId
    );
    if (!submission) {
      throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found or access denied');
    }
    return assignmentModel.getEvaluationsBySubmission(submissionId, organizationId);
  },

  async evaluateSubmission(submissionId, instructorId, organizationId, { marksAwarded, feedback, publishResult }) {
    assertUuid(submissionId, 'submission');
    const submission = await assignmentModel.findSubmissionById(
      submissionId,
      instructorId,
      organizationId
    );
    if (!submission) {
      throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found or access denied');
    }

    if (marksAwarded === '' || marksAwarded === null || marksAwarded === undefined) {
      throw createError(400, 'VALIDATION_ERROR', 'Awarded marks are required');
    }
    const numericMarks = Number(marksAwarded);
    if (!Number.isFinite(numericMarks) || numericMarks < 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Awarded marks cannot be negative');
    }
    if (numericMarks > submission.maxMarks) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Awarded marks (${numericMarks}) cannot exceed assignment maximum marks (${submission.maxMarks})`
      );
    }

    const trimmedFeedback = feedback ? String(feedback).trim() : '';
    if (trimmedFeedback.length > MAX_FEEDBACK_LENGTH) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Feedback must be ${MAX_FEEDBACK_LENGTH} characters or fewer`
      );
    }

    // Preserve existing result_published state when re-evaluating an already published submission
    let effectiveResultPublished = null;
    if (publishResult === true) {
      effectiveResultPublished = true;
    } else if (!submission.resultPublished && publishResult === false) {
      effectiveResultPublished = false;
    }

    const evaluation = await assignmentModel.saveEvaluation({
      submissionId: submission.id,
      assignmentId: submission.assignmentId,
      courseId: submission.courseId,
      organizationId,
      evaluatorId: instructorId,
      marksAwarded: numericMarks,
      feedback: trimmedFeedback,
      action: 'GRADED',
      submissionStatus: 'GRADED',
      resultPublished: effectiveResultPublished,
    });

    return evaluation;
  },

  async publishSubmissionResult(submissionId, instructorId, organizationId, { resultPublished = true } = {}) {
    assertUuid(submissionId, 'submission');
    const submission = await assignmentModel.findSubmissionById(
      submissionId,
      instructorId,
      organizationId
    );
    if (!submission) {
      throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found or access denied');
    }
    const nextPublished = typeof resultPublished === 'boolean' ? resultPublished : true;
    if (nextPublished && submission.status !== 'GRADED') {
      throw createError(400, 'VALIDATION_ERROR', 'Submission must be graded before publishing results');
    }

    return assignmentModel.publishResult(submissionId, organizationId, {
      evaluatorId: instructorId,
      resultPublished: nextPublished,
    });
  },

  async requestResubmission(submissionId, instructorId, organizationId, { feedback }) {
    assertUuid(submissionId, 'submission');
    const submission = await assignmentModel.findSubmissionById(
      submissionId,
      instructorId,
      organizationId
    );
    if (!submission) {
      throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found or access denied');
    }

    const trimmedFeedback = feedback ? String(feedback).trim() : '';
    if (!trimmedFeedback) {
      throw createError(400, 'VALIDATION_ERROR', 'Feedback is required when requesting resubmission');
    }
    if (trimmedFeedback.length > MAX_FEEDBACK_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Feedback must be ${MAX_FEEDBACK_LENGTH} characters or fewer`);
    }

    return assignmentModel.saveEvaluation({
      submissionId: submission.id,
      assignmentId: submission.assignmentId,
      courseId: submission.courseId,
      organizationId,
      evaluatorId: instructorId,
      marksAwarded: 0,
      feedback: trimmedFeedback,
      action: 'RESUBMISSION_REQUESTED',
      submissionStatus: 'RESUBMISSION_REQUESTED',
      resultPublished: false,
    });
  },
};
