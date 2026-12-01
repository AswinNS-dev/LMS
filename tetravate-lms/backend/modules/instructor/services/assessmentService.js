import { assessmentModel } from '../models/assessmentModel.js';
import { instructorCourseModel } from '../models/instructorCourseModel.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_QUESTION_TYPES = ['MULTIPLE_CHOICE', 'MULTIPLE_SELECT', 'TRUE_FALSE', 'DESCRIPTIVE'];
const MAX_TITLE_LENGTH = 255;
const MAX_TEXT_LENGTH = 5000;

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

export function scoreObjectiveQuestion(question, selectedAnswers = []) {
  const type = question?.questionType;
  const maxMarks = Number(question?.marks) || 0;
  const correct = Array.isArray(question?.correctAnswers)
    ? [...new Set(question.correctAnswers.map(String))]
    : [];
  const selected = Array.isArray(selectedAnswers)
    ? [...new Set(selectedAnswers.map(String))]
    : [];

  if (selected.length === 0 || correct.length === 0 || maxMarks <= 0) {
    return { isCorrect: false, marksAwarded: 0 };
  }

  if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE') {
    const isCorrect = selected.length === 1 && correct.length === 1 && selected[0] === correct[0];
    return { isCorrect, marksAwarded: isCorrect ? maxMarks : 0 };
  }

  if (type === 'MULTIPLE_SELECT') {
    const isCorrect =
      selected.length === correct.length && correct.every((ans) => selected.includes(ans));
    return { isCorrect, marksAwarded: isCorrect ? maxMarks : 0 };
  }

  return { isCorrect: false, marksAwarded: 0 };
}

function normalizeAndValidateQuestion(payload) {
  const { questionType, questionText, options, correctAnswers, expectedAnswer, explanation, marks } = payload;
  if (!VALID_QUESTION_TYPES.includes(questionType)) {
    throw createError(400, 'VALIDATION_ERROR', `Invalid question type. Allowed: ${VALID_QUESTION_TYPES.join(', ')}`);
  }
  const trimmedText = questionText ? String(questionText).trim() : '';
  if (!trimmedText) {
    throw createError(400, 'VALIDATION_ERROR', 'Question text is required');
  }
  if (trimmedText.length > MAX_TEXT_LENGTH) {
    throw createError(400, 'VALIDATION_ERROR', `Question text must be ${MAX_TEXT_LENGTH} characters or fewer`);
  }

  if (marks === '' || marks === null || marks === undefined) {
    throw createError(400, 'VALIDATION_ERROR', 'Question marks are required');
  }
  const numericMarks = Number(marks);
  if (!Number.isFinite(numericMarks) || numericMarks <= 0) {
    throw createError(400, 'VALIDATION_ERROR', 'Question marks must be a positive number');
  }

  let normalizedOptions = [];
  let normalizedCorrect = [];
  let normalizedExpected = '';

  if (questionType === 'MULTIPLE_CHOICE' || questionType === 'MULTIPLE_SELECT') {
    if (!Array.isArray(options) || options.length < 2) {
      throw createError(400, 'VALIDATION_ERROR', 'Objective questions require at least 2 options');
    }

    const seenIds = new Set();
    normalizedOptions = options.map((opt, idx) => {
      const id = opt?.id ? String(opt.id).trim() : '';
      const text = opt?.text ? String(opt.text).trim() : '';
      if (!id) {
        throw createError(400, 'VALIDATION_ERROR', `Option ${idx + 1} is missing an identifier`);
      }
      if (seenIds.has(id)) {
        throw createError(400, 'VALIDATION_ERROR', 'Duplicate option identifier detected');
      }
      if (!text) {
        throw createError(400, 'VALIDATION_ERROR', `Option ${idx + 1} text cannot be blank`);
      }
      seenIds.add(id);
      return { id, text };
    });

    if (!Array.isArray(correctAnswers) || correctAnswers.length === 0) {
      throw createError(400, 'VALIDATION_ERROR', 'At least one correct answer must be selected');
    }
    const dedupedAnswers = [...new Set(correctAnswers.map(String))];
    if (questionType === 'MULTIPLE_CHOICE' && dedupedAnswers.length !== 1) {
      throw createError(400, 'VALIDATION_ERROR', 'Multiple choice questions must have exactly 1 correct answer');
    }
    for (const ans of dedupedAnswers) {
      if (!seenIds.has(ans)) {
        throw createError(400, 'VALIDATION_ERROR', 'Correct answer must match one of the provided options');
      }
    }
    normalizedCorrect = dedupedAnswers;
  } else if (questionType === 'TRUE_FALSE') {
    if (!Array.isArray(correctAnswers) || correctAnswers.length !== 1 || !['TRUE', 'FALSE'].includes(correctAnswers[0])) {
      throw createError(400, 'VALIDATION_ERROR', 'True/False questions require TRUE or FALSE as the correct answer');
    }
    normalizedCorrect = [correctAnswers[0]];
  } else if (questionType === 'DESCRIPTIVE') {
    normalizedExpected = expectedAnswer ? String(expectedAnswer).trim() : '';
  }

  return {
    questionType,
    questionText: trimmedText,
    options: normalizedOptions,
    correctAnswers: normalizedCorrect,
    expectedAnswer: normalizedExpected,
    explanation: explanation ? String(explanation).trim() : '',
    marks: numericMarks,
  };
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
    const {
      courseId,
      title,
      description,
      durationMinutes,
      passingPercentage = 50,
      maxAttempts = 1,
      availableFrom,
      availableUntil,
    } = payload;

    if (!courseId || !UUID_REGEX.test(courseId)) throw createError(400, 'VALIDATION_ERROR', 'Valid courseId is required');
    const trimmedTitle = title ? String(title).trim() : '';
    if (!trimmedTitle) throw createError(400, 'VALIDATION_ERROR', 'Quiz title is required');
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Title must be ${MAX_TITLE_LENGTH} characters or fewer`);
    }
    const trimmedDesc = description ? String(description).trim() : '';
    if (trimmedDesc.length > MAX_TEXT_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Description must be ${MAX_TEXT_LENGTH} characters or fewer`);
    }

    const numericDuration = Number(durationMinutes);
    if (!Number.isInteger(numericDuration) || numericDuration <= 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Duration must be a positive whole number of minutes');
    }
    const numericPassing = Number(passingPercentage);
    if (passingPercentage === '' || passingPercentage === null || !Number.isFinite(numericPassing) || numericPassing < 0 || numericPassing > 100) {
      throw createError(400, 'VALIDATION_ERROR', 'Passing percentage must be between 0 and 100');
    }
    const numericAttempts = Number(maxAttempts);
    if (!Number.isInteger(numericAttempts) || numericAttempts < 1) {
      throw createError(400, 'VALIDATION_ERROR', 'Maximum attempts must be an integer of at least 1');
    }

    const parsedFrom = availableFrom ? new Date(availableFrom) : null;
    const parsedUntil = availableUntil ? new Date(availableUntil) : null;
    if (parsedFrom && Number.isNaN(parsedFrom.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid availability start date');
    }
    if (parsedUntil && Number.isNaN(parsedUntil.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid availability end date');
    }
    if (parsedFrom && parsedUntil && parsedUntil <= parsedFrom) {
      throw createError(400, 'VALIDATION_ERROR', 'Availability end date must be after start date');
    }

    const course = await assessmentModel.verifyCourseOwnership(courseId, instructorId, organizationId);
    if (!course) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or not assigned to your account');

    return assessmentModel.createQuiz({
      courseId,
      organizationId,
      createdBy: instructorId,
      title: trimmedTitle,
      description: trimmedDesc,
      durationMinutes: numericDuration,
      passingPercentage: numericPassing,
      maxAttempts: numericAttempts,
      availableFrom: parsedFrom ? parsedFrom.toISOString() : null,
      availableUntil: parsedUntil ? parsedUntil.toISOString() : null,
    });
  },

  async updateQuiz(quizId, instructorId, organizationId, payload) {
    assertUuid(quizId, 'quiz');
    const existing = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const title = payload.title !== undefined ? String(payload.title || '').trim() : existing.title;
    if (!title) throw createError(400, 'VALIDATION_ERROR', 'Quiz title is required');
    if (title.length > MAX_TITLE_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Title must be ${MAX_TITLE_LENGTH} characters or fewer`);
    }
    const description =
      payload.description !== undefined ? String(payload.description || '').trim() : existing.description;
    if (description.length > MAX_TEXT_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Description must be ${MAX_TEXT_LENGTH} characters or fewer`);
    }

    const durationMinutes = Number(payload.durationMinutes ?? existing.durationMinutes);
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      throw createError(400, 'VALIDATION_ERROR', 'Duration must be a positive whole number of minutes');
    }
    const rawPassing = payload.passingPercentage !== undefined ? payload.passingPercentage : existing.passingPercentage;
    const passingPercentage = Number(rawPassing);
    if (rawPassing === '' || rawPassing === null || !Number.isFinite(passingPercentage) || passingPercentage < 0 || passingPercentage > 100) {
      throw createError(400, 'VALIDATION_ERROR', 'Passing percentage must be between 0 and 100');
    }
    const maxAttempts = Number(payload.maxAttempts ?? existing.maxAttempts);
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
      throw createError(400, 'VALIDATION_ERROR', 'Max attempts must be an integer >= 1');
    }

    const rawFrom = payload.availableFrom !== undefined ? payload.availableFrom : existing.availableFrom;
    const rawUntil = payload.availableUntil !== undefined ? payload.availableUntil : existing.availableUntil;
    const parsedFrom = rawFrom ? new Date(rawFrom) : null;
    const parsedUntil = rawUntil ? new Date(rawUntil) : null;
    if (parsedFrom && Number.isNaN(parsedFrom.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid availability start date');
    }
    if (parsedUntil && Number.isNaN(parsedUntil.getTime())) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid availability end date');
    }
    if (parsedFrom && parsedUntil && parsedUntil <= parsedFrom) {
      throw createError(400, 'VALIDATION_ERROR', 'Availability end date must be after start date');
    }

    return assessmentModel.updateQuiz(quizId, organizationId, {
      title,
      description,
      durationMinutes,
      passingPercentage,
      maxAttempts,
      availableFrom: parsedFrom ? parsedFrom.toISOString() : null,
      availableUntil: parsedUntil ? parsedUntil.toISOString() : null,
    });
  },

  async togglePublish(quizId, instructorId, organizationId, isPublished) {
    assertUuid(quizId, 'quiz');
    const existing = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');

    const nextPublish = typeof isPublished === 'boolean' ? isPublished : !existing.isPublished;
    if (existing.status === 'ARCHIVED' && nextPublish) {
      throw createError(400, 'VALIDATION_ERROR', 'Archived quizzes cannot be published directly. Restore to Draft first.');
    }
    if (nextPublish) {
      if (existing.questionCount === 0 || existing.totalMarks <= 0 || !(existing.durationMinutes > 0)) {
        throw createError(400, 'VALIDATION_ERROR', 'Cannot publish a quiz with no questions, zero marks, or invalid duration');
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

    const normalized = normalizeAndValidateQuestion(payload);
    return assessmentModel.addQuestionToQuiz({
      quizId,
      courseId: quiz.courseId,
      organizationId,
      ...normalized,
    });
  },

  async updateQuestion(questionId, instructorId, organizationId, payload) {
    assertUuid(questionId, 'question');
    const existing = await assessmentModel.findQuestionOwnedByInstructor(questionId, instructorId, organizationId);
    if (!existing) throw createError(404, 'QUESTION_NOT_FOUND', 'Question not found or access denied');

    const nextType = payload.questionType || existing.questionType;
    const merged = {
      questionType: nextType,
      questionText: payload.questionText !== undefined ? payload.questionText : existing.questionText,
      options: payload.options !== undefined ? payload.options : existing.options,
      correctAnswers: payload.correctAnswers !== undefined ? payload.correctAnswers : existing.correctAnswers,
      expectedAnswer: payload.expectedAnswer !== undefined ? payload.expectedAnswer : existing.expectedAnswer,
      explanation: payload.explanation !== undefined ? payload.explanation : existing.explanation,
      marks: payload.marks !== undefined ? payload.marks : existing.marks,
    };
    const normalized = normalizeAndValidateQuestion(merged);

    const usedCount = await assessmentModel.countQuestionResponses(questionId, organizationId);
    if (usedCount > 0) {
      if (normalized.questionType !== existing.questionType || normalized.marks !== existing.marks) {
        throw createError(
          409,
          'QUESTION_IN_USE',
          'Cannot change question type or marks after learners have submitted responses'
        );
      }
    }

    return assessmentModel.updateQuestion(questionId, existing.quizId, organizationId, normalized);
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
    const normalized = normalizeAndValidateQuestion(payload);
    const course = await assessmentModel.verifyCourseOwnership(payload.courseId, instructorId, organizationId);
    if (!course) throw createError(404, 'COURSE_NOT_FOUND', 'Course not found or access denied');

    return assessmentModel.createBankQuestion({
      courseId: payload.courseId,
      organizationId,
      createdBy: instructorId,
      topic: payload.topic ? String(payload.topic).trim() : '',
      ...normalized,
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
    const normalized = normalizeAndValidateQuestion(merged);

    return assessmentModel.updateBankQuestion(questionId, organizationId, {
      topic: merged.topic ? String(merged.topic).trim() : '',
      ...normalized,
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
  async listQuizAttempts(
    quizId,
    instructorId,
    organizationId,
    { status, publishedFilter, search, sort } = {}
  ) {
    assertUuid(quizId, 'quiz');
    const quiz = await assessmentModel.findQuizById(quizId, instructorId, organizationId);
    if (!quiz) throw createError(404, 'QUIZ_NOT_FOUND', 'Quiz not found or access denied');
    const attempts = await assessmentModel.findAttempts({
      instructorId,
      organizationId,
      quizId,
      status,
      publishedFilter,
      search,
      sort,
    });
    return { quiz, attempts };
  },

  async listGradingQueue(
    instructorId,
    organizationId,
    { status, courseId, quizId, publishedFilter, search, sort } = {}
  ) {
    if (courseId && courseId !== 'ALL') assertUuid(courseId, 'course');
    if (quizId && quizId !== 'ALL') assertUuid(quizId, 'quiz');

    const [attempts, summary, courses, quizzes] = await Promise.all([
      assessmentModel.findAttempts({
        instructorId,
        organizationId,
        status,
        courseId,
        quizId,
        publishedFilter,
        search,
        sort,
      }),
      assessmentModel.getSummary(instructorId, organizationId),
      instructorCourseModel.findAssignedCourses(instructorId, organizationId),
      assessmentModel.findQuizzes(instructorId, organizationId, { courseId }),
    ]);
    return {
      attempts,
      summary,
      courses: courses.map((c) => ({ id: c.id, title: c.title })),
      quizzes: quizzes.map((q) => ({ id: q.id, title: q.title, courseId: q.courseId })),
    };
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

    if (!Array.isArray(questionScores)) {
      throw createError(400, 'VALIDATION_ERROR', 'questionScores must be an array');
    }

    const trimmedFeedback = feedback ? String(feedback).trim() : '';
    if (trimmedFeedback.length > MAX_TEXT_LENGTH) {
      throw createError(400, 'VALIDATION_ERROR', `Feedback must be ${MAX_TEXT_LENGTH} characters or fewer`);
    }

    const responses = await assessmentModel.findAttemptResponses(attemptId, organizationId);
    const responseByQ = new Map(responses.map((r) => [r.questionId, r]));

    const submittedByQ = new Map();
    for (const item of questionScores) {
      if (!item || !item.questionId) {
        throw createError(400, 'VALIDATION_ERROR', 'Each question score must include questionId');
      }
      if (submittedByQ.has(item.questionId)) {
        throw createError(400, 'VALIDATION_ERROR', `Duplicate score submitted for question ${item.questionId}`);
      }
      const resp = responseByQ.get(item.questionId);
      if (!resp) {
        throw createError(400, 'VALIDATION_ERROR', `Question ${item.questionId} does not belong to this attempt`);
      }
      if (resp.questionType !== 'DESCRIPTIVE') {
        throw createError(
          400,
          'VALIDATION_ERROR',
          `Manual marks cannot be assigned to objective (${resp.questionType}) question ${item.questionId}`
        );
      }
      if (item.marksAwarded === '' || item.marksAwarded === null || item.marksAwarded === undefined) {
        throw createError(400, 'VALIDATION_ERROR', 'Awarded marks are required for evaluated descriptive questions');
      }
      const awarded = Number(item.marksAwarded);
      if (!Number.isFinite(awarded) || awarded < 0) {
        throw createError(400, 'VALIDATION_ERROR', 'Question marks cannot be negative');
      }
      if (awarded > resp.maxMarks) {
        throw createError(400, 'VALIDATION_ERROR', `Marks (${awarded}) exceed question maximum (${resp.maxMarks})`);
      }

      submittedByQ.set(item.questionId, {
        questionId: item.questionId,
        marksAwarded: awarded,
        feedback: item.feedback ? String(item.feedback).trim() : '',
      });
    }

    // Aggregate objective marks once from persisted objective responses (or preserved autoMarks when none)
    const objectiveResponses = responses.filter((r) => r.questionType !== 'DESCRIPTIVE');
    const objectiveMarks =
      objectiveResponses.length > 0
        ? Math.round(objectiveResponses.reduce((sum, r) => sum + Number(r.marksAwarded || 0), 0) * 100) / 100
        : attempt.autoMarks;

    // Aggregate manual marks across ALL descriptive responses so partial updates stay accurate
    let manualMarks = 0;
    let hasPendingDescriptive = false;
    for (const r of responses) {
      if (r.questionType !== 'DESCRIPTIVE') continue;
      if (submittedByQ.has(r.questionId)) {
        manualMarks += submittedByQ.get(r.questionId).marksAwarded;
      } else if (r.requiresManualGrading) {
        hasPendingDescriptive = true;
      } else {
        manualMarks += Number(r.marksAwarded || 0);
      }
    }
    manualMarks = Math.round(manualMarks * 100) / 100;

    const finalMarks = Math.round((objectiveMarks + manualMarks) * 100) / 100;
    if (finalMarks > attempt.totalMarks) {
      throw createError(400, 'VALIDATION_ERROR', `Total marks (${finalMarks}) exceed quiz maximum (${attempt.totalMarks})`);
    }

    const validatedScores = Array.from(submittedByQ.values());
    const attemptStatus = hasPendingDescriptive ? 'PENDING_EVALUATION' : 'GRADED';

    // Never silently unpublish an already published attempt during re-evaluation
    let effectiveResultPublished = null;
    if (publishResult === true) {
      if (attemptStatus !== 'GRADED') {
        throw createError(400, 'VALIDATION_ERROR', 'All descriptive questions must be graded before publishing results');
      }
      effectiveResultPublished = true;
    } else if (!attempt.resultPublished && publishResult === false) {
      effectiveResultPublished = false;
    }

    return assessmentModel.saveAttemptEvaluation({
      attemptId: attempt.id,
      quizId: attempt.quizId,
      courseId: attempt.courseId,
      organizationId,
      evaluatorId: instructorId,
      questionScores: validatedScores,
      autoMarks: objectiveMarks,
      manualMarks,
      finalMarks,
      attemptStatus,
      feedback: trimmedFeedback,
      resultPublished: effectiveResultPublished,
    });
  },

  async publishAttemptResult(attemptId, instructorId, organizationId, { resultPublished = true } = {}) {
    assertUuid(attemptId, 'attempt');
    const attempt = await assessmentModel.findAttemptById(attemptId, instructorId, organizationId);
    if (!attempt) throw createError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found or access denied');
    const nextPublished = typeof resultPublished === 'boolean' ? resultPublished : true;
    if (nextPublished && attempt.status !== 'GRADED' && attempt.status !== 'AUTO_GRADED') {
      throw createError(400, 'VALIDATION_ERROR', 'Attempt must be fully graded before publishing results');
    }
    return assessmentModel.publishAttemptResult(attemptId, organizationId, {
      evaluatorId: instructorId,
      resultPublished: nextPublished,
    });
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
    const pendingEvaluations = attempts.filter((a) => a.status === 'PENDING_EVALUATION').length;
    const completedAttempts = attempts.filter((a) =>
      ['SUBMITTED', 'AUTO_GRADED', 'PENDING_EVALUATION', 'GRADED', 'TIMED_OUT'].includes(a.status)
    ).length;
    const publishedCount = attempts.filter((a) => a.resultPublished).length;

    const scores = graded.map((a) => a.finalMarks);
    const avgScore =
      scores.length > 0
        ? Math.round((scores.reduce((acc, s) => acc + s, 0) / scores.length) * 100) / 100
        : null;
    const highestScore = scores.length > 0 ? Math.max(...scores) : null;
    const lowestScore = scores.length > 0 ? Math.min(...scores) : null;
    const passedCount = graded.filter(
      (a) => quiz.totalMarks > 0 && (a.finalMarks / quiz.totalMarks) * 100 >= quiz.passingPercentage
    ).length;
    const passRate = graded.length > 0 ? Math.round((passedCount / graded.length) * 10000) / 100 : null;

    return {
      quiz,
      statistics: {
        totalAttempts: attempts.length,
        completedAttempts,
        pendingEvaluations,
        gradedAttempts: graded.length,
        publishedCount,
        averageScore: avgScore,
        highestScore,
        lowestScore,
        passRate,
      },
      attempts,
      questionAnalysis,
    };
  },
};
