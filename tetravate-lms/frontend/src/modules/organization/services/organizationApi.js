/**
 * TETRAVATE LMS - Organization Module API Service
 * All operations connect directly to /api/v1/organizations and /api/v1/courses.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('tetravate_token') : null;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    return data;
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Network request failed',
      error: { code: 'NETWORK_ERROR', details: error },
      timestamp: new Date().toISOString(),
    };
  }
}

export const organizationApi = {
  getHealth: () => request('/health'),

  // Organization & Dashboard
  getCurrentOrganization: () => request('/organizations/current'),
  getDashboard: () => request('/organizations/dashboard'),
  updateSettings: (payload) =>
    request('/organizations/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Members / Users / Instructors / Learners
  getOrganizationMembers: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.role) qs.set('role', params.role);
    if (params.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/organizations/members${suffix}`);
  },
  createUser: (payload) =>
    request('/organizations/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (id, payload) =>
    request(`/organizations/members/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteUser: (id) =>
    request(`/organizations/members/${id}`, {
      method: 'DELETE',
    }),

  // Courses
  getCourses: () => request('/organizations/courses'),
  createCourse: (payload) =>
    request('/organizations/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCourse: (id, payload) =>
    request(`/organizations/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCourse: (id) =>
    request(`/organizations/courses/${id}`, {
      method: 'DELETE',
    }),

  // Batches
  getBatches: () => request('/organizations/batches'),
  getBatchById: (id) => request(`/organizations/batches/${id}`),
  createBatch: (payload) =>
    request('/organizations/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBatch: (id, payload) =>
    request(`/organizations/batches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteBatch: (id) =>
    request(`/organizations/batches/${id}`, {
      method: 'DELETE',
    }),
  addBatchMember: (batchId, userId) =>
    request(`/organizations/batches/${batchId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  removeBatchMember: (batchId, userId) =>
    request(`/organizations/batches/${batchId}/members/${userId}`, {
      method: 'DELETE',
    }),

  // Enrollments
  getEnrollments: () => request('/organizations/enrollments'),
  createEnrollment: (payload) =>
    request('/organizations/enrollments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateEnrollmentStatus: (id, status) =>
    request(`/organizations/enrollments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  approveEnrollment: (id) =>
    request(`/organizations/enrollments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ACTIVE' }),
    }),

  // Announcements
  getAnnouncements: () => request('/organizations/announcements'),
  sendAnnouncement: (payload) =>
    request('/organizations/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAnnouncement: (id, payload) =>
    request(`/organizations/announcements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAnnouncement: (id) =>
    request(`/organizations/announcements/${id}`, {
      method: 'DELETE',
    }),

  // Academic Calendar
  getCalendarEvents: () => request('/organizations/calendar'),
  createCalendarEvent: (payload) =>
    request('/organizations/calendar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCalendarEvent: (id) =>
    request(`/organizations/calendar/${id}`, {
      method: 'DELETE',
    }),

  // Certificates & Templates
  getCertificates: () => request('/organizations/certificates'),
  issueCertificate: (payload) =>
    request('/organizations/certificates/issue', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  revokeCertificate: (id) =>
    request(`/organizations/certificates/${id}/revoke`, {
      method: 'PATCH',
    }),
  createTemplate: (payload) =>
    request('/organizations/certificates/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteTemplate: (id) =>
    request(`/organizations/certificates/templates/${id}`, {
      method: 'DELETE',
    }),
};
