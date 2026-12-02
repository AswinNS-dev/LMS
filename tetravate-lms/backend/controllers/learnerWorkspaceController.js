import { sendResponse } from '../utils/response.js';
import { respondLearnerError } from '../utils/learnerResponse.js';
import { learnerWorkspaceService } from '../services/learnerWorkspaceService.js';

// Study planner, notes, bookmarks and the learning calendar. Every handler
// scopes reads and writes to req.user, which the JWT middleware has verified.

export const learnerWorkspaceController = {
  // -------------------------------------------------------------------------
  // Study planner
  // -------------------------------------------------------------------------
  plannerOverview: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.getPlannerOverview({
        userId: req.user.id,
        organizationId: req.user.organizationId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Study planner retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  listSessions: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.listSessions({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        from: req.query.from || null,
        to: req.query.to || null,
        courseId: req.query.courseId || null,
        status: req.query.status || null,
      });
      return sendResponse({ res, statusCode: 200, message: 'Study sessions retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createSession: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.createSession({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Study session scheduled', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  updateSession: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.updateSession({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        sessionId: req.params.sessionId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Study session updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  completeSession: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.completeSession({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        sessionId: req.params.sessionId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Study session completed', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteSession: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.deleteSession({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        sessionId: req.params.sessionId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Study session removed', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  saveGoal: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.saveWeekGoal({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        weekStart: req.body?.weekStart,
        targetSessions: req.body?.targetSessions,
        targetMinutes: req.body?.targetMinutes,
      });
      return sendResponse({ res, statusCode: 200, message: 'Weekly goal saved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Notes
  // -------------------------------------------------------------------------
  listNotes: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.listNotes({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        search: req.query.search || null,
        courseId: req.query.courseId || null,
        lessonId: req.query.lessonId || null,
        favouriteOnly: req.query.favourite === 'true',
      });
      return sendResponse({ res, statusCode: 200, message: 'Notes retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createNote: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.createNote({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Note created', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  updateNote: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.updateNote({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        noteId: req.params.noteId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 200, message: 'Note updated', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteNote: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.deleteNote({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        noteId: req.params.noteId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Note deleted', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Bookmarks
  // -------------------------------------------------------------------------
  listBookmarks: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.listBookmarks({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        bookmarkType: req.query.type || null,
        search: req.query.search || null,
      });
      return sendResponse({ res, statusCode: 200, message: 'Bookmarks retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  createBookmark: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.createBookmark({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        input: req.body || {},
      });
      return sendResponse({ res, statusCode: 201, message: 'Saved to bookmarks', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  deleteBookmark: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.deleteBookmark({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        bookmarkId: req.params.bookmarkId,
      });
      return sendResponse({ res, statusCode: 200, message: 'Bookmark removed', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },

  // -------------------------------------------------------------------------
  // Calendar
  // -------------------------------------------------------------------------
  calendar: async (req, res, next) => {
    try {
      const data = await learnerWorkspaceService.getCalendar({
        userId: req.user.id,
        organizationId: req.user.organizationId,
        from: req.query.from || null,
        to: req.query.to || null,
      });
      return sendResponse({ res, statusCode: 200, message: 'Learning calendar retrieved', data });
    } catch (error) {
      return respondLearnerError(error, res, next);
    }
  },
};
