import { learnerPracticeModel } from '../models/learnerPracticeModel.js';
import { learnerEngagementService } from './learnerEngagementService.js';
import {
  assertUuid,
  boolOf,
  cleanText,
  httpError,
  num,
  optionalUuid,
  parseJsonArray,
  round,
} from './learnerExperienceHelpers.js';
import {
  assertCourseEnrollment,
  classifyDifficulty,
  normalizePracticeQuestion,
  normalizePracticeSession,
} from './learnerPracticeService.js';

const DIFFICULTIES = ['MIXED', 'EASY', 'MEDIUM', 'HARD'];
const MODES = ['QUICK', 'TOPIC', 'REVISION'];

// Practice is a self-check surface only. It copies published questions into an
// isolated practice session and never writes to assessments, attempts or grades.
export const learnerPracticeSessionService = {
  async practiceOverview({ userId, organizationId }) {
    const [sessions, topics, accuracy] = await Promise.all([
      learnerPracticeModel.listPracticeSessions(userId, organizationId, 10),
      learnerPracticeModel.practiceTopics(userId, organizationId),
      learnerPracticeModel.learnerAccuracy(userId, organizationId),
    ]);
    const normalized = sessions.map(normalizePracticeSession);
    const completed = normalized.filter((session) => session.status === 'COMPLETED');
    const totals = accuracy.reduce(
      (acc, row) => ({
        attempts: acc.attempts + num(row.attempts),
        correct: acc.correct + num(row.correct),
      }),
      { attempts: 0, correct: 0 }
    );
    return {
      sessions: normalized,
      topics: topics.map((topic) => ({ ...topic, questionCount: num(topic.questionCount) })),
      recentSessions: completed.slice(0, 5),
      stats: {
        sessionsCompleted: completed.length,
        averageScore: completed.length
          ? round(completed.reduce((total, session) => total + num(session.score), 0) / completed.length)
          : 0,
        bestScore: completed.reduce((best, session) => Math.max(best, num(session.score)), 0),
        questionsPractised: totals.attempts,
        accuracy: totals.attempts ? Math.round((totals.correct / totals.attempts) * 100) : 0,
      },
    };
  },

  async createSession({ userId, organizationId, input }) {
    const mode = MODES.includes(input.mode) ? input.mode : 'QUICK';
    const difficulty = DIFFICULTIES.includes(input.difficulty) ? input.difficulty : 'MIXED';
    const requestedCount = Math.min(30, Math.max(5, Math.round(Number(input.questionCount) || 10)));
    const courseId = optionalUuid(input.courseId, 'Course');
    const assessmentId = optionalUuid(input.assessmentId, 'Assessment');
    if (courseId) await assertCourseEnrollment(courseId, userId, organizationId);
    const isTimed = input.isTimed === true;
    const durationMinutes = isTimed
      ? Math.min(120, Math.max(1, Math.round(Number(input.durationMinutes) || 15)))
      : null;

    let questions = [];
    if (mode === 'REVISION') {
      const copies = await learnerPracticeModel.incorrectQuestionCopies(
        userId,
        organizationId,
        requestedCount
      );
      if (copies.length === 0) {
        throw httpError(
          400,
          'NO_QUESTIONS',
          'You have no incorrect practice answers yet. Try a quick practice round first.'
        );
      }
      questions = copies.map((row) => ({
        questionText: row.questionText,
        questionType: row.questionType,
        options: parseJsonArray(row.options),
        correctOptionIndex: num(row.correctOptionIndex),
        explanation: row.explanation,
        source: 'REVISION',
        sourceQuestionId: row.sourceQuestionId,
      }));
    } else {
      const candidates = await learnerPracticeModel.listPublishedQuestions({
        learnerId: userId,
        organizationId,
        assessmentId,
        courseId,
        limit: 50,
      });
      const accuracy = await learnerPracticeModel.learnerAccuracy(userId, organizationId);
      const levelByQuestion = new Map(
        accuracy.map((row) => [
          row.questionId,
          classifyDifficulty(num(row.attempts), num(row.correct)),
        ])
      );
      const selected = [];
      const seen = new Set();
      for (const question of candidates) {
        if (selected.length >= requestedCount) break;
        if (seen.has(question.id)) continue;
        const level = levelByQuestion.get(question.id) || 'MEDIUM';
        if (difficulty !== 'MIXED' && level !== difficulty) continue;
        seen.add(question.id);
        selected.push(question);
      }
      // A difficulty filter may be too narrow for the available pool. Top up
      // with the remaining questions rather than failing the whole session.
      if (selected.length < Math.min(5, requestedCount)) {
        for (const question of candidates) {
          if (selected.length >= requestedCount) break;
          if (seen.has(question.id)) continue;
          seen.add(question.id);
          selected.push(question);
        }
      }
      if (selected.length === 0) {
        throw httpError(
          400,
          'NO_QUESTIONS',
          'No published questions are available for this selection yet.'
        );
      }
      questions = selected.map((row) => ({
        questionText: row.questionText,
        questionType: row.questionType,
        options: parseJsonArray(row.options),
        correctOptionIndex: num(row.correctOptionIndex),
        explanation: row.explanation,
        source: 'ASSESSMENT',
        sourceQuestionId: row.id,
      }));
    }

    const session = await learnerPracticeModel.insertPracticeSession({
      learnerId: userId,
      organizationId,
      courseId,
      mode,
      topic: cleanText(input.topic, 120, 'Topic'),
      difficulty,
      isTimed,
      durationMinutes,
      questions,
    });
    await learnerPracticeModel.insertPracticeQuestions(session.id, userId, organizationId, questions);
    return {
      id: session.id,
      startedAt: session.startedAt,
      questionCount: questions.length,
      mode,
      difficulty,
      isTimed,
      durationMinutes,
    };
  },

  async getSession({ userId, organizationId, sessionId }) {
    assertUuid(sessionId, 'Practice session');
    const session = await learnerPracticeModel.findPracticeSession(sessionId, userId, organizationId);
    if (!session) throw httpError(404, 'NOT_FOUND', 'Practice session not found.');
    const rows = await learnerPracticeModel.listPracticeQuestions(sessionId, userId, organizationId);
    return {
      session: normalizePracticeSession(session),
      questions: rows.map((row) => normalizePracticeQuestion(row, { reveal: boolOf(row.answered) })),
    };
  },

  async answer({ userId, organizationId, sessionId, questionId, selectedOptionIndex }) {
    assertUuid(sessionId, 'Practice session');
    assertUuid(questionId, 'Question');
    const session = await learnerPracticeModel.findPracticeSession(sessionId, userId, organizationId);
    if (!session) throw httpError(404, 'NOT_FOUND', 'Practice session not found.');
    if (session.status === 'COMPLETED') {
      throw httpError(409, 'SESSION_COMPLETED', 'This practice session is already finished.');
    }
    const question = await learnerPracticeModel.findPracticeQuestion(
      questionId,
      sessionId,
      userId,
      organizationId
    );
    if (!question) throw httpError(404, 'NOT_FOUND', 'Practice question not found.');
    if (boolOf(question.answered)) {
      throw httpError(409, 'ALREADY_ANSWERED', 'That question is already answered.');
    }
    const selected = Number(selectedOptionIndex);
    if (!Number.isInteger(selected) || selected < 0) {
      throw httpError(400, 'VALIDATION_ERROR', 'Choose an answer before submitting.');
    }
    const isCorrect = selected === num(question.correctOptionIndex);
    await learnerPracticeModel.answerPracticeQuestion({
      questionId,
      sessionId,
      learnerId: userId,
      organizationId,
      selectedIndex: selected,
      isCorrect,
    });
    const counts = await learnerPracticeModel.practiceCounts(sessionId, userId, organizationId);
    return {
      isCorrect,
      correctOptionIndex: num(question.correctOptionIndex),
      answered: num(counts.answered),
      total: num(counts.total),
      correct: num(counts.correct),
    };
  },

  async complete({ userId, organizationId, sessionId }) {
    assertUuid(sessionId, 'Practice session');
    const session = await learnerPracticeModel.findPracticeSession(sessionId, userId, organizationId);
    if (!session) throw httpError(404, 'NOT_FOUND', 'Practice session not found.');
    if (session.status === 'COMPLETED') {
      return learnerPracticeSessionService.getSession({ userId, organizationId, sessionId });
    }
    const counts = await learnerPracticeModel.practiceCounts(sessionId, userId, organizationId);
    const total = num(counts.total);
    const correct = num(counts.correct);
    const score = total ? round((correct / total) * 100) : 0;
    await learnerPracticeModel.completePracticeSession({
      sessionId,
      learnerId: userId,
      organizationId,
      correctCount: correct,
      score,
    });
    await learnerEngagementService.recordActivity({ userId, organizationId, source: 'PRACTICE' });
    return learnerPracticeSessionService.getSession({ userId, organizationId, sessionId });
  },
};
