import { fetchJson } from '../../../services/api';

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      search.set(key, value);
    }
  });
  const query = search.toString();
  return query ? '?' + query : '';
}

export const learnerApi = {
  getDashboard: () => fetchJson('/learner/dashboard'),
  getCourses: () => fetchJson('/learner/courses'),
  getCourseCatalog: () => fetchJson('/learner/catalog'),
  enrollInCourse: (courseId) =>
    fetchJson('/enrollments', { method: 'POST', body: JSON.stringify({ courseId }) }),
  getCourse: (courseId) => fetchJson('/learner/courses/' + courseId),
  getLesson: (lessonId) => fetchJson('/learner/lessons/' + lessonId),
  completeLesson: (lessonId) =>
    fetchJson('/learner/lessons/' + lessonId + '/complete', { method: 'POST' }),
  saveLessonPosition: (lessonId, positionSeconds) =>
    fetchJson('/learner/lessons/' + lessonId + '/position', {
      method: 'PUT',
      body: JSON.stringify({ positionSeconds }),
    }),

  getQuizzes: () => fetchJson('/learner/quizzes'),
  getQuiz: (quizId) => fetchJson('/learner/quizzes/' + quizId),
  startQuizAttempt: (quizId) =>
    fetchJson('/learner/quizzes/' + quizId + '/attempts', { method: 'POST' }),
  getQuizAttempt: (quizId, attemptId) =>
    fetchJson('/learner/quizzes/' + quizId + '/attempts/' + attemptId),
  submitQuizAttempt: (quizId, attemptId, answers) =>
    fetchJson('/learner/quizzes/' + quizId + '/attempts/' + attemptId + '/submit', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  getAssessments: () => fetchJson('/learner/assessments'),
  getAssessment: (assessmentId) => fetchJson('/learner/assessments/' + assessmentId),
  startAttempt: (assessmentId) =>
    fetchJson('/learner/assessments/' + assessmentId + '/attempts', { method: 'POST' }),
  getAttemptResult: (assessmentId, attemptId) =>
    fetchJson('/learner/assessments/' + assessmentId + '/attempts/' + attemptId),
  submitAttempt: (assessmentId, attemptId, answers) =>
    fetchJson('/learner/assessments/' + assessmentId + '/attempts/' + attemptId + '/submit', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  getProgress: () => fetchJson('/learner/progress'),
  getRecommendations: () => fetchJson('/learner/recommendations'),
  getCertificates: () => fetchJson('/learner/certificates'),

  getNotifications: (filter) => fetchJson('/learner/notifications' + buildQuery({ filter })),
  markNotificationRead: (notificationId) =>
    fetchJson('/learner/notifications/' + notificationId + '/read', { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    fetchJson('/learner/notifications/read-all', { method: 'POST' }),

  getProfile: () => fetchJson('/learner/profile'),
  updateProfile: (payload) =>
    fetchJson('/learner/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  getSettings: () => fetchJson('/learner/settings'),
  updateSettings: (payload) =>
    fetchJson('/learner/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getAiStatus: () => fetchJson('/learner/ai/status'),
  chat: (payload) =>
    fetchJson('/learner/ai/chat', { method: 'POST', body: JSON.stringify(payload) }),
  searchMaterials: (query, courseId) =>
    fetchJson('/learner/ai/materials' + buildQuery({ q: query, courseId })),

  // -------------------------------------------------------------------------
  // Phase 2 learner experience
  // -------------------------------------------------------------------------
  getPlannerOverview: () => fetchJson('/learner/experience/planner/overview'),
  getStudySessions: (params) => fetchJson('/learner/experience/planner/sessions' + buildQuery(params)),
  createStudySession: (payload) =>
    fetchJson('/learner/experience/planner/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateStudySession: (sessionId, payload) =>
    fetchJson('/learner/experience/planner/sessions/' + sessionId, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  completeStudySession: (sessionId) =>
    fetchJson('/learner/experience/planner/sessions/' + sessionId + '/complete', { method: 'POST' }),
  deleteStudySession: (sessionId) =>
    fetchJson('/learner/experience/planner/sessions/' + sessionId, { method: 'DELETE' }),
  saveStudyGoal: (payload) =>
    fetchJson('/learner/experience/planner/goal', { method: 'PUT', body: JSON.stringify(payload) }),

  getNotes: (params) => fetchJson('/learner/experience/notes' + buildQuery(params)),
  createNote: (payload) =>
    fetchJson('/learner/experience/notes', { method: 'POST', body: JSON.stringify(payload) }),
  updateNote: (noteId, payload) =>
    fetchJson('/learner/experience/notes/' + noteId, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteNote: (noteId) =>
    fetchJson('/learner/experience/notes/' + noteId, { method: 'DELETE' }),

  getBookmarks: (params) => fetchJson('/learner/experience/bookmarks' + buildQuery(params)),
  createBookmark: (payload) =>
    fetchJson('/learner/experience/bookmarks', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBookmark: (bookmarkId) =>
    fetchJson('/learner/experience/bookmarks/' + bookmarkId, { method: 'DELETE' }),

  getCalendar: (params) => fetchJson('/learner/experience/calendar' + buildQuery(params)),

  getFlashcardOverview: () => fetchJson('/learner/experience/flashcards'),
  getDeck: (deckId) => fetchJson('/learner/experience/flashcards/' + deckId),
  createDeck: (payload) =>
    fetchJson('/learner/experience/flashcards', { method: 'POST', body: JSON.stringify(payload) }),
  updateDeck: (deckId, payload) =>
    fetchJson('/learner/experience/flashcards/' + deckId, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteDeck: (deckId) =>
    fetchJson('/learner/experience/flashcards/' + deckId, { method: 'DELETE' }),
  createFlashcard: (deckId, payload) =>
    fetchJson('/learner/experience/flashcards/' + deckId + '/cards', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFlashcard: (cardId, payload) =>
    fetchJson('/learner/experience/flashcards/cards/' + cardId, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteFlashcard: (cardId) =>
    fetchJson('/learner/experience/flashcards/cards/' + cardId, { method: 'DELETE' }),
  getStudyQueue: (deckId, limit) =>
    fetchJson('/learner/experience/flashcards/' + deckId + '/queue' + buildQuery({ limit })),
  reviewFlashcard: (cardId, rating) =>
    fetchJson('/learner/experience/flashcards/cards/' + cardId + '/review', {
      method: 'POST',
      body: JSON.stringify({ rating }),
    }),

  getPracticeOverview: () => fetchJson('/learner/experience/practice/overview'),
  startPracticeSession: (payload) =>
    fetchJson('/learner/experience/practice/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPracticeSession: (sessionId) =>
    fetchJson('/learner/experience/practice/sessions/' + sessionId),
  answerPracticeQuestion: (sessionId, payload) =>
    fetchJson('/learner/experience/practice/sessions/' + sessionId + '/answer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  completePracticeSession: (sessionId) =>
    fetchJson('/learner/experience/practice/sessions/' + sessionId + '/complete', { method: 'POST' }),

  getDiscussions: (params) => fetchJson('/learner/experience/discussions' + buildQuery(params)),
  getDiscussion: (threadId) => fetchJson('/learner/experience/discussions/' + threadId),
  createDiscussion: (payload) =>
    fetchJson('/learner/experience/discussions', { method: 'POST', body: JSON.stringify(payload) }),
  updateDiscussion: (threadId, payload) =>
    fetchJson('/learner/experience/discussions/' + threadId, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteDiscussion: (threadId) =>
    fetchJson('/learner/experience/discussions/' + threadId, { method: 'DELETE' }),
  addDiscussionReply: (threadId, payload) =>
    fetchJson('/learner/experience/discussions/' + threadId + '/replies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteDiscussionReply: (replyId) =>
    fetchJson('/learner/experience/discussions/replies/' + replyId, { method: 'DELETE' }),
  toggleDiscussionLike: (payload) =>
    fetchJson('/learner/experience/discussions/likes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reportDiscussionContent: (payload) =>
    fetchJson('/learner/experience/discussions/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getVideoBookmarks: (lessonId) =>
    fetchJson('/learner/experience/lessons/' + lessonId + '/video-bookmarks'),
  addVideoBookmark: (lessonId, payload) =>
    fetchJson('/learner/experience/lessons/' + lessonId + '/video-bookmarks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteVideoBookmark: (lessonId, bookmarkId) =>
    fetchJson('/learner/experience/lessons/' + lessonId + '/video-bookmarks/' + bookmarkId, {
      method: 'DELETE',
    }),

  generateAiPractice: (payload) =>
    fetchJson('/learner/experience/ai/practice-sets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAiPracticeSets: () => fetchJson('/learner/experience/ai/practice-sets'),
  getAiPracticeSet: (setId) => fetchJson('/learner/experience/ai/practice-sets/' + setId),
  deleteAiPracticeSet: (setId) =>
    fetchJson('/learner/experience/ai/practice-sets/' + setId, { method: 'DELETE' }),
  startAiPractice: (setId, payload) =>
    fetchJson('/learner/experience/ai/practice-sets/' + setId + '/start', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),
  summarize: (payload) =>
    fetchJson('/learner/experience/ai/summarize', { method: 'POST', body: JSON.stringify(payload) }),
  getLearningPath: (regenerate) =>
    fetchJson('/learner/experience/learning-path' + buildQuery({ regenerate })),

  getAchievements: () => fetchJson('/learner/experience/achievements'),
  getStreak: () => fetchJson('/learner/experience/streak'),
  getLeaderboard: (params) => fetchJson('/learner/experience/leaderboard' + buildQuery(params)),
  updateLeaderboardSettings: (payload) =>
    fetchJson('/learner/experience/leaderboard/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  search: (q, type) => fetchJson('/learner/experience/search' + buildQuery({ q, type })),
  getRecentSearches: () => fetchJson('/learner/experience/search/recent'),
  clearRecentSearches: () =>
    fetchJson('/learner/experience/search/recent', { method: 'DELETE' }),

  getDocuments: (search) => fetchJson('/learner/experience/documents' + buildQuery({ search })),
  uploadDocument: (payload) =>
    fetchJson('/learner/experience/documents', { method: 'POST', body: JSON.stringify(payload) }),
  deleteDocument: (documentId) =>
    fetchJson('/learner/experience/documents/' + documentId, { method: 'DELETE' }),

  getAccessibility: () => fetchJson('/learner/experience/accessibility'),
  saveAccessibility: (payload) =>
    fetchJson('/learner/experience/accessibility', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getFeedbackCourses: () => fetchJson('/learner/experience/feedback/courses'),
  getMyFeedback: () => fetchJson('/learner/experience/feedback'),
  submitFeedback: (payload) =>
    fetchJson('/learner/experience/feedback', { method: 'POST', body: JSON.stringify(payload) }),

  getOfflineManifest: () => fetchJson('/learner/experience/offline'),
  getOfflineLesson: (lessonId) => fetchJson('/learner/experience/offline/lessons/' + lessonId),
  recordOfflineDownload: (payload) =>
    fetchJson('/learner/experience/offline/downloads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  removeOfflineDownload: (resourceKey) =>
    fetchJson('/learner/experience/offline/downloads' + buildQuery({ resourceKey }), {
      method: 'DELETE',
    }),
};

// Downloads a personal document through the authenticated API and hands it to
// the browser as a blob. The server still verifies ownership before streaming.
export async function downloadDocumentFile(documentId, fileName) {
  const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const token = localStorage.getItem('tetravate_token');
  const res = await fetch(base + '/learner/experience/documents/' + documentId + '/download', {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  });
  if (!res.ok) {
    let message = 'The document could not be downloaded.';
    try {
      const body = await res.json();
      message = body?.message || message;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(message);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = fileName || 'document';
  window.document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function unwrap(response) {
  if (response?.success) return response.data;
  const error = new Error(response?.message || 'The request could not be completed.');
  error.code = response?.error?.code || 'REQUEST_FAILED';
  // Conflict responses carry the server-side state (conflicting sessions, a
  // newer note revision, ...) so forms can show it instead of losing work.
  error.data = response?.data ?? null;
  error.details = response?.error?.details ?? null;
  throw error;
}

export function errorFromResponse(response) {
  return {
    message: response?.message || 'The request could not be completed.',
    code: response?.error?.code || 'REQUEST_FAILED',
  };
}

export function notifyBadgeChanged() {
  window.dispatchEvent(new Event('learner:notifications-updated'));
}
