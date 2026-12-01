import { courseContentModel } from '../models/courseContentModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_RESOURCE_TYPES = ['PDF', 'PRESENTATION', 'VIDEO', 'EXTERNAL_URL', 'DOWNLOADABLE'];

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function assertUuid(id, label) {
  if (!UUID_REGEX.test(id)) {
    throw createError(400, 'INVALID_ID', `Invalid ${label} identifier format`);
  }
}

function validateHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const courseContentService = {
  async getCurriculum(courseId, instructorId, organizationId) {
    assertUuid(courseId, 'course');
    const course = await courseContentModel.verifyCourseOwnership(
      courseId,
      instructorId,
      organizationId
    );
    if (!course) {
      throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or access denied');
    }
    const modules = await courseContentModel.getCourseCurriculum(courseId, organizationId);
    return { course, modules };
  },

  async createModule(courseId, instructorId, organizationId, { title, description }) {
    assertUuid(courseId, 'course');
    if (!title || !title.trim()) {
      throw createError(400, 'VALIDATION_ERROR', 'Module title is required');
    }

    const course = await courseContentModel.verifyCourseOwnership(
      courseId,
      instructorId,
      organizationId
    );
    if (!course) {
      throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or access denied');
    }

    return courseContentModel.createModule({
      courseId,
      organizationId,
      title: title.trim(),
      description: description ? description.trim() : '',
    });
  },

  async updateModule(moduleId, instructorId, organizationId, { title, description }) {
    assertUuid(moduleId, 'module');
    if (!title || !title.trim()) {
      throw createError(400, 'VALIDATION_ERROR', 'Module title is required');
    }

    const existing = await courseContentModel.findModuleOwnedByInstructor(
      moduleId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'MODULE_NOT_FOUND', 'Module not found or access denied');
    }

    return courseContentModel.updateModule(moduleId, organizationId, {
      title: title.trim(),
      description: description !== undefined ? description.trim() : existing.description,
    });
  },

  async deleteModule(moduleId, instructorId, organizationId) {
    assertUuid(moduleId, 'module');
    const existing = await courseContentModel.findModuleOwnedByInstructor(
      moduleId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'MODULE_NOT_FOUND', 'Module not found or access denied');
    }

    const lessonCount = await courseContentModel.countModuleLessons(moduleId, organizationId);
    if (lessonCount > 0) {
      throw createError(
        409,
        'MODULE_HAS_LESSONS',
        'Cannot delete a module that still contains lessons. Delete or move lessons first.'
      );
    }

    return courseContentModel.deleteModule(moduleId, organizationId);
  },

  async reorderModule(moduleId, instructorId, organizationId, direction) {
    assertUuid(moduleId, 'module');
    if (direction !== 'up' && direction !== 'down') {
      throw createError(400, 'VALIDATION_ERROR', 'Direction must be "up" or "down"');
    }

    const existing = await courseContentModel.findModuleOwnedByInstructor(
      moduleId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'MODULE_NOT_FOUND', 'Module not found or access denied');
    }

    await courseContentModel.reorderModule(
      moduleId,
      existing.courseId,
      organizationId,
      direction
    );
    return courseContentModel.getCourseCurriculum(existing.courseId, organizationId);
  },

  async toggleModulePublish(moduleId, instructorId, organizationId, isPublished) {
    assertUuid(moduleId, 'module');
    const existing = await courseContentModel.findModuleOwnedByInstructor(
      moduleId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'MODULE_NOT_FOUND', 'Module not found or access denied');
    }

    const nextState = typeof isPublished === 'boolean' ? isPublished : !existing.isPublished;
    return courseContentModel.setModulePublished(moduleId, organizationId, nextState);
  },

  // ─── Lessons ────────────────────────────────────────────────────────────────
  async createLesson(moduleId, instructorId, organizationId, { title, description }) {
    assertUuid(moduleId, 'module');
    if (!title || !title.trim()) {
      throw createError(400, 'VALIDATION_ERROR', 'Lesson title is required');
    }

    const moduleRow = await courseContentModel.findModuleOwnedByInstructor(
      moduleId,
      instructorId,
      organizationId
    );
    if (!moduleRow) {
      throw createError(404, 'MODULE_NOT_FOUND', 'Module not found or access denied');
    }

    return courseContentModel.createLesson({
      moduleId,
      courseId: moduleRow.courseId,
      organizationId,
      title: title.trim(),
      description: description ? description.trim() : '',
    });
  },

  async updateLesson(lessonId, instructorId, organizationId, { title, description }) {
    assertUuid(lessonId, 'lesson');
    if (!title || !title.trim()) {
      throw createError(400, 'VALIDATION_ERROR', 'Lesson title is required');
    }

    const existing = await courseContentModel.findLessonOwnedByInstructor(
      lessonId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'LESSON_NOT_FOUND', 'Lesson not found or access denied');
    }

    return courseContentModel.updateLesson(lessonId, organizationId, {
      title: title.trim(),
      description: description !== undefined ? description.trim() : existing.description,
    });
  },

  async deleteLesson(lessonId, instructorId, organizationId) {
    assertUuid(lessonId, 'lesson');
    const existing = await courseContentModel.findLessonOwnedByInstructor(
      lessonId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'LESSON_NOT_FOUND', 'Lesson not found or access denied');
    }

    const resourceCount = await courseContentModel.countLessonResources(lessonId, organizationId);
    if (resourceCount > 0) {
      throw createError(
        409,
        'LESSON_HAS_RESOURCES',
        'Cannot delete a lesson that still has learning resources. Remove resources first.'
      );
    }

    return courseContentModel.deleteLesson(lessonId, organizationId);
  },

  async reorderLesson(lessonId, instructorId, organizationId, direction) {
    assertUuid(lessonId, 'lesson');
    if (direction !== 'up' && direction !== 'down') {
      throw createError(400, 'VALIDATION_ERROR', 'Direction must be "up" or "down"');
    }

    const existing = await courseContentModel.findLessonOwnedByInstructor(
      lessonId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'LESSON_NOT_FOUND', 'Lesson not found or access denied');
    }

    await courseContentModel.reorderLesson(
      lessonId,
      existing.moduleId,
      organizationId,
      direction
    );
    return courseContentModel.getCourseCurriculum(existing.courseId, organizationId);
  },

  async toggleLessonPublish(lessonId, instructorId, organizationId, isPublished) {
    assertUuid(lessonId, 'lesson');
    const existing = await courseContentModel.findLessonOwnedByInstructor(
      lessonId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'LESSON_NOT_FOUND', 'Lesson not found or access denied');
    }

    const nextState = typeof isPublished === 'boolean' ? isPublished : !existing.isPublished;
    return courseContentModel.setLessonPublished(lessonId, organizationId, nextState);
  },

  // ─── Learning Resources ─────────────────────────────────────────────────────
  async listResources(lessonId, instructorId, organizationId) {
    assertUuid(lessonId, 'lesson');
    const lesson = await courseContentModel.findLessonOwnedByInstructor(
      lessonId,
      instructorId,
      organizationId
    );
    if (!lesson) {
      throw createError(404, 'LESSON_NOT_FOUND', 'Lesson not found or access denied');
    }
    return courseContentModel.listResourcesByLesson(lessonId, organizationId);
  },

  async createResource(lessonId, instructorId, organizationId, payload) {
    assertUuid(lessonId, 'lesson');
    const { title, resourceType, resourceUrl, fileName, mimeType, fileSize, isPublished } = payload;

    if (!title || !title.trim()) {
      throw createError(400, 'VALIDATION_ERROR', 'Resource title is required');
    }
    if (!VALID_RESOURCE_TYPES.includes(resourceType)) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        `Resource type must be one of: ${VALID_RESOURCE_TYPES.join(', ')}`
      );
    }
    if (!validateHttpUrl(resourceUrl)) {
      throw createError(
        400,
        'VALIDATION_ERROR',
        'A valid http:// or https:// resource URL is required (direct file upload storage is pending)'
      );
    }

    const lesson = await courseContentModel.findLessonOwnedByInstructor(
      lessonId,
      instructorId,
      organizationId
    );
    if (!lesson) {
      throw createError(404, 'LESSON_NOT_FOUND', 'Lesson not found or access denied');
    }

    return courseContentModel.createResource({
      lessonId,
      courseId: lesson.courseId,
      organizationId,
      title: title.trim(),
      resourceType,
      resourceUrl: resourceUrl.trim(),
      fileName: fileName ? fileName.trim() : null,
      mimeType: mimeType ? mimeType.trim() : null,
      fileSize: fileSize ? Number(fileSize) : null,
      isPublished: typeof isPublished === 'boolean' ? isPublished : true,
    });
  },

  async updateResource(resourceId, instructorId, organizationId, payload) {
    assertUuid(resourceId, 'resource');
    const existing = await courseContentModel.findResourceOwnedByInstructor(
      resourceId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'RESOURCE_NOT_FOUND', 'Resource not found or access denied');
    }

    const title = payload.title !== undefined ? payload.title.trim() : existing.title;
    const resourceType = payload.resourceType || existing.resourceType;
    const resourceUrl = payload.resourceUrl !== undefined ? payload.resourceUrl.trim() : existing.resourceUrl;

    if (!title) {
      throw createError(400, 'VALIDATION_ERROR', 'Resource title is required');
    }
    if (!VALID_RESOURCE_TYPES.includes(resourceType)) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid resource type');
    }
    if (!validateHttpUrl(resourceUrl)) {
      throw createError(400, 'VALIDATION_ERROR', 'A valid http:// or https:// resource URL is required');
    }

    return courseContentModel.updateResource(resourceId, organizationId, {
      title,
      resourceType,
      resourceUrl,
      fileName:
        payload.fileName !== undefined
          ? String(payload.fileName || '').trim() || null
          : existing.fileName,
      mimeType: payload.mimeType !== undefined ? payload.mimeType : existing.mimeType,
      fileSize: payload.fileSize !== undefined ? payload.fileSize : existing.fileSize,
      isPublished: payload.isPublished !== undefined ? payload.isPublished : existing.isPublished,
    });
  },

  async deleteResource(resourceId, instructorId, organizationId) {
    assertUuid(resourceId, 'resource');
    const existing = await courseContentModel.findResourceOwnedByInstructor(
      resourceId,
      instructorId,
      organizationId
    );
    if (!existing) {
      throw createError(404, 'RESOURCE_NOT_FOUND', 'Resource not found or access denied');
    }

    return courseContentModel.deleteResource(resourceId, organizationId);
  },
};
