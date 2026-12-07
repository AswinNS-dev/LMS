import { notificationModel } from '../models/notificationModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createHttpError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export const notificationService = {
  async listNotifications(instructorId, organizationId, filters = {}) {
    await notificationModel.syncFromDomainEvents(instructorId, organizationId);
    return notificationModel.list(instructorId, organizationId, {
      type: filters.type || 'ALL',
      unreadOnly: filters.unreadOnly === true || filters.unreadOnly === 'true',
      search: filters.search || '',
      page: filters.page || 1,
      limit: filters.limit || 15,
    });
  },

  async getUnreadCount(instructorId, organizationId) {
    await notificationModel.syncFromDomainEvents(instructorId, organizationId);
    const unreadCount = await notificationModel.getUnreadCount(instructorId, organizationId);
    return { unreadCount };
  },

  async markAsRead(notificationId, instructorId, organizationId) {
    if (!notificationId || !UUID_REGEX.test(notificationId)) {
      throw createHttpError('Invalid notification ID.', 400, 'VALIDATION_ERROR');
    }
    const updated = await notificationModel.markAsRead(notificationId, instructorId, organizationId);
    if (!updated) {
      throw createHttpError('Notification not found.', 404, 'NOT_FOUND');
    }
    const unreadCount = await notificationModel.getUnreadCount(instructorId, organizationId);
    return { notification: updated, unreadCount };
  },

  async markAllAsRead(instructorId, organizationId) {
    const result = await notificationModel.markAllAsRead(instructorId, organizationId);
    return { ...result, unreadCount: 0 };
  },
};
