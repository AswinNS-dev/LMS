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

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      return (
        payload || {
          success: false,
          message: `Request failed with status ${response.status}`,
          error: { code: `HTTP_${response.status}` },
        }
      );
    }

    return payload;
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

  // Courses (Phase 3 + Step 3 enhancements)
  getCourses: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return requestInstructor(`/courses${query ? `?${query}` : ''}`);
  },
  getCourseById: (courseId) => requestInstructor(`/courses/${courseId}`),
  updateCourse: (courseId, payload) =>
    requestInstructor(`/courses/${courseId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateCourseStatus: (courseId, status) =>
    requestInstructor(`/courses/${courseId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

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

  // Learners (Phase 4 + Step 4 enhancements)
  getLearnerSummary: () => requestInstructor('/learners/summary'),
  getLearners: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.enrollmentStatus && params.enrollmentStatus !== 'ACTIVE') {
      qs.set('enrollmentStatus', params.enrollmentStatus);
    }
    if (params.progressRange && params.progressRange !== 'ALL') {
      qs.set('progressRange', params.progressRange);
    }
    if (params.riskFilter && params.riskFilter !== 'ALL') {
      qs.set('riskFilter', params.riskFilter);
    }
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return requestInstructor(`/learners${query ? `?${query}` : ''}`);
  },
  getLearnerProfile: (learnerId) => requestInstructor(`/learners/${learnerId}`),
  getLearnerProgress: (learnerId) => requestInstructor(`/learners/${learnerId}/progress`),
  getLearnerAssignments: (learnerId) => requestInstructor(`/learners/${learnerId}/assignments`),
  getLearnerAssessments: (learnerId) => requestInstructor(`/learners/${learnerId}/assessments`),
  getLearnerActivity: (learnerId) => requestInstructor(`/learners/${learnerId}/activity`),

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
  getAssignmentSubmissions: (assignmentId, params = 'ALL') => {
    const filterObj = typeof params === 'string' ? { status: params } : params || {};
    const qs = new URLSearchParams();
    if (filterObj.status && filterObj.status !== 'ALL') qs.set('status', filterObj.status);
    if (filterObj.publishedFilter && filterObj.publishedFilter !== 'ALL') {
      qs.set('publishedFilter', filterObj.publishedFilter);
    }
    if (filterObj.search && filterObj.search.trim()) qs.set('search', filterObj.search.trim());
    if (filterObj.sort && filterObj.sort !== 'submitted_desc') qs.set('sort', filterObj.sort);
    const query = qs.toString();
    return requestInstructor(`/assignments/${assignmentId}/submissions${query ? `?${query}` : ''}`);
  },
  getGradingQueue: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.assignmentId && params.assignmentId !== 'ALL') {
      qs.set('assignmentId', params.assignmentId);
    }
    if (params.publishedFilter && params.publishedFilter !== 'ALL') {
      qs.set('publishedFilter', params.publishedFilter);
    }
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.sort && params.sort !== 'submitted_desc') qs.set('sort', params.sort);
    const query = qs.toString();
    return requestInstructor(`/grading${query ? `?${query}` : ''}`);
  },
  getSubmissionById: (submissionId) => requestInstructor(`/submissions/${submissionId}`),
  evaluateSubmission: (submissionId, payload) =>
    requestInstructor(`/submissions/${submissionId}/evaluations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  publishSubmissionResult: (submissionId, payload) =>
    requestInstructor(`/submissions/${submissionId}/publish-result`, {
      method: 'PATCH',
      ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
    }),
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
  getQuizAttempts: (quizId, params = 'ALL') => {
    const filterObj = typeof params === 'string' ? { status: params } : params || {};
    const qs = new URLSearchParams();
    if (filterObj.status && filterObj.status !== 'ALL') qs.set('status', filterObj.status);
    if (filterObj.publishedFilter && filterObj.publishedFilter !== 'ALL') {
      qs.set('publishedFilter', filterObj.publishedFilter);
    }
    if (filterObj.search && filterObj.search.trim()) qs.set('search', filterObj.search.trim());
    if (filterObj.sort && filterObj.sort !== 'started_desc') qs.set('sort', filterObj.sort);
    const query = qs.toString();
    return requestInstructor(`/quizzes/${quizId}/attempts${query ? `?${query}` : ''}`);
  },
  getQuizResults: (quizId) => requestInstructor(`/quizzes/${quizId}/results`),
  getAssessmentGradingQueue: (params = 'PENDING_EVALUATION') => {
    const filterObj = typeof params === 'string' ? { status: params } : params || {};
    const qs = new URLSearchParams();
    if (filterObj.status && filterObj.status !== 'ALL') qs.set('status', filterObj.status);
    if (filterObj.courseId && filterObj.courseId !== 'ALL') qs.set('courseId', filterObj.courseId);
    if (filterObj.quizId && filterObj.quizId !== 'ALL') qs.set('quizId', filterObj.quizId);
    if (filterObj.publishedFilter && filterObj.publishedFilter !== 'ALL') {
      qs.set('publishedFilter', filterObj.publishedFilter);
    }
    if (filterObj.search && filterObj.search.trim()) qs.set('search', filterObj.search.trim());
    if (filterObj.sort && filterObj.sort !== 'started_desc') qs.set('sort', filterObj.sort);
    const query = qs.toString();
    return requestInstructor(`/assessments/grading${query ? `?${query}` : ''}`);
  },
  getAttemptById: (attemptId) => requestInstructor(`/attempts/${attemptId}`),
  evaluateAttempt: (attemptId, payload) =>
    requestInstructor(`/attempts/${attemptId}/evaluations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  publishAttemptResult: (attemptId, payload) =>
    requestInstructor(`/attempts/${attemptId}/publish-result`, {
      method: 'PATCH',
      ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
    }),

  // Teaching Operations: Schedule, Attendance & Announcements (Phase 7)
  getClassSummary: () => requestInstructor('/classes/summary'),
  getClasses: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.sort && params.sort !== 'start_asc') qs.set('sort', params.sort);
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
  completeClass: (classId) =>
    requestInstructor(`/classes/${classId}/complete`, { method: 'PATCH' }),

  getAttendanceSummary: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const q = qs.toString();
    return requestInstructor(`/attendance/summary${q ? `?${q}` : ''}`);
  },
  getAttendanceHistory: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.classId && params.classId !== 'ALL') qs.set('classId', params.classId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.sort && params.sort !== 'date_desc') qs.set('sort', params.sort);
    const q = qs.toString();
    return requestInstructor(`/attendance${q ? `?${q}` : ''}`);
  },
  exportAttendanceCsv: async (params = {}) => {
    const token = localStorage.getItem('tetravate_token');
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.classId && params.classId !== 'ALL') qs.set('classId', params.classId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.sort && params.sort !== 'date_desc') qs.set('sort', params.sort);
    const q = qs.toString();
    try {
      const response = await fetch(`${API_BASE_URL}/instructor/attendance/export${q ? `?${q}` : ''}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        return { success: false, message: `Export failed with status ${response.status}` };
      }
      const csv = await response.text();
      return { success: true, csv };
    } catch {
      return { success: false, message: 'Network error while exporting CSV' };
    }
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
    if (params.priority && params.priority !== 'ALL') qs.set('priority', params.priority);
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.sort && params.sort !== 'created_desc') qs.set('sort', params.sort);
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
  unpublishAnnouncement: (announcementId) =>
    requestInstructor(`/announcements/${announcementId}/unpublish`, { method: 'PATCH' }),
  archiveAnnouncement: (announcementId) =>
    requestInstructor(`/announcements/${announcementId}/archive`, { method: 'PATCH' }),

  // Analytics, Reports, Profile & Settings (Phase 8 + Step 11)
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
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/analytics/courses${q ? `?${q}` : ''}`);
  },
  getLearnersAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.learnerId && params.learnerId !== 'ALL') qs.set('learnerId', params.learnerId);
    if (params.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/analytics/learners${q ? `?${q}` : ''}`);
  },
  getAssessmentsAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/analytics/assessments${q ? `?${q}` : ''}`);
  },
  getAttendanceAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.search) qs.set('search', params.search);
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

  // Messaging & Communication (Step 10)
  getMessageRecipients: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return requestInstructor(`/messages/recipients${q ? `?${q}` : ''}`);
  },
  getMessageUnreadCount: () => requestInstructor('/messages/unread-count'),
  getConversations: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.courseId && params.courseId !== 'ALL') qs.set('courseId', params.courseId);
    if (params.search) qs.set('search', params.search);
    if (params.unreadOnly) qs.set('unreadOnly', 'true');
    if (params.sort) qs.set('sort', params.sort);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return requestInstructor(`/messages/conversations${q ? `?${q}` : ''}`);
  },
  getConversationById: (conversationId, params = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return requestInstructor(`/messages/conversations/${conversationId}${q ? `?${q}` : ''}`);
  },
  initiateConversation: (payload) =>
    requestInstructor('/messages/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  sendConversationMessage: (conversationId, content) =>
    requestInstructor(`/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  markConversationRead: (conversationId) =>
    requestInstructor(`/messages/conversations/${conversationId}/read`, {
      method: 'PATCH',
    }),
  archiveConversation: (conversationId) =>
    requestInstructor(`/messages/conversations/${conversationId}/archive`, {
      method: 'PATCH',
    }),
  restoreConversation: (conversationId) =>
    requestInstructor(`/messages/conversations/${conversationId}/restore`, {
      method: 'PATCH',
    }),

  // Notifications (In-App Notification Center)
  getNotifications: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.type && params.type !== 'ALL') qs.set('type', params.type);
    if (params.unreadOnly) qs.set('unreadOnly', 'true');
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return requestInstructor(`/notifications${query ? `?${query}` : ''}`);
  },
  getUnreadNotificationCount: () => requestInstructor('/notifications/unread-count'),
  markNotificationRead: (notificationId) =>
    requestInstructor(`/notifications/${notificationId}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    requestInstructor('/notifications/read-all', { method: 'PATCH' }),
};
