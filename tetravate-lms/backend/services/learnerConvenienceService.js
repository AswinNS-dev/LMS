import { learnerConvenienceModel } from '../models/learnerConvenienceModel.js';
import { learnerModel } from '../models/learnerModel.js';
import { assertUuid, boolOf, cleanText, httpError, num, optionalUuid } from './learnerExperienceHelpers.js';

const SEARCH_TYPES = ['ALL', 'COURSE', 'LESSON', 'NOTE', 'BOOKMARK', 'FLASHCARD', 'DISCUSSION', 'PRACTICE'];

function excerptOf(value, term, length = 160) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const index = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  const start = index > 60 ? index - 60 : 0;
  return (start > 0 ? '...' : '') + text.slice(start, start + length) + (text.length > start + length ? '...' : '');
}

function defaultsForAccessibility() {
  return {
    fontScale: 100,
    textSpacing: 0,
    reducedMotion: false,
    highContrast: false,
    captionsEnabled: false,
    transcriptVisible: false,
    updatedAt: null,
    isDefault: true,
  };
}

export const learnerConvenienceService = {
  // -------------------------------------------------------------------------
  // Global learning search
  // -------------------------------------------------------------------------
  async search({ userId, organizationId, term, type = 'ALL', record = true }) {
    const query = cleanText(term, 120, 'Search term', { required: true });
    if (query.length < 2) {
      throw httpError(400, 'VALIDATION_ERROR', 'Type at least two characters to search.');
    }
    const scope = SEARCH_TYPES.includes(type) ? type : 'ALL';
    const pattern = '%' + query + '%';
    const wanted = (name) => scope === 'ALL' || scope === name;

    const [courses, lessons, notes, bookmarks, decks, discussions, practiceSets] = await Promise.all([
      wanted('COURSE') ? learnerConvenienceModel.searchCourses(userId, organizationId, pattern) : [],
      wanted('LESSON') ? learnerConvenienceModel.searchLessons(userId, organizationId, pattern) : [],
      wanted('NOTE') ? learnerConvenienceModel.searchNotes(userId, organizationId, pattern) : [],
      wanted('BOOKMARK') ? learnerConvenienceModel.searchBookmarks(userId, organizationId, pattern) : [],
      wanted('FLASHCARD') ? learnerConvenienceModel.searchDecks(userId, organizationId, pattern) : [],
      wanted('DISCUSSION') ? learnerConvenienceModel.searchDiscussions(userId, organizationId, pattern) : [],
      wanted('PRACTICE') ? learnerConvenienceModel.searchAiSets(userId, organizationId, pattern) : [],
    ]);

    const results = [];
    for (const row of courses) {
      results.push({
        type: 'COURSE',
        id: row.id,
        title: row.title,
        excerpt: excerptOf(row.description, query),
        meta: row.category || 'Course',
        link: '/learner/courses/' + row.id,
      });
    }
    for (const row of lessons) {
      results.push({
        type: 'LESSON',
        id: row.id,
        title: row.title,
        excerpt: excerptOf(row.contentText || row.description, query),
        meta: row.courseTitle,
        link: '/learner/courses/' + row.courseId + '/learn/' + row.id,
      });
    }
    for (const row of notes) {
      results.push({
        type: 'NOTE',
        id: row.id,
        title: row.title || 'Untitled note',
        excerpt: excerptOf(row.content, query),
        meta: row.courseId ? 'Note in a course' : 'Personal note',
        link: '/learner/notes?note=' + row.id,
      });
    }
    for (const row of bookmarks) {
      results.push({
        type: 'BOOKMARK',
        id: row.id,
        title: row.title,
        excerpt: excerptOf(row.note, query),
        meta: row.bookmarkType === 'RESOURCE' ? 'Saved resource' : 'Bookmark',
        link: row.lessonId
          ? '/learner/courses/' + row.courseId + '/learn/' + row.lessonId
          : '/learner/courses/' + row.courseId,
      });
    }
    for (const row of decks) {
      results.push({
        type: 'FLASHCARD',
        id: row.id,
        title: row.title,
        excerpt: excerptOf(row.description || row.topic, query),
        meta: num(row.cardCount) + ' cards',
        link: '/learner/flashcards?deck=' + row.id,
      });
    }
    for (const row of discussions) {
      results.push({
        type: 'DISCUSSION',
        id: row.id,
        title: row.title,
        excerpt: excerptOf(row.body, query),
        meta: row.courseTitle,
        link: '/learner/discussions?thread=' + row.id,
      });
    }
    for (const row of practiceSets) {
      results.push({
        type: 'PRACTICE',
        id: row.id,
        title: row.title,
        excerpt: 'AI-generated practice set',
        meta: num(row.questionCount) + ' questions',
        link: '/learner/practice?aiSet=' + row.id,
      });
    }

    if (record) {
      try {
        await learnerConvenienceModel.recordSearch(userId, organizationId, query);
      } catch (error) {
        console.error('[learner] search history not recorded:', error.message);
      }
    }

    const counts = results.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + 1;
      return acc;
    }, {});

    return { term: query, type: scope, results: results.slice(0, 40), total: results.length, counts };
  },

  async recentSearches({ userId, organizationId }) {
    const rows = await learnerConvenienceModel.listRecentSearches(userId, organizationId);
    return rows.map((row) => ({ term: row.term, createdAt: row.createdAt }));
  },

  async clearSearches({ userId, organizationId }) {
    await learnerConvenienceModel.clearSearches(userId, organizationId);
    return { cleared: true };
  },

  // -------------------------------------------------------------------------
  // Accessibility preferences
  // -------------------------------------------------------------------------
  async getAccessibility({ userId, organizationId }) {
    const row = await learnerConvenienceModel.getAccessibility(userId, organizationId);
    if (!row) return defaultsForAccessibility();
    return {
      fontScale: num(row.fontScale) || 100,
      textSpacing: num(row.textSpacing),
      reducedMotion: boolOf(row.reducedMotion),
      highContrast: boolOf(row.highContrast),
      captionsEnabled: boolOf(row.captionsEnabled),
      transcriptVisible: boolOf(row.transcriptVisible),
      updatedAt: row.updatedAt,
      isDefault: false,
    };
  },

  async saveAccessibility({ userId, organizationId, input }) {
    const current = await learnerConvenienceService.getAccessibility({ userId, organizationId });
    const fontScale = Math.min(150, Math.max(90, Math.round(Number(input.fontScale ?? current.fontScale) / 5) * 5));
    const textSpacing = Math.min(2, Math.max(0, Math.round(Number(input.textSpacing ?? current.textSpacing))));
    const pick = (key) =>
      input[key] === undefined ? current[key] : input[key] === true || input[key] === 'true';

    const saved = await learnerConvenienceModel.saveAccessibility({
      userId,
      organizationId,
      preferences: {
        fontScale,
        textSpacing,
        reducedMotion: pick('reducedMotion'),
        highContrast: pick('highContrast'),
        captionsEnabled: pick('captionsEnabled'),
        transcriptVisible: pick('transcriptVisible'),
      },
    });
    return {
      fontScale: num(saved.fontScale) || fontScale,
      textSpacing: num(saved.textSpacing),
      reducedMotion: boolOf(saved.reducedMotion),
      highContrast: boolOf(saved.highContrast),
      captionsEnabled: boolOf(saved.captionsEnabled),
      transcriptVisible: boolOf(saved.transcriptVisible),
      updatedAt: saved.updatedAt,
      isDefault: false,
    };
  },

  // -------------------------------------------------------------------------
  // Course feedback
  // -------------------------------------------------------------------------
  async listFeedbackCourses({ userId, organizationId }) {
    const rows = await learnerConvenienceModel.feedbackCourses(userId, organizationId);
    return rows.map((row) => ({
      courseId: row.id,
      title: row.title,
      category: row.category,
      progress: num(row.progress),
      hasFeedback: Boolean(row.feedbackId),
      courseRating: row.courseRating === null || row.courseRating === undefined ? null : num(row.courseRating),
      feedbackAt: row.feedbackAt || null,
    }));
  },

  async listMyFeedback({ userId, organizationId }) {
    const rows = await learnerConvenienceModel.listFeedback(userId, organizationId);
    return rows.map((row) => ({
      id: row.id,
      courseId: row.courseId,
      courseTitle: row.courseTitle,
      courseRating: num(row.courseRating),
      experienceRating: num(row.experienceRating),
      contentRating: row.contentRating === null ? null : num(row.contentRating),
      instructorRating: row.instructorRating === null ? null : num(row.instructorRating),
      comments: row.comments,
      suggestions: row.suggestions,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  },

  async submitFeedback({ userId, organizationId, input }) {
    const courseId = assertUuid(input.courseId, 'Course');
    const enrollment = await learnerModel.findEnrollment(userId, courseId, organizationId);
    if (!enrollment) {
      throw httpError(404, 'COURSE_NOT_FOUND', 'You can only review courses you are enrolled in.');
    }
    const rating = (value, label, required) => {
      if (value === null || value === undefined || value === '') {
        if (required) throw httpError(400, 'VALIDATION_ERROR', label + ' is required.');
        return null;
      }
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
        throw httpError(400, 'VALIDATION_ERROR', label + ' must be between 1 and 5.');
      }
      return parsed;
    };
    const courseRating = rating(input.courseRating, 'Course rating', true);
    const experienceRating = rating(input.experienceRating, 'Experience rating', true);
    const contentRating = rating(input.contentRating, 'Content rating', false);
    const instructorRating = rating(input.instructorRating, 'Instructor rating', false);
    const comments = cleanText(input.comments, 2000, 'Comments');
    const suggestions = cleanText(input.suggestions, 2000, 'Suggestions');

    if (!courseRating || !experienceRating) {
      throw httpError(400, 'VALIDATION_ERROR', 'Rate the course and your overall experience.');
    }

    const saved = await learnerConvenienceModel.saveFeedback({
      organizationId,
      learnerId: userId,
      courseId,
      courseRating,
      experienceRating,
      contentRating,
      instructorRating,
      comments,
      suggestions,
    });
    return { id: saved.id, updatedAt: saved.updatedAt };
  },

  // -------------------------------------------------------------------------
  // Offline learning support
  // -------------------------------------------------------------------------
  async offlineManifest({ userId, organizationId }) {
    const [candidates, downloads] = await Promise.all([
      learnerConvenienceModel.offlineCandidates(userId, organizationId),
      learnerConvenienceModel.listOfflineDownloads(userId, organizationId),
    ]);
    return {
      lessons: candidates.map((row) => ({
        lessonId: row.id,
        title: row.title,
        courseId: row.courseId,
        courseTitle: row.courseTitle,
        estimatedMinutes: num(row.estimatedMinutes),
        hasText: boolOf(row.hasText),
        link: '/learner/courses/' + row.courseId + '/learn/' + row.id,
      })),
      documents: downloads.map((row) => ({
        resourceKey: row.resourceKey,
        resourceType: row.resourceType,
        title: row.title,
        recordedAt: row.createdAt,
      })),
      generatedAt: new Date().toISOString(),
    };
  },

  async getOfflineLesson({ userId, organizationId, lessonId }) {
    assertUuid(lessonId, 'Lesson');
    const lesson = await learnerConvenienceModel.offlineLessonPayload(userId, organizationId, lessonId);
    if (!lesson) throw httpError(404, 'NOT_FOUND', 'That lesson is not available offline.');
    if (!lesson.contentText) {
      throw httpError(409, 'NO_LESSON_TEXT', 'This lesson has no written material to store offline.');
    }
    return lesson;
  },

  async recordDownload({ userId, organizationId, input }) {
    const resourceKey = cleanText(input.resourceKey, 200, 'Resource', { required: true });
    const resourceType = ['LESSON', 'DOCUMENT', 'FLASHCARD'].includes(String(input.resourceType).toUpperCase())
      ? String(input.resourceType).toUpperCase()
      : 'LESSON';
    const id = await learnerConvenienceModel.insertOfflineDownload({
      learnerId: userId,
      organizationId,
      resourceKey,
      resourceType,
      title: cleanText(input.title, 200, 'Title') || 'Saved offline',
    });
    return { id, resourceKey, alreadySaved: !id };
  },

  async removeDownload({ userId, organizationId, resourceKey }) {
    const deleted = await learnerConvenienceModel.deleteOfflineDownload(
      userId,
      organizationId,
      cleanText(resourceKey, 200, 'Resource', { required: true })
    );
    return { deleted };
  },
};

export { defaultsForAccessibility };
