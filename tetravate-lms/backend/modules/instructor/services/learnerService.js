import { learnerModel } from '../models/learnerModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

const UNAVAILABLE_METRICS = {
  lastActivityAvailable: false,
  lessonLevelTrackingAvailable: false,
  assignmentPerformanceAvailable: false,
  assessmentPerformanceAvailable: false,
  attendanceAvailable: false,
};

export const learnerService = {
  async getSummary(instructorId, organizationId) {
    const summary = await learnerModel.getSummary(instructorId, organizationId);
    return {
      summary,
      meta: UNAVAILABLE_METRICS,
    };
  },

  async listLearners(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL' && !UUID_REGEX.test(filters.courseId)) {
      throw createError(400, 'INVALID_COURSE_ID', 'Invalid course identifier format');
    }

    const [learners, summary, courses] = await Promise.all([
      learnerModel.findEnrolledLearners(instructorId, organizationId, filters),
      learnerModel.getSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);

    return {
      learners,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
      meta: UNAVAILABLE_METRICS,
    };
  },

  async getLearnerProfile(learnerId, instructorId, organizationId) {
    if (!UUID_REGEX.test(learnerId)) {
      throw createError(400, 'INVALID_LEARNER_ID', 'Invalid learner identifier format');
    }

    const result = await learnerModel.findAuthorizedLearnerDetails(
      learnerId,
      instructorId,
      organizationId
    );

    if (!result) {
      throw createError(
        404,
        'LEARNER_NOT_FOUND',
        'Learner not found or not enrolled in your assigned courses'
      );
    }

    return {
      ...result,
      performance: {
        assignments: null,
        assessments: null,
        attendance: null,
      },
      meta: UNAVAILABLE_METRICS,
    };
  },

  async getLearnerProgress(learnerId, instructorId, organizationId) {
    const profileData = await this.getLearnerProfile(learnerId, instructorId, organizationId);
    const totalCourses = profileData.enrollments.length;
    const avgProgress =
      totalCourses > 0
        ? Math.round(
            (profileData.enrollments.reduce((acc, e) => acc + e.progress, 0) / totalCourses) * 100
          ) / 100
        : 0;

    return {
      learnerId: profileData.learner.id,
      averageProgress: avgProgress,
      courses: profileData.enrollments,
      meta: UNAVAILABLE_METRICS,
    };
  },
};
