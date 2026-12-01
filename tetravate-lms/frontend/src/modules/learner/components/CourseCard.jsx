import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers, Play } from 'lucide-react';
import { ProgressBar } from './ProgressBar';
import { StatusBadge } from './StatusBadge';
import { formatDate, formatDuration } from '../utils/format';

const STATUS_VARIANTS = {
  COMPLETED: 'success',
  IN_PROGRESS: 'primary',
  NOT_STARTED: 'neutral',
};

function bannerVariant(category = '') {
  let hash = 0;
  for (let index = 0; index < category.length; index += 1) {
    hash = (hash + category.charCodeAt(index) * (index + 1)) % 4;
  }
  return hash;
}

export function CourseCard({ course }) {
  const learnHref = course.continueLessonId
    ? '/learner/courses/' + course.id + '/learn/' + course.continueLessonId
    : '/learner/courses/' + course.id;
  const banner = bannerVariant(course.category);
  const isUnavailable = course.isAvailable === false;
  const actionLabel = course.isCompleted
    ? 'Review course'
    : course.learningStatus === 'IN_PROGRESS'
      ? 'Continue learning'
      : 'Start course';

  return (
    <article className="lr-course-card">
      <div className={'lr-course-banner lr-course-banner--' + banner}>
        <span className="lr-course-banner__mark" aria-hidden="true">
          <BookOpen size={22} strokeWidth={1.8} />
        </span>
        <div className="lr-course-banner__meta">
          <span className="lr-course-banner__category">{course.category}</span>
          <span className="lr-course-banner__lessons">
            <Layers size={13} /> {course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'}
          </span>
        </div>
      </div>

      <div className="lr-course-card__body">
        <div className="lr-course-card__top">
          <div className="lr-course-card__badges">
            <StatusBadge variant={STATUS_VARIANTS[course.learningStatus] || 'neutral'} dot>
              {course.learningStatus === 'COMPLETED'
                ? 'Completed'
                : course.learningStatus === 'IN_PROGRESS'
                  ? 'In progress'
                  : 'Not started'}
            </StatusBadge>
            {isUnavailable ? <StatusBadge variant="warning">Unavailable</StatusBadge> : null}
          </div>
          {course.duration ? (
            <span className="lr-course-card__duration">
              <Clock size={14} /> {formatDuration(course.duration)}
            </span>
          ) : null}
        </div>

        <h3 className="lr-course-card__title">
          <Link to={'/learner/courses/' + course.id}>{course.title}</Link>
        </h3>
        <p className="lr-course-card__description">{course.description || 'Course details are available inside the curriculum.'}</p>

        <p className="lr-course-card__instructor">{course.instructor}</p>

        <div className="lr-course-card__progress">
          <div className="lr-course-card__progress-head">
            <span>Progress</span>
            <strong>{course.progress}%</strong>
          </div>
          <ProgressBar
            value={course.progress}
            tone={course.isCompleted ? 'success' : 'primary'}
            label={'Progress in ' + course.title}
          />
          <p className="lr-course-card__progress-note">
            {course.completedLessons} of {course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'} complete
          </p>
          {course.isCompleted && course.completedAt ? (
            <p className="lr-course-card__completed">
              <CheckCircle2 size={13} /> Completed {formatDate(course.completedAt)}
            </p>
          ) : null}
          {isUnavailable ? (
            <p className="lr-course-card__availability" role="status">
              This course is not currently published. Your progress is preserved; contact your administrator if you need access.
            </p>
          ) : null}
        </div>

        <div className="lr-course-card__actions">
          <Link className="lr-btn lr-btn--secondary lr-btn--sm" to={'/learner/courses/' + course.id}>
            Course details
          </Link>
          <Link className="lr-btn lr-btn--primary lr-btn--sm" to={learnHref}>
            {course.isCompleted ? <CheckCircle2 size={15} /> : <Play size={15} />}
            {actionLabel}
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
