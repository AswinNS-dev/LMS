import { sendResponse } from '../../../utils/response.js';
import { messagingService } from '../services/messagingService.js';

export const messagingController = {
  listRecipients: async (req, res, next) => {
    try {
      const { courseId, search } = req.query;
      const data = await messagingService.listRecipients(req.user.id, req.user.organizationId, {
        courseId,
        search,
      });
      return sendResponse({ res, statusCode: 200, message: 'Authorized recipients retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getUnreadCount: async (req, res, next) => {
    try {
      const data = await messagingService.getUnreadCount(req.user.id, req.user.organizationId);
      return sendResponse({ res, statusCode: 200, message: 'Unread count retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  listConversations: async (req, res, next) => {
    try {
      const { status, courseId, search, unreadOnly, sort, page, limit } = req.query;
      const data = await messagingService.listConversations(req.user.id, req.user.organizationId, {
        status,
        courseId,
        search,
        unreadOnly,
        sort,
        page,
        limit,
      });
      return sendResponse({ res, statusCode: 200, message: 'Conversations retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  getConversationById: async (req, res, next) => {
    try {
      const { page, limit } = req.query;
      const data = await messagingService.getConversationDetails(
        req.params.conversationId,
        req.user.id,
        req.user.organizationId,
        { page, limit }
      );
      return sendResponse({ res, statusCode: 200, message: 'Conversation details retrieved', data });
    } catch (err) {
      return next(err);
    }
  },

  initiateConversation: async (req, res, next) => {
    try {
      const data = await messagingService.initiateConversation(
        req.user.id,
        req.user.organizationId,
        req.body
      );
      return sendResponse({
        res,
        statusCode: data.created ? 201 : 200,
        message: data.created ? 'Conversation started' : 'Message added to existing conversation',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  sendMessage: async (req, res, next) => {
    try {
      const message = await messagingService.sendMessage(
        req.params.conversationId,
        req.user.id,
        req.user.organizationId,
        req.body
      );
      return sendResponse({
        res,
        statusCode: 201,
        message: 'Message sent',
        data: { message },
      });
    } catch (err) {
      return next(err);
    }
  },

  markAsRead: async (req, res, next) => {
    try {
      const data = await messagingService.markAsRead(
        req.params.conversationId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({ res, statusCode: 200, message: 'Conversation marked as read', data });
    } catch (err) {
      return next(err);
    }
  },

  archiveConversation: async (req, res, next) => {
    try {
      const conversation = await messagingService.archiveConversation(
        req.params.conversationId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Conversation archived',
        data: { conversation },
      });
    } catch (err) {
      return next(err);
    }
  },

  restoreConversation: async (req, res, next) => {
    try {
      const conversation = await messagingService.restoreConversation(
        req.params.conversationId,
        req.user.id,
        req.user.organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Conversation restored',
        data: { conversation },
      });
    } catch (err) {
      return next(err);
    }
  },
};
