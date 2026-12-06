import { createHash, randomUUID } from 'crypto';
import { learnerWorkspaceModel } from '../models/learnerWorkspaceModel.js';
import { learnerModel } from '../models/learnerModel.js';
import { learnerEngagementService } from './learnerEngagementService.js';
import {
  addDays,
  assertUuid,
  cleanText,
  httpError,
  isoDate,
  isoDateOnly,
  num,
  optionalUuid,
  requireIsoDate,
  timeToMinutes,
  normalizeTime,
  startOfWeek,
  daysBetween,
} from './learnerExperienceHelpers.js';

const SESSION_STATUSES = ['PENDING', 'COMPLETED', 'CANCELLED'];
const BOOKMARK_TYPES = ['COURSE', 'LESSON', 'RESOURCE'];

function parseTags(value) {
  if (value === null || value === undefined) return [];
  const raw = Array.isArray(value) ? value : String(value).split(',');
  const seen = new Set();
  const tags = [];
  for (const entry of raw) {
    const tag = String(entry || '').trim().slice(0, 24);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= 10) break;
  }
  return tags;
}

function sessionDuration(startTime, endTime) {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return Math.max(0, (end || 0) - (start || 0));
}

function normalizeSession(row) {
  const studyDate = isoDateOnly(row.studyDate);
  const startTime = String(row.startTime || '').slice(0, 5);
  const endTime = String(row.endTime || '').slice(0, 5);
  const endsAt = new Date(studyDate + 'T' + endTime + ':00.000Z');
  return {
    id: row.id,
    title: row.title,
    objective: row.objective,
    notes: row.notes,
    studyDate,
    startTime,
    endTime,
    durationMinutes: sessionDuration(startTime, endTime),
    reminderMinutes: num(row.reminderMinutes),
    status: row.status,
    completedAt: row.completedAt || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    lessonId: row.lessonId,
    lessonTitle: row.lessonTitle,
    isOverdue: row.status === 'PENDING' && endsAt.getTime() < Date.now(),
  };
}

function summarizeSessions(sessions) {
  const completed = sessions.filter((session) => session.status === 'COMPLETED');
  return {
    total: sessions.length,
    completed: completed.length,
    pending: sessions.filter((session) => session.status === 'PENDING').length,
    minutesPlanned: sessions.reduce((total, session) => total + session.durationMinutes, 0),
    minutesCompleted: completed.reduce((total, session) => total + session.durationMinutes, 0),
  };
}

function normalizeNote(row) {
  let tags = [];
  if (Array.isArray(row.tags)) tags = row.tags;
  else if (typeof row.tags === 'string') {
    try {
      const parsed = JSON.parse(row.tags);
      if (Array.isArray(parsed)) tags = parsed;
    } catch {
      tags = [];
    }
  }
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    tags,
    isFavourite: row.isFavourite === true || row.isFavourite === 1,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    lessonId: row.lessonId,
    lessonTitle: row.lessonTitle,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function normalizeBookmark(row) {
  return {
    id: row.id,
    bookmarkType: row.bookmarkType,
    title: row.title,
    note: row.note,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    lessonId: row.lessonId,
    lessonTitle: row.lessonTitle,
    resourceId: row.resourceId,
    resourceUrl: row.resourceUrl,
    timestampSeconds: row.timestampSeconds === null || row.timestampSeconds === undefined
      ? null
      : num(row.timestampSeconds),
    createdAt: row.createdAt,
    isAvailable: row.courseId ? row.courseStatus === 'PUBLISHED' : true,
  };
}

async function assertCourseAccess(courseId, userId, organizationId) {
  const course = await learnerWorkspaceModel.findCourseForLearner(courseId, userId, organizationId);
  if (!course) {
    throw httpError(404, 'COURSE_NOT_FOUND', 'That course is not available in your enrollment.');
  }
  return course;
}

async function assertLessonAccess(lessonId, userId, organizationId) {
  const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
  if (!lesson) {
    throw httpError(404, 'LESSON_NOT_FOUND', 'That lesson is not available in your enrollment.');
  }
  return lesson;
}

async function detectSessionConflicts({ userId, organizationId, studyDate, startTime, endTime, excludeId }) {
  const rows = await learnerWorkspaceModel.listConflictingSessions({
    learnerId: userId,
    organizationId,
    studyDate,
    startTime,
    endTime,
    excludeId,
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    studyDate: isoDateOnly(row.studyDate),
    startTime: String(row.startTime).slice(0, 5),
    endTime: String(row.endTime).slice(0, 5),
  }));
}

async function validateSessionInput(input, userId, organizationId) {
  const title = cleanText(input.title, 150, 'Session title', { required: true });
  const objective = cleanText(input.objective, 500, 'Objective');
  const notes = cleanText(input.notes, 2000, 'Notes');
  const studyDate = requireIsoDate(input.studyDate, 'Study date');
  const today = isoDate();
  if (daysBetween(today, studyDate) < -365 || daysBetween(today, studyDate) > 730) {
    throw httpError(400, 'VALIDATION_ERROR', 'Choose a date within the next two years.');
  }
  const startTime = normalizeTime(input.startTime, 'Start time');
  const endTime = normalizeTime(input.endTime, 'End time');
  if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
    throw httpError(400, 'VALIDATION_ERROR', 'The end time must be after the start time.');
  }
  if (sessionDuration(startTime, endTime) < 5) {
    throw httpError(400, 'VALIDATION_ERROR', 'A study session must last at least 5 minutes.');
  }
  if (sessionDuration(startTime, endTime) > 12 * 60) {
    throw httpError(400, 'VALIDATION_ERROR', 'A study session cannot be longer than 12 hours.');
  }
  const reminderMinutes = Number.isFinite(Number(input.reminderMinutes))
    ? Math.min(10080, Math.max(0, Math.round(Number(input.reminderMinutes))))
    : 30;

  const courseId = optionalUuid(input.courseId, 'Course');
  const lessonId = optionalUuid(input.lessonId, 'Lesson');
  let resolvedCourseId = courseId;
  if (lessonId) {
    const lesson = await assertLessonAccess(lessonId, userId, organizationId);
    if (courseId && courseId !== lesson.courseId) {
      throw httpError(400, 'VALIDATION_ERROR', 'The lesson belongs to a different course.');
    }
    resolvedCourseId = lesson.courseId;
  } else if (courseId) {
    await assertCourseAccess(courseId, userId, organizationId);
  }

  return {
    title,
    objective,
    notes,
    courseId: resolvedCourseId,
    lessonId,
    studyDate,
    startTime,
    endTime,
    reminderMinutes,
  };
}

export const learnerWorkspaceService = {
  // -------------------------------------------------------------------------
  // Study planner
  // -------------------------------------------------------------------------
  async listSessions({ userId, organizationId, from = null, to = null, courseId = null, status = null }) {
    const fromDate = from ? requireIsoDate(from, 'From date') : null;
    const toDate = to ? requireIsoDate(to, 'To date') : null;
    const rows = await learnerWorkspaceModel.listStudySessions({
      learnerId: userId,
      organizationId,
      from: fromDate,
      to: toDate,
      courseId: optionalUuid(courseId, 'Course'),
      status: SESSION_STATUSES.includes(status) ? status : null,
    });
    const sessions = rows.map(normalizeSession);
    return { sessions, summary: summarizeSessions(sessions) };
  },

  async getPlannerOverview({ userId, organizationId }) {
    const today = isoDate();
    const weekStart = startOfWeek(today);
    const weekEnd = addDays(weekStart, 6);
    const rows = await learnerWorkspaceModel.listStudySessions({
      learnerId: userId,
      organizationId,
      from: weekStart,
      to: weekEnd,
    });
    const sessions = rows.map(normalizeSession);
    const goal = await learnerWorkspaceModel.getWeekGoal(userId, weekStart);
    const todaySessions = sessions.filter((session) => session.studyDate === today);
    const upcoming = sessions
      .filter((session) => session.status === 'PENDING' && session.studyDate >= today)
      .sort((a, b) => (a.studyDate + a.startTime).localeCompare(b.studyDate + b.startTime));
    const completedThisWeek = sessions.filter((session) => session.status === 'COMPLETED').length;
    const targetSessions = goal ? num(goal.targetSessions) : 5;
    return {
      today: todaySessions,
      upcoming: upcoming.slice(0, 5),
      week: {
        weekStart,
        weekEnd,
        sessions,
        summary: summarizeSessions(sessions),
        completedSessions: completedThisWeek,
        targetSessions,
        progressPercent: targetSessions
          ? Math.min(100, Math.round((completedThisWeek / targetSessions) * 100))
          : 0,
        targetMinutes: goal ? num(goal.targetMinutes) : 0,
      },
      streakHint: completedThisWeek,
    };
  },

  async createSession({ userId, organizationId, input }) {
    const values = await validateSessionInput(input, userId, organizationId);
    const conflicts = await detectSessionConflicts({
      userId,
      organizationId,
      studyDate: values.studyDate,
      startTime: values.startTime,
      endTime: values.endTime,
    });
    if (conflicts.length > 0 && input.allowConflict !== true) {
      const error = httpError(
        409,
        'SCHEDULE_CONFLICT',
        'Another study session already covers that time.'
      );
      error.details = { conflicts };
      throw error;
    }
    const sessionId = await learnerWorkspaceModel.insertStudySession({
      ...values,
      learnerId: userId,
      organizationId,
    });
    const row = await learnerWorkspaceModel.findStudySession(sessionId, userId, organizationId);
    return { session: normalizeSession(row), conflicts };
  },

  async updateSession({ userId, organizationId, sessionId, input }) {
    assertUuid(sessionId, 'Session');
    const existing = await learnerWorkspaceModel.findStudySession(sessionId, userId, organizationId);
    if (!existing) throw httpError(404, 'NOT_FOUND', 'Study session not found.');

    const changes = {};
    if (input.title !== undefined) changes.title = cleanText(input.title, 150, 'Session title', { required: true });
    if (input.objective !== undefined) changes.objective = cleanText(input.objective, 500, 'Objective');
    if (input.notes !== undefined) changes.notes = cleanText(input.notes, 2000, 'Notes');
    if (input.reminderMinutes !== undefined) {
      const minutes = Number(input.reminderMinutes);
      changes.reminderMinutes = Number.isFinite(minutes)
        ? Math.min(10080, Math.max(0, Math.round(minutes)))
        : 30;
    }
    if (input.status !== undefined) {
      if (!['PENDING', 'CANCELLED', 'COMPLETED'].includes(input.status)) {
        throw httpError(400, 'VALIDATION_ERROR', 'Unknown session status.');
      }
      changes.status = input.status;
      changes.completedAt = input.status === 'COMPLETED' ? new Date().toISOString() : null;
    }

    let slotChanged = false;
    if (input.studyDate !== undefined) {
      changes.studyDate = requireIsoDate(input.studyDate, 'Study date');
      slotChanged = true;
    }
    if (input.startTime !== undefined) {
      changes.startTime = normalizeTime(input.startTime, 'Start time');
      slotChanged = true;
    }
    if (input.endTime !== undefined) {
      changes.endTime = normalizeTime(input.endTime, 'End time');
      slotChanged = true;
    }
    if (input.courseId !== undefined || input.lessonId !== undefined) {
      const courseId = optionalUuid(input.courseId, 'Course');
      const lessonId = optionalUuid(input.lessonId, 'Lesson');
      if (lessonId) {
        const lesson = await assertLessonAccess(lessonId, userId, organizationId);
        changes.lessonId = lessonId;
        changes.courseId = lesson.courseId;
      } else {
        changes.lessonId = null;
        if (courseId) await assertCourseAccess(courseId, userId, organizationId);
        changes.courseId = courseId;
      }
    }

    const start = changes.startTime || String(existing.startTime).slice(0, 5);
    const end = changes.endTime || String(existing.endTime).slice(0, 5);
    if (timeToMinutes(end) <= timeToMinutes(start)) {
      throw httpError(400, 'VALIDATION_ERROR', 'The end time must be after the start time.');
    }
    const studyDate = changes.studyDate || isoDateOnly(existing.studyDate);
    let conflicts = [];
    if (slotChanged) {
      conflicts = await detectSessionConflicts({
        userId,
        organizationId,
        studyDate,
        startTime: start,
        endTime: end,
        excludeId: sessionId,
      });
      if (conflicts.length > 0 && input.allowConflict !== true) {
        const error = httpError(409, 'SCHEDULE_CONFLICT', 'Another study session already covers that time.');
        error.details = { conflicts };
        throw error;
      }
    }

    const updated = await learnerWorkspaceModel.updateStudySession({
      sessionId,
      learnerId: userId,
      organizationId,
      changes,
    });
    if (!updated) throw httpError(404, 'NOT_FOUND', 'Study session not found.');
    if (changes.status === 'COMPLETED') {
      await learnerEngagementService.recordActivity({ userId, organizationId, source: 'STUDY_SESSION' });
    }
    const row = await learnerWorkspaceModel.findStudySession(sessionId, userId, organizationId);
    return { session: normalizeSession(row), conflicts };
  },

  async completeSession({ userId, organizationId, sessionId }) {
    return learnerWorkspaceService.updateSession({
      userId,
      organizationId,
      sessionId,
      input: { status: 'COMPLETED' },
    });
  },

  async deleteSession({ userId, organizationId, sessionId }) {
    assertUuid(sessionId, 'Session');
    const deleted = await learnerWorkspaceModel.deleteStudySession(sessionId, userId, organizationId);
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'Study session not found.');
    return { deleted: true };
  },

  async saveWeekGoal({ userId, organizationId, weekStart, targetSessions, targetMinutes }) {
    const week = requireIsoDate(weekStart || isoDate(), 'Week start');
    const sessions = Math.min(60, Math.max(1, Math.round(Number(targetSessions) || 5)));
    const minutes = Math.min(6000, Math.max(0, Math.round(Number(targetMinutes) || 0)));
    const goal = await learnerWorkspaceModel.saveWeekGoal({
      learnerId: userId,
      organizationId,
      weekStart: week,
      targetSessions: sessions,
      targetMinutes: minutes,
    });
    return goal;
  },

  // -------------------------------------------------------------------------
  // Notes
  // -------------------------------------------------------------------------
  async listNotes({ userId, organizationId, search, courseId, lessonId, favouriteOnly }) {
    const rows = await learnerWorkspaceModel.listNotes({
      learnerId: userId,
      organizationId,
      search: cleanText(search, 120, 'Search'),
      courseId: optionalUuid(courseId, 'Course'),
      lessonId: optionalUuid(lessonId, 'Lesson'),
      favouriteOnly: favouriteOnly === true || favouriteOnly === 'true',
    });
    return rows.map(normalizeNote);
  },

  async createNote({ userId, organizationId, input }) {
    const content = cleanText(input.content, 20000, 'Note', { required: true });
    const courseId = optionalUuid(input.courseId, 'Course');
    let lessonId = optionalUuid(input.lessonId, 'Lesson');
    let resolvedCourseId = courseId;
    let lesson = null;
    if (lessonId) {
      lesson = await assertLessonAccess(lessonId, userId, organizationId);
      if (courseId && courseId !== lesson.courseId) {
        throw httpError(400, 'VALIDATION_ERROR', 'The lesson belongs to a different course.');
      }
      resolvedCourseId = lesson.courseId;
    } else if (courseId) {
      await assertCourseAccess(courseId, userId, organizationId);
    }
    let title = cleanText(input.title, 160, 'Title');
    if (!title) {
      const firstLine = content.split('\n')[0].trim();
      title = (lesson ? lesson.title + ' note' : firstLine.slice(0, 80)) || 'Untitled note';
    }
    const noteId = await learnerWorkspaceModel.insertNote({
      learnerId: userId,
      organizationId,
      courseId: resolvedCourseId,
      lessonId,
      title,
      content,
      tags: JSON.stringify(parseTags(input.tags)),
      isFavourite: input.isFavourite === true,
    });
    const row = await learnerWorkspaceModel.findNote(noteId, userId, organizationId);
    return normalizeNote(row);
  },

  async updateNote({ userId, organizationId, noteId, input }) {
    assertUuid(noteId, 'Note');
    const existing = await learnerWorkspaceModel.findNote(noteId, userId, organizationId);
    if (!existing) throw httpError(404, 'NOT_FOUND', 'Note not found.');

    if (input.updatedAt && input.force !== true) {
      const expected = new Date(input.updatedAt).getTime();
      const actual = new Date(existing.updatedAt).getTime();
      if (Number.isFinite(expected) && Math.abs(actual - expected) > 1500) {
        const error = httpError(
          409,
          'NOTE_CONFLICT',
          'This note changed on another device. Review both versions before saving.'
        );
        error.details = { serverNote: normalizeNote(existing) };
        throw error;
      }
    }

    const changes = {};
    if (input.title !== undefined) {
      const title = cleanText(input.title, 160, 'Title');
      changes.title = title || 'Untitled note';
    }
    if (input.content !== undefined) {
      changes.content = cleanText(input.content, 20000, 'Note', { required: true });
    }
    if (input.tags !== undefined) changes.tags = JSON.stringify(parseTags(input.tags));
    if (input.isFavourite !== undefined) changes.isFavourite = input.isFavourite === true;
    if (input.lessonId !== undefined || input.courseId !== undefined) {
      const courseId = optionalUuid(input.courseId, 'Course');
      const lessonId = optionalUuid(input.lessonId, 'Lesson');
      if (lessonId) {
        const lesson = await assertLessonAccess(lessonId, userId, organizationId);
        changes.lessonId = lessonId;
        changes.courseId = lesson.courseId;
      } else {
        changes.lessonId = null;
        if (courseId) await assertCourseAccess(courseId, userId, organizationId);
        changes.courseId = courseId;
      }
    }
    if (Object.keys(changes).length === 0) {
      return normalizeNote(existing);
    }
    await learnerWorkspaceModel.updateNote({ noteId, learnerId: userId, organizationId, changes });
    const row = await learnerWorkspaceModel.findNote(noteId, userId, organizationId);
    return normalizeNote(row);
  },

  async deleteNote({ userId, organizationId, noteId }) {
    assertUuid(noteId, 'Note');
    const deleted = await learnerWorkspaceModel.deleteNote(noteId, userId, organizationId);
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'Note not found.');
    return { deleted: true };
  },

  // -------------------------------------------------------------------------
  // Bookmarks
  // -------------------------------------------------------------------------
  async listBookmarks({ userId, organizationId, bookmarkType, search }) {
    const type = BOOKMARK_TYPES.includes(bookmarkType) ? bookmarkType : null;
    const rows = await learnerWorkspaceModel.listBookmarks({
      learnerId: userId,
      organizationId,
      bookmarkType: type,
      search: cleanText(search, 120, 'Search'),
    });
    return rows.map(normalizeBookmark);
  },

  async createBookmark({ userId, organizationId, input }) {
    const bookmarkType = String(input.bookmarkType || '').toUpperCase();
    if (!BOOKMARK_TYPES.includes(bookmarkType)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Choose a course, lesson or resource to save.');
    }
    let courseId = null;
    let lessonId = null;
    let resourceId = null;
    let resourceUrl = null;
    let title = null;
    let targetKey = null;
    let note = cleanText(input.note, 500, 'Note');

    if (bookmarkType === 'COURSE') {
      const id = assertUuid(input.courseId, 'Course');
      const course = await assertCourseAccess(id, userId, organizationId);
      courseId = course.id;
      title = course.title;
      targetKey = 'COURSE:' + course.id;
    } else if (bookmarkType === 'LESSON') {
      const id = assertUuid(input.lessonId, 'Lesson');
      const lesson = await assertLessonAccess(id, userId, organizationId);
      lessonId = lesson.id;
      courseId = lesson.courseId;
      title = lesson.title;
      targetKey = 'LESSON:' + lesson.id;
    } else {
      const lesson = await assertLessonAccess(
        assertUuid(input.lessonId, 'Lesson'),
        userId,
        organizationId
      );
      lessonId = lesson.id;
      courseId = lesson.courseId;
      resourceId = optionalUuid(input.resourceId, 'Resource');
      const rawUrl = cleanText(input.resourceUrl, 1000, 'Resource URL');
      if (resourceId) {
        const resource = await learnerWorkspaceModel.findLessonResource(
          resourceId,
          lesson.id,
          organizationId
        );
        if (!resource) throw httpError(404, 'NOT_FOUND', 'That resource is not part of this lesson.');
        resourceUrl = resource.url;
        title = resource.title;
      } else {
        if (!rawUrl || !/^(https?:\/\/|\/)/i.test(rawUrl)) {
          throw httpError(400, 'VALIDATION_ERROR', 'Provide a link from this lesson to save.');
        }
        resourceUrl = rawUrl;
        title = cleanText(input.title, 200, 'Title') || 'Saved resource';
      }
      targetKey =
        'RESOURCE:' +
        lesson.id +
        ':' +
        createHash('sha1').update(resourceId || resourceUrl).digest('hex');
    }

    const bookmarkId = await learnerWorkspaceModel.insertBookmark({
      learnerId: userId,
      organizationId,
      bookmarkType,
      targetKey,
      courseId,
      lessonId,
      resourceId,
      resourceUrl,
      title,
      note,
      timestampSeconds: null,
    });
    const rows = await learnerWorkspaceModel.listBookmarks({ learnerId: userId, organizationId });
    const saved = rows.find((row) => row.id === bookmarkId);
    return normalizeBookmark(saved);
  },

  async deleteBookmark({ userId, organizationId, bookmarkId }) {
    assertUuid(bookmarkId, 'Bookmark');
    const deleted = await learnerWorkspaceModel.deleteBookmark(bookmarkId, userId, organizationId);
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'Bookmark not found.');
    return { deleted: true };
  },

  // -------------------------------------------------------------------------
  // Calendar
  // -------------------------------------------------------------------------
  async getCalendar({ userId, organizationId, from, to }) {
    const start = requireIsoDate(from || isoDate(), 'From date');
    const end = requireIsoDate(to || addDays(start, 34), 'To date');
    if (daysBetween(start, end) > 90 || daysBetween(start, end) < 0) {
      throw httpError(400, 'VALIDATION_ERROR', 'Choose a date range of 90 days or fewer.');
    }
    const [sessionRows, assessmentRows, assignmentRows] = await Promise.all([
      learnerWorkspaceModel.listStudySessions({ learnerId: userId, organizationId, from: start, to: end }),
      learnerWorkspaceModel.listAssessmentEvents(userId, organizationId, start, end + 'T23:59:59.999Z'),
      learnerWorkspaceModel.listAssignmentEvents(userId, organizationId, start, end + 'T23:59:59.999Z'),
    ]);

    const sessions = sessionRows.map(normalizeSession);
    const events = [];
    for (const session of sessions) {
      events.push({
        id: session.id,
        kind: 'SESSION',
        date: session.studyDate,
        title: session.title,
        subtitle: session.courseTitle || 'Study session',
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
        link: '/learner/study-planner',
        isOverdue: session.isOverdue,
      });
    }
    for (const assessment of assessmentRows) {
      events.push({
        id: assessment.id,
        kind: 'ASSESSMENT',
        date: isoDateOnly(assessment.dueAt),
        title: assessment.title,
        subtitle: assessment.courseTitle,
        startTime: null,
        endTime: null,
        status: 'DUE',
        link: '/learner/assessments/' + assessment.id,
        isOverdue: new Date(assessment.dueAt).getTime() < Date.now(),
      });
    }
    for (const assignment of assignmentRows) {
      events.push({
        id: assignment.id,
        kind: 'ASSIGNMENT',
        date: isoDateOnly(assignment.dueAt),
        title: assignment.title,
        subtitle: assignment.courseTitle,
        startTime: null,
        endTime: null,
        status: 'DUE',
        link: '/learner/courses/' + assignment.courseId,
        isOverdue: new Date(assignment.dueAt).getTime() < Date.now(),
      });
    }
    events.sort((a, b) => (a.date + (a.startTime || '')).localeCompare(b.date + (b.startTime || '')));
    return { from: start, to: end, events, sessions, summary: summarizeSessions(sessions) };
  },

  async listSessionsForLesson({ userId, organizationId, lessonId }) {
    assertUuid(lessonId, 'Lesson');
    const rows = await learnerWorkspaceModel.listStudySessions({
      learnerId: userId,
      organizationId,
      from: addDays(isoDate(), -30),
      to: addDays(isoDate(), 365),
    });
    return rows
      .map(normalizeSession)
      .filter((session) => session.lessonId === lessonId);
  },
};

export { parseTags, sessionDuration };
