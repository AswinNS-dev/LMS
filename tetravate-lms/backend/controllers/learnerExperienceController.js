import { sendResponse } from '../utils/response.js';
import { respondLearnerError } from '../utils/learnerResponse.js';
import { learnerEngagementService } from '../services/learnerEngagementService.js';
import { learnerConvenienceService } from '../services/learnerConvenienceService.js';
import { learnerDocumentService } from '../services/learnerDocumentService.js';

// Achievements, streaks, leaderboard, global search, document library,
// accessibility preferences, course feedback and offline metadata.

export const learnerExperienceController = {
  // -------------------------------------------------------------------------
  // Achievements, streak and leaderboard
  // -------------------------------------------------------------------------
  achievements: async (req, res, next) => {
    try {
      const data = await learnerEngagementService.getAchievements(
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Achievements retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  streak: async (req, res, next) => {
    try {
      const data = await learnerEngagementService.getStreak(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Learning streak retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  leaderboard: async (req, res, next) => {
    try {
      const data = await learnerEngagementService.getLeaderboard({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        period: req.query.period || 'WEEKLY',
        courseId: req.query.courseId || null,
      });
      return sendResponse({ res, statusCode: 200, message: 'Leaderboard retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  updateLeaderboardSettings: async (req, res, next) => {
    try {
      const data = await learnerEngagementService.updateLeaderboardSettings({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        isEnabled: req.body?.isEnabled,
        displayMode: req.body?.displayMode,
        displayName: req.body?.displayName,
      });
      return sendResponse({ res, statusCode: 200, message: 'Leaderboard privacy updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Global learning search
  // -------------------------------------------------------------------------
  search: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.search({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        term: req.query.q,
        type: req.query.type || 'ALL',
      });
      return sendResponse({ res, statusCode: 200, message: 'Search complete', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  recentSearches: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.recentSearches({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Recent searches retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  clearSearches: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.clearSearches({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Recent searches cleared', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Personal document library
  // -------------------------------------------------------------------------
  listDocuments: async (req, res, next) => {
    try {
      const data = await learnerDocumentService.list({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        search: req.query.search || null,
      });
      return sendResponse({ res, statusCode: 200, message: 'Documents retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  uploadDocument: async (req, res, next) => {
    try {
      const data = await learnerDocumentService.upload({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Document uploaded', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  downloadDocument: async (req, res, next) => {
    try {
      const { document, buffer } = await learnerDocumentService.read({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        documentId: req.params.documentId,
      });
      const encodedName = encodeURIComponent(document.fileName || 'document');
      res.setHeader('Content-Type', document.mimeType || 'application/octet-stream');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="' + encodedName + '"; filename*=UTF-8\'\'' + encodedName
      );
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.end(buffer);
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteDocument: async (req, res, next) => {
    try {
      const data = await learnerDocumentService.remove({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        documentId: req.params.documentId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Document deleted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Accessibility preferences
  // -------------------------------------------------------------------------
  getAccessibility: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.getAccessibility({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Accessibility preferences retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  saveAccessibility: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.saveAccessibility({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Accessibility preferences saved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Course feedback
  // -------------------------------------------------------------------------
  feedbackCourses: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.listFeedbackCourses({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Feedback courses retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  myFeedback: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.listMyFeedback({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Submitted feedback retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  submitFeedback: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.submitFeedback({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Feedback submitted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Offline learning support
  // -------------------------------------------------------------------------
  offlineManifest: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.offlineManifest({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Offline manifest retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  offlineLesson: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.getOfflineLesson({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        lessonId: req.params.lessonId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Lesson saved offline', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  recordDownload: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.recordDownload({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Offline availability recorded', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  removeDownload: async (req, res, next) => {
    try {
      const data = await learnerConvenienceService.removeDownload({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        resourceKey: req.query.resourceKey,
      });
      return sendResponse({ res, statusCode: 200, message: 'Offline copy removed', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },
};
