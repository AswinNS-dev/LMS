import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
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
};
