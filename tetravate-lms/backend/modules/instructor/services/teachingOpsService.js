import { teachingOpsModel } from '../models/teachingOpsModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_CLASS_TYPES = ['ONLINE', 'OFFLINE'];
const VALID_ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];
const VALID_PRIORITIES = ['NORMAL', 'IMPORTANT', 'URGENT'];
const MAX_REMARKS_LENGTH = 1000;

function csvSafeCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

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

function validateHttpsUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const teachingOpsService = {
  // ─── Schedule & Classes ─────────────────────────────────────────────────────
  async getClassSummary(instructorId, organizationId) {
    return teachingOpsModel.getClassSummary(instructorId, organizationId);
  },

  async listClasses(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    const [classes, summary, courses] = await Promise.all([
      teachingOpsModel.findClasses(instructorId, organizationId, filters),
      teachingOpsModel.getClassSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      classes,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getClassDetails(classId, instructorId, organizationId) {
    assertUuid(classId, 'class');
    const classSession = await teachingOpsModel.findClassById(classId, instructorId, organizationId);
    if (!classSession) throw createError(404, 'CLASS_NOT_FOUND', 'Class not found or access denied');

    const [roster, enrolledLearners] = await Promise.all([
      teachingOpsModel.findClassAttendanceRoster(classId, classSession.courseId, organizationId),
      teachingOpsModel.findCourseEnrollments(classSession.courseId, organizationId),
    ]);

    const marked = roster.filter((r) => r.status);
    return {
      classSession,
      enrolledLearners,
      attendanceSummary: {
        totalEnrolled: enrolledLearners.length,
        markedCount: marked.length,
        presentCount: marked.filter((r) => r.status === 'PRESENT').length,
        absentCount: marked.filter((r) => r.status === 'ABSENT').length,
        lateCount: marked.filter((r) => r.status === 'LATE').length,
        excusedCount: marked.filter((r) => r.status === 'EXCUSED').length,
      },
    };
  },

  async createClass(instructorId, organizationId, payload) {
    const { courseId, title, description, instructions, startTime, endTime, classType = 'ONLINE', location, meetingUrl } = payload;
    if (!courseId || !UUID_REGEX.test(courseId)) throw createError(400, 'VALIDATION_ERROR', 'Valid courseId is required');
    const trimmedTitle = title ? String(title).trim() : '';
    if (!trimmedTitle) throw createError(400, 'VALIDATION_ERROR', 'Class title is required');
    if (trimmedTitle.length > 255) throw createError(400, 'VALIDATION_ERROR', 'Class title must be 255 characters or fewer');
    if (!VALID_CLASS_TYPES.includes(classType)) throw createError(400, 'VALIDATION_ERROR', 'Class type must be ONLINE or OFFLINE');

    const start = startTime ? new Date(startTime) : null;
    const end = endTime ? new Date(endTime) : null;
    if (!start || Number.isNaN(start.getTime()) || !end || Number.isNaN(end.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'Valid startTime and endTime are required');
    }
    if (end <= start) {
      throw createError(400, 'VALIDATION_ERROR', 'End time must be after start time');
    }
    const trimmedMeetingUrl = meetingUrl ? String(meetingUrl).trim() : '';
    if (trimmedMeetingUrl && !validateHttpsUrl(trimmedMeetingUrl)) {
      throw createError(400, 'VALIDATION_ERROR', 'Meeting link must be a valid https:// URL');
    }

    const course = await teachingOpsModel.verifyCourseOwnership(courseId, instructorId, organizationId);
    if (!course) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or not assigned to your account');

    const conflicts = await teachingOpsModel.findConflictingClasses(
      instructorId,
      organizationId,
      start.toISOString(),
      end.toISOString()
    );

    const classSession = await teachingOpsModel.createClass({
      organizationId,
      courseId,
      instructorId,
      title: trimmedTitle,
      description: description ? String(description).trim() : '',
      instructions: instructions ? String(instructions).trim() : '',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      classType,
      location: location ? String(location).trim() : '',
      meetingUrl: trimmedMeetingUrl || null,
    });

    return { classSession, conflicts };
  },

  async updateClass(classId, instructorId, organizationId, payload) {
    assertUuid(classId, 'class');
    const existing = await teachingOpsModel.findClassById(classId, instructorId, organizationId);
    if (!existing) throw createError(404, 'CLASS_NOT_FOUND', 'Class not found or access denied');

    if (existing.status !== 'SCHEDULED') {
      throw createError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot edit or reschedule a ${existing.status.toLowerCase()} class session`
      );
    }

    const title = payload.title !== undefined ? String(payload.title || '').trim() : existing.title;
    if (!title) throw createError(400, 'VALIDATION_ERROR', 'Class title is required');
    if (title.length > 255) throw createError(400, 'VALIDATION_ERROR', 'Class title must be 255 characters or fewer');

    const classType = payload.classType || existing.classType;
    if (!VALID_CLASS_TYPES.includes(classType)) throw createError(400, 'VALIDATION_ERROR', 'Invalid classType');

    const start = new Date(payload.startTime ?? existing.startTime);
    const end = new Date(payload.endTime ?? existing.endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'Valid startTime and endTime are required');
    }
    if (end <= start) throw createError(400, 'VALIDATION_ERROR', 'End time must be after start time');

    const rawUrl = payload.meetingUrl !== undefined ? payload.meetingUrl : existing.meetingUrl;
    const trimmedUrl = rawUrl ? String(rawUrl).trim() : '';
    if (trimmedUrl && !validateHttpsUrl(trimmedUrl)) {
      throw createError(400, 'VALIDATION_ERROR', 'Meeting link must be a valid https:// URL');
    }

    const conflicts = await teachingOpsModel.findConflictingClasses(
      instructorId,
      organizationId,
      start.toISOString(),
      end.toISOString(),
      classId
    );

    const classSession = await teachingOpsModel.updateClass(classId, organizationId, {
      title,
      description: payload.description !== undefined ? String(payload.description || '').trim() : existing.description,
      instructions: payload.instructions !== undefined ? String(payload.instructions || '').trim() : existing.instructions,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      classType,
      location: payload.location !== undefined ? String(payload.location || '').trim() : existing.location,
      meetingUrl: trimmedUrl || null,
    });

    return { classSession, conflicts };
  },

  async cancelClass(classId, instructorId, organizationId) {
    assertUuid(classId, 'class');
    const existing = await teachingOpsModel.findClassById(classId, instructorId, organizationId);
    if (!existing) throw createError(404, 'CLASS_NOT_FOUND', 'Class not found or access denied');
    if (existing.status !== 'SCHEDULED') {
      throw createError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot cancel a class that is already ${existing.status.toLowerCase()}`
      );
    }
    return teachingOpsModel.cancelClass(classId, organizationId);
  },

  async completeClass(classId, instructorId, organizationId) {
    assertUuid(classId, 'class');
    const existing = await teachingOpsModel.findClassById(classId, instructorId, organizationId);
    if (!existing) throw createError(404, 'CLASS_NOT_FOUND', 'Class not found or access denied');
    if (existing.status !== 'SCHEDULED') {
      throw createError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot mark a ${existing.status.toLowerCase()} class as completed`
      );
    }
    return teachingOpsModel.completeClass(classId, organizationId);
  },

  // ─── Attendance ─────────────────────────────────────────────────────────────
  async getAttendanceOverview(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    const [summary, sessions, courses] = await Promise.all([
      teachingOpsModel.getAttendanceSummary(instructorId, organizationId, filters),
      teachingOpsModel.findSessionAttendanceOverview(instructorId, organizationId, filters),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      summary,
      sessions,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getAttendanceHistory(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    if (filters.classId && filters.classId !== 'ALL') assertUuid(filters.classId, 'class');
    if (filters.status && filters.status !== 'ALL' && !VALID_ATTENDANCE_STATUSES.includes(filters.status)) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid attendance status filter');
    }
    const [records, summary, courses, sessions] = await Promise.all([
      teachingOpsModel.findAttendanceHistory(instructorId, organizationId, filters),
      teachingOpsModel.getAttendanceSummary(instructorId, organizationId, filters),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
      teachingOpsModel.findClasses(instructorId, organizationId, { courseId: filters.courseId }),
    ]);
    return {
      records,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
      sessions: sessions
        .filter((s) => s.status !== 'CANCELLED')
        .map((s) => ({ id: s.id, title: s.title, courseId: s.courseId, startTime: s.startTime })),
    };
  },

  async exportAttendanceCsv(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    if (filters.classId && filters.classId !== 'ALL') assertUuid(filters.classId, 'class');
    if (filters.status && filters.status !== 'ALL' && !VALID_ATTENDANCE_STATUSES.includes(filters.status)) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid attendance status filter');
    }
    const records = await teachingOpsModel.findAttendanceHistory(instructorId, organizationId, filters);
    const headers = [
      'Learner Name',
      'Learner Email',
      'Course',
      'Class Session',
      'Session Date',
      'Status',
      'Remarks',
      'Marked By',
      'Marked At',
      'Updated At',
    ];
    const lines = [headers.map(csvSafeCell).join(',')];
    for (const r of records) {
      lines.push(
        [
          `${r.firstName} ${r.lastName}`.trim(),
          r.email,
          r.courseTitle,
          r.classTitle,
          r.startTime ? new Date(r.startTime).toISOString() : '',
          r.status,
          r.remarks || '',
          r.markedByName || '',
          r.markedAt ? new Date(r.markedAt).toISOString() : '',
          r.updatedAt ? new Date(r.updatedAt).toISOString() : '',
        ]
          .map(csvSafeCell)
          .join(',')
      );
    }
    return lines.join('\n');
  },

  async getClassAttendance(classId, instructorId, organizationId) {
    assertUuid(classId, 'class');
    const classSession = await teachingOpsModel.findClassById(classId, instructorId, organizationId);
    if (!classSession) throw createError(404, 'CLASS_NOT_FOUND', 'Class not found or access denied');
    const roster = await teachingOpsModel.findClassAttendanceRoster(
      classId,
      classSession.courseId,
      organizationId
    );
    const hasExistingRecords = roster.some((r) => Boolean(r.attendanceId));
    return { classSession, roster, hasExistingRecords };
  },

  async saveClassAttendance(classId, instructorId, organizationId, records) {
    assertUuid(classId, 'class');
    if (!Array.isArray(records) || records.length === 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Attendance records array is required');
    }

    const seenLearners = new Set();
    for (const rec of records) {
      if (!rec.learnerId || !UUID_REGEX.test(rec.learnerId)) {
        throw createError(400, 'VALIDATION_ERROR', 'Each attendance record must include a valid learnerId');
      }
      if (seenLearners.has(rec.learnerId)) {
        throw createError(400, 'VALIDATION_ERROR', 'Duplicate learnerId in attendance payload');
      }
      seenLearners.add(rec.learnerId);

      if (!VALID_ATTENDANCE_STATUSES.includes(rec.status)) {
        throw createError(
          400,
          'VALIDATION_ERROR',
          `Invalid attendance status. Allowed: ${VALID_ATTENDANCE_STATUSES.join(', ')}`
        );
      }
      if (rec.remarks && String(rec.remarks).length > MAX_REMARKS_LENGTH) {
        throw createError(
          400,
          'VALIDATION_ERROR',
          `Remarks must be ${MAX_REMARKS_LENGTH} characters or fewer`
        );
      }
    }

    const classSession = await teachingOpsModel.findClassById(classId, instructorId, organizationId);
    if (!classSession) throw createError(404, 'CLASS_NOT_FOUND', 'Class not found or access denied');
    if (classSession.status === 'CANCELLED') {
      throw createError(409, 'CLASS_CANCELLED', 'Cannot mark attendance for a cancelled class');
    }

    return teachingOpsModel.saveBulkAttendanceTransaction({
      classSession,
      organizationId,
      instructorId,
      records,
    });
  },

  async getLearnerAttendance(learnerId, instructorId, organizationId) {
    assertUuid(learnerId, 'learner');
    const data = await teachingOpsModel.findLearnerAttendanceDetails(
      learnerId,
      instructorId,
      organizationId
    );
    if (!data) {
      throw createError(404, 'LEARNER_NOT_FOUND', 'Learner not found or not enrolled in your courses');
    }
    return data;
  },

  // ─── Announcements ──────────────────────────────────────────────────────────
  async listAnnouncements(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    if (filters.priority && filters.priority !== 'ALL' && !VALID_PRIORITIES.includes(filters.priority)) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid priority filter');
    }
    const [announcements, summary, courses] = await Promise.all([
      teachingOpsModel.findAnnouncements(instructorId, organizationId, filters),
      teachingOpsModel.getAnnouncementSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      announcements,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getAnnouncementDetails(announcementId, instructorId, organizationId) {
    assertUuid(announcementId, 'announcement');
    const announcement = await teachingOpsModel.findAnnouncementById(
      announcementId,
      instructorId,
      organizationId
    );
    if (!announcement) {
      throw createError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found or access denied');
    }
    return announcement;
  },

  async createAnnouncement(instructorId, organizationId, payload) {
    const { courseId, title, content, priority = 'NORMAL', status = 'DRAFT', publishedAt } = payload;
    if (!courseId || !UUID_REGEX.test(courseId)) throw createError(400, 'VALIDATION_ERROR', 'Valid courseId is required');
    const trimmedTitle = title ? String(title).trim() : '';
    const trimmedContent = content ? String(content).trim() : '';
    if (!trimmedTitle || trimmedTitle.length > 255) {
      throw createError(400, 'VALIDATION_ERROR', 'Title is required and must be 255 characters or fewer');
    }
    if (!trimmedContent || trimmedContent.length > 10000) {
      throw createError(400, 'VALIDATION_ERROR', 'Content is required and must be 10000 characters or fewer');
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      throw createError(400, 'VALIDATION_ERROR', 'Priority must be NORMAL, IMPORTANT, or URGENT');
    }
    if (status !== 'DRAFT' && status !== 'PUBLISHED') {
      throw createError(400, 'VALIDATION_ERROR', 'Initial status must be DRAFT or PUBLISHED');
    }

    let normalizedPublishedAt = null;
    if (status === 'PUBLISHED' && publishedAt) {
      const parsed = new Date(publishedAt);
      if (Number.isNaN(parsed.getTime())) {
        throw createError(400, 'VALIDATION_ERROR', 'Invalid publishedAt timestamp');
      }
      normalizedPublishedAt = parsed.toISOString();
    }

    const course = await teachingOpsModel.verifyCourseOwnership(courseId, instructorId, organizationId);
    if (!course) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or not assigned to your account');

    return teachingOpsModel.createAnnouncement({
      organizationId,
      courseId,
      instructorId,
      title: trimmedTitle,
      content: trimmedContent,
      priority,
      status,
      publishedAt: normalizedPublishedAt,
    });
  },

  async updateAnnouncement(announcementId, instructorId, organizationId, payload) {
    assertUuid(announcementId, 'announcement');
    const existing = await teachingOpsModel.findAnnouncementById(
      announcementId,
      instructorId,
      organizationId
    );
    if (!existing) throw createError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found or access denied');
    if (existing.status === 'ARCHIVED') {
      throw createError(409, 'ANNOUNCEMENT_ARCHIVED', 'Archived announcements cannot be edited');
    }

    const title = payload.title !== undefined ? String(payload.title || '').trim() : existing.title;
    const content = payload.content !== undefined ? String(payload.content || '').trim() : existing.content;
    const priority = payload.priority || existing.priority;

    if (!title || title.length > 255) throw createError(400, 'VALIDATION_ERROR', 'Valid title is required');
    if (!content || content.length > 10000) throw createError(400, 'VALIDATION_ERROR', 'Valid content is required');
    if (!VALID_PRIORITIES.includes(priority)) throw createError(400, 'VALIDATION_ERROR', 'Invalid priority');

    return teachingOpsModel.updateAnnouncement(announcementId, organizationId, { title, content, priority });
  },

  async publishAnnouncement(announcementId, instructorId, organizationId) {
    assertUuid(announcementId, 'announcement');
    const existing = await teachingOpsModel.findAnnouncementById(
      announcementId,
      instructorId,
      organizationId
    );
    if (!existing) throw createError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found or access denied');
    if (existing.status === 'ARCHIVED') {
      throw createError(409, 'CANNOT_PUBLISH_ARCHIVED', 'Archived announcements cannot be published directly. Restore to Draft first.');
    }
    if (existing.status === 'PUBLISHED') {
      return existing; // Idempotent: preserve original publishedAt without duplicating
    }
    return teachingOpsModel.setAnnouncementStatus(announcementId, organizationId, 'PUBLISHED');
  },

  async unpublishAnnouncement(announcementId, instructorId, organizationId) {
    assertUuid(announcementId, 'announcement');
    const existing = await teachingOpsModel.findAnnouncementById(
      announcementId,
      instructorId,
      organizationId
    );
    if (!existing) throw createError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found or access denied');
    if (existing.status === 'DRAFT') {
      throw createError(409, 'ALREADY_DRAFT', 'Announcement is already a draft');
    }
    return teachingOpsModel.setAnnouncementStatus(announcementId, organizationId, 'DRAFT');
  },

  async archiveAnnouncement(announcementId, instructorId, organizationId) {
    assertUuid(announcementId, 'announcement');
    const existing = await teachingOpsModel.findAnnouncementById(
      announcementId,
      instructorId,
      organizationId
    );
    if (!existing) throw createError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found or access denied');
    if (existing.status === 'ARCHIVED') {
      throw createError(409, 'ALREADY_ARCHIVED', 'Announcement is already archived');
    }
    return teachingOpsModel.setAnnouncementStatus(announcementId, organizationId, 'ARCHIVED');
  },
};
