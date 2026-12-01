import { sendResponse } from '../../../utils/response.js';
import { assessmentService } from '../services/assessmentService.js';

export const assessmentController = {
  getSummary: async (req, res, next) => {
    try {
      const data = await assessmentService.getSummary(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Assessment summary retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listQuizzes: async (req, res, next) => {
    try {
      const { search, courseId, status, sort } = req.query;
      const data = await assessmentService.listQuizzes(req.user.id, req.user.organizationId, {
        search,
        courseId,
        status,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Quizzes retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getQuizById: async (req, res, next) => {
    try {
      const data = await assessmentService.getQuizDetails(
        req.params.quizId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createQuiz: async (req, res, next) => {
    try {
      const quiz = await assessmentService.createQuiz(req.user.id, req.user.organizationId, req.body || {});
      return sendResponse({ res, statusCode: 201, message: 'Quiz created successfully', data: { quiz } });
    } catch (err) {
      return next(err);
    }
  },

  updateQuiz: async (req, res, next) => {
    try {
      const quiz = await assessmentService.updateQuiz(
        req.params.quizId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz updated successfully', data: { quiz } });
    } catch (err) {
      return next(err);
    }
  },

  togglePublishQuiz: async (req, res, next) => {
    try {
      const quiz = await assessmentService.togglePublish(
        req.params.quizId,
        req.user.id,
        req.user.organizationId,
        req.body?.isPublished
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz publication updated', data: { quiz } });
    } catch (err) {
      return next(err);
    }
  },

  deleteQuiz: async (req, res, next) => {
    try {
      const result = await assessmentService.deleteOrArchiveQuiz(
        req.params.quizId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: result.action === 'ARCHIVED' ? 'Quiz archived (has attempt history)' : 'Quiz deleted',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Questions ──────────────────────────────────────────────────────────────
  listQuestions: async (req, res, next) => {
    try {
      const data = await assessmentService.listQuestions(
        req.params.quizId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz questions retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  addQuestion: async (req, res, next) => {
    try {
      const question = await assessmentService.addQuestion(
        req.params.quizId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Question added to quiz', data: { question } });
    } catch (err) {
      return next(err);
    }
  },

  updateQuestion: async (req, res, next) => {
    try {
      const question = await assessmentService.updateQuestion(
        req.params.questionId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Question updated', data: { question } });
    } catch (err) {
      return next(err);
    }
  },

  deleteQuestion: async (req, res, next) => {
    try {
      await assessmentService.deleteQuestion(req.params.questionId, req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Question deleted', data: null });
    } catch (err) {
      return next(err);
    }
  },

  reorderQuestion: async (req, res, next) => {
    try {
      const questions = await assessmentService.reorderQuestion(
        req.params.questionId,
        req.user.id,
        req.user.organizationId,
        req.body?.direction
      );
      return sendResponse({ res, statusCode: 200, message: 'Questions reordered', data: { questions } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Question Bank ──────────────────────────────────────────────────────────
  listQuestionBank: async (req, res, next) => {
    try {
      const { courseId, questionType, search } = req.query;
      const data = await assessmentService.listQuestionBank(req.user.id, req.user.organizationId, {
        courseId,
        questionType,
        search,
      });
      return sendResponse({ res, statusCode: 200, message: 'Question bank retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createBankQuestion: async (req, res, next) => {
    try {
      const question = await assessmentService.createBankQuestion(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Question added to bank', data: { question } });
    } catch (err) {
      return next(err);
    }
  },

  updateBankQuestion: async (req, res, next) => {
    try {
      const question = await assessmentService.updateBankQuestion(
        req.params.questionId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Bank question updated', data: { question } });
    } catch (err) {
      return next(err);
    }
  },

  attachFromBank: async (req, res, next) => {
    try {
      const questions = await assessmentService.attachFromBank(
        req.params.quizId,
        req.user.id,
        req.user.organizationId,
        req.body?.bankQuestionIds
      );
      return sendResponse({ res, statusCode: 201, message: 'Questions attached from bank', data: { questions } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Attempts, Grading & Results ────────────────────────────────────────────
  listQuizAttempts: async (req, res, next) => {
    try {
      const { status, publishedFilter, search, sort } = req.query;
      const data = await assessmentService.listQuizAttempts(
        req.params.quizId,
        req.user.id,
        req.user.organizationId,
        { status, publishedFilter, search, sort }
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz attempts retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listGradingQueue: async (req, res, next) => {
    try {
      const { status, courseId, quizId, publishedFilter, search, sort } = req.query;
      const data = await assessmentService.listGradingQueue(req.user.id, req.user.organizationId, {
        status,
        courseId,
        quizId,
        publishedFilter,
        search,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Assessment grading queue retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getAttemptById: async (req, res, next) => {
    try {
      const data = await assessmentService.getAttemptDetails(
        req.params.attemptId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Attempt details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listAttemptEvaluations: async (req, res, next) => {
    try {
      const evaluations = await assessmentService.listAttemptEvaluations(
        req.params.attemptId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Evaluation history retrieved', data: { evaluations } });
    } catch (err) {
      return next(err);
    }
  },

  evaluateAttempt: async (req, res, next) => {
    try {
      const evaluation = await assessmentService.evaluateAttempt(
        req.params.attemptId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Attempt evaluated successfully', data: { evaluation } });
    } catch (err) {
      return next(err);
    }
  },

  publishAttemptResult: async (req, res, next) => {
    try {
      const resultPublished =
        typeof req.body?.resultPublished === 'boolean' ? req.body.resultPublished : true;
      const attempt = await assessmentService.publishAttemptResult(
        req.params.attemptId,
        req.user.id,
        req.user.organizationId,
        { resultPublished }
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: resultPublished ? 'Attempt result published' : 'Attempt result unpublished',
        data: { attempt },
      });
    } catch (err) {
      return next(err);
    }
  },

  getQuizResults: async (req, res, next) => {
    try {
      const data = await assessmentService.getQuizResults(
        req.params.quizId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz results retrieved', data });
    } catch (err) {
      return next(err);
    }
  },
};
