import { sendResponse } from '../../../utils/response.js';
import { teachingOpsService } from '../services/teachingOpsService.js';

export const teachingOpsController = {
  // ─── Schedule & Classes ─────────────────────────────────────────────────────
  getClassSummary: async (req, res, next) => {
    try {
      const data = await teachingOpsService.getClassSummary(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Class summary retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listClasses: async (req, res, next) => {
    try {
      const { courseId, status, search, startDate, endDate, sort } = req.query;
      const data = await teachingOpsService.listClasses(req.user.id, req.user.organizationId, {
        courseId,
        status,
        search,
        startDate,
        endDate,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Classes retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getClassById: async (req, res, next) => {
    try {
      const data = await teachingOpsService.getClassDetails(
        req.params.classId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Class details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createClass: async (req, res, next) => {
    try {
      const result = await teachingOpsService.createClass(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({
        res,
        statusCode: 201,
        message: result.conflicts?.length
          ? 'Class scheduled (overlapping session detected)'
          : 'Class scheduled successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  updateClass: async (req, res, next) => {
    try {
      const result = await teachingOpsService.updateClass(
        req.params.classId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: result.conflicts?.length
          ? 'Class updated (overlapping session detected)'
          : 'Class updated successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  cancelClass: async (req, res, next) => {
    try {
      const classSession = await teachingOpsService.cancelClass(
        req.params.classId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Class cancelled', data: { classSession } });
    } catch (err) {
      return next(err);
    }
  },

  completeClass: async (req, res, next) => {
    try {
      const classSession = await teachingOpsService.completeClass(
        req.params.classId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Class marked as completed', data: { classSession } });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Attendance ─────────────────────────────────────────────────────────────
  getAttendanceSummary: async (req, res, next) => {
    try {
      const { courseId, startDate, endDate, search } = req.query;
      const data = await teachingOpsService.getAttendanceOverview(req.user.id, req.user.organizationId, {
        courseId,
        startDate,
        endDate,
        search,
      });
      return sendResponse({ res, statusCode: 200, message: 'Attendance overview retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getAttendanceHistory: async (req, res, next) => {
    try {
      const { courseId, classId, status, search, startDate, endDate, sort } = req.query;
      const data = await teachingOpsService.getAttendanceHistory(req.user.id, req.user.organizationId, {
        courseId,
        classId,
        status,
        search,
        startDate,
        endDate,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Attendance history retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  exportAttendanceCsv: async (req, res, next) => {
    try {
      const { courseId, classId, status, search, startDate, endDate, sort } = req.query;
      const csv = await teachingOpsService.exportAttendanceCsv(req.user.id, req.user.organizationId, {
        courseId,
        classId,
        status,
        search,
        startDate,
        endDate,
        sort,
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="attendance-report.csv"');
      return res.status(200).send(csv);
    } catch (err) {
      return next(err);
    }
  },

  getClassAttendance: async (req, res, next) => {
    try {
      const data = await teachingOpsService.getClassAttendance(
        req.params.classId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Class attendance roster retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  saveClassAttendance: async (req, res, next) => {
    try {
      const result = await teachingOpsService.saveClassAttendance(
        req.params.classId,
        req.user.id,
        req.user.organizationId,
        req.body?.records
      );
      return sendResponse({ res, statusCode: 200, message: 'Attendance saved successfully', data: result });
    } catch (err) {
      return next(err);
    }
  },

  getLearnerAttendance: async (req, res, next) => {
    try {
      const data = await teachingOpsService.getLearnerAttendance(
        req.params.learnerId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Learner attendance retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  // ─── Announcements ──────────────────────────────────────────────────────────
  listAnnouncements: async (req, res, next) => {
    try {
      const { courseId, status, priority, search, sort } = req.query;
      const data = await teachingOpsService.listAnnouncements(req.user.id, req.user.organizationId, {
        courseId,
        status,
        priority,
        search,
        sort,
      });
      return sendResponse({ res, statusCode: 200, message: 'Announcements retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getAnnouncementById: async (req, res, next) => {
    try {
      const announcement = await teachingOpsService.getAnnouncementDetails(
        req.params.announcementId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Announcement details retrieved', data: { announcement } });
    } catch (err) {
      return next(err);
    }
  },

  createAnnouncement: async (req, res, next) => {
    try {
      const announcement = await teachingOpsService.createAnnouncement(
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 201, message: 'Announcement created', data: { announcement } });
    } catch (err) {
      return next(err);
    }
  },

  updateAnnouncement: async (req, res, next) => {
    try {
      const announcement = await teachingOpsService.updateAnnouncement(
        req.params.announcementId,
        req.user.id,
        req.user.organizationId,
        req.body || {}
      );
      return sendResponse({ res, statusCode: 200, message: 'Announcement updated', data: { announcement } });
    } catch (err) {
      return next(err);
    }
  },

  publishAnnouncement: async (req, res, next) => {
    try {
      const announcement = await teachingOpsService.publishAnnouncement(
        req.params.announcementId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Announcement published', data: { announcement } });
    } catch (err) {
      return next(err);
    }
  },

  unpublishAnnouncement: async (req, res, next) => {
    try {
      const announcement = await teachingOpsService.unpublishAnnouncement(
        req.params.announcementId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Announcement moved to draft', data: { announcement } });
    } catch (err) {
      return next(err);
    }
  },

  archiveAnnouncement: async (req, res, next) => {
    try {
      const announcement = await teachingOpsService.archiveAnnouncement(
        req.params.announcementId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Announcement archived', data: { announcement } });
    } catch (err) {
      return next(err);
    }
  },
};
