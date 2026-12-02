import { learnerAiModel } from '../models/learnerAiModel.js';
import { learnerPracticeModel } from '../models/learnerPracticeModel.js';
import { learnerWorkspaceModel } from '../models/learnerWorkspaceModel.js';
import { aiService } from './aiService.js';
import {
  addDays,
  assertUuid,
  cleanText,
  httpError,
  isoDate,
  num,
  optionalUuid,
  parseJsonArray,
} from './learnerExperienceHelpers.js';

const PATH_MINUTES = 20;

function buildSteps({ courses, nextLessons, assessments, practiceScores, dueCards }) {
  const steps = [];
  const pushed = new Set();

  const push = (step) => {
    const key = step.type + ':' + (step.lessonId || step.assessmentId || step.courseId || step.title);
    if (pushed.has(key)) return;
    pushed.add(key);
    steps.push({ ...step, position: steps.length + 1 });
  };

  const activeCourse = courses[0] || null;
  const sameCourseLessons = activeCourse
    ? nextLessons.filter((lesson) => lesson.courseId === activeCourse.id)
    : nextLessons;

  for (const lesson of (sameCourseLessons.length ? sameCourseLessons : nextLessons).slice(0, 3)) {
    push({
      type: 'LESSON',
      title: lesson.title,
      courseId: lesson.courseId,
      courseTitle: lesson.courseTitle,
      lessonId: lesson.id,
      estimatedMinutes: num(lesson.estimatedMinutes) || PATH_MINUTES,
      reason:
        lesson.courseId === activeCourse?.id && num(activeCourse?.progress) > 0
          ? 'Continue where you left off in ' + lesson.courseTitle + '.'
          : 'The next unpublished lesson in ' + lesson.courseTitle + '.',
      link: '/learner/courses/' + lesson.courseId + '/learn/' + lesson.id,
    });
  }

  const weakest = [...practiceScores]
    .filter((row) => num(row.sessions) >= 1)
    .sort((a, b) => num(a.averageScore) - num(b.averageScore))[0];
  if (weakest && num(weakest.averageScore) < 75) {
    const course = courses.find((row) => row.id === weakest.courseId);
    push({
      type: 'PRACTICE',
      title: 'Practice: ' + (course?.title || 'your weakest course'),
      courseId: weakest.courseId,
      courseTitle: course?.title || null,
      estimatedMinutes: 15,
      reason:
        'Your practice average here is ' +
        Math.round(num(weakest.averageScore)) +
        '%. A short untimed round targets the gaps.',
      link: '/learner/practice',
    });
  }

  const soonestAssessment = [...assessments]
    .filter((row) => row.dueAt && new Date(row.dueAt).getTime() >= Date.now() - 3600000)
    .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))[0];
  if (soonestAssessment) {
    push({
      type: 'ASSESSMENT',
      title: soonestAssessment.title,
      courseId: soonestAssessment.courseId,
      courseTitle: soonestAssessment.courseTitle,
      assessmentId: soonestAssessment.id,
      estimatedMinutes: 30,
      reason: 'Due ' + String(soonestAssessment.dueAt).slice(0, 10) + '. Review the material before you start.',
      link: '/learner/assessments/' + soonestAssessment.id,
    });
  }

  if (dueCards > 0) {
    push({
      type: 'FLASHCARD',
      title: 'Review ' + dueCards + ' due flashcard' + (dueCards === 1 ? '' : 's'),
      estimatedMinutes: Math.min(30, Math.max(5, Math.ceil(dueCards / 4))),
      reason: 'Spaced repetition keeps earlier lessons fresh.',
      link: '/learner/flashcards',
    });
  }

  if (steps.length < 3) {
    const remaining = courses.filter((course) => num(course.progress) < 100);
    for (const course of remaining.slice(0, 2)) {
      push({
        type: 'COURSE',
        title: course.title,
        courseId: course.id,
        courseTitle: course.title,
        estimatedMinutes: PATH_MINUTES,
        reason: num(course.progress) + '% complete. A short session keeps the course moving.',
        link: '/learner/courses/' + course.id,
      });
    }
  }

  return steps;
}

function summarizePath(steps) {
  if (steps.length === 0) {
    return 'Enroll in a course to unlock your personalized learning path.';
  }
  const first = steps[0];
  return steps.length === 1
    ? 'Start with ' + first.title + '.'
    : 'Start with ' + first.title + ' and work through ' + steps.length + ' steps.';
}

export const learnerAiExperienceService = {
  // -------------------------------------------------------------------------
  // AI practice generator
  // -------------------------------------------------------------------------
  async generatePracticeSet({ userId, organizationId, input }) {
    const result = await aiService.generatePracticeQuestions({
      userId,
      organizationId,
      courseId: optionalUuid(input.courseId, 'Course'),
      lessonId: optionalUuid(input.lessonId, 'Lesson'),
      difficulty: input.difficulty,
      count: input.questionCount,
      topic: cleanText(input.topic, 160, 'Topic'),
    });

    const saved = await learnerAiModel.insertSet({
      learnerId: userId,
      organizationId,
      courseId: optionalUuid(input.courseId, 'Course'),
      lessonId: optionalUuid(input.lessonId, 'Lesson'),
      title: result.title,
      difficulty: result.difficulty,
      questions: result.questions,
      aiModel: result.model,
    });

    return {
      id: saved.id,
      title: result.title,
      difficulty: result.difficulty,
      questionCount: result.questions.length,
      createdAt: saved.createdAt,
      questions: result.questions,
      references: result.references,
      disclaimer: result.disclaimer,
      isAiGenerated: true,
    };
  },

  async listPracticeSets({ userId, organizationId }) {
    const rows = await learnerAiModel.listSets(userId, organizationId, 20);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      difficulty: row.difficulty,
      questionCount: num(row.questionCount),
      courseId: row.courseId,
      courseTitle: row.courseTitle,
      createdAt: row.createdAt,
    }));
  },

  async getPracticeSet({ userId, organizationId, setId }) {
    assertUuid(setId, 'Practice set');
    const row = await learnerAiModel.findSet(setId, userId, organizationId);
    if (!row) throw httpError(404, 'NOT_FOUND', 'AI practice set not found.');
    return {
      id: row.id,
      title: row.title,
      difficulty: row.difficulty,
      courseId: row.courseId,
      createdAt: row.createdAt,
      questions: parseJsonArray(row.questions),
      isAiGenerated: true,
    };
  },

  async deletePracticeSet({ userId, organizationId, setId }) {
    assertUuid(setId, 'Practice set');
    const deleted = await learnerAiModel.deleteSet(setId, userId, organizationId);
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'AI practice set not found.');
    return { deleted: true };
  },

  // Starts an ordinary practice session from a saved AI set. The graded
  // assessment tables are never involved.
  async startPracticeFromSet({ userId, organizationId, setId, isTimed, durationMinutes }) {
    assertUuid(setId, 'Practice set');
    const set = await learnerAiModel.findSet(setId, userId, organizationId);
    if (!set) throw httpError(404, 'NOT_FOUND', 'AI practice set not found.');
    const stored = parseJsonArray(set.questions);
    if (stored.length === 0) {
      throw httpError(409, 'EMPTY_SET', 'This AI practice set has no questions left.');
    }
    const questions = stored.map((question) => ({
      questionText: String(question.questionText || '').slice(0, 2000),
      questionType: question.questionType === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'MCQ',
      options: Array.isArray(question.options) ? question.options : [],
      correctOptionIndex: num(question.correctOptionIndex),
      explanation: question.explanation || null,
      source: 'AI',
      sourceQuestionId: null,
    }));
    const timed = isTimed === true;
    const session = await learnerPracticeModel.insertPracticeSession({
      learnerId: userId,
      organizationId,
      courseId: set.courseId || null,
      mode: 'AI',
      topic: set.title,
      difficulty: set.difficulty,
      isTimed: timed,
      durationMinutes: timed
        ? Math.min(120, Math.max(1, Math.round(Number(durationMinutes) || 15)))
        : null,
      questions,
    });
    await learnerPracticeModel.insertPracticeQuestions(session.id, userId, organizationId, questions);
    return {
      id: session.id,
      questionCount: questions.length,
      isTimed: timed,
      durationMinutes: timed ? Math.round(Number(durationMinutes) || 15) : null,
    };
  },

  // -------------------------------------------------------------------------
  // AI summarizer
  // -------------------------------------------------------------------------
  async summarize({ userId, organizationId, input }) {
    const summary = await aiService.summarize({
      userId,
      organizationId,
      lessonId: optionalUuid(input.lessonId, 'Lesson'),
      text: cleanText(input.text, 12000, 'Text'),
      length: input.length,
    });
    return { ...summary, isAiGenerated: true };
  },

  // -------------------------------------------------------------------------
  // Personalized learning path
  // -------------------------------------------------------------------------
  async getLearningPath({ userId, organizationId, regenerate = false }) {
    if (!regenerate) {
      const saved = await learnerAiModel.latestLearningPath(userId, organizationId);
      if (saved) {
        const ageDays = (Date.now() - new Date(saved.generatedAt).getTime()) / 86400000;
        if (ageDays < 7) {
          return {
            id: saved.id,
            summary: saved.summary,
            steps: parseJsonArray(saved.steps),
            generatedAt: saved.generatedAt,
            cached: true,
            coachNote: null,
          };
        }
      }
    }

    const today = isoDate();
    const [courses, nextLessons, assessments, practiceScores, dueCards] = await Promise.all([
      learnerAiModel.enrolledCourseProgress(userId, organizationId),
      learnerAiModel.nextIncompleteLessons(userId, organizationId, 8),
      learnerWorkspaceModel.listAssessmentEvents(
        userId,
        organizationId,
        today,
        addDays(today, 14) + 'T23:59:59.999Z'
      ),
      learnerAiModel.practiceCourseScores(userId, organizationId),
      learnerAiModel.dueFlashcardCount(userId, organizationId),
    ]);

    const steps = buildSteps({ courses, nextLessons, assessments, practiceScores, dueCards });
    const summary = summarizePath(steps);
    const saved = await learnerAiModel.insertLearningPath({
      learnerId: userId,
      organizationId,
      summary,
      steps,
    });

    let coachNote = null;
    if (aiService.isConfigured() && steps.length > 0) {
      try {
        const answer = await aiService.chat({
          userId,
          organizationId,
          question:
            'In two short sentences, encourage me to follow the study plan above. ' +
            'Do not add or change any step, do not invent deadlines.',
          surface: 'recommendations',
          contextSummary:
            'PLAN STEPS (authoritative): ' +
            steps
              .slice(0, 5)
              .map((step) => step.position + '. ' + step.title + ' - ' + step.reason)
              .join(' | '),
        });
        coachNote = answer.answer;
      } catch (error) {
        coachNote = null;
      }
    }

    return {
      id: saved.id,
      summary,
      steps,
      generatedAt: saved.generatedAt,
      cached: false,
      coachNote,
    };
  },
};
