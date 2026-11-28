import { useState, useEffect, useCallback } from 'react';
import { instructorApi } from '../services/instructorApi';

export function useInstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({ total: 0, published: 0, draft: 0, archived: 0, categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [category, setCategory] = useState('ALL');

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getCourses({ search, status, category });
    if (res.success && res.data) {
      setCourses(res.data.courses || []);
      setSummary(res.data.summary || { total: 0, published: 0, draft: 0, archived: 0, categories: [] });
    } else {
      setError(res.message || 'Failed to load assigned courses');
    }
    setLoading(false);
  }, [search, status, category]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setStatus('ALL');
    setCategory('ALL');
  }, []);

  return {
    courses,
    summary,
    loading,
    error,
    search,
    setSearch,
    status,
    setStatus,
    category,
    setCategory,
    clearFilters,
    refetch: fetchCourses,
  };
}
