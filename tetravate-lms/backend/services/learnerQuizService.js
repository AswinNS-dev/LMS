import { learnerQuizModel } from '../models/learnerQuizModel.js';
import { learnerEngagementService } from './learnerEngagementService.js';

function httpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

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

function shapeQuiz(row) {
  const now = Date.now();
  const availableFrom = toDate(row.availableFrom);
  const availableUntil = toDate(row.availableUntil);
  const totalMarks = num(row.totalMarks);
  const bestMarks = row.bestMarks === null || row.bestMarks === undefined ? null : num(row.bestMarks);
  const attemptsUsed = num(row.attemptsUsed);
  const maxAttempts = row.maxAttempts === null || row.maxAttempts === undefined ? null : num(row.maxAttempts);
  const isAvailable =
    (!availableFrom || availableFrom.getTime() <= now) &&
    (!availableUntil || availableUntil.getTime() >= now);
  const canAttempt =
    isAvailable &&
    !row.activeAttemptId &&
    num(row.questionCount) > 0 &&
    (maxAttempts === null || attemptsUsed < maxAttempts);

  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    durationMinutes: num(row.durationMinutes),
    passingPercentage: round(row.passingPercentage),
    maxAttempts,
    questionCount: num(row.questionCount),
    totalMarks: round(totalMarks),
    availableFrom,
    availableUntil,
    attemptsUsed,
    activeAttemptId: row.activeAttemptId || null,
    bestScore: bestMarks !== null && totalMarks > 0 ? round((bestMarks / totalMarks) * 100) : null,
    passed: attemptsUsed > 0 ? row.passed === true : null,
    isAvailable,
    canAttempt,
    source: 'INSTRUCTOR_QUIZ',
  };
}

function shapeAttempt(attempt) {
  const score =
    attempt.resultPublished && attempt.totalMarks > 0
      ? round((attempt.finalMarks / attempt.totalMarks) * 100)
      : null;
  return {
    id: attempt.id,
    attemptNumber: attempt.attemptNumber,
    status: attempt.status,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    score,
    passed:
      attempt.resultPublished && score !== null
        ? score >= attempt.passingPercentage
        : null,
    resultPublished: attempt.resultPublished === true,
  };
}

function sanitizeQuestion(question) {
  const options = Array.isArray(question.options)
    ? question.options.map((option) =>
        typeof option === 'string'
          ? { id: option, text: option }
          : { id: String(option.id), text: String(option.text ?? option.label ?? option.id) }
      )
    : [];
  return {
    id: question.id,
    questionType: question.questionType,
    questionText: question.questionText,
    options,
    marks: round(question.marks),
    position: num(question.sortOrder),
  };
}

export const learnerQuizService = {
  async listQuizzes(userId, organizationId) {
    await learnerQuizModel.finalizeExpiredAttempts(userId, organizationId);
    const rows = await learnerQuizModel.listQuizzes(userId, organizationId);
    return rows.map(shapeQuiz);
  },

  async getQuiz(quizId, userId, organizationId) {
    await learnerQuizModel.finalizeExpiredAttempts(userId, organizationId);
    const quiz = await learnerQuizModel.findQuizForLearner(quizId, userId, organizationId);
    if (!quiz) throw httpError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or not available to you.');

    const [questions, attempts] = await Promise.all([
      learnerQuizModel.listQuestions(quizId, organizationId),
      learnerQuizModel.listAttempts(quizId, userId, organizationId),
    ]);

    return {
      quiz: shapeQuiz({
        ...quiz,
        attemptsUsed: attempts.filter((attempt) => attempt.status !== 'IN_PROGRESS').length,
        activeAttemptId:
          attempts.find((attempt) => attempt.status === 'IN_PROGRESS')?.id || null,
        bestMarks: attempts.reduce(
          (best, attempt) =>
            attempt.resultPublished && attempt.finalMarks > best ? attempt.finalMarks : best,
          0
        ),
      }),
      questions: questions.map(sanitizeQuestion),
      attempts: attempts.map(shapeAttempt),
    };
  },

  async startAttempt(quizId, userId, organizationId) {
    const quiz = await learnerQuizModel.findQuizForLearner(quizId, userId, organizationId);
    if (!quiz) throw httpError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or not available to you.');
    const started = await learnerQuizModel.startAttempt({ quiz, userId, organizationId });
    const attempt = await learnerQuizModel.findAttempt(
      started.attemptId,
      quizId,
      userId,
      organizationId
    );
    return {
      attempt: shapeAttempt(attempt),
      startedAt: started.startedAt,
      expiresAt: new Date(
        new Date(started.startedAt).getTime() + num(quiz.durationMinutes) * 60000
      ),
      resumed: started.resumed === true,
    };
  },

  async getAttempt(attemptId, quizId, userId, organizationId) {
    const attempt = await learnerQuizModel.findAttempt(attemptId, quizId, userId, organizationId);
    if (!attempt) throw httpError(404, 'ATTEMPT_NOT_FOUND', 'Quiz attempt not found.');
    return shapeAttempt(attempt);
  },

  async submitAttempt(quizId, attemptId, userId, organizationId, payload) {
    const answers = Array.isArray(payload?.answers) ? payload.answers : [];
    const normalized = answers
      .filter((answer) => answer && answer.questionId)
      .map((answer) => ({
        questionId: String(answer.questionId),
        selectedAnswers: Array.isArray(answer.selectedAnswers)
          ? answer.selectedAnswers.map(String)
          : answer.selectedAnswer !== undefined && answer.selectedAnswer !== null
            ? [String(answer.selectedAnswer)]
            : [],
        descriptiveAnswer:
          typeof answer.descriptiveAnswer === 'string' ? answer.descriptiveAnswer : '',
      }));

    const submitted = await learnerQuizModel.submitAttempt({
      attemptId,
      quizId,
      userId,
      organizationId,
      answers: normalized,
    });
    if (!submitted.expired) {
      await learnerEngagementService.recordActivity({
        userId,
        organizationId,
        source: 'QUIZ',
      });
    }

    return {
      attemptId: submitted.id,
      status: submitted.status,
      submittedAt: submitted.submittedAt,
      autoMarks: round(submitted.autoMarks),
      totalMarks: round(submitted.totalMarks),
      requiresManualGrading: submitted.requiresManual === true,
      resultPublished: false,
      expired: submitted.expired === true,
    };
  },
};