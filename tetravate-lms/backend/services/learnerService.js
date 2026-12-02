import { config } from '../config/env.js';
import { learnerModel } from '../models/learnerModel.js';
import { aiService } from './aiService.js';
import { learnerEngagementService } from './learnerEngagementService.js';

function httpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function optionalUuid(value, label) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw httpError(400, 'VALIDATION_ERROR', label + ' must be a valid identifier.');
  }
  return value;
}

const AI_SURFACES = new Set([
  'dashboard',
  'courses',
  'course',
  'lesson',
  'assessment',
  'progress',
  'recommendations',
  'assistant',
]);

function num(value) {
  if (value === null || value === undefined) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round(value) {
  return Math.round(num(value) * 100) / 100;
}

function toDate(value) {
  return value ? new Date(value) : null;
}

function sanitizeQuestion(question) {
  return {
    id: question.id,
    questionText: question.questionText,
    questionType: question.questionType,
    options: Array.isArray(question.options) ? question.options : [],
    points: num(question.points),
    position: question.position,
  };
}

function mapCourse(row, continueMap, lastMap) {
  const lessonCount = num(row.lessonCount);
  const completedLessons = num(row.completedLessons);
  const progress = lessonCount > 0 ? round((completedLessons / lessonCount) * 100) : 0;
  const next = continueMap.get(row.id) || null;
  const last = lastMap.get(row.id) || null;
  const isCompleted = lessonCount > 0 && progress >= 100;

  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    category: row.category || 'General',
    duration: row.duration || null,
    level: row.level || null,
    courseStatus: row.status,
    isAvailable: row.status === 'PUBLISHED',
    instructor: row.instructor || 'Instructor',
    progress,
    enrolledAt: row.enrolledAt || null,
    lastAccessedAt: row.lastAccessedAt || null,
    completedAt: isCompleted ? row.lastCompletedAt || null : null,
    lessonCount,
    completedLessons,
    lastLesson: last ? { id: last.lessonId, title: last.lessonTitle } : null,
    nextLesson: next ? { id: next.lessonId, title: next.lessonTitle } : null,
    continueLessonId: next ? next.lessonId : last ? last.lessonId : null,
    isCompleted,
    learningStatus: isCompleted
      ? 'COMPLETED'
      : row.lastAccessedAt
        ? 'IN_PROGRESS'
        : 'NOT_STARTED',
  };
}

function mapAssessment(row) {
  const now = Date.now();
  const availableFrom = toDate(row.availableFrom);
  const dueAt = toDate(row.dueAt);
  const attemptsUsed = num(row.attemptsUsed);
  const maxAttempts = row.maxAttempts === null || row.maxAttempts === undefined ? null : num(row.maxAttempts);
  const activeAttemptId = row.activeAttemptId || null;
  const bestScore = row.bestScore === null || row.bestScore === undefined ? null : round(row.bestScore);
  const passed = row.passed === true;
  const questionCount = num(row.questionCount);
  const isAvailable =
    (!availableFrom || availableFrom.getTime() <= now) && (!dueAt || dueAt.getTime() >= now);
  const canAttempt =
    isAvailable &&
    !activeAttemptId &&
    questionCount > 0 &&
    (maxAttempts === null || attemptsUsed < maxAttempts);

  return {
    id: row.id,
    title: row.title,
    instructions: row.instructions || '',
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    durationMinutes: row.durationMinutes === null || row.durationMinutes === undefined
      ? null
      : num(row.durationMinutes),
    passingScore: round(row.passingScore),
    maxAttempts,
    questionCount,
    availableFrom,
    dueAt,
    attemptsUsed,
    bestScore,
    passed: attemptsUsed > 0 ? passed : null,
    activeAttemptId,
    isAvailable,
    canAttempt,
    learningStatus: activeAttemptId
      ? 'IN_PROGRESS'
      : attemptsUsed > 0
        ? passed
          ? 'PASSED'
          : 'NOT_PASSED'
        : 'NOT_STARTED',
  };
}

function mapAttemptSummary(row) {
  return {
    id: row.id,
    status: row.status,
    startedAt: row.startedAt,
    submittedAt: row.submittedAt || null,
    expiresAt: row.expiresAt || null,
    score: row.score === null || row.score === undefined ? null : round(row.score),
    passed: row.passed === null || row.passed === undefined ? null : row.passed === true,
  };
}

function shapeCurriculum(modules, lessons) {
  const lessonsByModule = new Map();
  for (const lesson of lessons) {
    const list = lessonsByModule.get(lesson.moduleId) || [];
    list.push({
      id: lesson.id,
      title: lesson.title,
      contentType: lesson.contentType,
      estimatedMinutes: lesson.estimatedMinutes,
      position: lesson.position,
      isCompleted: lesson.isCompleted === true,
    });
    lessonsByModule.set(lesson.moduleId, list);
  }

  return modules.map((module) => {
    const moduleLessons = lessonsByModule.get(module.id) || [];
    return {
      id: module.id,
      title: module.title,
      description: module.description || '',
      position: module.position,
      lessonCount: moduleLessons.length,
      completedLessons: moduleLessons.filter((lesson) => lesson.isCompleted).length,
      lessons: moduleLessons,
    };
  });
}

function mapActivity(row) {
  const base = row.courseId ? '/learner/courses/' + row.courseId : '/learner/dashboard';
  let link = base;
  if (row.type === 'LESSON_COMPLETED' && row.referenceId && row.courseId) {
    link = '/learner/courses/' + row.courseId + '/learn/' + row.referenceId;
  } else if (row.type === 'ASSESSMENT_SUBMITTED' && row.referenceId) {
    link = '/learner/assessments/' + row.referenceId;
  }

  return {
    id: row.id,
    type: row.type,
    title: row.title,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    occurredAt: row.occurredAt,
    link,
  };
}

function buildRecommendations(courses, assessments) {
  const items = [];

  for (const course of courses) {
    if (!course.isCompleted && course.lessonCount > 0) {
      const lesson = course.nextLesson || course.lastLesson;
      if (lesson) {
        const started = Boolean(course.lastAccessedAt) || course.progress > 0;
        items.push({
          id: 'lesson-' + lesson.id,
          type: started ? 'LESSON' : 'START',
          title: (started ? 'Continue: ' : 'Start: ') + lesson.title,
          reason: started
            ? 'You have completed ' + course.completedLessons + ' of ' + course.lessonCount +
              ' lessons in ' + course.title + '. This is your next incomplete lesson.'
            : 'You are enrolled in ' + course.title + ' but have not opened a lesson yet. Begin with the first lesson in the curriculum.',
          courseId: course.id,
          courseTitle: course.title,
          lessonId: lesson.id,
          assessmentId: null,
          link: '/learner/courses/' + course.id + '/learn/' + lesson.id,
          priority: started ? 1 : 3,
        });
      }
    }
  }

  for (const assessment of assessments) {
    if (assessment.attemptsUsed > 0 && assessment.passed === false && assessment.bestScore !== null) {
      const relatedCourse = courses.find((course) => course.id === assessment.courseId);
      const revisionLesson = relatedCourse?.nextLesson || relatedCourse?.lastLesson || null;
      const canRetry = assessment.canAttempt === true;
      items.push({
        id: 'assessment-' + assessment.id,
        type: 'REVISION',
        title: 'Revise ' + assessment.courseTitle,
        reason:
          'Your best score on ' + assessment.title + ' is ' + assessment.bestScore + '%, which is below the ' +
          assessment.passingScore + '% pass mark. ' +
          (canRetry
            ? 'Review the course material before your next attempt.'
            : 'Review the course material to strengthen this topic.'),
        courseId: assessment.courseId,
        courseTitle: assessment.courseTitle,
        lessonId: revisionLesson ? revisionLesson.id : null,
        assessmentId: assessment.id,
        actionLabel: revisionLesson ? 'Review course material' : canRetry ? 'Open assessment' : 'Open course',
        link: revisionLesson
          ? '/learner/courses/' + assessment.courseId + '/learn/' + revisionLesson.id
          : canRetry
            ? '/learner/assessments/' + assessment.id
            : '/learner/courses/' + assessment.courseId,
        priority: 2,
      });
    }
  }

  return items
    .sort((a, b) => a.priority - b.priority || a.courseTitle.localeCompare(b.courseTitle))
    .slice(0, 8);
}

function toValidDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Builds a real six-month completion history from lesson_progress timestamps.
// Months with no completions are genuine zeroes, not estimates.
function buildMonthlyLessonHistory(rows, months = 6) {
  const now = new Date();
  const buckets = [];
  const indexByKey = new Map();

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
    const bucket = {
      month: key,
      label: date.toLocaleDateString('en-US', { month: 'short' }),
      year: date.getFullYear(),
      lessonsCompleted: 0,
    };
    buckets.push(bucket);
    indexByKey.set(key, bucket);
  }

  for (const row of rows) {
    const date = toValidDate(row.completedAt);
    if (!date) continue;
    const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
    const bucket = indexByKey.get(key);
    if (bucket) bucket.lessonsCompleted += 1;
  }

  return buckets;
}

export const learnerService = {
  async listCourses(userId, organizationId) {
    await learnerModel.syncInstructorLessons(userId, organizationId);
    const [rows, continueRows, lastRows] = await Promise.all([
      learnerModel.listEnrolledCourses(userId, organizationId),
      learnerModel.listContinueLessons(userId, organizationId),
      learnerModel.listLastLessons(userId, organizationId),
    ]);

    const continueMap = new Map(continueRows.map((row) => [row.courseId, row]));
    const lastMap = new Map(lastRows.map((row) => [row.courseId, row]));
    return rows.map((row) => mapCourse(row, continueMap, lastMap));
  },

  async listCourseCatalog(userId, organizationId) {
    const rows = await learnerModel.listAvailableCourses(userId, organizationId);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description || '',
      category: row.category || 'General',
      duration: row.duration || null,
      level: row.level || null,
      instructor: row.instructor || 'Instructor',
      lessonCount: num(row.lessonCount),
      assessmentCount: num(row.assessmentCount),
      courseStatus: row.status,
    }));
  },

  async getCourse(userId, organizationId, courseId) {
    const enrollment = await learnerModel.findEnrollment(userId, courseId, organizationId);
    if (!enrollment) {
      throw httpError(403, 'COURSE_ACCESS_DENIED', 'You are not enrolled in this course.');
    }

    await learnerModel.syncInstructorLessons(userId, organizationId);

    const [modules, lessons, assessmentCount, certificate, nextLesson, lastRows] = await Promise.all([
      learnerModel.getCourseModules(courseId, organizationId),
      learnerModel.getCourseLessons(courseId, userId, organizationId),
      learnerModel.countCourseAssessments(courseId, organizationId),
      learnerModel.findCertificateForCourse(userId, courseId, organizationId),
      learnerModel.findNextIncompleteLesson(courseId, userId, organizationId),
      learnerModel.listLastLessons(userId, organizationId),
    ]);

    const last = lastRows.find((row) => row.courseId === courseId) || null;
    const shapedModules = shapeCurriculum(modules, lessons);

    const lessonCount = lessons.length;
    const completedLessons = lessons.filter((lesson) => lesson.isCompleted).length;
    const progress = lessonCount > 0 ? round((completedLessons / lessonCount) * 100) : 0;

    return {
      course: {
        id: enrollment.courseId,
        title: enrollment.courseTitle,
        description: enrollment.description || '',
        category: enrollment.category || 'General',
        duration: enrollment.duration,
        level: enrollment.level,
        courseStatus: enrollment.courseStatus,
        instructor: enrollment.instructor || 'Instructor',
        enrolledAt: enrollment.enrolledAt,
        progress,
        lessonCount,
        completedLessons,
        isCompleted: lessonCount > 0 && completedLessons === lessonCount,
        isAvailable: enrollment.courseStatus === 'PUBLISHED',
        completedAt: certificate?.issuedAt || null,
        lastLesson: last ? { id: last.lessonId, title: last.lessonTitle } : null,
        nextLesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title } : null,
        continueLessonId: nextLesson ? nextLesson.id : last ? last.lessonId : null,
      },
      modules: shapedModules,
      assessmentCount,
      certificate: certificate || null,
    };
  },

  async getLesson(userId, organizationId, lessonId) {
    await learnerModel.syncInstructorLessons(userId, organizationId);
    const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
    if (!lesson) {
      throw httpError(404, 'LESSON_NOT_FOUND', 'This lesson was not found or is not available to you.');
    }

    const [resources, instructorResources, sequence, modules, courseLessons] = await Promise.all([
      learnerModel.listLessonResources(lessonId, organizationId),
      learnerModel.listInstructorLessonResources(lessonId, lesson.courseId, organizationId),
      learnerModel.listLessonSequence(lesson.courseId, userId, organizationId),
      learnerModel.getCourseModules(lesson.courseId, organizationId),
      learnerModel.getCourseLessons(lesson.courseId, userId, organizationId),
    ]);
    const resourceIds = new Set(resources.map((resource) => resource.id));
    const allResources = resources.concat(
      instructorResources.filter((resource) => !resourceIds.has(resource.id))
    );

    await learnerModel.touchLessonProgress({
      userId,
      lessonId,
      courseId: lesson.courseId,
      organizationId,
      positionSeconds: 0,
    });

    const index = sequence.findIndex((row) => row.id === lessonId);
    const previous = index > 0 ? sequence[index - 1] : null;
    const next = index >= 0 && index < sequence.length - 1 ? sequence[index + 1] : null;
    const completedLessons = sequence.filter((row) => row.isCompleted).length;
    const lessonCount = sequence.length;

    return {
      lesson: {
        id: lesson.id,
        title: lesson.title,
        description: lesson.description || '',
        contentType: lesson.contentType,
        contentUrl: lesson.contentUrl || null,
        contentText: lesson.contentText || null,
 transcript: lesson.transcript || null,
        estimatedMinutes: lesson.estimatedMinutes,
        position: lesson.position,
        module: { id: lesson.moduleId, title: lesson.moduleTitle },
        course: {
          id: lesson.courseId,
          title: lesson.courseTitle,
          modules: shapeCurriculum(modules, courseLessons),
        },
        resources: allResources,
        isCompleted: lesson.progressStatus === 'COMPLETED',
        lastPositionSeconds: num(lesson.lastPositionSeconds),
        completedAt: lesson.completedAt || null,
      },
      navigation: {
        previous: previous ? { id: previous.id, title: previous.title } : null,
        next: next ? { id: next.id, title: next.title } : null,
        completedLessons,
        lessonCount,
        progress: lessonCount > 0 ? round((completedLessons / lessonCount) * 100) : 0,
      },
    };
  },

  async completeLesson(userId, organizationId, lessonId) {
    await learnerModel.syncInstructorLessons(userId, organizationId);
    const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
    if (!lesson) {
      throw httpError(404, 'LESSON_NOT_FOUND', 'This lesson was not found or is not available to you.');
    }

    await learnerModel.completeLesson({
      userId,
      lessonId,
      courseId: lesson.courseId,
      organizationId,
    });

    const progress = await learnerModel.recalculateCourseProgress(userId, lesson.courseId, organizationId);
    // Streak days and achievement badges come from real completion events. A
 // bookkeeping failure is logged inside recordActivity and never blocks the
 // completion the learner just earned.
 await learnerEngagementService.recordActivity({
 userId,
 organizationId,
 source: 'LESSON',
 });
 let certificate = null;
    if (progress && num(progress.lessonCount) > 0 && num(progress.progress) >= 100) {
      certificate = await learnerModel.issueCertificate({
        userId,
        courseId: lesson.courseId,
        organizationId,
      });
    }

    return {
      lessonId,
      isCompleted: true,
      progress: round(progress?.progress),
      completedLessons: num(progress?.completedLessons),
      lessonCount: num(progress?.lessonCount),
      certificateIssued: Boolean(certificate),
    };
  },

  async saveLessonPosition(userId, organizationId, lessonId, positionSeconds) {
    await learnerModel.syncInstructorLessons(userId, organizationId);
    const lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
    if (!lesson) {
      throw httpError(404, 'LESSON_NOT_FOUND', 'This lesson was not found or is not available to you.');
    }

    const saved = await learnerModel.saveLessonPosition({
      userId,
      lessonId,
      courseId: lesson.courseId,
      organizationId,
      positionSeconds,
    });

    return { lessonId, lastPositionSeconds: num(saved?.lastPositionSeconds) };
  },

  // Finalizes timed attempts whose deadline passed while the learner was away.
  // This keeps "in progress", attempt history and upcoming work accurate.
  async finalizeExpiredAttempts(userId, organizationId) {
    const rows = await learnerModel.listExpiredAttempts(userId, organizationId);
    for (const row of rows) {
      try {
        await learnerModel.submitAttempt({
          attemptId: row.id,
          userId,
          organizationId,
          answers: [],
        });
      } catch (error) {
        // A concurrent submission may have finalized the same attempt first.
        if (error.code !== 'ATTEMPT_ALREADY_SUBMITTED' && error.code !== 'ATTEMPT_NOT_FOUND') {
          throw error;
        }
      }
    }
  },

  async listAssessments(userId, organizationId) {
    await this.finalizeExpiredAttempts(userId, organizationId);
    const rows = await learnerModel.listAssessments(userId, organizationId);
    return rows.map(mapAssessment);
  },

  async getAssessment(userId, organizationId, assessmentId) {
    await this.finalizeExpiredAttempts(userId, organizationId);
    const row = await learnerModel.findAssessmentForLearner(assessmentId, userId, organizationId);
    if (!row) {
      throw httpError(403, 'ASSESSMENT_ACCESS_DENIED', 'You do not have access to this assessment.');
    }

    let activeAttempt = await learnerModel.findActiveAttempt(assessmentId, userId, organizationId);
    if (
      activeAttempt &&
      activeAttempt.expiresAt &&
      new Date(activeAttempt.expiresAt).getTime() <= Date.now()
    ) {
      await learnerModel.submitAttempt({ attemptId: activeAttempt.id, userId, organizationId, answers: [] });
      activeAttempt = null;
    }

    const [questions, attempts] = await Promise.all([
      learnerModel.listQuestions(assessmentId, organizationId),
      learnerModel.listAttempts(assessmentId, userId, organizationId),
    ]);

    const submitted = attempts.filter((attempt) => attempt.status === 'SUBMITTED');
    const bestScore = submitted.length
      ? Math.max(...submitted.map((attempt) => num(attempt.score)))
      : null;

    const assessment = mapAssessment({
      ...row,
      attemptsUsed: submitted.length,
      bestScore,
      passed: submitted.some((attempt) => attempt.passed === true),
      activeAttemptId: activeAttempt ? activeAttempt.id : null,
    });

    return {
      assessment,
      questions: activeAttempt ? questions.map(sanitizeQuestion) : [],
      activeAttempt: activeAttempt
        ? {
            id: activeAttempt.id,
            startedAt: activeAttempt.startedAt,
            expiresAt: activeAttempt.expiresAt,
          }
        : null,
      attempts: attempts.map(mapAttemptSummary),
    };
  },

  async startAttempt(userId, organizationId, assessmentId) {
    await this.finalizeExpiredAttempts(userId, organizationId);
    const row = await learnerModel.findAssessmentForLearner(assessmentId, userId, organizationId);
    if (!row) {
      throw httpError(403, 'ASSESSMENT_ACCESS_DENIED', 'You do not have access to this assessment.');
    }

    const now = Date.now();
    if (row.availableFrom && new Date(row.availableFrom).getTime() > now) {
      throw httpError(409, 'ASSESSMENT_NOT_OPEN', 'This assessment is not open yet.');
    }
    if (row.dueAt && new Date(row.dueAt).getTime() < now) {
      throw httpError(409, 'ASSESSMENT_CLOSED', 'The due date for this assessment has passed.');
    }

    const questions = await learnerModel.listQuestions(assessmentId, organizationId);
    if (questions.length === 0) {
      throw httpError(409, 'NO_QUESTIONS', 'This assessment does not contain any questions yet.');
    }

    let activeAttempt = await learnerModel.findActiveAttempt(assessmentId, userId, organizationId);
    if (activeAttempt && activeAttempt.expiresAt && new Date(activeAttempt.expiresAt).getTime() <= now) {
      await learnerModel.submitAttempt({ attemptId: activeAttempt.id, userId, organizationId, answers: [] });
      activeAttempt = null;
    }

    if (activeAttempt) {
      return {
        attempt: {
          id: activeAttempt.id,
          startedAt: activeAttempt.startedAt,
          expiresAt: activeAttempt.expiresAt,
        },
        assessment: mapAssessment({ ...row, activeAttemptId: activeAttempt.id }),
        questions: questions.map(sanitizeQuestion),
        resumed: true,
      };
    }

    const attempts = await learnerModel.listAttempts(assessmentId, userId, organizationId);
    const submittedCount = attempts.filter((attempt) => attempt.status === 'SUBMITTED').length;
    const maxAttempts = row.maxAttempts === null || row.maxAttempts === undefined ? null : num(row.maxAttempts);
    if (maxAttempts !== null && submittedCount >= maxAttempts) {
      throw httpError(
        409,
        'ATTEMPT_LIMIT_REACHED',
        'You have used all ' + maxAttempts + ' attempts for this assessment.'
      );
    }

    let attempt;
    try {
      attempt = await learnerModel.createAttempt({
        assessmentId,
        userId,
        organizationId,
        durationMinutes: row.durationMinutes,
      });
    } catch (error) {
      if (error.code === '23505') {
        attempt = await learnerModel.findActiveAttempt(assessmentId, userId, organizationId);
      } else {
        throw error;
      }
    }

    const attemptsNow = await learnerModel.listAttempts(assessmentId, userId, organizationId);
    const submittedNow = attemptsNow.filter((entry) => entry.status === 'SUBMITTED');

    return {
      attempt: {
        id: attempt.id,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
      },
      assessment: mapAssessment({
        ...row,
        attemptsUsed: submittedNow.length,
        bestScore: submittedNow.length ? Math.max(...submittedNow.map((entry) => num(entry.score))) : null,
        passed: submittedNow.some((entry) => entry.passed === true),
        activeAttemptId: attempt.id,
      }),
      questions: questions.map(sanitizeQuestion),
      resumed: false,
    };
  },

  async getAttemptResult(userId, organizationId, assessmentId, attemptId) {
    // Finalize from the database clock first. The Node clock may differ from
    // PostgreSQL, so it is never used to decide whether an attempt expired.
    await this.finalizeExpiredAttempts(userId, organizationId);
    const attempt = await learnerModel.findAttempt(attemptId, userId, organizationId);
    if (!attempt || attempt.assessmentId !== assessmentId) {
      throw httpError(404, 'ATTEMPT_NOT_FOUND', 'Assessment attempt not found.');
    }
    if (attempt.status !== 'SUBMITTED') {
      throw httpError(409, 'ATTEMPT_IN_PROGRESS', 'This attempt has not been submitted yet.');
    }

    return this.buildAttemptReview(attempt);
  },

  async buildAttemptReview(attempt) {
    const [questions, answers] = await Promise.all([
      learnerModel.listQuestions(attempt.assessmentId, attempt.organizationId),
      learnerModel.listAttemptAnswers(attempt.id),
    ]);

    const answerMap = new Map(answers.map((answer) => [String(answer.questionId), answer]));

    const submittedAfterDeadline =
      attempt.expiresAt &&
      attempt.submittedAt &&
      new Date(attempt.submittedAt).getTime() >= new Date(attempt.expiresAt).getTime();

    return {
      // Derived from stored timestamps, not the browser clock: a review opened
      // later still shows whether this attempt was finalized after its deadline.
      expired: Boolean(submittedAfterDeadline),
      attempt: {
        id: attempt.id,
        assessmentId: attempt.assessmentId,
        status: attempt.status,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        score: round(attempt.score),
        passed: attempt.passed === true,
        earnedPoints: round(attempt.earnedPoints),
        totalPoints: round(attempt.totalPoints),
        passingScore: round(attempt.passingScore),
      },
      assessment: {
        id: attempt.assessmentId,
        title: attempt.assessmentTitle,
        courseId: attempt.courseId,
        courseTitle: attempt.courseTitle,
      },
      questions: questions.map((question) => {
        const answer = answerMap.get(String(question.id));
        return {
          ...question,
          options: Array.isArray(question.options) ? question.options : [],
          correctOptionIndex: question.correctOptionIndex,
          selectedOptionIndex: answer ? answer.selectedOptionIndex : null,
          isCorrect: answer ? answer.isCorrect === true : false,
          pointsAwarded: answer ? num(answer.pointsAwarded) : 0,
        };
      }),
    };
  },

  async submitAttempt(userId, organizationId, assessmentId, attemptId, answers) {
    const attempt = await learnerModel.findAttempt(attemptId, userId, organizationId);
    if (!attempt || attempt.assessmentId !== assessmentId) {
      throw httpError(404, 'ATTEMPT_NOT_FOUND', 'Assessment attempt not found.');
    }
    if (attempt.status === 'SUBMITTED') {
      throw httpError(409, 'ATTEMPT_ALREADY_SUBMITTED', 'This attempt has already been submitted.');
    }

    const normalizedAnswers = Array.isArray(answers)
      ? answers
          .filter((answer) => answer && typeof answer.questionId === 'string')
          .slice(0, 200)
          .map((answer) => {
            const raw = answer.selectedOptionIndex;
            const selectedOptionIndex =
              raw === null || raw === undefined || raw === '' ? null : Number(raw);
            return {
              questionId: answer.questionId,
              selectedOptionIndex:
                selectedOptionIndex !== null && Number.isInteger(selectedOptionIndex) && selectedOptionIndex >= 0
                  ? selectedOptionIndex
                  : null,
            };
          })
      : [];

    const submission = await learnerModel.submitAttempt({
      attemptId,
      userId,
      organizationId,
      answers: normalizedAnswers,
    });

    const submitted = await learnerModel.findAttempt(attemptId, userId, organizationId);
    const review = await this.buildAttemptReview(submitted);
 if (!submission.expired) {
 await learnerEngagementService.recordActivity({
 userId,
 organizationId,
 source: 'ASSESSMENT',
 });
 }
    return {
      ...review,
      // True when the server deadline had already passed and late answers were
      // discarded. The attempt is graded only from what was accepted in time.
      expired: submission.expired === true,
      serverExpiresAt: submission.expiresAt || null,
    };
  },

  async getDashboard(userId, organizationId) {
    // Finalize before reading activity/history so an attempt that expired while
    // the learner was away is represented consistently on the first load.
    await this.finalizeExpiredAttempts(userId, organizationId);
    const [courses, assessments, activity, notificationRows, unreadCount] = await Promise.all([
      this.listCourses(userId, organizationId),
      this.listAssessments(userId, organizationId),
      learnerModel.listRecentActivity(userId, organizationId, 6),
      learnerModel.listNotifications(userId, organizationId, false),
      learnerModel.countUnreadNotifications(userId, organizationId),
    ]);

    const totalLessons = courses.reduce((sum, course) => sum + course.lessonCount, 0);
    const completedLessons = courses.reduce((sum, course) => sum + course.completedLessons, 0);
    const overallProgress = totalLessons > 0 ? round((completedLessons / totalLessons) * 100) : 0;
    const completedCourses = courses.filter((course) => course.isCompleted).length;

    const inProgressCourses = courses.filter(
      (course) => !course.isCompleted && course.lessonCount > 0 && course.isAvailable !== false
    );
    const candidates = [...inProgressCourses].sort((a, b) => {
      const aTime = a.lastAccessedAt ? new Date(a.lastAccessedAt).getTime() : 0;
      const bTime = b.lastAccessedAt ? new Date(b.lastAccessedAt).getTime() : 0;
      return bTime - aTime;
    });
    const activeCourse = candidates[0] || null;

    const now = Date.now();
    const upcoming = assessments
      .filter(
        (assessment) =>
          assessment.dueAt &&
          new Date(assessment.dueAt).getTime() >= now &&
          assessment.passed !== true &&
          (assessment.activeAttemptId || assessment.canAttempt)
      )
      .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
      .slice(0, 5);

    return {
      summary: {
        enrolledCourses: courses.length,
        inProgressCourses: courses.filter((course) => course.learningStatus === 'IN_PROGRESS').length,
        completedCourses,
        overallProgress,
        lessonsCompleted: completedLessons,
        totalLessons,
      },
      continueLearning: activeCourse
        ? {
            courseId: activeCourse.id,
            courseTitle: activeCourse.title,
            category: activeCourse.category,
            instructor: activeCourse.instructor,
            progress: activeCourse.progress,
            lessonCount: activeCourse.lessonCount,
            completedLessons: activeCourse.completedLessons,
            lastAccessedAt: activeCourse.lastAccessedAt,
            lastLesson: activeCourse.lastLesson,
            nextLesson: activeCourse.nextLesson,
            lessonId: activeCourse.continueLessonId,
          }
        : null,
      recentCourses: courses.slice(0, 4),
      upcomingAssessments: upcoming,
      recentActivity: activity.map(mapActivity),
      recommendations: buildRecommendations(courses, assessments).slice(0, 3),
      notifications: {
        unreadCount,
        items: notificationRows.slice(0, 3),
      },
    };
  },

  async getProgress(userId, organizationId) {
    await this.finalizeExpiredAttempts(userId, organizationId);
    const [courses, assessments, activity, completionRows, attemptRows] = await Promise.all([
      this.listCourses(userId, organizationId),
      this.listAssessments(userId, organizationId),
      learnerModel.listRecentActivity(userId, organizationId, 15),
      learnerModel.listLessonCompletionHistory(userId, organizationId),
      learnerModel.listAttemptHistory(userId, organizationId, 10),
    ]);

    const totalLessons = courses.reduce((sum, course) => sum + course.lessonCount, 0);
    const completedLessons = courses.reduce((sum, course) => sum + course.completedLessons, 0);
    const attempted = assessments.filter((assessment) => assessment.attemptsUsed > 0);
    const averageAssessmentScore = attempted.length
      ? round(
          attempted.reduce((sum, assessment) => sum + num(assessment.bestScore), 0) / attempted.length
        )
      : null;

    return {
      summary: {
        enrolledCourses: courses.length,
        completedCourses: courses.filter((course) => course.isCompleted).length,
        inProgressCourses: courses.filter((course) => course.learningStatus === 'IN_PROGRESS').length,
        overallProgress: totalLessons > 0 ? round((completedLessons / totalLessons) * 100) : 0,
        lessonsCompleted: completedLessons,
        totalLessons,
        pendingLessons: Math.max(totalLessons - completedLessons, 0),
        assessmentsTaken: attempted.length,
        assessmentsPassed: attempted.filter((assessment) => assessment.passed === true).length,
        averageAssessmentScore,
      },
      courses: courses.map((course) => ({
        id: course.id,
        title: course.title,
        category: course.category,
        progress: course.progress,
        completedLessons: course.completedLessons,
        lessonCount: course.lessonCount,
        learningStatus: course.learningStatus,
        enrolledAt: course.enrolledAt,
        lastAccessedAt: course.lastAccessedAt,
        completedAt: course.completedAt,
        isCompleted: course.isCompleted,
      })),
      assessments: assessments.map((assessment) => ({
        id: assessment.id,
        title: assessment.title,
        courseId: assessment.courseId,
        courseTitle: assessment.courseTitle,
        bestScore: assessment.bestScore,
        attemptsUsed: assessment.attemptsUsed,
        passed: assessment.passed,
        passingScore: assessment.passingScore,
        dueAt: assessment.dueAt,
      })),
      activity: activity.map(mapActivity),
      history: {
        source: 'LEARNING_RECORDS',
        generatedAt: new Date().toISOString(),
        monthlyLessons: buildMonthlyLessonHistory(completionRows, 6),
        recentAssessments: attemptRows.map((attempt) => ({
          id: attempt.id,
          assessmentId: attempt.assessmentId,
          assessmentTitle: attempt.assessmentTitle,
          courseId: attempt.courseId,
          courseTitle: attempt.courseTitle,
          score: attempt.score === null || attempt.score === undefined ? null : round(attempt.score),
          passingScore: round(attempt.passingScore),
          passed: attempt.passed === true,
          submittedAt: attempt.submittedAt,
          link: '/learner/assessments/' + attempt.assessmentId,
        })),
      },
    };
  },

  async getRecommendations(userId, organizationId) {
    const [courses, assessments] = await Promise.all([
      this.listCourses(userId, organizationId),
      this.listAssessments(userId, organizationId),
    ]);

    return {
      source: 'LEARNING_DATA',
      aiConfigured: aiService.isConfigured(),
      generatedAt: new Date().toISOString(),
      disclaimer:
        'Recommendations are calculated from your enrollment, lesson completion and assessment results. ' +
        'They are not generated text, and no courses or lessons are invented. ' +
        'AI-enhanced recommendation generation is not part of this version.',
      recommendations: buildRecommendations(courses, assessments),
    };
  },

  async getCertificates(userId, organizationId) {
    const rows = await learnerModel.listCertificates(userId, organizationId);
    return {
      certificates: rows.map((row) => ({
        id: row.id,
        certificateNumber: row.certificateNumber,
        status: row.status,
        issuedAt: row.issuedAt,
        courseId: row.courseId,
        courseTitle: row.courseTitle,
        category: row.category,
        instructor: row.instructor || 'Instructor',
        downloadUrl: row.downloadUrl || null,
      })),
    };
  },

  async getNotifications(userId, organizationId, unreadOnly = false) {
    const [rows, unreadCount] = await Promise.all([
      learnerModel.listNotifications(userId, organizationId, unreadOnly),
      learnerModel.countUnreadNotifications(userId, organizationId),
    ]);

    return {
      notifications: rows.map((row) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        message: row.message,
        link: row.link || null,
        isRead: row.isRead === true,
        createdAt: row.createdAt,
        readAt: row.readAt || null,
      })),
      unreadCount,
    };
  },

  async markNotificationRead(userId, organizationId, notificationId) {
    const updated = await learnerModel.markNotificationRead(notificationId, userId, organizationId);
    if (!updated) {
      throw httpError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    }
    const unreadCount = await learnerModel.countUnreadNotifications(userId, organizationId);
    return { notification: updated, unreadCount };
  },

  async markAllNotificationsRead(userId, organizationId) {
    const updated = await learnerModel.markAllNotificationsRead(userId, organizationId);
    return { updated, unreadCount: 0 };
  },

  async getProfile(userId, organizationId) {
    const profile = await learnerModel.getProfile(userId, organizationId);
    if (!profile) {
      throw httpError(404, 'PROFILE_NOT_FOUND', 'Learner profile not found.');
    }
    return {
      user: {
        id: profile.id,
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        role: profile.role,
        createdAt: profile.createdAt,
      },
      organization: {
        id: profile.organizationId,
        name: profile.organizationName,
        slug: profile.organizationSlug,
      },
    };
  },

  async updateProfile(userId, organizationId, payload) {
    const firstName = typeof payload.firstName === 'string' ? payload.firstName.trim() : '';
    const lastName = typeof payload.lastName === 'string' ? payload.lastName.trim() : '';
    if (!firstName || !lastName) {
      throw httpError(400, 'VALIDATION_ERROR', 'First name and last name are required.');
    }
    if (firstName.length > 100 || lastName.length > 100) {
      throw httpError(400, 'VALIDATION_ERROR', 'Names must be 100 characters or fewer.');
    }

    const updated = await learnerModel.updateProfile(userId, organizationId, { firstName, lastName });
    if (!updated) {
      throw httpError(404, 'PROFILE_NOT_FOUND', 'Learner profile not found.');
    }

    return { user: updated };
  },

  async getSettings(userId, organizationId) {
    const preferences = await learnerModel.getPreferences(userId, organizationId);
    return {
      preferences: preferences || {
        emailNotifications: true,
        deadlineReminders: true,
        courseUpdates: true,
        theme: 'light',
      },
      emailDelivery: {
        configured: false,
        note: 'Email delivery is not configured in this release. Preferences are saved for future delivery.',
      },
    };
  },

  async updateSettings(userId, organizationId, payload = {}) {
    const current = await this.getSettings(userId, organizationId);
    const existing = current.preferences;

    const theme = payload.theme === 'dark' || payload.theme === 'light' ? payload.theme : existing.theme;
    const next = {
      emailNotifications:
        typeof payload.emailNotifications === 'boolean'
          ? payload.emailNotifications
          : existing.emailNotifications,
      deadlineReminders:
        typeof payload.deadlineReminders === 'boolean'
          ? payload.deadlineReminders
          : existing.deadlineReminders,
      courseUpdates:
        typeof payload.courseUpdates === 'boolean'
          ? payload.courseUpdates
          : existing.courseUpdates,
      theme,
    };

    const preferences = await learnerModel.updatePreferences(userId, organizationId, next);
    return { preferences, emailDelivery: current.emailDelivery };
  },

  getAiStatus() {
    return aiService.status();
  },

  // Resolves the learner's current screen server-side. Nothing here trusts a
  // client-supplied summary: course, lesson and assessment access is rechecked
  // against this learner's enrollment before any text reaches the AI provider.
  async buildAssistantContext(userId, organizationId, { surface, courseId, lesson, assessment }) {
    if (surface === 'progress') {
      const progress = await this.getProgress(userId, organizationId);
      const summary = progress.summary;
      const courseLines = progress.courses
        .map(
          (course) =>
            '- ' + course.title + ': ' + course.progress + '% (' +
            course.completedLessons + '/' + course.lessonCount + ' lessons)'
        )
        .join('\n');
      return [
        'LEARNER PROGRESS (authoritative values calculated by the LMS for this learner only):',
        'Enrolled courses: ' + summary.enrolledCourses,
        'Completed courses: ' + summary.completedCourses,
        'Lessons completed: ' + summary.lessonsCompleted + ' of ' + summary.totalLessons,
        'Overall progress: ' + summary.overallProgress + '%',
        'Assessments attempted: ' + summary.assessmentsTaken + ', passed: ' + summary.assessmentsPassed,
        'Average best assessment score: ' +
          (summary.averageAssessmentScore === null ? 'not available yet' : summary.averageAssessmentScore + '%'),
        'Course breakdown:',
        courseLines || '- No enrolled courses.',
      ].join('\n');
    }

    if (surface === 'recommendations') {
      const [courses, assessments] = await Promise.all([
        this.listCourses(userId, organizationId),
        this.listAssessments(userId, organizationId),
      ]);
      let recommendations = buildRecommendations(courses, assessments);
      if (courseId) recommendations = recommendations.filter((item) => item.courseId === courseId);
      if (!recommendations.length) {
        return 'DETERMINISTIC RECOMMENDATIONS: none currently apply for this learner. Do not invent one.';
      }
      return [
        'DETERMINISTIC RECOMMENDATIONS (calculated by the LMS from this learner\'s own records; not generated text):',
        ...recommendations.slice(0, 5).map(
          (item) => '- ' + item.title + ' [' + item.courseTitle + ']: ' + item.reason
        ),
        'Explain a recommendation only using the reason above. Never claim a recommendation was produced by AI.',
      ].join('\n');
    }

    if (surface === 'assessment' && assessment) {
      return [
        'ASSESSMENT CONTEXT (the learner is viewing this assessment):',
        'Title: ' + assessment.title,
        'Course: ' + assessment.courseTitle,
        'Duration: ' + (assessment.durationMinutes ? assessment.durationMinutes + ' minutes' : 'untimed'),
        'Pass mark: ' + round(assessment.passingScore) + '%',
        'The learner may ask conceptual questions only. Do NOT provide correct answers, option keys, ' +
          'worked solutions to the exact questions, or any protected assessment content.',
      ].join('\n');
    }

    if (surface === 'lesson' && lesson) {
      return [
        'LESSON CONTEXT (the learner is currently studying this lesson):',
        'Course: ' + lesson.courseTitle,
        'Lesson: ' + lesson.title,
        'Focus the answer on this lesson and the course it belongs to.',
      ].join('\n');
    }

    if (surface === 'course' && courseId) {
      const courses = await this.listCourses(userId, organizationId);
      const course = courses.find((item) => item.id === courseId);
      if (!course) {
        throw httpError(403, 'COURSE_ACCESS_DENIED', 'You are not enrolled in this course.');
      }
      return [
        'COURSE CONTEXT (the learner is viewing this course):',
        'Course: ' + course.title,
        'Progress: ' + course.progress + '% (' + course.completedLessons + ' of ' + course.lessonCount + ' lessons complete)',
        'Next lesson: ' + (course.nextLesson ? course.nextLesson.title : 'none available'),
        'Answer using material from this course only.',
      ].join('\n');
    }

    return null;
  },

  async chatWithAssistant(userId, organizationId, payload) {
    const question = payload?.question;
    const courseId = optionalUuid(payload?.courseId, 'courseId');
    const lessonId = optionalUuid(payload?.lessonId, 'lessonId');
    const assessmentId = optionalUuid(payload?.assessmentId, 'assessmentId');
    const surface = AI_SURFACES.has(payload?.surface) ? payload.surface : 'assistant';

    let resolvedCourseId = courseId;
    let lesson = null;
    let assessment = null;

    if (lessonId) {
      lesson = await learnerModel.findLessonForLearner(lessonId, userId, organizationId);
      if (!lesson) {
        throw httpError(404, 'LESSON_NOT_FOUND', 'This lesson was not found or is not available to you.');
      }
      if (resolvedCourseId && resolvedCourseId !== lesson.courseId) {
        throw httpError(403, 'COURSE_ACCESS_DENIED', 'This lesson does not belong to the selected course.');
      }
      resolvedCourseId = lesson.courseId;
    }

    if (assessmentId) {
      assessment = await learnerModel.findAssessmentForLearner(assessmentId, userId, organizationId);
      if (!assessment) {
        throw httpError(403, 'ASSESSMENT_ACCESS_DENIED', 'You do not have access to this assessment.');
      }
      if (resolvedCourseId && resolvedCourseId !== assessment.courseId) {
        throw httpError(403, 'COURSE_ACCESS_DENIED', 'This assessment does not belong to the selected course.');
      }
      resolvedCourseId = assessment.courseId;
    }

    const contextSummary = await this.buildAssistantContext(userId, organizationId, {
      surface,
      courseId: resolvedCourseId,
      lesson,
      assessment,
    });

    return aiService.chat({
      userId,
      organizationId,
      question,
      courseId: resolvedCourseId,
      surface,
      contextSummary,
    });
  },

  async searchMaterials(userId, organizationId, searchTerm, courseId = null) {
    return aiService.searchMaterials({ userId, organizationId, searchTerm, courseId });
  },
};
