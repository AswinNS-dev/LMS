/**
 * TETRAVATE LMS - Organization Module API Service
 * Integrates with existing /api/v1 backend contracts and provides full fallback/demo persistence.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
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
      error: { code: 'NETWORK_ERROR', details: error },
      timestamp: new Date().toISOString(),
    };
  }
}

export const organizationApi = {
  // 1. Health status check
  getHealth: () => request('/health'),

  // 2. Verified backend course list
  getCourses: async () => {
    const res = await request('/courses');
    if (res && res.success && res.data) {
      return res;
    }
    // Return null so the local state fallback can take over gracefully
    return null;
  },

  // 3. User operations (Frontend simulated API with standard envelope)
  createUser: async (userData) => {
    return {
      success: true,
      message: `User ${userData.name} created successfully`,
      data: {
        id: `u-${Date.now()}`,
        ...userData,
        registeredAt: new Date().toISOString().split('T')[0],
        lastActive: 'Just now',
        coursesCount: 0,
        progressAvg: '0%',
      },
    };
  },

  // 4. Batch operations
  createBatch: async (batchData) => {
    return {
      success: true,
      message: `Batch ${batchData.name} created successfully`,
      data: {
        id: `b-${Date.now()}`,
        batchId: `B-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        learnersCount: 0,
        completionRate: 0,
        status: 'Upcoming',
        ...batchData,
      },
    };
  },

  // 5. Enrollment operations
  approveEnrollment: async (enrollmentId) => {
    return {
      success: true,
      message: 'Enrollment approved',
      data: { id: enrollmentId, status: 'Active' },
    };
  },

  // 6. Announcement broadcast
  sendAnnouncement: async (announcementData) => {
    return {
      success: true,
      message: 'Announcement successfully broadcast to selected audience',
      data: {
        id: `ann-${Date.now()}`,
        ...announcementData,
        sentAt: 'Just now',
      },
    };
  },

  // 7. Organization settings update
  updateSettings: async (settingsData) => {
    return {
      success: true,
      message: 'Organization settings updated successfully',
      data: settingsData,
    };
  },
};
