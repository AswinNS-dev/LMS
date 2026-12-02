import { learnerPracticeModel } from '../models/learnerPracticeModel.js';
import { learnerModel } from '../models/learnerModel.js';
import { assertUuid, boolOf, cleanText, httpError, num, optionalUuid } from './learnerExperienceHelpers.js';
import { assertCourseEnrollment } from './learnerPracticeService.js';

const REPORT_REASONS = ['SPAM', 'ABUSE', 'OFF_TOPIC', 'OTHER'];

function normalizeThread(row, userId) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    lessonId: row.lessonId,
    lessonTitle: row.lessonTitle,
    authorId: row.authorId,
    authorName: row.authorName,
    isPinned: boolOf(row.isPinned),
    replyCount: num(row.replyCount),
    likeCount: num(row.likeCount),
    isLiked: boolOf(row.isLiked),
    isOwn: row.authorId === userId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// Course discussions are visible only to learners enrolled in that course.
// Every read and write re-verifies enrollment on the server; the client never
// decides who may see a thread.
export const learnerCommunityService = {
  async listThreads({ userId, organizationId, courseId, search, sort }) {
    const resolvedCourseId = optionalUuid(courseId, 'Course');
    if (resolvedCourseId) await assertCourseEnrollment(resolvedCourseId, userId, organizationId);
    const rows = await learnerPracticeModel.listThreads({
      learnerId: userId,
      organizationId,
      courseId: resolvedCourseId,
      search: cleanText(search, 120, 'Search'),
      sort: sort === 'popular' ? 'popular' : 'recent',
    });
    return rows.map((row) => normalizeThread(row, userId));
  },

  async getThread({ userId, organizationId, threadId }) {
    assertUuid(threadId, 'Discussion');
    const thread = await learnerPracticeModel.findThread(threadId, userId, organizationId);
    if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
    const replies = await learnerPracticeModel.listReplies(threadId, userId);
    return {
      thread: normalizeThread({ ...thread, replyCount: replies.length }, userId),
      replies: replies.map((row) => ({
        id: row.id,
        parentReplyId: row.parentReplyId,
        body: row.body,
        authorId: row.authorId,
        authorName: row.authorName,
        likeCount: num(row.likeCount),
        isLiked: boolOf(row.isLiked),
        isOwn: row.authorId === userId,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    };
  },

  async createThread({ userId, organizationId, input }) {
    const courseId = assertUuid(input.courseId, 'Course');
    await assertCourseEnrollment(courseId, userId, organizationId);
    const lessonId = optionalUuid(input.lessonId, 'Lesson');
    if (lessonId) {
      const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
      if (!lesson || lesson.courseId !== courseId) {
        throw httpError(400, 'VALIDATION_ERROR', 'The lesson does not belong to the selected course.');
      }
    }
    const threadId = await learnerPracticeModel.insertThread({
      learnerId: userId,
      organizationId,
      courseId,
      lessonId,
      title: cleanText(input.title, 200, 'Title', { required: true }),
      body: cleanText(input.body, 10000, 'Message', { required: true }),
    });
    return learnerCommunityService.getThread({ userId, organizationId, threadId });
  },

  async updateThread({ userId, organizationId, threadId, input }) {
    assertUuid(threadId, 'Discussion');
    const thread = await learnerPracticeModel.findThread(threadId, userId, organizationId);
    if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
    if (thread.authorId !== userId) {
      throw httpError(403, 'FORBIDDEN', 'Only the author can edit this discussion.');
    }
    const updated = await learnerPracticeModel.updateThread({
      threadId,
      authorId: userId,
      organizationId,
      title: cleanText(input.title, 200, 'Title', { required: true }),
      body: cleanText(input.body, 10000, 'Message', { required: true }),
    });
    if (!updated) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
    return learnerCommunityService.getThread({ userId, organizationId, threadId });
  },

  async deleteThread({ userId, organizationId, threadId }) {
    assertUuid(threadId, 'Discussion');
    const thread = await learnerPracticeModel.findThread(threadId, userId, organizationId);
    if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
    if (thread.authorId !== userId) {
      throw httpError(403, 'FORBIDDEN', 'Only the author can delete this discussion.');
    }
    await learnerPracticeModel.softDeleteThread({ threadId, authorId: userId, organizationId });
    return { deleted: true };
  },

  async addReply({ userId, organizationId, threadId, input }) {
    assertUuid(threadId, 'Discussion');
    const thread = await learnerPracticeModel.findThread(threadId, userId, organizationId);
    if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
    const parentReplyId = optionalUuid(input.parentReplyId, 'Reply');
    if (parentReplyId) {
      const parent = await learnerPracticeModel.findReply(parentReplyId, organizationId);
      if (!parent || parent.threadId !== threadId) {
        throw httpError(400, 'VALIDATION_ERROR', 'The reply you are answering no longer exists.');
      }
    }
    const replyId = await learnerPracticeModel.insertReply({
      threadId,
      organizationId,
      authorId: userId,
      parentReplyId,
      body: cleanText(input.body, 5000, 'Reply', { required: true }),
    });
    return { id: replyId };
  },

  async deleteReply({ userId, organizationId, replyId }) {
    assertUuid(replyId, 'Reply');
    const reply = await learnerPracticeModel.findReply(replyId, organizationId);
    if (!reply) throw httpError(404, 'NOT_FOUND', 'Reply not found.');
    if (reply.authorId !== userId) {
      throw httpError(403, 'FORBIDDEN', 'Only the author can delete this reply.');
    }
    await learnerPracticeModel.softDeleteReply({ replyId, authorId: userId, organizationId });
    return { deleted: true };
  },

  async toggleLike({ userId, organizationId, targetType, targetId, threadId }) {
    const type = String(targetType || '').toUpperCase();
    if (!['THREAD', 'REPLY'].includes(type)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Unknown like target.');
    }
    assertUuid(targetId, 'Target');
    let resolvedThreadId;
    let replyId = null;
    if (type === 'THREAD') {
      const thread = await learnerPracticeModel.findThread(targetId, userId, organizationId);
      if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
      resolvedThreadId = targetId;
    } else {
      assertUuid(threadId, 'Discussion');
      const thread = await learnerPracticeModel.findThread(threadId, userId, organizationId);
      if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
      const reply = await learnerPracticeModel.findReply(targetId, organizationId);
      if (!reply || reply.threadId !== threadId) {
        throw httpError(404, 'NOT_FOUND', 'Reply not found.');
      }
      replyId = targetId;
      resolvedThreadId = threadId;
    }

    const targetKey = type + ':' + targetId;
    const existing = await learnerPracticeModel.findLike(userId, targetKey);
    if (existing) {
      await learnerPracticeModel.deleteLike(userId, targetKey);
    } else {
      await learnerPracticeModel.insertLike({
        userId,
        organizationId,
        targetKey,
        threadId: type === 'THREAD' ? resolvedThreadId : null,
        replyId,
      });
    }
    const likeCount = await learnerPracticeModel.countLikes(
      type === 'THREAD' ? { threadId: resolvedThreadId } : { replyId }
    );
    return { liked: !existing, likeCount };
  },

  async reportContent({ userId, organizationId, targetType, targetId, threadId, reason, details }) {
    const type = String(targetType || '').toUpperCase();
    if (!['THREAD', 'REPLY'].includes(type)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Unknown report target.');
    }
    assertUuid(targetId, 'Target');
    if (!REPORT_REASONS.includes(reason)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Choose a reason for the report.');
    }
    let thread;
    let replyId = null;
    if (type === 'THREAD') {
      thread = await learnerPracticeModel.findThread(targetId, userId, organizationId);
      if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
    } else {
      assertUuid(threadId, 'Discussion');
      thread = await learnerPracticeModel.findThread(threadId, userId, organizationId);
      if (!thread) throw httpError(404, 'NOT_FOUND', 'Discussion not found.');
      const reply = await learnerPracticeModel.findReply(targetId, organizationId);
      if (!reply || reply.threadId !== threadId) {
        throw httpError(404, 'NOT_FOUND', 'Reply not found.');
      }
      replyId = targetId;
    }
    const reportId = await learnerPracticeModel.insertReport({
      organizationId,
      reporterId: userId,
      targetKey: type + ':' + targetId,
      threadId: thread.id,
      replyId,
      reason,
      details: cleanText(details, 500, 'Details'),
    });
    return { reported: true, alreadyReported: !reportId };
  },

  // -------------------------------------------------------------------------
  // Video timestamp bookmarks
  // -------------------------------------------------------------------------
  async listVideoBookmarks({ userId, organizationId, lessonId }) {
    assertUuid(lessonId, 'Lesson');
    const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
    if (!lesson) throw httpError(404, 'NOT_FOUND', 'Lesson not found.');
    const rows = await learnerPracticeModel.listVideoBookmarks(userId, lessonId, organizationId);
    return rows.map((row) => ({
      id: row.id,
      timestampSeconds: num(row.timestampSeconds),
      label: row.label,
      createdAt: row.createdAt,
    }));
  },

  async addVideoBookmark({ userId, organizationId, lessonId, input }) {
    assertUuid(lessonId, 'Lesson');
    const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
    if (!lesson) throw httpError(404, 'NOT_FOUND', 'Lesson not found.');
    const seconds = Number(input.timestampSeconds);
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400) {
      throw httpError(400, 'VALIDATION_ERROR', 'That video position is not valid.');
    }
    const round = Math.round(seconds);
    const bookmarkId = await learnerPracticeModel.insertVideoBookmark({
      learnerId: userId,
      organizationId,
      lessonId,
      courseId: lesson.courseId,
      timestampSeconds: round,
      label: cleanText(input.label, 120, 'Label') || 'Bookmark',
    });
    return { id: bookmarkId, timestampSeconds: round };
  },

  async deleteVideoBookmark({ userId, organizationId, lessonId, bookmarkId }) {
    assertUuid(lessonId, 'Lesson');
    assertUuid(bookmarkId, 'Bookmark');
    const deleted = await learnerPracticeModel.deleteVideoBookmark(
      bookmarkId,
      userId,
      organizationId,
      lessonId
    );
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'Timestamped bookmark not found.');
    return { deleted: true };
  },
};
