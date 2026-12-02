import { messagingModel } from '../models/messagingModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_SUBJECT_LENGTH = 255;

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function assertUuid(id, label) {
  if (!id || !UUID_REGEX.test(id)) {
    throw createError(400, 'INVALID_ID', `Invalid ${label} identifier format`);
  }
}

function parsePositiveInt(val, fallback, max) {
  if (val === undefined || val === null || val === '') return fallback;
  const n = Number.parseInt(val, 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
}

export const messagingService = {
  async listRecipients(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') {
      assertUuid(filters.courseId, 'course');
    }
    const [recipients, courses] = await Promise.all([
      messagingModel.findAuthorizedRecipients(instructorId, organizationId, {
        courseId: filters.courseId && filters.courseId !== 'ALL' ? filters.courseId : undefined,
        search: filters.search,
      }),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      recipients,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getUnreadCount(userId, organizationId) {
    return messagingModel.getUnreadSummary(userId, organizationId);
  },

  async listConversations(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') {
      assertUuid(filters.courseId, 'course');
    }
    const status = ['ACTIVE', 'ARCHIVED', 'ALL'].includes(filters.status)
      ? filters.status
      : 'ACTIVE';
    const sort = ['recent', 'oldest', 'unread'].includes(filters.sort)
      ? filters.sort
      : 'recent';
    const page = parsePositiveInt(filters.page, 1, 1000);
    const limit = parsePositiveInt(filters.limit, 20, 50);
    const unreadOnly = filters.unreadOnly === true || filters.unreadOnly === 'true';

    const [listResult, summary, courses] = await Promise.all([
      messagingModel.findConversations(instructorId, organizationId, {
        status,
        courseId: filters.courseId,
        search: filters.search,
        unreadOnly,
        sort,
        page,
        limit,
      }),
      messagingModel.getConversationSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);

    return {
      ...listResult,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getConversationDetails(conversationId, instructorId, organizationId, queryParams = {}) {
    assertUuid(conversationId, 'conversation');
    const conversation = await messagingModel.findConversationMembership(
      conversationId,
      instructorId,
      organizationId
    );
    if (!conversation) {
      throw createError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found or access denied');
    }

    const page = parsePositiveInt(queryParams.page, 1, 1000);
    const limit = parsePositiveInt(queryParams.limit, 30, 100);
    const history = await messagingModel.findMessagesPage(conversationId, organizationId, {
      page,
      limit,
    });

    return {
      conversation,
      messages: history.messages,
      pagination: history.pagination,
    };
  },

  async initiateConversation(instructorId, organizationId, payload = {}) {
    const { recipientId, courseId, subject, initialMessage } = payload;
    assertUuid(recipientId, 'recipient');
    assertUuid(courseId, 'course');

    if (recipientId === instructorId) {
      throw createError(400, 'VALIDATION_ERROR', 'Cannot start a conversation with yourself');
    }

    const trimmedMessage = initialMessage ? String(initialMessage).trim() : '';
    if (!trimmedMessage || trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Message content is required and must be ${MAX_MESSAGE_LENGTH} characters or fewer`
      );
    }

    const trimmedSubject = subject ? String(subject).trim() : '';
    if (trimmedSubject.length > MAX_SUBJECT_LENGTH) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer`
      );
    }

    const authorized = await messagingModel.verifyAuthorizedLearnerCourse(
      instructorId,
      organizationId,
      recipientId,
      courseId
    );
    if (!authorized) {
      throw createError(
        404,
        'RECIPIENT_NOT_AUTHORIZED',
        'Recipient learner is not actively enrolled in a course you instruct'
      );
    }

    const result = await messagingModel.createOrAppendConversation({
      organizationId,
      instructorId,
      learnerId: recipientId,
      courseId,
      subject: trimmedSubject || `${authorized.courseTitle} — Direct Message`,
      initialMessage: trimmedMessage,
    });

    const conversation = await messagingModel.findConversationMembership(
      result.conversationId,
      instructorId,
      organizationId
    );

    return {
      conversation,
      message: result.message,
      created: result.created,
    };
  },

  async sendMessage(conversationId, instructorId, organizationId, payload = {}) {
    assertUuid(conversationId, 'conversation');
    const trimmedContent = payload.content ? String(payload.content).trim() : '';
    if (!trimmedContent || trimmedContent.length > MAX_MESSAGE_LENGTH) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Message content cannot be empty and must be ${MAX_MESSAGE_LENGTH} characters or fewer`
      );
    }

    const conversation = await messagingModel.findConversationMembership(
      conversationId,
      instructorId,
      organizationId
    );
    if (!conversation) {
      throw createError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found or access denied');
    }
    if (conversation.status === 'ARCHIVED') {
      throw createError(
        409,
        'CONVERSATION_ARCHIVED',
        'Cannot send messages to an archived conversation. Restore it first.'
      );
    }

    return messagingModel.createMessage({
      conversationId,
      organizationId,
      senderId: instructorId,
      content: trimmedContent,
    });
  },

  async markAsRead(conversationId, instructorId, organizationId) {
    assertUuid(conversationId, 'conversation');
    const conversation = await messagingModel.findConversationMembership(
      conversationId,
      instructorId,
      organizationId
    );
    if (!conversation) {
      throw createError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found or access denied');
    }

    const updated = await messagingModel.markConversationRead(
      conversationId,
      instructorId,
      organizationId
    );
    return {
      conversationId,
      lastReadAt: updated?.lastReadAt || new Date().toISOString(),
      unreadCount: 0,
    };
  },

  async archiveConversation(conversationId, instructorId, organizationId) {
    assertUuid(conversationId, 'conversation');
    const conversation = await messagingModel.findConversationMembership(
      conversationId,
      instructorId,
      organizationId
    );
    if (!conversation) {
      throw createError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found or access denied');
    }
    if (conversation.status === 'ARCHIVED') {
      throw createError(409, 'ALREADY_ARCHIVED', 'Conversation is already archived');
    }

    return messagingModel.setConversationStatus(conversationId, organizationId, 'ARCHIVED');
  },

  async restoreConversation(conversationId, instructorId, organizationId) {
    assertUuid(conversationId, 'conversation');
    const conversation = await messagingModel.findConversationMembership(
      conversationId,
      instructorId,
      organizationId
    );
    if (!conversation) {
      throw createError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found or access denied');
    }
    if (conversation.status === 'ACTIVE') {
      throw createError(409, 'ALREADY_ACTIVE', 'Conversation is already active');
    }

    return messagingModel.setConversationStatus(conversationId, organizationId, 'ACTIVE');
  },
};
