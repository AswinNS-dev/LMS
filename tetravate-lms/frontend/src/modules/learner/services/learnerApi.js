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
};

export function unwrap(response) {
  if (response?.success) return response.data;
  const error = new Error(response?.message || 'The request could not be completed.');
  error.code = response?.error?.code || 'REQUEST_FAILED';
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
