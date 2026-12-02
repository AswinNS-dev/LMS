import { analyticsModel } from '../models/analyticsModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';
import { assignmentModel } from '../models/assignmentModel.js';
import { assessmentModel } from '../models/assessmentModel.js';
import { teachingOpsModel } from '../models/teachingOpsModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function assertOptionalUuid(id, label) {
  if (id && id !== 'ALL' && !UUID_REGEX.test(id)) {
    throw createError(400, 'INVALID_ID', `Invalid ${label} identifier format`);
  }
}

function validateDateRange(startDate, endDate) {
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  if (startDate && !isoDate.test(startDate)) {
    throw createError(400, 'VALIDATION_ERROR', 'startDate must be YYYY-MM-DD');
  }
  if (endDate && !isoDate.test(endDate)) {
    throw createError(400, 'VALIDATION_ERROR', 'endDate must be YYYY-MM-DD');
  }
  if (startDate && endDate && startDate > endDate) {
    throw createError(400, 'VALIDATION_ERROR', 'startDate cannot be after endDate');
  }
}

export const analyticsService = {
  async getOverview(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    const [overview, trends, courses] = await Promise.all([
      analyticsModel.getOverview(instructorId, organizationId, filters),
      analyticsModel.getActivityTrends(instructorId, organizationId, filters),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      overview,
      trends,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getCoursesAnalytics(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    return analyticsModel.getCoursePerformance(instructorId, organizationId, filters);
  },

  async getCourseAnalyticsById(courseId, instructorId, organizationId) {
    if (!UUID_REGEX.test(courseId)) throw createError(400, 'INVALID_ID', 'Invalid course identifier format');
    const rows = await analyticsModel.getCoursePerformance(instructorId, organizationId, { courseId });
    if (!rows[0]) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or access denied');
    return rows[0];
  },

  async getLearnersAnalytics(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    assertOptionalUuid(filters.learnerId, 'learner');
    validateDateRange(filters.startDate, filters.endDate);
    const rows = await analyticsModel.getLearnerPerformance(instructorId, organizationId, filters);
    if (filters.category && filters.category !== 'ALL') {
      return rows.filter((r) => r.performanceCategory === filters.category);
    }
    return rows;
  },

  async getAssessmentsAnalytics(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    const [assessments, assignmentRows, quizRows] = await Promise.all([
      analyticsModel.getAssessmentAnalytics(instructorId, organizationId, filters),
      analyticsModel.getAssignmentBreakdown(instructorId, organizationId, filters),
      analyticsModel.getQuizBreakdown(instructorId, organizationId, filters),
    ]);
    return {
      ...assessments,
      assignmentRows,
      quizRows,
    };
  },

  async getAttendanceAnalytics(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    const [attendance, byCourse] = await Promise.all([
      analyticsModel.getAttendanceAnalytics(instructorId, organizationId, filters),
      analyticsModel.getAttendanceByCourse(instructorId, organizationId, filters),
    ]);
    return {
      ...attendance,
      byCourse,
    };
  },

  // ─── Reports ────────────────────────────────────────────────────────────────
  async getCoursePerformanceReport(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    return analyticsModel.getCoursePerformance(instructorId, organizationId, filters);
  },

  async getLearnerProgressReport(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    assertOptionalUuid(filters.learnerId, 'learner');
    validateDateRange(filters.startDate, filters.endDate);
    return analyticsModel.getLearnerPerformance(instructorId, organizationId, filters);
  },

  async getAssignmentPerformanceReport(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    return analyticsModel.getAssignmentBreakdown(instructorId, organizationId, filters);
  },

  async getQuizPerformanceReport(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    return analyticsModel.getQuizBreakdown(instructorId, organizationId, filters);
  },

  async getAttendanceReport(instructorId, organizationId, filters = {}) {
    assertOptionalUuid(filters.courseId, 'course');
    validateDateRange(filters.startDate, filters.endDate);
    return teachingOpsModel.findAttendanceHistory(instructorId, organizationId, {
      courseId: filters.courseId,
      startDate: filters.startDate,
      endDate: filters.endDate,
      search: filters.search,
    });
  },

  // ─── Profile & Settings ─────────────────────────────────────────────────────
  async getProfile(instructorId, organizationId) {
    const profile = await analyticsModel.getProfile(instructorId, organizationId);
    if (!profile) throw createError(404, 'PROFILE_NOT_FOUND', 'Instructor profile not found');
    return profile;
  },

  async updateProfile(instructorId, organizationId, payload) {
    const firstName = payload.firstName ? String(payload.firstName).trim() : '';
    const lastName = payload.lastName ? String(payload.lastName).trim() : '';
    if (!firstName || firstName.length > 100) {
      throw createError(400, 'VALIDATION_ERROR', 'First name is required and must be 100 characters or fewer');
    }
    if (!lastName || lastName.length > 100) {
      throw createError(400, 'VALIDATION_ERROR', 'Last name is required and must be 100 characters or fewer');
    }
    const updated = await analyticsModel.updateProfile(instructorId, organizationId, { firstName, lastName });
    if (!updated) throw createError(404, 'PROFILE_NOT_FOUND', 'Instructor profile not found');
    return updated;
  },

  async getSettings() {
    return {
      supportedPreferences: ['theme'],
      notificationsAvailable: false,
      passwordChangeSupported: true,
    };
  },

  async updateSettings(instructorId, organizationId, payload) {
    const { currentPassword, newPassword, confirmPassword } = payload || {};
    if (!currentPassword || !newPassword) {
      throw createError(400, 'VALIDATION_ERROR', 'Current password and new password are required');
    }
    const nextPassword = String(newPassword);
    if (nextPassword.length < 8 || nextPassword.length > 128) {
      throw createError(400, 'VALIDATION_ERROR', 'New password must be between 8 and 128 characters');
    }
    if (confirmPassword !== undefined && nextPassword !== String(confirmPassword)) {
      throw createError(400, 'VALIDATION_ERROR', 'New password and confirmation do not match');
    }
    if (String(currentPassword) === nextPassword) {
      throw createError(400, 'VALIDATION_ERROR', 'New password must be different from your current password');
    }

    const result = await analyticsModel.changePassword(
      instructorId,
      organizationId,
      String(currentPassword),
      nextPassword
    );

    if (!result.ok) {
      if (result.reason === 'INVALID_CURRENT_PASSWORD') {
        throw createError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
      }
      throw createError(404, 'PROFILE_NOT_FOUND', 'Instructor account not found');
    }

    return { passwordUpdated: true };
  },
};
