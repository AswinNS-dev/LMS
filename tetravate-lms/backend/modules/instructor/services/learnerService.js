import { learnerModel } from '../models/learnerModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';
import { getDbMode } from '../../../config/db.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function getMetricCapabilities() {
  const fullPostgres = getDbMode() !== 'sqlite';
  return {
    lastActivityAvailable: fullPostgres,
    lessonLevelTrackingAvailable: fullPostgres,
    assignmentPerformanceAvailable: fullPostgres,
    assessmentPerformanceAvailable: fullPostgres,
    attendanceAvailable: fullPostgres,
    atRiskRule: {
      primaryProgressThreshold: 25,
      supportingRules: [
        'Course progress below 25%',
        'Graded assignment average below 50% (when assignments are graded)',
        '2 or more overdue published assignments without submission',
        'Graded quiz average below 50% (when quizzes are graded)',
        'Attendance below 60% across 2+ recorded non-cancelled sessions',
      ],
    },
  };
}

export const learnerService = {
  async getSummary(instructorId, organizationId) {
    const summary = await learnerModel.getSummary(instructorId, organizationId);
    return {
      summary,
      meta: getMetricCapabilities(),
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
      meta: getMetricCapabilities(),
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
      learner: result.learner,
      enrollments: result.enrollments,
      performance: {
        assignments: result.assignments,
        assessments: result.assessments,
        attendance: result.attendance,
      },
      activity: result.activity,
      meta: getMetricCapabilities(),
    };
  },

  async getLearnerProgress(learnerId, instructorId, organizationId) {
    const profileData = await this.getLearnerProfile(learnerId, instructorId, organizationId);
    const totalCourses = profileData.enrollments.length;
    const avgProgress =
      totalCourses > 0
        ? Math.round(
            (profileData.enrollments.reduce((acc, e) => acc + e.progress, 0) / totalCourses) * 10
          ) / 10
        : 0;

    return {
      learnerId: profileData.learner.id,
      averageProgress: avgProgress,
      courses: profileData.enrollments,
      meta: profileData.meta,
    };
  },

  async getLearnerAssessments(learnerId, instructorId, organizationId) {
    if (!UUID_REGEX.test(learnerId)) {
      throw createError(400, 'INVALID_LEARNER_ID', 'Invalid learner identifier format');
    }
    const profileData = await learnerModel.findAuthorizedLearnerDetails(
      learnerId,
      instructorId,
      organizationId
    );
    if (!profileData) {
      throw createError(
        404,
        'LEARNER_NOT_FOUND',
        'Learner not found or not enrolled in your assigned courses'
      );
    }
    return {
      learnerId,
      assessments: profileData.assessments,
    };
  },

  async getLearnerActivity(learnerId, instructorId, organizationId) {
    if (!UUID_REGEX.test(learnerId)) {
      throw createError(400, 'INVALID_LEARNER_ID', 'Invalid learner identifier format');
    }
    const profileData = await learnerModel.findAuthorizedLearnerDetails(
      learnerId,
      instructorId,
      organizationId
    );
    if (!profileData) {
      throw createError(
        404,
        'LEARNER_NOT_FOUND',
        'Learner not found or not enrolled in your assigned courses'
      );
    }
    return {
      learnerId,
      activity: profileData.activity,
    };
  },
};
