import { organizationModel } from '../models/organizationModel.js';
import { sendResponse } from '../utils/response.js';

export const organizationController = {
  getCurrent: async (req, res, next) => {
    try {
      const organization = await organizationModel.findById(req.user.organizationId);
      if (!organization) {
        return sendResponse({
          res,
          statusCode: 404,
          message: 'Organization not found',
          error: { code: 'ORG_NOT_FOUND' },
        });
      }
      return sendResponse({ res, statusCode: 200, message: 'Organization retrieved', data: organization });
    } catch (err) {
      return next(err);
    }
  },

  getDashboard: async (req, res, next) => {
    try {
      const dashboard = await organizationModel.getDashboardStats(req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Organization dashboard retrieved', data: dashboard });
    } catch (err) {
      return next(err);
    }
  },

  listMembers: async (req, res, next) => {
    try {
      const { role, search } = req.query;
      const users = await organizationModel.listUsers(req.user.organizationId, { role, search });
      return sendResponse({ res, statusCode: 200, message: 'Organization members retrieved', data: { users, total: users.length } });
    } catch (err) {
      return next(err);
    }
  },

  createMember: async (req, res, next) => {
    try {
      const { email, password, firstName, lastName, role, phone } = req.body;
      if (!email || !password || !firstName || !lastName) {
        return sendResponse({ res, statusCode: 400, message: 'email, password, firstName, and lastName are required', error: { code: 'VALIDATION_ERROR' } });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return sendResponse({ res, statusCode: 400, message: 'Invalid email format', error: { code: 'VALIDATION_ERROR' } });
      }
      if (password.length < 8) {
        return sendResponse({ res, statusCode: 400, message: 'Password must be at least 8 characters', error: { code: 'VALIDATION_ERROR' } });
      }
      const allowedRoles = ['ORG_ADMIN', 'INSTRUCTOR', 'LEARNER'];
      const targetRole = allowedRoles.includes(role) ? role : 'LEARNER';

      const user = await organizationModel.createUser(req.user.organizationId, {
        email,
        password,
        firstName,
        lastName,
        role: targetRole,
        phone,
      });
      return sendResponse({ res, statusCode: 201, message: 'User created successfully', data: user });
    } catch (err) {
      if (err.code === '23505') {
        return sendResponse({ res, statusCode: 409, message: 'A user with this email already exists', error: { code: 'EMAIL_EXISTS' } });
      }
      return next(err);
    }
  },

  updateMember: async (req, res, next) => {
    try {
      const updated = await organizationModel.updateUser(req.user.organizationId, req.params.id, req.body);
      if (!updated) {
        return sendResponse({ res, statusCode: 404, message: 'User not found in organization', error: { code: 'USER_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'User updated successfully', data: updated });
    } catch (err) {
      return next(err);
    }
  },

  deleteMember: async (req, res, next) => {
    try {
      if (req.params.id === req.user.id) {
        return sendResponse({ res, statusCode: 400, message: 'Cannot delete your own account', error: { code: 'INVALID_ACTION' } });
      }
      const deleted = await organizationModel.deleteUser(req.user.organizationId, req.params.id);
      if (!deleted) {
        return sendResponse({ res, statusCode: 404, message: 'User not found in organization', error: { code: 'USER_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'User deleted successfully', data: deleted });
    } catch (err) {
      return next(err);
    }
  },

  // --- Courses ---
  listCourses: async (req, res, next) => {
    try {
      const courses = await organizationModel.listCourses(req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Courses retrieved', data: { courses, total: courses.length } });
    } catch (err) {
      return next(err);
    }
  },

  createCourse: async (req, res, next) => {
    try {
      const { title, description, category, duration, level, status, instructorId, courseCode } = req.body;
      if (!title || !title.trim()) {
        return sendResponse({ res, statusCode: 400, message: 'Course title is required', error: { code: 'VALIDATION_ERROR' } });
      }
      const course = await organizationModel.createCourse(req.user.organizationId, {
        title,
        description,
        category,
        duration,
        level,
        status: status || 'DRAFT',
        instructorId: instructorId || req.user.id,
        courseCode,
      });
      return sendResponse({ res, statusCode: 201, message: 'Course created successfully', data: course });
    } catch (err) {
      return next(err);
    }
  },

  updateCourse: async (req, res, next) => {
    try {
      const updated = await organizationModel.updateCourse(req.user.organizationId, req.params.id, req.body);
      if (!updated) {
        return sendResponse({ res, statusCode: 404, message: 'Course not found', error: { code: 'COURSE_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Course updated successfully', data: updated });
    } catch (err) {
      return next(err);
    }
  },

  deleteCourse: async (req, res, next) => {
    try {
      const deleted = await organizationModel.deleteCourse(req.user.organizationId, req.params.id);
      if (!deleted) {
        return sendResponse({ res, statusCode: 404, message: 'Course not found', error: { code: 'COURSE_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Course deleted successfully', data: deleted });
    } catch (err) {
      return next(err);
    }
  },

  // --- Batches ---
  listBatches: async (req, res, next) => {
    try {
      const batches = await organizationModel.listBatches(req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Batches retrieved', data: { batches, total: batches.length } });
    } catch (err) {
      return next(err);
    }
  },

  getBatch: async (req, res, next) => {
    try {
      const batch = await organizationModel.getBatchById(req.user.organizationId, req.params.id);
      if (!batch) {
        return sendResponse({ res, statusCode: 404, message: 'Batch not found', error: { code: 'BATCH_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Batch retrieved', data: batch });
    } catch (err) {
      return next(err);
    }
  },

  createBatch: async (req, res, next) => {
    try {
      if (!req.body.name || !req.body.name.trim()) {
        return sendResponse({ res, statusCode: 400, message: 'Batch name is required', error: { code: 'VALIDATION_ERROR' } });
      }
      const batch = await organizationModel.createBatch(req.user.organizationId, req.body);
      return sendResponse({ res, statusCode: 201, message: 'Batch created successfully', data: batch });
    } catch (err) {
      return next(err);
    }
  },

  updateBatch: async (req, res, next) => {
    try {
      const updated = await organizationModel.updateBatch(req.user.organizationId, req.params.id, req.body);
      if (!updated) {
        return sendResponse({ res, statusCode: 404, message: 'Batch not found', error: { code: 'BATCH_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Batch updated successfully', data: updated });
    } catch (err) {
      return next(err);
    }
  },

  deleteBatch: async (req, res, next) => {
    try {
      const deleted = await organizationModel.deleteBatch(req.user.organizationId, req.params.id);
      if (!deleted) {
        return sendResponse({ res, statusCode: 404, message: 'Batch not found', error: { code: 'BATCH_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Batch deleted successfully', data: deleted });
    } catch (err) {
      return next(err);
    }
  },

  addBatchMember: async (req, res, next) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return sendResponse({ res, statusCode: 400, message: 'userId is required', error: { code: 'VALIDATION_ERROR' } });
      }
      const added = await organizationModel.addBatchMember(req.user.organizationId, req.params.id, userId);
      return sendResponse({ res, statusCode: 201, message: 'Learner added to batch', data: added });
    } catch (err) {
      return next(err);
    }
  },

  removeBatchMember: async (req, res, next) => {
    try {
      const removed = await organizationModel.removeBatchMember(req.user.organizationId, req.params.id, req.params.userId);
      return sendResponse({ res, statusCode: 200, message: 'Learner removed from batch', data: removed });
    } catch (err) {
      return next(err);
    }
  },

  // --- Enrollments ---
  listEnrollments: async (req, res, next) => {
    try {
      const enrollments = await organizationModel.listEnrollments(req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Enrollments retrieved', data: { enrollments, total: enrollments.length } });
    } catch (err) {
      return next(err);
    }
  },

  createEnrollment: async (req, res, next) => {
    try {
      const { userId, courseId, status } = req.body;
      if (!userId || !courseId) {
        return sendResponse({ res, statusCode: 400, message: 'userId and courseId are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const enrollment = await organizationModel.createEnrollment(req.user.organizationId, { userId, courseId, status });
      return sendResponse({ res, statusCode: 201, message: 'Enrollment saved', data: enrollment });
    } catch (err) {
      return next(err);
    }
  },

  updateEnrollmentStatus: async (req, res, next) => {
    try {
      const { status } = req.body;
      if (!status) {
        return sendResponse({ res, statusCode: 400, message: 'status is required', error: { code: 'VALIDATION_ERROR' } });
      }
      const updated = await organizationModel.updateEnrollmentStatus(req.user.organizationId, req.params.id, status);
      if (!updated) {
        return sendResponse({ res, statusCode: 404, message: 'Enrollment not found', error: { code: 'ENROLLMENT_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Enrollment updated', data: updated });
    } catch (err) {
      return next(err);
    }
  },

  // --- Announcements ---
  listAnnouncements: async (req, res, next) => {
    try {
      const announcements = await organizationModel.listAnnouncements(req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Announcements retrieved', data: { announcements } });
    } catch (err) {
      return next(err);
    }
  },

  createAnnouncement: async (req, res, next) => {
    try {
      const { title, content, priority, status, courseId } = req.body;
      if (!title || !content) {
        return sendResponse({ res, statusCode: 400, message: 'title and content are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const item = await organizationModel.createAnnouncement(req.user.organizationId, {
        title,
        content,
        priority,
        status,
        courseId,
        instructorId: req.user.id,
      });
      return sendResponse({ res, statusCode: 201, message: 'Announcement created', data: item });
    } catch (err) {
      return next(err);
    }
  },

  updateAnnouncement: async (req, res, next) => {
    try {
      const updated = await organizationModel.updateAnnouncement(req.user.organizationId, req.params.id, req.body);
      if (!updated) {
        return sendResponse({ res, statusCode: 404, message: 'Announcement not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Announcement updated', data: updated });
    } catch (err) {
      return next(err);
    }
  },

  deleteAnnouncement: async (req, res, next) => {
    try {
      const deleted = await organizationModel.deleteAnnouncement(req.user.organizationId, req.params.id);
      if (!deleted) {
        return sendResponse({ res, statusCode: 404, message: 'Announcement not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Announcement deleted', data: deleted });
    } catch (err) {
      return next(err);
    }
  },

  // --- Academic Calendar ---
  listCalendarEvents: async (req, res, next) => {
    try {
      const events = await organizationModel.listCalendarEvents(req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Calendar events retrieved', data: { events } });
    } catch (err) {
      return next(err);
    }
  },

  createCalendarEvent: async (req, res, next) => {
    try {
      const { title, eventType, courseId, batchId, startDate, endDate, description } = req.body;
      if (!title || !startDate) {
        return sendResponse({ res, statusCode: 400, message: 'title and startDate are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const event = await organizationModel.createCalendarEvent(req.user.organizationId, {
        title,
        eventType,
        courseId,
        batchId,
        startDate,
        endDate,
        description,
        createdBy: req.user.id,
      });
      return sendResponse({ res, statusCode: 201, message: 'Calendar event created', data: event });
    } catch (err) {
      return next(err);
    }
  },

  deleteCalendarEvent: async (req, res, next) => {
    try {
      const deleted = await organizationModel.deleteCalendarEvent(req.user.organizationId, req.params.id);
      if (!deleted) {
        return sendResponse({ res, statusCode: 404, message: 'Event not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Calendar event deleted', data: deleted });
    } catch (err) {
      return next(err);
    }
  },

  // --- Certificates & Templates ---
  listCertificates: async (req, res, next) => {
    try {
      const [certificates, templates] = await Promise.all([
        organizationModel.listCertificates(req.user.organizationId),
        organizationModel.listTemplates(req.user.organizationId),
      ]);
      return sendResponse({ res, statusCode: 200, message: 'Certificates retrieved', data: { certificates, templates } });
    } catch (err) {
      return next(err);
    }
  },

  issueCertificate: async (req, res, next) => {
    try {
      const { userId, courseId } = req.body;
      if (!userId || !courseId) {
        return sendResponse({ res, statusCode: 400, message: 'userId and courseId are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const cert = await organizationModel.issueCertificate(req.user.organizationId, { userId, courseId });
      return sendResponse({ res, statusCode: 201, message: 'Certificate issued', data: cert });
    } catch (err) {
      return next(err);
    }
  },

  revokeCertificate: async (req, res, next) => {
    try {
      const cert = await organizationModel.revokeCertificate(req.user.organizationId, req.params.id);
      if (!cert) {
        return sendResponse({ res, statusCode: 404, message: 'Certificate not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Certificate revoked', data: cert });
    } catch (err) {
      return next(err);
    }
  },

  createTemplate: async (req, res, next) => {
    try {
      if (!req.body.name) {
        return sendResponse({ res, statusCode: 400, message: 'Template name is required', error: { code: 'VALIDATION_ERROR' } });
      }
      const tpl = await organizationModel.createTemplate(req.user.organizationId, req.body);
      return sendResponse({ res, statusCode: 201, message: 'Template created', data: tpl });
    } catch (err) {
      return next(err);
    }
  },

  deleteTemplate: async (req, res, next) => {
    try {
      const deleted = await organizationModel.deleteTemplate(req.user.organizationId, req.params.id);
      if (!deleted) {
        return sendResponse({ res, statusCode: 404, message: 'Template not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Template deleted', data: deleted });
    } catch (err) {
      return next(err);
    }
  },

  // --- Settings ---
  updateSettings: async (req, res, next) => {
    try {
      const updated = await organizationModel.updateSettings(req.user.organizationId, req.body);
      if (!updated) {
        return sendResponse({ res, statusCode: 404, message: 'Organization not found', error: { code: 'ORG_NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Organization settings updated', data: updated });
    } catch (err) {
      return next(err);
    }
  },
};
