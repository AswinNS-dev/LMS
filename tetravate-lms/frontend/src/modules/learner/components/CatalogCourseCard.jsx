import React from 'react';
import { ArrowRight, BookOpen, ClipboardList, Clock, Layers, UserRound } from 'lucide-react';
import { formatDuration } from '../utils/format';

function bannerVariant(category = '') {
  let hash = 0;
  for (let index = 0; index < category.length; index += 1) {
    hash = (hash + category.charCodeAt(index) * (index + 1)) % 4;
  }
  return hash;
}

export function CatalogCourseCard({ course, enrolling, onEnroll }) {
  const banner = bannerVariant(course.category);
  const lessonLabel = course.lessonCount === 1 ? '1 lesson' : course.lessonCount + ' lessons';
  const assessmentLabel = course.assessmentCount === 1
    ? '1 assessment'
    : course.assessmentCount + ' assessments';

  return (
    <article className="lr-course-card lr-course-card--catalog">
      <div className={'lr-course-banner lr-course-banner--' + banner}>
        <span className="lr-course-banner__mark" aria-hidden="true">
          <BookOpen size={22} strokeWidth={1.8} />
        </span>
        <div className="lr-course-banner__meta">
          <span className="lr-course-banner__category">{course.category}</span>
          <span className="lr-course-banner__lessons">
            <Layers size={13} /> {lessonLabel}
          </span>
        </div>
      </div>

      <div className="lr-course-card__body">
        <div className="lr-course-card__top">
          <span className="lr-catalog-card__eyebrow">Available to enroll</span>
          {course.duration ? (
            <span className="lr-course-card__duration">
              <Clock size={14} /> {formatDuration(course.duration)}
            </span>
          ) : null}
        </div>

        <h3 className="lr-course-card__title">{course.title}</h3>
        <p className="lr-course-card__description">
          {course.description || 'Course details are available after enrollment.'}
        </p>

        <p className="lr-course-card__instructor">
          <UserRound size={14} /> {course.instructor}
        </p>

        <div className="lr-catalog-card__details">
          <span><Layers size={14} /> {lessonLabel}</span>
          <span><ClipboardList size={14} /> {assessmentLabel}</span>
          {course.level ? <span>{course.level}</span> : null}
        </div>

        <div className="lr-course-card__actions">
          <button
            type="button"
            className="lr-btn lr-btn--primary lr-btn--sm"
            onClick={() => onEnroll(course)}
            disabled={enrolling}
          >
            {enrolling ? 'Enrolling…' : 'Enroll in course'}
            {!enrolling ? <ArrowRight size={15} /> : null}
          </button>
        </div>
      </div>
    </article>
  );
}