import { learnerPracticeModel } from '../models/learnerPracticeModel.js';
import { learnerModel } from '../models/learnerModel.js';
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

const RATINGS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];
const DIFFICULTIES = ['MIXED', 'EASY', 'MEDIUM', 'HARD'];

// Simplified spaced repetition. Intervals are deliberately conservative: a
// forgotten card returns within the same session, and a card counts as
// mastered only after three successful reviews.
function nextSchedule(card, rating) {
  let ease = Number(card.easeFactor) || 2.5;
  let interval = Number(card.intervalDays) || 0;
  let repetitions = Number(card.repetitions) || 0;

  if (rating === 'AGAIN') {
    repetitions = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
  } else if (rating === 'HARD') {
    repetitions += 1;
    interval = Math.max(1, Math.round(Math.max(interval, 1) * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else if (rating === 'GOOD') {
    repetitions += 1;
    interval = repetitions === 1 ? 1 : repetitions === 2 ? 3 : Math.max(1, Math.round(interval * ease));
  } else {
    repetitions += 1;
    interval = repetitions === 1 ? 2 : Math.max(1, Math.round(Math.max(interval, 1) * ease * 1.3));
    ease = Math.min(2.8, ease + 0.15);
  }

  // "Again" brings the card back in ten minutes; other ratings use whole days.
  const dueAt = new Date(
    rating === 'AGAIN' ? Date.now() + 10 * 60 * 1000 : Date.now() + interval * 86400000
  ).toISOString();

  return { easeFactor: round(ease), intervalDays: interval, repetitions, dueAt };
}

function normalizeDeck(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    topic: row.topic,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    cardCount: num(row.cardCount),
    dueCount: num(row.dueCount),
    masteredCount: num(row.masteredCount),
    lastStudiedAt: row.lastStudiedAt || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function normalizeCard(row) {
  return {
    id: row.id,
    deckId: row.deckId,
    front: row.front,
    back: row.back,
    imageUrl: row.imageUrl || null,
    topic: row.topic || null,
    easeFactor: num(row.easeFactor) || 2.5,
    intervalDays: num(row.intervalDays),
    repetitions: num(row.repetitions),
    dueAt: row.dueAt || null,
    lastReviewedAt: row.lastReviewedAt || null,
  };
}

function normalizePracticeSession(row) {
  return {
    id: row.id,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    mode: row.mode,
    topic: row.topic,
    difficulty: row.difficulty,
    isTimed: boolOf(row.isTimed),
    durationMinutes: num(row.durationMinutes),
    questionCount: num(row.questionCount),
    correctCount: num(row.correctCount),
    score: row.score === null || row.score === undefined ? null : num(row.score),
    status: row.status,
    startedAt: row.startedAt,
    completedAt: row.completedAt || null,
  };
}

function normalizePracticeQuestion(row, { reveal = false } = {}) {
  const question = {
    id: row.id,
    position: num(row.position),
    questionText: row.questionText,
    questionType: row.questionType,
    options: parseJsonArray(row.options),
    answered: boolOf(row.answered),
    selectedOptionIndex:
      row.selectedOptionIndex === null || row.selectedOptionIndex === undefined
        ? null
        : num(row.selectedOptionIndex),
    isCorrect: boolOf(row.isCorrect),
  };
  if (reveal) {
    question.correctOptionIndex =
      row.correctOptionIndex === null || row.correctOptionIndex === undefined
        ? null
        : num(row.correctOptionIndex);
    question.explanation = row.explanation || null;
  }
  return question;
}

// Difficulty is derived from the learner's own practice accuracy, never from an
// invented rating stored against instructor content.
function classifyDifficulty(attempts, correct) {
  if (!attempts) return 'MEDIUM';
  const ratio = correct / attempts;
  if (ratio >= 0.8) return 'EASY';
  if (ratio < 0.4) return 'HARD';
  return 'MEDIUM';
}

async function assertCourseEnrollment(courseId, userId, organizationId) {
  const enrollment = await learnerModel.findEnrollment(userId, courseId, organizationId);
  if (!enrollment) {
    throw httpError(404, 'COURSE_NOT_FOUND', 'That course is not part of your enrollment.');
  }
  return enrollment;
}

export const learnerPracticeService = {
  // -------------------------------------------------------------------------
  // Flashcards
  // -------------------------------------------------------------------------
  async listDecks(userId, organizationId) {
    const rows = await learnerPracticeModel.listDecks(userId, organizationId);
    return rows.map(normalizeDeck);
  },

  async getDeck({ userId, organizationId, deckId }) {
    assertUuid(deckId, 'Deck');
    const deck = await learnerPracticeModel.findDeck(deckId, userId, organizationId);
    if (!deck) throw httpError(404, 'NOT_FOUND', 'Flashcard deck not found.');
    const cards = await learnerPracticeModel.listCards(deckId, userId, organizationId);
    return {
      deck: normalizeDeck({ ...deck, cardCount: cards.length }),
      cards: cards.map(normalizeCard),
    };
  },

  async createDeck({ userId, organizationId, input }) {
    const title = cleanText(input.title, 150, 'Deck title', { required: true });
    const courseId = optionalUuid(input.courseId, 'Course');
    if (courseId) await assertCourseEnrollment(courseId, userId, organizationId);
    const deckId = await learnerPracticeModel.insertDeck({
      learnerId: userId,
      organizationId,
      courseId,
      title,
      description: cleanText(input.description, 500, 'Description'),
      topic: cleanText(input.topic, 80, 'Topic'),
    });
    return learnerPracticeService.getDeck({ userId, organizationId, deckId });
  },

  async updateDeck({ userId, organizationId, deckId, input }) {
    assertUuid(deckId, 'Deck');
    const existing = await learnerPracticeModel.findDeck(deckId, userId, organizationId);
    if (!existing) throw httpError(404, 'NOT_FOUND', 'Flashcard deck not found.');
    const changes = {};
    if (input.title !== undefined) {
      changes.title = cleanText(input.title, 150, 'Deck title', { required: true });
    }
    if (input.description !== undefined) {
      changes.description = cleanText(input.description, 500, 'Description');
    }
    if (input.topic !== undefined) changes.topic = cleanText(input.topic, 80, 'Topic');
    if (input.courseId !== undefined) {
      const courseId = optionalUuid(input.courseId, 'Course');
      if (courseId) await assertCourseEnrollment(courseId, userId, organizationId);
      changes.courseId = courseId;
    }
    if (Object.keys(changes).length === 0) {
      throw httpError(400, 'VALIDATION_ERROR', 'Nothing to update.');
    }
    await learnerPracticeModel.updateDeck({ deckId, learnerId: userId, organizationId, changes });
    return learnerPracticeService.getDeck({ userId, organizationId, deckId });
  },

  async deleteDeck({ userId, organizationId, deckId }) {
    assertUuid(deckId, 'Deck');
    const deleted = await learnerPracticeModel.deleteDeck(deckId, userId, organizationId);
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'Flashcard deck not found.');
    return { deleted: true };
  },

  async createCard({ userId, organizationId, deckId, input }) {
    assertUuid(deckId, 'Deck');
    const deck = await learnerPracticeModel.findDeck(deckId, userId, organizationId);
    if (!deck) throw httpError(404, 'NOT_FOUND', 'Flashcard deck not found.');
    const cardId = await learnerPracticeModel.insertCard({
      deckId,
      learnerId: userId,
      organizationId,
      front: cleanText(input.front, 1000, 'Front of card', { required: true }),
      back: cleanText(input.back, 4000, 'Back of card', { required: true }),
      imageUrl: cleanText(input.imageUrl, 1000, 'Image URL'),
      topic: cleanText(input.topic, 80, 'Topic'),
    });
    const card = await learnerPracticeModel.findCard(cardId, userId, organizationId);
    return normalizeCard(card);
  },

  async updateCard({ userId, organizationId, cardId, input }) {
    assertUuid(cardId, 'Card');
    const existing = await learnerPracticeModel.findCard(cardId, userId, organizationId);
    if (!existing) throw httpError(404, 'NOT_FOUND', 'Flashcard not found.');
    const changes = {};
    if (input.front !== undefined) {
      changes.front = cleanText(input.front, 1000, 'Front of card', { required: true });
    }
    if (input.back !== undefined) {
      changes.back = cleanText(input.back, 4000, 'Back of card', { required: true });
    }
    if (input.imageUrl !== undefined) {
      changes.imageUrl = cleanText(input.imageUrl, 1000, 'Image URL');
    }
    if (input.topic !== undefined) changes.topic = cleanText(input.topic, 80, 'Topic');
    if (Object.keys(changes).length === 0) return normalizeCard(existing);
    await learnerPracticeModel.updateCard({ cardId, learnerId: userId, organizationId, changes });
    const card = await learnerPracticeModel.findCard(cardId, userId, organizationId);
    return normalizeCard(card);
  },

  async deleteCard({ userId, organizationId, cardId }) {
    assertUuid(cardId, 'Card');
    const deleted = await learnerPracticeModel.deleteCard(cardId, userId, organizationId);
    if (!deleted) throw httpError(404, 'NOT_FOUND', 'Flashcard not found.');
    return { deleted: true };
  },

  async getStudyQueue({ userId, organizationId, deckId, limit }) {
    assertUuid(deckId, 'Deck');
    const deck = await learnerPracticeModel.findDeck(deckId, userId, organizationId);
    if (!deck) throw httpError(404, 'NOT_FOUND', 'Flashcard deck not found.');
    const cards = await learnerPracticeModel.dueCardsForDeck(
      deckId,
      userId,
      organizationId,
      Math.min(60, Math.max(1, Number(limit) || 20))
    );
    return { deck: normalizeDeck(deck), cards: cards.map(normalizeCard) };
  },

  async reviewCard({ userId, organizationId, cardId, rating }) {
    assertUuid(cardId, 'Card');
    if (!RATINGS.includes(rating)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Choose Again, Hard, Good or Easy.');
    }
    const card = await learnerPracticeModel.findCard(cardId, userId, organizationId);
    if (!card) throw httpError(404, 'NOT_FOUND', 'Flashcard not found.');
    const schedule = nextSchedule(card, rating);
    await learnerPracticeModel.saveCardReview({
      cardId,
      deckId: card.deckId,
      learnerId: userId,
      organizationId,
      rating,
      ...schedule,
    });
    await learnerPracticeModel.updateDeck({
      deckId: card.deckId,
      learnerId: userId,
      organizationId,
      changes: { lastStudiedAt: new Date().toISOString() },
    });
    await learnerEngagementService.recordActivity({ userId, organizationId, source: 'FLASHCARD' });
    return {
      cardId,
      rating,
      nextDueAt: schedule.dueAt,
      intervalDays: schedule.intervalDays,
      easeFactor: schedule.easeFactor,
      mastered: schedule.repetitions >= 3,
    };
  },

  async flashcardsOverview({ userId, organizationId }) {
    const deckRows = await learnerPracticeModel.listDecks(userId, organizationId);
    const summary = await learnerPracticeModel.flashcardSummary(
      userId,
      organizationId,
      new Date(Date.now() - 7 * 86400000).toISOString()
    );
    const decks = deckRows.map(normalizeDeck);
    return {
      decks,
      summary: {
        totalDecks: decks.length,
        totalCards: num(summary.totalCards),
        dueCards: num(summary.dueCards),
        reviewsThisWeek: num(summary.reviewsThisWeek),
        masteredCards: decks.reduce((total, deck) => total + deck.masteredCount, 0),
      },
    };
  },
};

export { nextSchedule, classifyDifficulty, normalizePracticeSession, normalizePracticeQuestion, assertCourseEnrollment };
