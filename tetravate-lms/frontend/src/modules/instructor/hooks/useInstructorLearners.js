import { useState, useEffect, useCallback } from 'react';
import { instructorApi } from '../services/instructorApi';

const DEFAULT_SUMMARY = {
  uniqueLearners: 0,
  totalEnrollments: 0,
  completedEnrollments: 0,
  inProgressEnrollments: 0,
  notStartedEnrollments: 0,
  atRiskLearners: 0,
  averageProgress: null,
};

export function useInstructorLearners() {
  const [learners, setLearners] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [enrollmentStatus, setEnrollmentStatus] = useState('ACTIVE');
  const [progressRange, setProgressRange] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, courseId, status, enrollmentStatus, progressRange, riskFilter, sort]);

  const fetchLearners = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getLearners({
      search: debouncedSearch,
      courseId,
      status,
      enrollmentStatus,
      progressRange,
      riskFilter,
      sort,
    });
    if (res.success && res.data) {
      setLearners(res.data.learners || []);
      setSummary(res.data.summary || DEFAULT_SUMMARY);
      setCourses(res.data.courses || []);
      setMeta(res.data.meta || null);
    } else {
      setError(res.message || 'Failed to load enrolled learners');
    }
    setLoading(false);
  }, [debouncedSearch, courseId, status, enrollmentStatus, progressRange, riskFilter, sort]);

  useEffect(() => {
    fetchLearners();
  }, [fetchLearners]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setStatus('ALL');
    setEnrollmentStatus('ACTIVE');
    setProgressRange('ALL');
    setRiskFilter('ALL');
    setSort('date_desc');
    setPage(1);
  }, []);

  const totalPages = Math.max(1, Math.ceil(learners.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLearners = learners.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    learners,
    paginatedLearners,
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
    enrollmentStatus,
    setEnrollmentStatus,
    progressRange,
    setProgressRange,
    riskFilter,
    setRiskFilter,
    sort,
    setSort,
    page: safePage,
    setPage,
    totalPages,
    clearFilters,
    refetch: fetchLearners,
  };
}
