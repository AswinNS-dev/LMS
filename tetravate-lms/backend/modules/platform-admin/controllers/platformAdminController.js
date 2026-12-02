import { sendResponse } from '../../../utils/response.js';
import { platformAdminService } from '../services/platformAdminService.js';

function getActor(req) {
  return req.user || { id: 'usr-pa-001', firstName: 'Aarav', lastName: 'Mehta', role: 'PLATFORM_ADMIN' };
}

function getIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '127.0.0.1';
}

export const platformAdminController = {
  getDashboard: async (_req, res, next) => {
    try {
      const data = await platformAdminService.getDashboard();
      return sendResponse({ res, statusCode: 200, message: 'Platform dashboard retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  // Organizations
  listOrganizations: async (req, res, next) => {
    try {
      const data = await platformAdminService.listOrganizations(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Organizations retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getOrganizationDetail: async (req, res, next) => {
    try {
      const data = await platformAdminService.getOrganizationDetail(req.params.id);
      if (!data) {
        return sendResponse({ res, statusCode: 404, message: 'Organization not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Organization details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createOrganization: async (req, res, next) => {
    try {
      const { name, contactEmail } = req.body;
      if (!name || !name.trim()) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Organization name is required',
          error: { code: 'VALIDATION_ERROR' },
        });
      }
      if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Please provide a valid organization email address',
          error: { code: 'VALIDATION_ERROR' },
        });
      }
      const org = await platformAdminService.createOrganization(req.body, getActor(req), getIp(req));
      return sendResponse({ res, statusCode: 201, message: 'Organization created successfully', data: org });
    } catch (err) {
      return next(err);
    }
  },

  updateOrganization: async (req, res, next) => {
    try {
      const org = await platformAdminService.updateOrganization(req.params.id, req.body, getActor(req), getIp(req));
      if (!org) {
        return sendResponse({ res, statusCode: 404, message: 'Organization not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Organization updated successfully', data: org });
    } catch (err) {
      return next(err);
    }
  },

  updateOrganizationStatus: async (req, res, next) => {
    try {
      const { status } = req.body;
      if (!['ACTIVE', 'SUSPENDED', 'INACTIVE', 'PENDING'].includes(status)) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Invalid status. Must be ACTIVE, SUSPENDED, INACTIVE, or PENDING',
          error: { code: 'VALIDATION_ERROR' },
        });
      }
      const org = await platformAdminService.updateOrganizationStatus(req.params.id, status, getActor(req), getIp(req));
      if (!org) {
        return sendResponse({ res, statusCode: 404, message: 'Organization not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: `Organization status updated to ${status}`, data: org });
    } catch (err) {
      return next(err);
    }
  },

  deleteOrganization: async (req, res, next) => {
    try {
      const removed = await platformAdminService.deleteOrganization(req.params.id, getActor(req), getIp(req));
      if (!removed) {
        return sendResponse({ res, statusCode: 404, message: 'Organization not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Organization deleted successfully', data: { id: req.params.id } });
    } catch (err) {
      return next(err);
    }
  },

  // Users
  listUsers: async (req, res, next) => {
    try {
      const data = await platformAdminService.listUsers(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Users retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getUserDetail: async (req, res, next) => {
    try {
      const data = await platformAdminService.getUserDetail(req.params.id);
      if (!data) {
        return sendResponse({ res, statusCode: 404, message: 'User not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'User profile retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  updateUser: async (req, res, next) => {
    try {
      const user = await platformAdminService.updateUser(req.params.id, req.body, getActor(req), getIp(req));
      if (!user) {
        return sendResponse({ res, statusCode: 404, message: 'User not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'User updated successfully', data: user });
    } catch (err) {
      return next(err);
    }
  },

  updateUserStatus: async (req, res, next) => {
    try {
      const { status } = req.body;
      if (!['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(status)) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Invalid user status',
          error: { code: 'VALIDATION_ERROR' },
        });
      }
      const user = await platformAdminService.updateUserStatus(req.params.id, status, getActor(req), getIp(req));
      if (!user) {
        return sendResponse({ res, statusCode: 404, message: 'User not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: `User status updated to ${status}`, data: user });
    } catch (err) {
      return next(err);
    }
  },

  resetUserPassword: async (req, res, next) => {
    try {
      const { newPassword } = req.body;
      if (!newPassword || newPassword.length < 8) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'New password must be at least 8 characters long',
          error: { code: 'VALIDATION_ERROR' },
        });
      }
      const result = await platformAdminService.resetUserPassword(req.params.id, newPassword, getActor(req), getIp(req));
      if (!result) {
        return sendResponse({ res, statusCode: 404, message: 'User not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Password reset completed', data: result });
    } catch (err) {
      return next(err);
    }
  },

  // Courses
  listCourses: async (req, res, next) => {
    try {
      const data = await platformAdminService.listCourses(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Courses retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getCourseDetail: async (req, res, next) => {
    try {
      const data = await platformAdminService.getCourseDetail(req.params.id);
      if (!data) {
        return sendResponse({ res, statusCode: 404, message: 'Course not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Course details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  flagCourse: async (req, res, next) => {
    try {
      const course = await platformAdminService.flagCourse(req.params.id, req.body, getActor(req), getIp(req));
      if (!course) {
        return sendResponse({ res, statusCode: 404, message: 'Course not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({
        res,
        statusCode: 200,
        message: course.isFlagged ? 'Course flagged for review' : 'Course flag cleared',
        data: course,
      });
    } catch (err) {
      return next(err);
    }
  },

  updateCourseStatus: async (req, res, next) => {
    try {
      const { status } = req.body;
      if (!['PUBLISHED', 'DRAFT', 'ARCHIVED'].includes(status)) {
        return sendResponse({ res, statusCode: 400, message: 'Invalid course status', error: { code: 'VALIDATION_ERROR' } });
      }
      const course = await platformAdminService.updateCourseStatus(req.params.id, status, getActor(req), getIp(req));
      if (!course) {
        return sendResponse({ res, statusCode: 404, message: 'Course not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: `Course status updated to ${status}`, data: course });
    } catch (err) {
      return next(err);
    }
  },

  // Subscriptions & Plans
  listPlans: async (_req, res, next) => {
    try {
      const data = await platformAdminService.listPlans();
      return sendResponse({ res, statusCode: 200, message: 'Subscription plans retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createPlan: async (req, res, next) => {
    try {
      const { name, price } = req.body;
      if (!name || price === undefined) {
        return sendResponse({ res, statusCode: 400, message: 'Plan name and price are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const plan = await platformAdminService.createPlan(req.body, getActor(req), getIp(req));
      return sendResponse({ res, statusCode: 201, message: 'Subscription plan created', data: plan });
    } catch (err) {
      return next(err);
    }
  },

  updatePlan: async (req, res, next) => {
    try {
      const plan = await platformAdminService.updatePlan(req.params.id, req.body, getActor(req), getIp(req));
      if (!plan) {
        return sendResponse({ res, statusCode: 404, message: 'Plan not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Subscription plan updated', data: plan });
    } catch (err) {
      return next(err);
    }
  },

  listSubscriptions: async (req, res, next) => {
    try {
      const data = await platformAdminService.listSubscriptions(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Subscriptions retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  assignSubscription: async (req, res, next) => {
    try {
      const { organizationId, planId } = req.body;
      if (!organizationId || !planId) {
        return sendResponse({ res, statusCode: 400, message: 'organizationId and planId are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const sub = await platformAdminService.assignSubscription(req.body, getActor(req), getIp(req));
      if (!sub) {
        return sendResponse({ res, statusCode: 404, message: 'Organization or plan not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 201, message: 'Subscription assigned', data: sub });
    } catch (err) {
      return next(err);
    }
  },

  updateSubscription: async (req, res, next) => {
    try {
      const sub = await platformAdminService.updateSubscriptionAction(req.params.id, req.body, getActor(req), getIp(req));
      if (!sub) {
        return sendResponse({ res, statusCode: 404, message: 'Subscription not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Subscription updated', data: sub });
    } catch (err) {
      return next(err);
    }
  },

  // Analytics
  getAnalytics: async (req, res, next) => {
    try {
      const data = await platformAdminService.getAnalytics(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Analytics retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  // Audit Logs
  listAuditLogs: async (req, res, next) => {
    try {
      const data = await platformAdminService.listAuditLogs(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Audit logs retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  // Notifications
  listNotifications: async (req, res, next) => {
    try {
      const data = await platformAdminService.listNotifications(req.query);
      return sendResponse({ res, statusCode: 200, message: 'Notifications retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  markNotificationRead: async (req, res, next) => {
    try {
      const item = await platformAdminService.markNotificationRead(req.params.id);
      if (!item) {
        return sendResponse({ res, statusCode: 404, message: 'Notification not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Notification marked as read', data: item });
    } catch (err) {
      return next(err);
    }
  },

  markAllNotificationsRead: async (_req, res, next) => {
    try {
      await platformAdminService.markAllNotificationsRead();
      return sendResponse({ res, statusCode: 200, message: 'All notifications marked as read', data: { updated: true } });
    } catch (err) {
      return next(err);
    }
  },

  archiveNotification: async (req, res, next) => {
    try {
      const item = await platformAdminService.archiveNotification(req.params.id);
      if (!item) {
        return sendResponse({ res, statusCode: 404, message: 'Notification not found', error: { code: 'NOT_FOUND' } });
      }
      return sendResponse({ res, statusCode: 200, message: 'Notification archived', data: item });
    } catch (err) {
      return next(err);
    }
  },

  // Settings
  getSettings: async (_req, res, next) => {
    try {
      const data = await platformAdminService.getSettings();
      return sendResponse({ res, statusCode: 200, message: 'Platform settings retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  updateSettings: async (req, res, next) => {
    try {
      const { category } = req.params;
      if (!['general', 'appearance', 'security', 'configuration'].includes(category.toLowerCase())) {
        return sendResponse({ res, statusCode: 400, message: 'Invalid settings category', error: { code: 'VALIDATION_ERROR' } });
      }
      const updated = await platformAdminService.updateSettings(category, req.body, getActor(req), getIp(req));
      return sendResponse({ res, statusCode: 200, message: 'Settings saved successfully', data: updated });
    } catch (err) {
      return next(err);
    }
  },

  // Users: Create & Bulk Status
  createUser: async (req, res, next) => {
    try {
      const { firstName, lastName, email, password } = req.body;
      if (!firstName?.trim() || !lastName?.trim() || !email?.trim()) {
        return sendResponse({ res, statusCode: 400, message: 'First name, last name, and email are required', error: { code: 'VALIDATION_ERROR' } });
      }
      if (password && password.length < 8) {
        return sendResponse({ res, statusCode: 400, message: 'Password must be at least 8 characters long', error: { code: 'VALIDATION_ERROR' } });
      }
      const user = await platformAdminService.createUser(req.body, getActor(req), getIp(req));
      return sendResponse({ res, statusCode: 201, message: 'User created successfully', data: user });
    } catch (err) {
      return next(err);
    }
  },

  bulkUpdateUserStatus: async (req, res, next) => {
    try {
      const { userIds, status } = req.body;
      if (!Array.isArray(userIds) || !userIds.length || !['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(status)) {
        return sendResponse({ res, statusCode: 400, message: 'Valid userIds array and status are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const result = await platformAdminService.bulkUpdateUserStatus(userIds, status, getActor(req), getIp(req));
      return sendResponse({ res, statusCode: 200, message: `Updated ${result.updatedCount} user(s) to ${status}`, data: result });
    } catch (err) {
      return next(err);
    }
  },

  // Announcements
  listAnnouncements: async (_req, res, next) => {
    try {
      const data = await platformAdminService.listAnnouncements();
      return sendResponse({ res, statusCode: 200, message: 'Announcements retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  createAnnouncement: async (req, res, next) => {
    try {
      const { title, message } = req.body;
      if (!title?.trim() || !message?.trim()) {
        return sendResponse({ res, statusCode: 400, message: 'Title and message are required', error: { code: 'VALIDATION_ERROR' } });
      }
      const item = await platformAdminService.createAnnouncement(req.body, getActor(req), getIp(req));
      return sendResponse({ res, statusCode: 201, message: 'Announcement saved', data: item });
    } catch (err) {
      return next(err);
    }
  },

  updateAnnouncement: async (req, res, next) => {
    try {
      const item = await platformAdminService.updateAnnouncement(req.params.id, req.body, getActor(req), getIp(req));
      if (!item) return sendResponse({ res, statusCode: 404, message: 'Announcement not found', error: { code: 'NOT_FOUND' } });
      return sendResponse({ res, statusCode: 200, message: 'Announcement updated', data: item });
    } catch (err) {
      return next(err);
    }
  },

  deleteAnnouncement: async (req, res, next) => {
    try {
      const removed = await platformAdminService.deleteAnnouncement(req.params.id, getActor(req), getIp(req));
      if (!removed) return sendResponse({ res, statusCode: 404, message: 'Announcement not found', error: { code: 'NOT_FOUND' } });
      return sendResponse({ res, statusCode: 200, message: 'Announcement deleted', data: { id: req.params.id } });
    } catch (err) {
      return next(err);
    }
  },

  // Roles & Permissions
  getRoles: async (_req, res, next) => {
    try {
      const data = await platformAdminService.getRoles();
      return sendResponse({ res, statusCode: 200, message: 'Roles retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  updateRolePermissions: async (req, res, next) => {
    try {
      const data = await platformAdminService.updateRolePermissions(req.params.role, req.body.permissions, getActor(req), getIp(req));
      if (!data) return sendResponse({ res, statusCode: 404, message: 'Role not found', error: { code: 'NOT_FOUND' } });
      return sendResponse({ res, statusCode: 200, message: 'Role permissions updated', data });
    } catch (err) {
      return next(err);
    }
  },

  // Security Monitoring
  getSecurityOverview: async (_req, res, next) => {
    try {
      const data = await platformAdminService.getSecurityOverview();
      return sendResponse({ res, statusCode: 200, message: 'Security overview retrieved', data });
    } catch (err) {
      return next(err);
    }
  },
};
