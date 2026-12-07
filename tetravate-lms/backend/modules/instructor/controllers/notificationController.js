import { sendResponse } from '../../../utils/response.js';
import { notificationService } from '../services/notificationService.js';

export const notificationController = {
  list: async (req, res, next) => {
    try {
      const { type, unreadOnly, search, page, limit } = req.query;
      const data = await notificationService.listNotifications(req.user.id, req.user.organizationId, {
        type,
        unreadOnly,
        search,
        page,
        limit,
      });
      return sendResponse({ res, statusCode: 200, message: 'Notifications retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getUnreadCount: async (req, res, next) => {
    try {
      const data = await notificationService.getUnreadCount(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Unread count retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  markAsRead: async (req, res, next) => {
    try {
      const data = await notificationService.markAsRead(
        req.params.notificationId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Notification marked as read', data });
    } catch (err) {
      return next(err);
    }
  },

  markAllAsRead: async (req, res, next) => {
    try {
      const data = await notificationService.markAllAsRead(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'All notifications marked as read', data });
    } catch (err) {
      return next(err);
    }
  },
};
