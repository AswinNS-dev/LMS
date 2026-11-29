import { assessmentModel } from '../models/assessmentModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_QUESTION_TYPES = ['MULTIPLE_CHOICE', 'MULTIPLE_SELECT', 'TRUE_FALSE', 'DESCRIPTIVE'];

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

function validateQuestionPayload(payload) {
  const { questionType, questionText, options, correctAnswers, marks } = payload;
  if (!VALID_QUESTION_TYPES.includes(questionType)) {
    throw createError(400, 'VALIDATION_ERROR', `Invalid question type. Allowed: ${VALID_QUESTION_TYPES.join(', ')}`);
  }
  if (!questionText || !questionText.trim()) {
    throw createError(400, 'VALIDATION_ERROR', 'Question text is required');
  }
  const numericMarks = Number(marks);
  if (!Number.isFinite(numericMarks) || numericMarks <= 0) {
    throw createError(400, 'VALIDATION_ERROR', 'Question marks must be a positive number');
  }

  if (questionType === 'MULTIPLE_CHOICE' || questionType === 'MULTIPLE_SELECT') {
    if (!Array.isArray(options) || options.length < 2) {
      throw createError(400, 'VALIDATION_ERROR', 'Objective questions require at least 2 options');
    }
    const optionIds = new Set(options.map((o) => o.id));
    if (!Array.isArray(correctAnswers) || correctAnswers.length === 0) {
      throw createError(400, 'VALIDATION_ERROR', 'At least one correct answer must be selected');
    }
    if (questionType === 'MULTIPLE_CHOICE' && correctAnswers.length !== 1) {
      throw createError(400, 'VALIDATION_ERROR', 'Multiple choice questions must have exactly 1 correct answer');
    }
    for (const ans of correctAnswers) {
      if (!optionIds.has(ans)) {
        throw createError(400, 'VALIDATION_ERROR', 'Correct answer must match one of the provided options');
      }
    }
  }

  if (questionType === 'TRUE_FALSE') {
    if (!Array.isArray(correctAnswers) || correctAnswers.length !== 1 || !['TRUE', 'FALSE'].includes(correctAnswers[0])) {
      throw createError(400, 'VALIDATION_ERROR', 'True/False questions require TRUE or FALSE as the correct answer');
    }
  }

  return numericMarks;
}

export const assessmentService = {
  async getSummary(instructorId, organizationId) {
    return assessmentModel.getSummary(instructorId, organizationId);
  },

  async listQuizzes(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    const [quizzes, summary, courses] = await Promise.all([
      assessmentModel.findQuizzes(instructorId, organizationId, filters),
      assessmentModel.getSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      quizzes,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async getQuizDetails(quizId, instructorId, organizationId) {
    assertUuid(quizId, 'quiz');
    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');
    const questions = await assessmentModel.findQuestionsByQuiz(quizId, organizationId);
    return { quiz, questions };
  },

  async createQuiz(instructorId, organizationId, payload) {
    const { courseId, title, description, durationMinutes, passingPercentage = 50, maxAttempts = 1, availableFrom, availableUntil } = payload;
    if (!courseId || !UUID_REGEX.test(courseId)) throw createError(400, 'VALIDATION_ERROR', 'Valid courseId is required');
    if (!title || !title.trim()) throw createError(400, 'VALIDATION_ERROR', 'Quiz title is required');
    if (!(Number(durationMinutes) > 0)) throw createError(400, 'VALIDATION_ERROR', 'Duration must be greater than 0 minutes');
    if (Number(passingPercentage) < 0 || Number(passingPercentage) > 100) {
      throw createError(400, 'VALIDATION_ERROR', 'Passing percentage must be between 0 and 100');
    }
    if (!(Number(maxAttempts) >= 1)) throw createError(400, 'VALIDATION_ERROR', 'Maximum attempts must be at least 1');
    if (availableFrom && availableUntil && new Date(availableUntil) <= new Date(availableFrom)) {
      throw createError(400, 'VALIDATION_ERROR', 'Availability end date must be after start date');
    }

    const course = await assessmentModel.verifyCourseOwnership(courseId, instructorId, organizationId);
    if (!course) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or not assigned to your account');

    return assessmentModel.createQuiz({
      courseId,
      organizationId,
      createdBy: instructorId,
      title: title.trim(),
      description: description ? description.trim() : '',
      durationMinutes: Number(durationMinutes),
      passingPercentage: Number(passingPercentage),
      maxAttempts: Number(maxAttempts),
      availableFrom: availableFrom || null,
      availableUntil: availableUntil || null,
    });
  },

  async updateQuiz(quizId, instructorId, organizationId, payload) {
    assertUuid(quizId, 'quiz');
    const existing = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const title = payload.title !== undefined ? payload.title.trim() : existing.title;
    if (!title) throw createError(400, 'VALIDATION_ERROR', 'Quiz title is required');
    const durationMinutes = Number(payload.durationMinutes ?? existing.durationMinutes);
    if (!(durationMinutes > 0)) throw createError(400, 'VALIDATION_ERROR', 'Duration must be positive');
    const passingPercentage = Number(payload.passingPercentage ?? existing.passingPercentage);
    if (passingPercentage < 0 || passingPercentage > 100) throw createError(400, 'VALIDATION_ERROR', 'Invalid passing percentage');
    const maxAttempts = Number(payload.maxAttempts ?? existing.maxAttempts);
    if (!(maxAttempts >= 1)) throw createError(400, 'VALIDATION_ERROR', 'Max attempts must be >= 1');

    const availableFrom = payload.availableFrom !== undefined ? payload.availableFrom : existing.availableFrom;
    const availableUntil = payload.availableUntil !== undefined ? payload.availableUntil : existing.availableUntil;
    if (availableFrom && availableUntil && new Date(availableUntil) <= new Date(availableFrom)) {
      throw createError(400, 'VALIDATION_ERROR', 'Availability end date must be after start date');
    }

    return assessmentModel.updateQuiz(quizId, organizationId, {
      title,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      durationMinutes,
      passingPercentage,
      maxAttempts,
      availableFrom,
      availableUntil,
    });
  },

  async togglePublish(quizId, instructorId, organizationId, isPublished) {
    assertUuid(quizId, 'quiz');
    const existing = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const nextPublish = typeof isPublished === 'boolean' ? isPublished : !existing.isPublished;
    if (nextPublish) {
      if (existing.questionCount === 0 || existing.totalMarks <= 0) {
        throw createError(400, 'VALIDATION_ERROR', 'Cannot publish a quiz with no questions or zero total marks');
      }
    }
    return assessmentModel.setQuizPublished(quizId, organizationId, nextPublish);
  },

  async deleteOrArchiveQuiz(quizId, instructorId, organizationId) {
    assertUuid(quizId, 'quiz');
    const existing = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const attemptCount = await assessmentModel.countQuizAttempts(quizId, organizationId);
    if (attemptCount > 0) {
      const quiz = await assessmentModel.archiveQuiz(quizId, organizationId);
      return { action: 'ARCHIVED', quiz };
    }
    await assessmentModel.deleteQuiz(quizId, organizationId);
    return { action: 'DELETED', quiz: { id: quizId } };
  },

  // ─── Questions ──────────────────────────────────────────────────────────────
  async listQuestions(quizId, instructorId, organizationId) {
    assertUuid(quizId, 'quiz');
    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');
    const questions = await assessmentModel.findQuestionsByQuiz(quizId, organizationId);
    return { quiz, questions };
  },

  async addQuestion(quizId, instructorId, organizationId, payload) {
    assertUuid(quizId, 'quiz');
    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const marks = validateQuestionPayload(payload);
    return assessmentModel.addQuestionToQuiz({
      quizId,
      courseId: quiz.courseId,
      organizationId,
      questionType: payload.questionType,
      questionText: payload.questionText.trim(),
      options: payload.options || [],
      correctAnswers: payload.correctAnswers || [],
      expectedAnswer: payload.expectedAnswer || '',
      explanation: payload.explanation || '',
      marks,
    });
  },

  async updateQuestion(questionId, instructorId, organizationId, payload) {
    assertUuid(questionId, 'question');
    const existing = await assessmentModel.findQuestionOwnedByInstructor(questionId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUESTION_NOT_FOUND', 'Question not found or access denied');

    const merged = {
      questionType: payload.questionType || existing.questionType,
      questionText: payload.questionText !== undefined ? payload.questionText : existing.questionText,
      options: payload.options !== undefined ? payload.options : existing.options,
      correctAnswers: payload.correctAnswers !== undefined ? payload.correctAnswers : existing.correctAnswers,
      expectedAnswer: payload.expectedAnswer !== undefined ? payload.expectedAnswer : existing.expectedAnswer,
      explanation: payload.explanation !== undefined ? payload.explanation : existing.explanation,
      marks: payload.marks !== undefined ? payload.marks : existing.marks,
    };
    const marks = validateQuestionPayload(merged);

    return assessmentModel.updateQuestion(questionId, existing.quizId, organizationId, {
      ...merged,
      questionText: merged.questionText.trim(),
      marks,
    });
  },

  async deleteQuestion(questionId, instructorId, organizationId) {
    assertUuid(questionId, 'question');
    const existing = await assessmentModel.findQuestionOwnedByInstructor(questionId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUESTION_NOT_FOUND', 'Question not found or access denied');

    const usedCount = await assessmentModel.countQuestionResponses(questionId, organizationId);
    if (usedCount > 0) {
      throw createError(409, 'QUESTION_IN_USE', 'Cannot delete a question that has learner responses');
    }
    return assessmentModel.deleteQuestion(questionId, existing.quizId, organizationId);
  },

  async reorderQuestion(questionId, instructorId, organizationId, direction) {
    assertUuid(questionId, 'question');
    if (direction !== 'up' && direction !== 'down') {
      throw createError(400, 'VALIDATION_ERROR', 'Direction must be "up" or "down"');
    }
    const existing = await assessmentModel.findQuestionOwnedByInstructor(questionId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUESTION_NOT_FOUND', 'Question not found or access denied');

    await assessmentModel.reorderQuestion(questionId, existing.quizId, organizationId, direction);
    return assessmentModel.findQuestionsByQuiz(existing.quizId, organizationId);
  },

  // ─── Question Bank ──────────────────────────────────────────────────────────
  async listQuestionBank(instructorId, organizationId, filters = {}) {
    if (filters.courseId && filters.courseId !== 'ALL') assertUuid(filters.courseId, 'course');
    const [questions, courses] = await Promise.all([
      assessmentModel.findQuestionBank(instructorId, organizationId, filters),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
    ]);
    return {
      questions,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
    };
  },

  async createBankQuestion(instructorId, organizationId, payload) {
    if (!payload.courseId || !UUID_REGEX.test(payload.courseId)) {
      throw createError(400, 'VALIDATION_ERROR', 'Valid courseId is required');
    }
    const marks = validateQuestionPayload(payload);
    const course = await assessmentModel.verifyCourseOwnership(payload.courseId, instructorId, organizationId);
    if (!course) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or access denied');

    return assessmentModel.createBankQuestion({
      courseId: payload.courseId,
      organizationId,
      createdBy: instructorId,
      topic: payload.topic ? payload.topic.trim() : '',
      questionType: payload.questionType,
      questionText: payload.questionText.trim(),
      options: payload.options || [],
      correctAnswers: payload.correctAnswers || [],
      expectedAnswer: payload.expectedAnswer || '',
      explanation: payload.explanation || '',
      marks,
    });
  },

  async updateBankQuestion(questionId, instructorId, organizationId, payload) {
    assertUuid(questionId, 'question');
    const existing = await assessmentModel.findBankQuestionOwned(questionId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUESTION_NOT_FOUND', 'Bank question not found or access denied');

    const merged = {
      topic: payload.topic !== undefined ? payload.topic : existing.topic,
      questionType: payload.questionType || existing.questionType,
      questionText: payload.questionText !== undefined ? payload.questionText : existing.questionText,
      options: payload.options !== undefined ? payload.options : existing.options,
      correctAnswers: payload.correctAnswers !== undefined ? payload.correctAnswers : existing.correctAnswers,
      expectedAnswer: payload.expectedAnswer !== undefined ? payload.expectedAnswer : existing.expectedAnswer,
      explanation: payload.explanation !== undefined ? payload.explanation : existing.explanation,
      marks: payload.marks !== undefined ? payload.marks : existing.marks,
    };
    const marks = validateQuestionPayload(merged);

    return assessmentModel.updateBankQuestion(questionId, organizationId, {
      ...merged,
      questionText: merged.questionText.trim(),
      marks,
    });
  },

  async attachFromBank(quizId, instructorId, organizationId, bankQuestionIds) {
    assertUuid(quizId, 'quiz');
    if (!Array.isArray(bankQuestionIds) || bankQuestionIds.length === 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Select at least one question from the bank');
    }

    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const attached = [];
    for (const qId of bankQuestionIds) {
      assertUuid(qId, 'bank question');
      const bankQ = await assessmentModel.findBankQuestionOwned(qId, instructorId, organizationId);
      if (!bankQ || bankQ.courseId !== quiz.courseId) {
        throw createError(400, 'VALIDATION_ERROR', 'Bank question does not belong to this quiz course');
      }
      const created = await assessmentModel.addQuestionToQuiz({
        quizId,
        courseId: quiz.courseId,
        organizationId,
        bankQuestionId: bankQ.id,
        questionType: bankQ.questionType,
        questionText: bankQ.questionText,
        options: bankQ.options,
        correctAnswers: bankQ.correctAnswers,
        expectedAnswer: bankQ.expectedAnswer,
        explanation: bankQ.explanation,
        marks: bankQ.marks,
      });
      attached.push(created);
    }
    return attached;
  },

  // ─── Attempts, Grading & Results ────────────────────────────────────────────
  async listQuizAttempts(quizId, instructorId, organizationId, { status } = {}) {
    assertUuid(quizId, 'quiz');
    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');
    const attempts = await assessmentModel.findAttempts({ instructorId, organizationId, quizId, status });
    return { quiz, attempts };
  },

  async listGradingQueue(instructorId, organizationId, { status } = {}) {
    const [attempts, summary] = await Promise.all([
      assessmentModel.findAttempts({ instructorId, organizationId, status }),
      assessmentModel.getSummary(instructorId, organizationId),
    ]);
    return { attempts, summary };
  },

  async getAttemptDetails(attemptId, instructorId, organizationId) {
    assertUuid(attemptId, 'attempt');
    const attempt = await assessmentModel.findAttemptById(attemptId, instructorId, organizationId);
    if (!attempt) throw createError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found or access denied');
    const [responses, evaluations] = await Promise.all([
      assessmentModel.findAttemptResponses(attemptId, organizationId),
      assessmentModel.findAttemptEvaluations(attemptId, organizationId),
    ]);
    return { attempt, responses, evaluations };
  },

  async listAttemptEvaluations(attemptId, instructorId, organizationId) {
    assertUuid(attemptId, 'attempt');
    const attempt = await assessmentModel.findAttemptById(attemptId, instructorId, organizationId);
    if (!attempt) throw createError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found or access denied');
    return assessmentModel.findAttemptEvaluations(attemptId, organizationId);
  },

  async evaluateAttempt(attemptId, instructorId, organizationId, { questionScores = [], feedback = '', publishResult }) {
    assertUuid(attemptId, 'attempt');
    const attempt = await assessmentModel.findAttemptById(attemptId, instructorId, organizationId);
    if (!attempt) throw createError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found or access denied');

    const responses = await assessmentModel.findAttemptResponses(attemptId, organizationId);
    const responseByQ = new Map(responses.map((r) => [r.questionId, r]));

    let manualMarks = 0;
    const validatedScores = [];
    for (const item of questionScores) {
      const resp = responseByQ.get(item.questionId);
      if (!resp) {
        throw createError(400, 'VALIDATION_ERROR', `Question ${item.questionId} does not belong to this attempt`);
      }
      const awarded = Number(item.marksAwarded);
      if (!Number.isFinite(awarded) || awarded < 0) {
        throw createError(400, 'VALIDATION_ERROR', 'Question marks cannot be negative');
      }
      if (awarded > resp.maxMarks) {
        throw createError(400, 'VALIDATION_ERROR', `Marks (${awarded}) exceed question maximum (${resp.maxMarks})`);
      }
      manualMarks += awarded;
      validatedScores.push({
        questionId: item.questionId,
        marksAwarded: awarded,
        feedback: item.feedback ? String(item.feedback).trim() : '',
      });
    }

    const finalMarks = attempt.autoMarks + manualMarks;
    if (finalMarks > attempt.totalMarks) {
      throw createError(400, 'VALIDATION_ERROR', `Total marks (${finalMarks}) exceed quiz maximum (${attempt.totalMarks})`);
    }

    return assessmentModel.saveAttemptEvaluation({
      attemptId: attempt.id,
      quizId: attempt.quizId,
      courseId: attempt.courseId,
      organizationId,
      evaluatorId: instructorId,
      questionScores: validatedScores,
      manualMarks,
      finalMarks,
      feedback: feedback ? String(feedback).trim() : '',
      publishResult,
    });
  },

  async publishAttemptResult(attemptId, instructorId, organizationId) {
    assertUuid(attemptId, 'attempt');
    const attempt = await assessmentModel.findAttemptById(attemptId, instructorId, organizationId);
    if (!attempt) throw createError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found or access denied');
    if (attempt.status !== 'GRADED' && attempt.status !== 'AUTO_GRADED') {
      throw createError(400, 'VALIDATION_ERROR', 'Attempt must be graded before publishing results');
    }
    return assessmentModel.publishAttemptResult(attemptId, organizationId);
  },

  async getQuizResults(quizId, instructorId, organizationId) {
    assertUuid(quizId, 'quiz');
    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const [attempts, questionAnalysis] = await Promise.all([
      assessmentModel.findAttempts({ instructorId, organizationId, quizId }),
      assessmentModel.getQuizQuestionAnalysis(quizId, organizationId),
    ]);

    const graded = attempts.filter((a) => a.status === 'GRADED' || a.status === 'AUTO_GRADED');
    const avgScore =
      graded.length > 0
        ? Math.round((graded.reduce((acc, a) => acc + a.finalMarks, 0) / graded.length) * 100) / 100
        : null;
    const passedCount = graded.filter(
      (a) => quiz.totalMarks > 0 && (a.finalMarks / quiz.totalMarks) * 100 >= quiz.passingPercentage
    ).length;
    const passRate = graded.length > 0 ? Math.round((passedCount / graded.length) * 10000) / 100 : null;

    return {
      quiz,
      statistics: {
        totalAttempts: attempts.length,
        gradedAttempts: graded.length,
        averageScore: avgScore,
        passRate,
      },
      attempts,
      questionAnalysis,
    };
  },
};
