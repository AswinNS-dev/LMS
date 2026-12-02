import { sendResponse } from '../utils/response.js';
import { respondLearnerError } from '../utils/learnerResponse.js';
import { learnerPracticeService } from '../services/learnerPracticeService.js';
import { learnerPracticeSessionService } from '../services/learnerPracticeSessionService.js';
import { learnerCommunityService } from '../services/learnerCommunityService.js';

// Flashcards, the practice zone, course discussions and video bookmarks.

export const learnerPracticeController = {
  // -------------------------------------------------------------------------
  // Flashcards
  // -------------------------------------------------------------------------
  flashcardsOverview: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.flashcardsOverview({
 userId: req.user.id,
 organizationId: req.user.organizationId,
 })
      return sendResponse({ res, statusCode: 200, message: 'Flashcards retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  getDeck: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.getDeck({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        deckId: req.params.deckId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Deck retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createDeck: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.createDeck({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Deck created', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  updateDeck: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.updateDeck({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        deckId: req.params.deckId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Deck updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteDeck: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.deleteDeck({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        deckId: req.params.deckId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Deck deleted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createCard: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.createCard({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        deckId: req.params.deckId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Card added', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  updateCard: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.updateCard({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        cardId: req.params.cardId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Card updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteCard: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.deleteCard({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        cardId: req.params.cardId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Card deleted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  studyQueue: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.getStudyQueue({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        deckId: req.params.deckId,
        limit: req.query.limit,
      });
      return sendResponse({ res, statusCode: 200, message: 'Study queue retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  reviewCard: async (req, res, next) => {
    try {
      const data = await learnerPracticeService.reviewCard({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        cardId: req.params.cardId,
        rating: req.body?.rating,
      });
      return sendResponse({ res, statusCode: 200, message: 'Review recorded', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Practice zone
  // -------------------------------------------------------------------------
  practiceOverview: async (req, res, next) => {
    try {
      const data = await learnerPracticeSessionService.practiceOverview({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Practice overview retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createPracticeSession: async (req, res, next) => {
    try {
      const data = await learnerPracticeSessionService.createSession({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Practice session started', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  getPracticeSession: async (req, res, next) => {
    try {
      const data = await learnerPracticeSessionService.getSession({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        sessionId: req.params.sessionId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Practice session retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  answerPracticeQuestion: async (req, res, next) => {
    try {
      const data = await learnerPracticeSessionService.answer({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        sessionId: req.params.sessionId,
        questionId: req.body?.questionId,
        selectedOptionIndex: req.body?.selectedOptionIndex,
      });
      return sendResponse({ res, statusCode: 200, message: 'Answer recorded', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  completePracticeSession: async (req, res, next) => {
    try {
      const data = await learnerPracticeSessionService.complete({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        sessionId: req.params.sessionId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Practice session finished', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Course discussions
  // -------------------------------------------------------------------------
  listThreads: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.listThreads({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        courseId: req.query.courseId || null,
        search: req.query.search || null,
        sort: req.query.sort || null,
      });
      return sendResponse({ res, statusCode: 200, message: 'Discussions retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  getThread: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.getThread({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        threadId: req.params.threadId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Discussion retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createThread: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.createThread({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Discussion created', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  updateThread: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.updateThread({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        threadId: req.params.threadId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Discussion updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteThread: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.deleteThread({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        threadId: req.params.threadId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Discussion deleted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  addReply: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.addReply({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        threadId: req.params.threadId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Reply posted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteReply: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.deleteReply({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        replyId: req.params.replyId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Reply deleted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  toggleLike: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.toggleLike({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        targetType: req.body?.targetType,
        targetId: req.body?.targetId,
        threadId: req.body?.threadId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Reaction updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  reportContent: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.reportContent({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        targetType: req.body?.targetType,
        targetId: req.body?.targetId,
        threadId: req.body?.threadId,
        reason: req.body?.reason,
        details: req.body?.details,
      });
      return sendResponse({ res, statusCode: 201, message: 'Report submitted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Video timestamp bookmarks
  // -------------------------------------------------------------------------
  listVideoBookmarks: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.listVideoBookmarks({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        lessonId: req.params.lessonId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Video bookmarks retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  addVideoBookmark: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.addVideoBookmark({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        lessonId: req.params.lessonId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Timestamp saved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteVideoBookmark: async (req, res, next) => {
    try {
      const data = await learnerCommunityService.deleteVideoBookmark({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        lessonId: req.params.lessonId,
        bookmarkId: req.params.bookmarkId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Timestamp removed', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },
};
