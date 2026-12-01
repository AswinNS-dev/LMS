import { sendResponse } from '../../../utils/response.js';
import { assignmentService } from '../services/assignmentService.js';

export const assignmentController = {
  getSummary: async (req, res, next) => {
    try {
      const data = await assignmentService.getSummary(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Assignment summary retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  list: async (req, res, next) => {
    try {
      const { search, courseId, status, dueFilter, sort } = req.query;
      const data = await assignmentService.listAssignments(req.user.id, req.user.organizationId, {
        search,
        courseId,
        status,
        dueFilter,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Assignments retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getById: async (req, res, next) => {
    try {
      const assignment = await assignmentService.getAssignmentDetails(
        req.params.assignmentId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Assignment details retrieved', data: { assignment } });
    } catch (err) {
      return next(err);
    }
  },

  create: async (req, res, next) => {
    try {
      const assignment = await assignmentService.createAssignment(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Assignment created successfully', data: { assignment } });
    } catch (err) {
      return next(err);
    }
  },

  update: async (req, res, next) => {
    try {
      const assignment = await assignmentService.updateAssignment(
        req.params.assignmentId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Assignment updated successfully', data: { assignment } });
    } catch (err) {
      return next(err);
    }
  },

  togglePublish: async (req, res, next) => {
    try {
      const assignment = await assignmentService.togglePublish(
        req.params.assignmentId,
        req.user.id,
        req.user.organizationId,
        req.body?.isPublished
      );
      return sendResponse({ res, statusCode: 200, message: 'Assignment publication updated', data: { assignment } });
    } catch (err) {
      return next(err);
    }
  },

  remove: async (req, res, next) => {
    try {
      const result = await assignmentService.deleteOrArchiveAssignment(
        req.params.assignmentId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: result.action === 'ARCHIVED' ? 'Assignment archived (has submissions)' : 'Assignment deleted',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  listSubmissions: async (req, res, next) => {
    try {
      const { status, publishedFilter, search, sort } = req.query;
      const data = await assignmentService.listAssignmentSubmissions(
        req.params.assignmentId,
        req.user.id,
        req.user.organizationId,
        { status, publishedFilter, search, sort }
      );
      return sendResponse({ res, statusCode: 200, message: 'Assignment submissions retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listGradingQueue: async (req, res, next) => {
    try {
      const { status, courseId, assignmentId, publishedFilter, search, sort } = req.query;
      const data = await assignmentService.listGradingQueue(req.user.id, req.user.organizationId, {
        status,
        courseId,
        assignmentId,
        publishedFilter,
        search,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Grading queue retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getSubmissionById: async (req, res, next) => {
    try {
      const data = await assignmentService.getSubmissionDetails(
        req.params.submissionId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Submission details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listLearnerAssignments: async (req, res, next) => {
    try {
      const assignments = await assignmentService.listLearnerAssignments(
        req.params.learnerId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Learner assignments retrieved', data: { assignments } });
    } catch (err) {
      return next(err);
    }
  },

  listEvaluations: async (req, res, next) => {
    try {
      const evaluations = await assignmentService.listEvaluations(
        req.params.submissionId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Evaluation history retrieved', data: { evaluations } });
    } catch (err) {
      return next(err);
    }
  },

  evaluate: async (req, res, next) => {
    try {
      const evaluation = await assignmentService.evaluateSubmission(
        req.params.submissionId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Submission evaluated successfully', data: { evaluation } });
    } catch (err) {
      return next(err);
    }
  },

  publishResult: async (req, res, next) => {
    try {
      const resultPublished =
        typeof req.body?.resultPublished === 'boolean' ? req.body.resultPublished : true;
      const result = await assignmentService.publishSubmissionResult(
        req.params.submissionId,
        req.user.id,
        req.user.organizationId,
        { resultPublished }
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: resultPublished ? 'Submission result published' : 'Submission result unpublished',
        data: { submission: result },
      });
    } catch (err) {
      return next(err);
    }
  },

  requestResubmission: async (req, res, next) => {
    try {
      const evaluation = await assignmentService.requestResubmission(
        req.params.submissionId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Resubmission requested', data: { evaluation } });
    } catch (err) {
      return next(err);
    }
  },
};
