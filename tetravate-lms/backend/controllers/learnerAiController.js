import { sendResponse } from '../utils/response.js';
import { respondLearnerError } from '../utils/learnerResponse.js';
import { learnerAiExperienceService } from '../services/learnerAiExperienceService.js';

// AI practice generation, the lesson summarizer and personalized learning paths.
// These endpoints return honest 503 responses when no AI provider is configured;
// they never fall back to fabricated content.

export const learnerAiController = {
  generatePracticeSet: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.generatePracticeSet({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'AI practice set generated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  listPracticeSets: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.listPracticeSets({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'AI practice sets retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  getPracticeSet: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.getPracticeSet({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        setId: req.params.setId,
      });
      return sendResponse({ res, statusCode: 200, message: 'AI practice set retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deletePracticeSet: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.deletePracticeSet({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        setId: req.params.setId,
      });
      return sendResponse({ res, statusCode: 200, message: 'AI practice set removed', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  startPracticeFromSet: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.startPracticeFromSet({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        setId: req.params.setId,
        isTimed: req.body?.isTimed,
        durationMinutes: req.body?.durationMinutes,
      });
      return sendResponse({ res, statusCode: 201, message: 'AI practice session started', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  summarize: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.summarize({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Summary generated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  learningPath: async (req, res, next) => {
    try {
      const data = await learnerAiExperienceService.getLearningPath({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        regenerate: req.query.regenerate === 'true',
      });
      return sendResponse({ res, statusCode: 200, message: 'Learning path retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },
};
