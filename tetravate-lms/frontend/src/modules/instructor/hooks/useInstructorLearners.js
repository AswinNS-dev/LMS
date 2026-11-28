import { useState, useEffect, useCallback } from 'react';
import { instructorApi } from '../services/instructorApi';

const DEFAULT_SUMMARY = {
  uniqueLearners: 0,
  totalEnrollments: 0,
  completedEnrollments: 0,
  inProgressEnrollments: 0,
  notStartedEnrollments: 0,
  atRiskLearners: 0,
};

export function useInstructorLearners() {
  const [learners, setLearners] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState('date_desc');

  const fetchLearners = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getLearners({ search, courseId, status, sort });
    if (res.success && res.data) {
      setLearners(res.data.learners || []);
      setSummary(res.data.summary || DEFAULT_SUMMARY);
      setCourses(res.data.courses || []);
      setMeta(res.data.meta || null);
    } else {
      setError(res.message || 'Failed to load enrolled learners');
    }
    setLoading(false);
  }, [search, courseId, status, sort]);

  useEffect(() => {
    fetchLearners();
  }, [fetchLearners]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setCourseId('ALL');
    setStatus('ALL');
    setSort('date_desc');
  }, []);

  return {
    learners,
    summary,
    courses,
    meta,
    loading,
    error,
    search,
    setSearch,
    courseId,
    setCourseId,
    status,
    setStatus,
    sort,
    setSort,
    clearFilters,
    refetch: fetchLearners,
  };
}
