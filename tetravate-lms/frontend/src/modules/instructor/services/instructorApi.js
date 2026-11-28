const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function requestInstructor(endpoint, options = {}) {
  const token = localStorage.getItem('tetravate_token');

  try {
    const response = await fetch(`${API_BASE_URL}/instructor${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });

    return await response.json();
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Network request failed',
      error: { code: 'NETWORK_ERROR' },
      timestamp: new Date().toISOString(),
    };
  }
}

export const instructorApi = {
  getHealth: () => requestInstructor('/health'),
  getContext: () => requestInstructor('/context'),
  getDashboard: () => requestInstructor('/dashboard'),

  // Courses (Phase 3)
  getCourses: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.category && params.category !== 'ALL') qs.set('category', params.category);
    const query = qs.toString();
    return requestInstructor(`/courses${query ? `?${query}` : ''}`);
  },
  getCourseById: (courseId) => requestInstructor(`/courses/${courseId}`),

  // Modules (Phase 3)
  getCurriculum: (courseId) => requestInstructor(`/courses/${courseId}/modules`),
  createModule: (courseId, payload) =>
    requestInstructor(`/courses/${courseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateModule: (moduleId, payload) =>
    requestInstructor(`/modules/${moduleId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteModule: (moduleId) =>
    requestInstructor(`/modules/${moduleId}`, { method: 'DELETE' }),
  reorderModule: (moduleId, direction) =>
    requestInstructor(`/modules/${moduleId}/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ direction }),
    }),
  toggleModulePublish: (moduleId, isPublished) =>
    requestInstructor(`/modules/${moduleId}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished }),
    }),

  // Lessons (Phase 3)
  createLesson: (moduleId, payload) =>
    requestInstructor(`/modules/${moduleId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLesson: (lessonId, payload) =>
    requestInstructor(`/lessons/${lessonId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLesson: (lessonId) =>
    requestInstructor(`/lessons/${lessonId}`, { method: 'DELETE' }),
  reorderLesson: (lessonId, direction) =>
    requestInstructor(`/lessons/${lessonId}/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ direction }),
    }),
  toggleLessonPublish: (lessonId, isPublished) =>
    requestInstructor(`/lessons/${lessonId}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished }),
    }),

  // Learning Resources (Phase 3)
  listResources: (lessonId) => requestInstructor(`/lessons/${lessonId}/resources`),
  createResource: (lessonId, payload) =>
    requestInstructor(`/lessons/${lessonId}/resources`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateResource: (resourceId, payload) =>
    requestInstructor(`/resources/${resourceId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteResource: (resourceId) =>
    requestInstructor(`/resources/${resourceId}`, { method: 'DELETE' }),

  // Learners (Phase 4)
  getLearnerSummary: () => requestInstructor('/learners/summary'),
  getLearners: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return requestInstructor(`/learners${query ? `?${query}` : ''}`);
  },
  getLearnerProfile: (learnerId) => requestInstructor(`/learners/${learnerId}`),
  getLearnerProgress: (learnerId) => requestInstructor(`/learners/${learnerId}/progress`),
  getLearnerAssignments: (learnerId) => requestInstructor(`/learners/${learnerId}/assignments`),

  // Assignments, Submissions & Grading (Phase 5)
  getAssignmentSummary: () => requestInstructor('/assignments/summary'),
  getAssignments: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.dueFilter && params.dueFilter !== 'ALL') qs.set('dueFilter', params.dueFilter);
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return requestInstructor(`/assignments${query ? `?${query}` : ''}`);
  },
  getAssignmentById: (assignmentId) => requestInstructor(`/assignments/${assignmentId}`),
  createAssignment: (payload) =>
    requestInstructor('/assignments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAssignment: (assignmentId, payload) =>
    requestInstructor(`/assignments/${assignmentId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteOrArchiveAssignment: (assignmentId) =>
    requestInstructor(`/assignments/${assignmentId}`, { method: 'DELETE' }),
  toggleAssignmentPublish: (assignmentId, isPublished) =>
    requestInstructor(`/assignments/${assignmentId}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished }),
    }),
  getAssignmentSubmissions: (assignmentId, status = 'ALL') => {
    const qs = status && status !== 'ALL' ? `?status=${status}` : '';
    return requestInstructor(`/assignments/${assignmentId}/submissions${qs}`);
  },
  getGradingQueue: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    const query = qs.toString();
    return requestInstructor(`/grading${query ? `?${query}` : ''}`);
  },
  getSubmissionById: (submissionId) => requestInstructor(`/submissions/${submissionId}`),
  evaluateSubmission: (submissionId, payload) =>
    requestInstructor(`/submissions/${submissionId}/evaluations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  publishSubmissionResult: (submissionId) =>
    requestInstructor(`/submissions/${submissionId}/publish-result`, { method: 'PATCH' }),
  requestResubmission: (submissionId, feedback) =>
    requestInstructor(`/submissions/${submissionId}/request-resubmission`, {
      method: 'PATCH',
      body: JSON.stringify({ feedback }),
    }),

  // Quizzes & Assessments (Phase 6)
  getQuizSummary: () => requestInstructor('/quizzes/summary'),
  getQuizzes: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return requestInstructor(`/quizzes${query ? `?${query}` : ''}`);
  },
  getQuizById: (quizId) => requestInstructor(`/quizzes/${quizId}`),
  createQuiz: (payload) =>
    requestInstructor('/quizzes', { method: 'POST', body: JSON.stringify(payload) }),
  updateQuiz: (quizId, payload) =>
    requestInstructor(`/quizzes/${quizId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteOrArchiveQuiz: (quizId) =>
    requestInstructor(`/quizzes/${quizId}`, { method: 'DELETE' }),
  toggleQuizPublish: (quizId, isPublished) =>
    requestInstructor(`/quizzes/${quizId}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished }),
    }),
  getQuizQuestions: (quizId) => requestInstructor(`/quizzes/${quizId}/questions`),
  addQuizQuestion: (quizId, payload) =>
    requestInstructor(`/quizzes/${quizId}/questions`, { method: 'POST', body: JSON.stringify(payload) }),
  updateQuizQuestion: (questionId, payload) =>
    requestInstructor(`/questions/${questionId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteQuizQuestion: (questionId) =>
    requestInstructor(`/questions/${questionId}`, { method: 'DELETE' }),
  reorderQuizQuestion: (questionId, direction) =>
    requestInstructor(`/questions/${questionId}/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ direction }),
    }),
  getQuestionBank: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.questionType && params.questionType !== 'ALL') qs.set('questionType', params.questionType);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return requestInstructor(`/question-bank${query ? `?${query}` : ''}`);
  },
  createBankQuestion: (payload) =>
    requestInstructor('/question-bank', { method: 'POST', body: JSON.stringify(payload) }),
  updateBankQuestion: (questionId, payload) =>
    requestInstructor(`/question-bank/${questionId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  attachQuestionsFromBank: (quizId, bankQuestionIds) =>
    requestInstructor(`/quizzes/${quizId}/questions/from-bank`, {
      method: 'POST',
      body: JSON.stringify({ bankQuestionIds }),
    }),
  getQuizAttempts: (quizId, status = 'ALL') =>
    requestInstructor(`/quizzes/${quizId}/attempts${status !== 'ALL' ? `?status=${status}` : ''}`),
  getQuizResults: (quizId) => requestInstructor(`/quizzes/${quizId}/results`),
  getAssessmentGradingQueue: (status = 'PENDING_EVALUATION') =>
    requestInstructor(`/assessments/grading${status !== 'ALL' ? `?status=${status}` : ''}`),
  getAttemptById: (attemptId) => requestInstructor(`/attempts/${attemptId}`),
  evaluateAttempt: (attemptId, payload) =>
    requestInstructor(`/attempts/${attemptId}/evaluations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  publishAttemptResult: (attemptId) =>
    requestInstructor(`/attempts/${attemptId}/publish-result`, { method: 'PATCH' }),

  // Teaching Operations: Schedule, Attendance & Announcements (Phase 7)
  getClassSummary: () => requestInstructor('/classes/summary'),
  getClasses: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const q = qs.toString();
    return requestInstructor(`/classes${q ? `?${q}` : ''}`);
  },
  getClassById: (classId) => requestInstructor(`/classes/${classId}`),
  createClass: (payload) =>
    requestInstructor('/classes', { method: 'POST', body: JSON.stringify(payload) }),
  updateClass: (classId, payload) =>
    requestInstructor(`/classes/${classId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  cancelClass: (classId) =>
    requestInstructor(`/classes/${classId}/cancel`, { method: 'PATCH' }),

  getAttendanceSummary: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const q = qs.toString();
    return requestInstructor(`/attendance/summary${q ? `?${q}` : ''}`);
  },
  getAttendanceHistory: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const q = qs.toString();
    return requestInstructor(`/attendance${q ? `?${q}` : ''}`);
  },
  getClassAttendance: (classId) => requestInstructor(`/classes/${classId}/attendance`),
  saveClassAttendance: (classId, records) =>
    requestInstructor(`/classes/${classId}/attendance`, {
      method: 'POST',
      body: JSON.stringify({ records }),
    }),
  getLearnerAttendance: (learnerId) => requestInstructor(`/learners/${learnerId}/attendance`),

  getAnnouncements: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/announcements${q ? `?${q}` : ''}`);
  },
  getAnnouncementById: (announcementId) => requestInstructor(`/announcements/${announcementId}`),
  createAnnouncement: (payload) =>
    requestInstructor('/announcements', { method: 'POST', body: JSON.stringify(payload) }),
  updateAnnouncement: (announcementId, payload) =>
    requestInstructor(`/announcements/${announcementId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  publishAnnouncement: (announcementId) =>
    requestInstructor(`/announcements/${announcementId}/publish`, { method: 'PATCH' }),
  archiveAnnouncement: (announcementId) =>
    requestInstructor(`/announcements/${announcementId}/archive`, { method: 'PATCH' }),

  // Analytics, Reports, Profile & Settings (Phase 8)
  getAnalyticsOverview: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const q = qs.toString();
    return requestInstructor(`/analytics/overview${q ? `?${q}` : ''}`);
  },
  getCoursesAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/analytics/courses${q ? `?${q}` : ''}`);
  },
  getLearnersAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/analytics/learners${q ? `?${q}` : ''}`);
  },
  getAssessmentsAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    const q = qs.toString();
    return requestInstructor(`/analytics/assessments${q ? `?${q}` : ''}`);
  },
  getAttendanceAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    const q = qs.toString();
    return requestInstructor(`/analytics/attendance${q ? `?${q}` : ''}`);
  },
  getReport: (reportType, params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/reports/${reportType}${q ? `?${q}` : ''}`);
  },
  getProfile: () => requestInstructor('/profile'),
  updateProfile: (payload) =>
    requestInstructor('/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getSettings: () => requestInstructor('/settings'),
  updateSettings: (payload) =>
    requestInstructor('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
