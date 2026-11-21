import { ApiResponse, Course, HealthCheckData } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options,
    });

    const data = await res.json();
    return data as ApiResponse<T>;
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
  getHealth: () => fetchJson<HealthCheckData>('/health'),
  getCourses: () => fetchJson<{ courses: Course[]; total: number }>('/courses'),
  getBaseUrl: () => API_BASE_URL,
};
