import { useState, useEffect, useCallback } from 'react';
import { instructorApi } from '../services/instructorApi';

const DEFAULT_SUMMARY = {
  total: 0,
  published: 0,
  draft: 0,
  archived: 0,
  activeLearners: 0,
  categories: [],
};

export function useInstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [sort, setSort] = useState('updated_desc');
  const [page, setPage] = useState(1);
  const pageSize = 9;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, category, sort]);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getCourses({
      search: debouncedSearch,
      status,
      category,
      sort,
    });
    if (res.success && res.data) {
      setCourses(res.data.courses || []);
      setSummary(res.data.summary || DEFAULT_SUMMARY);
    } else {
      setError(res.message || 'Failed to load assigned courses');
    }
    setLoading(false);
  }, [debouncedSearch, status, category, sort]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setStatus('ALL');
    setCategory('ALL');
    setSort('updated_desc');
    setPage(1);
  }, []);

  const updateCourse = useCallback(
    async (courseId, payload) => {
      const res = await instructorApi.updateCourse(courseId, payload);
      if (res.success) {
        await fetchCourses();
      }
      return res;
    },
    [fetchCourses]
  );

  const updateCourseStatus = useCallback(
    async (courseId, nextStatus) => {
      const res = await instructorApi.updateCourseStatus(courseId, nextStatus);
      if (res.success) {
        await fetchCourses();
      }
      return res;
    },
    [fetchCourses]
  );

  const totalPages = Math.max(1, Math.ceil(courses.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedCourses = courses.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    courses,
    paginatedCourses,
    summary,
    loading,
    error,
    search,
    setSearch,
    status,
    setStatus,
    category,
    setCategory,
    sort,
    setSort,
    page: safePage,
    setPage,
    totalPages,
    pageSize,
    clearFilters,
    refetch: fetchCourses,
    updateCourse,
    updateCourseStatus,
  };
}
