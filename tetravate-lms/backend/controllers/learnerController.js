import { learnerService } from '../services/learnerService.js';
import { learnerQuizService } from '../services/learnerQuizService.js';
import { sendResponse } from '../utils/response.js';

// Error codes that indicate the learner schema or database is not available yet.
const DATA_STORE_ERROR_CODES = new Set([
  '42P01', // undefined_table
  '42703', // undefined_column
  '3D000', // invalid_catalog_name
  '28P01', // invalid_password
  '57P03', // cannot_connect_now
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNRESET',
]);

function isDataStoreUnavailable(error) {
  if (!error) return false;
  if (DATA_STORE_ERROR_CODES.has(error.code)) return true;
  const message = String(error.message || '');
  return (
    message.includes('ECONNREFUSED') ||
    message.includes('getaddrinfo') ||
    message.includes('password authentication failed') ||
    message.includes('does not exist') ||
    message.includes('DATABASE_URL')
  );
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(value, label) {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    const error = new Error(label + ' must be a valid identifier.');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }
  return value;
}

function handleError(error, res, next) {
  if (isDataStoreUnavailable(error)) {
    return sendResponse({
      res,
      statusCode: 503,
      message:
        'Learner data is not available yet. The database or the learner schema migration may not be applied.',
      error: { code: 'LEARNER_DATA_UNAVAILABLE' },
    });
  }
  return next(error);
}

export const learnerController = {
  dashboard: async (req, res, next) => {
    try {
      const data = await learnerService.getDashboard(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Learner dashboard retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  listCourses: async (req, res, next) => {
    try {
      const courses = await learnerService.listCourses(req.user.id, req.user.organizationId);
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Enrolled courses retrieved',
        data: { courses, total: courses.length },
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  listCatalog: async (req, res, next) => {
    try {
      const courses = await learnerService.listCourseCatalog(
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Available courses retrieved',
        data: { courses, total: courses.length },
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  getCourse: async (req, res, next) => {
    try {
      const data = await learnerService.getCourse(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.courseId, 'courseId')
      );
      return sendResponse({ res, statusCode: 200, message: 'Course retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  getLesson: async (req, res, next) => {
    try {
      const data = await learnerService.getLesson(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.lessonId, 'lessonId')
      );
      return sendResponse({ res, statusCode: 200, message: 'Lesson retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  completeLesson: async (req, res, next) => {
    try {
      const data = await learnerService.completeLesson(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.lessonId, 'lessonId')
      );
      return sendResponse({ res, statusCode: 200, message: 'Lesson marked as completed', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  saveLessonPosition: async (req, res, next) => {
    try {
      const positionSeconds = Number(req.body?.positionSeconds);
      if (!Number.isFinite(positionSeconds) || positionSeconds < 0) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'positionSeconds must be a non-negative number',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      const data = await learnerService.saveLessonPosition(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.lessonId, 'lessonId'),
        Math.min(positionSeconds, 86400)
      );
      return sendResponse({ res, statusCode: 200, message: 'Learning position saved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  listAssessments: async (req, res, next) => {
    try {
      const assessments = await learnerService.listAssessments(
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Assessments retrieved',
        data: { assessments, total: assessments.length },
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  getAssessment: async (req, res, next) => {
    try {
      const data = await learnerService.getAssessment(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.assessmentId, 'assessmentId')
      );
      return sendResponse({ res, statusCode: 200, message: 'Assessment retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  startAttempt: async (req, res, next) => {
    try {
      const data = await learnerService.startAttempt(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.assessmentId, 'assessmentId')
      );
      return sendResponse({ res, statusCode: 201, message: 'Assessment attempt started', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  getAttemptResult: async (req, res, next) => {
    try {
      const data = await learnerService.getAttemptResult(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.assessmentId, 'assessmentId'),
        assertUuid(req.params.attemptId, 'attemptId')
      );
      return sendResponse({ res, statusCode: 200, message: 'Attempt result retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  submitAttempt: async (req, res, next) => {
    try {
      const data = await learnerService.submitAttempt(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.assessmentId, 'assessmentId'),
        assertUuid(req.params.attemptId, 'attemptId'),
        req.body?.answers
      );
      return sendResponse({ res, statusCode: 200, message: 'Assessment submitted', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  progress: async (req, res, next) => {
    try {
      const data = await learnerService.getProgress(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Learning progress retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  recommendations: async (req, res, next) => {
    try {
      const data = await learnerService.getRecommendations(
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Recommendations retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  certificates: async (req, res, next) => {
    try {
      const data = await learnerService.getCertificates(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Certificates retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  notifications: async (req, res, next) => {
    try {
      const unreadOnly = req.query.filter === 'unread';
      const data = await learnerService.getNotifications(
        req.user.id,
        req.user.organizationId,
        unreadOnly
      );
      return sendResponse({ res, statusCode: 200, message: 'Notifications retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  markNotificationRead: async (req, res, next) => {
    try {
      const data = await learnerService.markNotificationRead(
        req.user.id,
        req.user.organizationId,
        assertUuid(req.params.notificationId, 'notificationId')
      );
      return sendResponse({ res, statusCode: 200, message: 'Notification marked as read', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  markAllNotificationsRead: async (req, res, next) => {
    try {
      const data = await learnerService.markAllNotificationsRead(
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Notifications marked as read', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  listQuizzes: async (req, res, next) => {
    try {
      const quizzes = await learnerQuizService.listQuizzes(req.user.id, req.user.organizationId);
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Quizzes retrieved',
        data: { quizzes, total: quizzes.length },
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  getQuiz: async (req, res, next) => {
    try {
      const quizId = assertUuid(req.params.quizId, 'quizId');
      const data = await learnerQuizService.getQuiz(quizId, req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Quiz retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  startQuizAttempt: async (req, res, next) => {
    try {
      const quizId = assertUuid(req.params.quizId, 'quizId');
      const data = await learnerQuizService.startAttempt(
        quizId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 201,
        message: data.resumed ? 'Quiz attempt resumed' : 'Quiz attempt started',
        data,
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  getQuizAttempt: async (req, res, next) => {
    try {
      const quizId = assertUuid(req.params.quizId, 'quizId');
      const attemptId = assertUuid(req.params.attemptId, 'attemptId');
      const data = await learnerQuizService.getAttempt(
        attemptId,
        quizId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz attempt retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  submitQuizAttempt: async (req, res, next) => {
    try {
      const quizId = assertUuid(req.params.quizId, 'quizId');
      const attemptId = assertUuid(req.params.attemptId, 'attemptId');
      const data = await learnerQuizService.submitAttempt(
        quizId,
        attemptId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Quiz submitted', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  profile: async (req, res, next) => {
    try {
      const data = await learnerService.getProfile(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Profile retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const data = await learnerService.updateProfile(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Profile updated', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  settings: async (req, res, next) => {
    try {
      const data = await learnerService.getSettings(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Settings retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  updateSettings: async (req, res, next) => {
    try {
      const data = await learnerService.updateSettings(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Settings updated', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  aiStatus: async (_req, res) => {
    return sendResponse({
      res,
      statusCode: 200,
      message: 'AI assistant status retrieved',
      data: learnerService.getAiStatus(),
    });
  },

  aiChat: async (req, res, next) => {
    try {
      const data = await learnerService.chatWithAssistant(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'AI assistant response', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },

  aiMaterials: async (req, res, next) => {
    try {
      const data = await learnerService.searchMaterials(
        req.user.id,
        req.user.organizationId,
        req.query.q,
        req.query.courseId || null
      );
      return sendResponse({ res, statusCode: 200, message: 'Course materials retrieved', data });
    } catch (error) {
      return handleError(error, res, next);
    }
  },
};
