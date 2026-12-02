import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardList, Search, SlidersHorizontal, X } from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { AssessmentCard } from '../components/AssessmentCard';
import { QuizCard } from '../components/QuizCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';

const FILTERS = [
  { id: 'all', label: 'All assessments' },
  { id: 'to-do', label: 'To do' },
  { id: 'completed', label: 'Completed' },
];

export function AssessmentsPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getAssessments(),
    []
  );
  const { data: quizzesData } = useLearnerResource(() => learnerApi.getQuizzes(), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const courseFilter = searchParams.get('courseId') || '';
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const assessments = data?.assessments || [];
  const quizzes = quizzesData?.quizzes || [];

  const courseTitle = useMemo(() => {
    if (!courseFilter) return null;
    const match = assessments.find((assessment) => assessment.courseId === courseFilter);
    return match ? match.courseTitle : 'Selected course';
  }, [assessments, courseFilter]);

  const counts = useMemo(() => ({
    all: assessments.length,
    'to-do': assessments.filter(
      (assessment) => assessment.activeAttemptId || (assessment.canAttempt && !assessment.passed)
    ).length,
    completed: assessments.filter((assessment) => assessment.attemptsUsed > 0).length,
  }), [assessments]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return assessments.filter((assessment) => {
      if (courseFilter && assessment.courseId !== courseFilter) return false;
      if (
        filter === 'to-do' &&
        !assessment.activeAttemptId &&
        (!assessment.canAttempt || assessment.passed)
      ) return false;
      if (filter === 'completed' && assessment.attemptsUsed === 0) return false;
      if (!term) return true;
      return [assessment.title, assessment.courseTitle]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [assessments, filter, query, courseFilter]);

  const visibleQuizzes = useMemo(() => {
    const term = query.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      if (courseFilter && quiz.courseId !== courseFilter) return false;
      if (!term) return true;
      return [quiz.title, quiz.courseTitle]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [courseFilter, query, quizzes]);

  const hasFilters = query.trim() !== '' || filter !== 'all' || courseFilter;

  return (
    <div className="lr-page">
      <PageHeader
        title="Assessments"
        description="Quizzes and assessments attached to your enrolled courses. Results and attempt history are saved automatically."
        actions={<span className="lr-count-pill">{assessments.length + quizzes.length} assigned</span>}
      />

      {courseFilter ? (
        <div className="lr-filter-banner">
          <span>Showing assessments for <strong>{courseTitle}</strong></span>
          <button
            type="button"
            className="lr-link-btn"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('courseId');
              setSearchParams(next);
            }}
          >
            <X size={14} /> Clear course filter
          </button>
        </div>
      ) : null}

      <div className="lr-toolbar">
        <div className="lr-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search assessments or courses"
            aria-label="Search assessments"
          />
        </div>
        <div className="lr-filter-tabs" role="group" aria-label="Filter assessments">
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
        <LoadingState label="Loading assessments" rows={4} variant="cards" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : filtered.length ? (
        <div className="lr-assessment-grid">
          {filtered.map((assessment) => (
            <AssessmentCard assessment={assessment} key={assessment.id} />
          ))}
        </div>
      ) : hasFilters ? (
        <EmptyState
          icon={ClipboardList}
          title="No assessments match"
          description="Try a different search term, status or course filter."
          action={(
            <button
              type="button"
              className="lr-btn lr-btn--secondary"
              onClick={() => {
                setQuery('');
                setFilter('all');
                setSearchParams({});
              }}
            >
              Clear filters
            </button>
          )}
        />
      ) : visibleQuizzes.length ? null : (
        <EmptyState
          icon={ClipboardList}
          title="No assessments yet"
          description="Assessments and course quizzes appear here when your instructor publishes them for a course you are enrolled in."
        />
      )}

      {visibleQuizzes.length ? (
        <section className="lr-quiz-section" aria-labelledby="lr-course-quizzes">
          <div className="lr-quiz-section__head">
            <div>
              <h2 id="lr-course-quizzes">Course quizzes</h2>
              <p>Published by your instructor on the courses you are enrolled in.</p>
            </div>
            <span className="lr-count-pill">{visibleQuizzes.length}</span>
          </div>
          <div className="lr-assessment-grid">
            {visibleQuizzes.map((quiz) => <QuizCard quiz={quiz} key={quiz.id} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
