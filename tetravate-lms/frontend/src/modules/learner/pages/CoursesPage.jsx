import React, { useMemo, useState } from 'react';
import { BookOpen, Search, SlidersHorizontal } from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { CourseCard } from '../components/CourseCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';

const FILTERS = [
  { id: 'all', label: 'All courses' },
  { id: 'not-started', label: 'Not started' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
];

export function CoursesPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getCourses(),
    []
  );
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const courses = data?.courses || [];

  const counts = useMemo(() => ({
    all: courses.length,
    'not-started': courses.filter((course) => course.learningStatus === 'NOT_STARTED').length,
    'in-progress': courses.filter((course) => course.learningStatus === 'IN_PROGRESS').length,
    completed: courses.filter((course) => course.isCompleted).length,
  }), [courses]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (filter === 'not-started' && course.learningStatus !== 'NOT_STARTED') return false;
      if (filter === 'in-progress' && course.learningStatus !== 'IN_PROGRESS') return false;
      if (filter === 'completed' && !course.isCompleted) return false;
      if (!term) return true;
      return [course.title, course.description, course.category, course.instructor]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [courses, filter, query]);

  const hasFilters = query.trim() !== '' || filter !== 'all';

  return (
    <div className="lr-page">
      <PageHeader
        title="My Courses"
        description="Every course your organization has enrolled you in, with your progress and next lesson."
        actions={<span className="lr-count-pill">{courses.length} enrolled</span>}
      />

      <div className="lr-toolbar">
        <div className="lr-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title, category or instructor"
            aria-label="Search my courses"
          />
        </div>
        <div className="lr-filter-tabs" role="group" aria-label="Filter courses by status">
          <SlidersHorizontal size={15} aria-hidden="true" />
          {FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={'lr-filter-tab' + (filter === option.id ? ' is-active' : '')}
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
              <span className="lr-filter-tab__count">{counts[option.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading your courses" rows={6} variant="cards" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : filtered.length ? (
        <div className="lr-course-grid">
          {filtered.map((course) => <CourseCard course={course} key={course.id} />)}
        </div>
      ) : hasFilters ? (
        <EmptyState
          icon={BookOpen}
          title="No courses match your filters"
          description="Try a different search term or show all courses."
          action={(
            <button
              type="button"
              className="lr-btn lr-btn--secondary"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              Clear filters
            </button>
          )}
        />
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          description="When your organization enrolls you in a course, it will appear here with its curriculum and assessments."
        />
      )}
    </div>
  );
}
