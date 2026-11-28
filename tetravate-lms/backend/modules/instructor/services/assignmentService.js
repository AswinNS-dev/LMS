import { assignmentModel } from '../models/assignmentModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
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
    if (!title || !title.trim()) {
      throw createError(400, 'VALIDATION_ERROR', 'Assignment title is required');
    }

    const numericMarks = Number(maxMarks);
    if (!Number.isFinite(numericMarks) || numericMarks <= 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Maximum marks must be a positive number');
    }

    const parsedDate = dueDate ? new Date(dueDate) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'A valid due date is required');
    }

    if (attachmentUrl && !validateHttpUrl(attachmentUrl.trim())) {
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
      title: title.trim(),
      description: description ? description.trim() : '',
      instructions: instructions ? instructions.trim() : '',
      maxMarks: numericMarks,
      dueDate: parsedDate.toISOString(),
      attachmentUrl: attachmentUrl ? attachmentUrl.trim() : null,
      attachmentName: attachmentName ? attachmentName.trim() : null,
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

    const title = payload.title !== undefined ? payload.title.trim() : existing.title;
    if (!title) {
      throw createError(400, 'VALIDATION_ERROR', 'Assignment title is required');
    }

    const numericMarks = payload.maxMarks !== undefined ? Number(payload.maxMarks) : existing.maxMarks;
    if (!Number.isFinite(numericMarks) || numericMarks <= 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Maximum marks must be a positive number');
    }

    const dueDate = payload.dueDate !== undefined ? new Date(payload.dueDate) : new Date(existing.dueDate);
    if (Number.isNaN(dueDate.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'A valid due date is required');
    }

    const attachmentUrl =
      payload.attachmentUrl !== undefined ? payload.attachmentUrl : existing.attachmentUrl;
    if (attachmentUrl && !validateHttpUrl(attachmentUrl.trim())) {
      throw createError(400, 'VALIDATION_ERROR', 'Attachment URL must be a valid http:// or https:// URL');
    }

    return assignmentModel.updateAssignment(assignmentId, organizationId, {
      title,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      instructions: payload.instructions !== undefined ? payload.instructions.trim() : existing.instructions,
      maxMarks: numericMarks,
      dueDate: dueDate.toISOString(),
      attachmentUrl: attachmentUrl ? attachmentUrl.trim() : null,
      attachmentName:
        payload.attachmentName !== undefined ? payload.attachmentName : existing.attachmentName,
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
  async listAssignmentSubmissions(assignmentId, instructorId, organizationId, { status } = {}) {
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
    });
    return { assignment, submissions };
  },

  async listGradingQueue(instructorId, organizationId, { status, courseId } = {}) {
    if (courseId && courseId !== 'ALL') {
      assertUuid(courseId, 'course');
    }

    const [submissions, summary] = await Promise.all([
      assignmentModel.findSubmissions({ instructorId, organizationId, status, courseId }),
      assignmentModel.getSummary(instructorId, organizationId),
    ]);
    return { submissions, summary };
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
      resultPublished: typeof publishResult === 'boolean' ? publishResult : null,
    });

    return evaluation;
  },

  async publishSubmissionResult(submissionId, instructorId, organizationId) {
    assertUuid(submissionId, 'submission');
    const submission = await assignmentModel.findSubmissionById(
      submissionId,
      instructorId,
      organizationId
    );
    if (!submission) {
      throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found or access denied');
    }
    if (submission.status !== 'GRADED') {
      throw createError(400, 'VALIDATION_ERROR', 'Submission must be graded before publishing results');
    }

    return assignmentModel.publishResult(submissionId, organizationId);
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
