import { useState, useEffect, useCallback } from 'react';
import { instructorApi } from '../services/instructorApi';

export function useCourseContent(courseId) {
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(Boolean(courseId));
  const [error, setError] = useState(null);

  const loadCurriculum = useCallback(async () => {
    if (!courseId) {
      setCourse(null);
      setModules([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const res = await instructorApi.getCurriculum(courseId);
    if (res.success && res.data) {
      setCourse(res.data.course);
      setModules(res.data.modules || []);
    } else {
      setError(res.message || 'Failed to load course curriculum');
    }
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadCurriculum();
  }, [loadCurriculum]);

  return {
    course,
    modules,
    setModules,
    loading,
    error,
    reload: loadCurriculum,
  };
}
