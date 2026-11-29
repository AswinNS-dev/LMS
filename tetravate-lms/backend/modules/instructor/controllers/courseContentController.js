import { sendResponse } from '../../../utils/response.js';
import { courseContentService } from '../services/courseContentService.js';

export const courseContentController = {
  // ─── Modules ────────────────────────────────────────────────────────────────
  getCurriculum: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const data = await courseContentService.getCurriculum(
        req.params.courseId,
        instructorId,
        organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Course curriculum retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createModule: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const module = await courseContentService.createModule(
        req.params.courseId,
        instructorId,
        organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Module created successfully', data: { module } });
    } catch (err) {
      return next(err);
    }
  },

  updateModule: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const module = await courseContentService.updateModule(
        req.params.moduleId,
        instructorId,
        organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Module updated successfully', data: { module } });
    } catch (err) {
      return next(err);
    }
  },

  deleteModule: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      await courseContentService.deleteModule(req.params.moduleId, instructorId, organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Module deleted successfully', data: null });
    } catch (err) {
      return next(err);
    }
  },

  reorderModule: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const modules = await courseContentService.reorderModule(
        req.params.moduleId,
        instructorId,
        organizationId,
        req.body?.direction
      );
      return sendResponse({ res, statusCode: 200, message: 'Module reordered successfully', data: { modules } });
    } catch (err) {
      return next(err);
    }
  },

  toggleModulePublish: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const module = await courseContentService.toggleModulePublish(
        req.params.moduleId,
        instructorId,
        organizationId,
        req.body?.isPublished
      );
      return sendResponse({ res, statusCode: 200, message: 'Module publication updated', data: { module } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Lessons ────────────────────────────────────────────────────────────────
  createLesson: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const lesson = await courseContentService.createLesson(
        req.params.moduleId,
        instructorId,
        organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Lesson created successfully', data: { lesson } });
    } catch (err) {
      return next(err);
    }
  },

  updateLesson: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const lesson = await courseContentService.updateLesson(
        req.params.lessonId,
        instructorId,
        organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Lesson updated successfully', data: { lesson } });
    } catch (err) {
      return next(err);
    }
  },

  deleteLesson: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      await courseContentService.deleteLesson(req.params.lessonId, instructorId, organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Lesson deleted successfully', data: null });
    } catch (err) {
      return next(err);
    }
  },

  reorderLesson: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const modules = await courseContentService.reorderLesson(
        req.params.lessonId,
        instructorId,
        organizationId,
        req.body?.direction
      );
      return sendResponse({ res, statusCode: 200, message: 'Lesson reordered successfully', data: { modules } });
    } catch (err) {
      return next(err);
    }
  },

  toggleLessonPublish: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const lesson = await courseContentService.toggleLessonPublish(
        req.params.lessonId,
        instructorId,
        organizationId,
        req.body?.isPublished
      );
      return sendResponse({ res, statusCode: 200, message: 'Lesson publication updated', data: { lesson } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Learning Resources ─────────────────────────────────────────────────────
  listResources: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const resources = await courseContentService.listResources(
        req.params.lessonId,
        instructorId,
        organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Resources retrieved successfully', data: { resources } });
    } catch (err) {
      return next(err);
    }
  },

  createResource: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const resource = await courseContentService.createResource(
        req.params.lessonId,
        instructorId,
        organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Resource created successfully', data: { resource } });
    } catch (err) {
      return next(err);
    }
  },

  updateResource: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const resource = await courseContentService.updateResource(
        req.params.resourceId,
        instructorId,
        organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Resource updated successfully', data: { resource } });
    } catch (err) {
      return next(err);
    }
  },

  deleteResource: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      await courseContentService.deleteResource(req.params.resourceId, instructorId, organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Resource deleted successfully', data: null });
    } catch (err) {
      return next(err);
    }
  },
};
