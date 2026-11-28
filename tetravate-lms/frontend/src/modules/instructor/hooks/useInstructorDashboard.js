import { useState, useEffect, useCallback } from 'react';
import { instructorApi } from '../services/instructorApi';

export function useInstructorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getDashboard();
    if (res.success) {
      setData(res.data);
    } else {
      setError(res.message || 'Failed to load dashboard data');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return { data, loading, error, refetch: fetchDashboard };
}
