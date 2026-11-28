import { sendResponse } from '../../../utils/response.js';
import { analyticsService } from '../services/analyticsService.js';

export const analyticsController = {
  getOverview: async (req, res, next) => {
    try {
      const data = await analyticsService.getOverview(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Analytics overview retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getCoursesAnalytics: async (req, res, next) => {
    try {
      const courses = await analyticsService.getCoursesAnalytics(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Course analytics retrieved', data: { courses } });
    } catch (err) {
      return next(err);
    }
  },

  getCourseAnalyticsById: async (req, res, next) => {
    try {
      const course = await analyticsService.getCourseAnalyticsById(
        req.params.courseId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Course analytics retrieved', data: { course } });
    } catch (err) {
      return next(err);
    }
  },

  getLearnersAnalytics: async (req, res, next) => {
    try {
      const learners = await analyticsService.getLearnersAnalytics(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Learner analytics retrieved', data: { learners } });
    } catch (err) {
      return next(err);
    }
  },

  getAssessmentsAnalytics: async (req, res, next) => {
    try {
      const assessments = await analyticsService.getAssessmentsAnalytics(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Assessment analytics retrieved', data: { assessments } });
    } catch (err) {
      return next(err);
    }
  },

  getAttendanceAnalytics: async (req, res, next) => {
    try {
      const attendance = await analyticsService.getAttendanceAnalytics(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Attendance analytics retrieved', data: { attendance } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Reports ────────────────────────────────────────────────────────────────
  getCoursePerformanceReport: async (req, res, next) => {
    try {
      const rows = await analyticsService.getCoursePerformanceReport(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Course performance report generated', data: { rows } });
    } catch (err) {
      return next(err);
    }
  },

  getLearnerProgressReport: async (req, res, next) => {
    try {
      const rows = await analyticsService.getLearnerProgressReport(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Learner progress report generated', data: { rows } });
    } catch (err) {
      return next(err);
    }
  },

  getAssignmentPerformanceReport: async (req, res, next) => {
    try {
      const rows = await analyticsService.getAssignmentPerformanceReport(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Assignment performance report generated', data: { rows } });
    } catch (err) {
      return next(err);
    }
  },

  getQuizPerformanceReport: async (req, res, next) => {
    try {
      const rows = await analyticsService.getQuizPerformanceReport(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Quiz performance report generated', data: { rows } });
    } catch (err) {
      return next(err);
    }
  },

  getAttendanceReport: async (req, res, next) => {
    try {
      const rows = await analyticsService.getAttendanceReport(req.user.id, req.user.organizationId, req.query);
      return sendResponse({ res, statusCode: 200, message: 'Attendance report generated', data: { rows } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Profile & Settings ─────────────────────────────────────────────────────
  getProfile: async (req, res, next) => {
    try {
      const profile = await analyticsService.getProfile(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Profile retrieved', data: { profile } });
    } catch (err) {
      return next(err);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const profile = await analyticsService.updateProfile(req.user.id, req.user.organizationId, req.body || {});
      return sendResponse({ res, statusCode: 200, message: 'Profile updated successfully', data: { profile } });
    } catch (err) {
      return next(err);
    }
  },

  getSettings: async (_req, res, next) => {
    try {
      const settings = await analyticsService.getSettings();
      return sendResponse({ res, statusCode: 200, message: 'Settings retrieved', data: { settings } });
    } catch (err) {
      return next(err);
    }
  },

  updateSettings: async (req, res, next) => {
    try {
      const result = await analyticsService.updateSettings(req.user.id, req.user.organizationId, req.body || {});
      return sendResponse({ res, statusCode: 200, message: 'Password updated successfully', data: result });
    } catch (err) {
      return next(err);
    }
  },
};
