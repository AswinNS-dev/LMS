import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_COURSE_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const instructorCourseService = {
  async listAssignedCourses(instructorId, organizationId, filters) {
    const [courses, summary] = await Promise.all([
      instructorCourseModel.findAssignedCourses(instructorId, organizationId, filters),
      instructorCourseModel.getCourseSummary(instructorId, organizationId),
    ]);

    return { courses, summary };
  },

  async getAssignedCourseDetails(courseId, instructorId, organizationId) {
    if (!UUID_REGEX.test(courseId)) {
      throw createError(400, 'INVALID_COURSE_ID', 'Invalid course identifier format');
    }

    const course = await instructorCourseModel.findAssignedCourseById(
      courseId,
      instructorId,
      organizationId
    );

    if (!course) {
      throw createError(
        404,
        'COURSE_NOT_FOUND',
        'Course not found or not assigned to your instructor account'
      );
    }

    return course;
  },

  async updateCourseDetails(courseId, instructorId, organizationId, payload = {}) {
    if (!UUID_REGEX.test(courseId)) {
      throw createError(400, 'INVALID_COURSE_ID', 'Invalid course identifier format');
    }

    const existing = await instructorCourseModel.findAssignedCourseById(
      courseId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(
        404,
        'COURSE_NOT_FOUND',
        'Course not found or not assigned to your instructor account'
      );
    }

    const title = payload.title !== undefined ? String(payload.title).trim() : existing.title;
    if (!title) {
      throw createError(400, 'VALIDATION_ERROR', 'Course title is required');
    }
    if (title.length > 255) {
      throw createError(400, 'VALIDATION_ERROR', 'Course title must be 255 characters or fewer');
    }

    const thumbnailUrl =
      payload.thumbnailUrl !== undefined
        ? String(payload.thumbnailUrl || '').trim() || null
        : existing.thumbnailUrl;
    if (thumbnailUrl && !isValidHttpUrl(thumbnailUrl)) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        'Thumbnail URL must begin with http:// or https://'
      );
    }

    const nextCategory =
      payload.category !== undefined
        ? String(payload.category || '').trim() || 'General'
        : existing.category || 'General';
    const nextDuration =
      payload.duration !== undefined
        ? String(payload.duration || '').trim() || 'Self-paced'
        : existing.duration || 'Self-paced';
    const nextLevel =
      payload.level !== undefined
        ? String(payload.level || '').trim() || 'Beginner'
        : existing.level || 'Beginner';
    const nextDescription =
      payload.description !== undefined
        ? String(payload.description || '').trim()
        : existing.description || '';

    return instructorCourseModel.updateCourseDetails(courseId, instructorId, organizationId, {
      title,
      description: nextDescription,
      category: nextCategory.slice(0, 100),
      duration: nextDuration.slice(0, 50),
      level: nextLevel.slice(0, 50),
      thumbnailUrl,
    });
  },

  async updateCourseStatus(courseId, instructorId, organizationId, status) {
    if (!UUID_REGEX.test(courseId)) {
      throw createError(400, 'INVALID_COURSE_ID', 'Invalid course identifier format');
    }
    if (!VALID_COURSE_STATUSES.includes(status)) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Course status must be one of: ${VALID_COURSE_STATUSES.join(', ')}`
      );
    }

    const updated = await instructorCourseModel.updateCourseStatus(
      courseId,
      instructorId,
      organizationId,
      status
    );
    if (!updated) {
      throw createError(
        404,
        'COURSE_NOT_FOUND',
        'Course not found or not assigned to your instructor account'
      );
    }
    return updated;
  },
};
