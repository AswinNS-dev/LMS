const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export async function fetchJson(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = localStorage.getItem('tetravate_token');

  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });

    const data = await res.json();
    return data;
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Network request failed',
      error: {
        code: 'NETWORK_ERROR',
        details: error,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

export const apiService = {
  getBaseUrl: () => API_BASE_URL,
  getHealth: () => fetchJson('/health'),

  // Auth
  login: (credentials) =>
    fetchJson('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  register: (payload) =>
    fetchJson('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email) =>
    fetchJson('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  getMe: () => fetchJson('/auth/me'),

  // Courses
  getCourses: () => fetchJson('/courses'),
  createCourse: (payload) =>
    fetchJson('/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Organizations
  getCurrentOrganization: () => fetchJson('/organizations/current'),
  getOrganizationMembers: () => fetchJson('/organizations/members'),
};
