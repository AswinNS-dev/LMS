import { fetchJson } from '../../../services/api';

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.append(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const platformAdminApi = {
  getDashboard: () => fetchJson('/platform-admin/dashboard'),

  // Organizations
  listOrganizations: (filters) =>
    fetchJson(`/platform-admin/organizations${buildQuery(filters)}`),
  getOrganizationDetail: (id) =>
    fetchJson(`/platform-admin/organizations/${id}`),
  createOrganization: (payload) =>
    fetchJson('/platform-admin/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOrganization: (id, payload) =>
    fetchJson(`/platform-admin/organizations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateOrganizationStatus: (id, status) =>
    fetchJson(`/platform-admin/organizations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteOrganization: (id) =>
    fetchJson(`/platform-admin/organizations/${id}`, {
      method: 'DELETE',
    }),

  // Users
  listUsers: (filters) =>
    fetchJson(`/platform-admin/users${buildQuery(filters)}`),
  createUser: (payload) =>
    fetchJson('/platform-admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  bulkUpdateUserStatus: (userIds, status) =>
    fetchJson('/platform-admin/users/bulk-status', {
      method: 'POST',
      body: JSON.stringify({ userIds, status }),
    }),
  getUserDetail: (id) =>
    fetchJson(`/platform-admin/users/${id}`),
  updateUser: (id, payload) =>
    fetchJson(`/platform-admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateUserStatus: (id, status) =>
    fetchJson(`/platform-admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  resetUserPassword: (id, newPassword) =>
    fetchJson(`/platform-admin/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  // Courses
  listCourses: (filters) =>
    fetchJson(`/platform-admin/courses${buildQuery(filters)}`),
  getCourseDetail: (id) =>
    fetchJson(`/platform-admin/courses/${id}`),
  flagCourse: (id, payload) =>
    fetchJson(`/platform-admin/courses/${id}/flag`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateCourseStatus: (id, status) =>
    fetchJson(`/platform-admin/courses/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Subscriptions & Plans
  listPlans: () => fetchJson('/platform-admin/plans'),
  createPlan: (payload) =>
    fetchJson('/platform-admin/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePlan: (id, payload) =>
    fetchJson(`/platform-admin/plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listSubscriptions: (filters) =>
    fetchJson(`/platform-admin/subscriptions${buildQuery(filters)}`),
  assignSubscription: (payload) =>
    fetchJson('/platform-admin/subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSubscription: (id, payload) =>
    fetchJson(`/platform-admin/subscriptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Analytics
  getAnalytics: (filters) =>
    fetchJson(`/platform-admin/analytics${buildQuery(filters)}`),

  // Audit Logs
  listAuditLogs: (filters) =>
    fetchJson(`/platform-admin/audit-logs${buildQuery(filters)}`),

  // Notifications
  listNotifications: (filters) =>
    fetchJson(`/platform-admin/notifications${buildQuery(filters)}`),
  markNotificationRead: (id) =>
    fetchJson(`/platform-admin/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    fetchJson('/platform-admin/notifications/read-all', { method: 'PATCH' }),
  archiveNotification: (id) =>
    fetchJson(`/platform-admin/notifications/${id}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => fetchJson('/platform-admin/settings'),
  updateSettings: (category, value) =>
    fetchJson(`/platform-admin/settings/${category}`, {
      method: 'PUT',
      body: JSON.stringify(value),
    }),

  // Announcements
  listAnnouncements: () => fetchJson('/platform-admin/announcements'),
  createAnnouncement: (payload) =>
    fetchJson('/platform-admin/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAnnouncement: (id, payload) =>
    fetchJson(`/platform-admin/announcements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAnnouncement: (id) =>
    fetchJson(`/platform-admin/announcements/${id}`, { method: 'DELETE' }),

  // Roles & Security
  getRoles: () => fetchJson('/platform-admin/roles'),
  updateRolePermissions: (role, permissions) =>
    fetchJson(`/platform-admin/roles/${role}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissions }),
    }),
  getSecurityOverview: () => fetchJson('/platform-admin/security'),
};

export function exportToCsv(filename, rows, columns) {
  if (!rows || !rows.length) return;
  const header = columns.map((c) => `"${String(c.label).replace(/"/g, '""')}"`).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => {
        const val = typeof c.accessor === 'function' ? c.accessor(row) : row[c.key];
        return `"${String(val ?? '').replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
