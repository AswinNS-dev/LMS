import React, { useState } from 'react';
import { CheckCircle2, MessageSquareHeart, Star } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate } from '../utils/format';

const RATING_FIELDS = [
  { key: 'courseRating', label: 'The course overall', required: true },
  { key: 'experienceRating', label: 'Your learning experience', required: true },
  { key: 'contentRating', label: 'Lesson content and materials', required: false },
  { key: 'instructorRating', label: 'Instructor support', required: false },
];

function StarRating({ label, value, onChange, required }) {
  return (
    <div className="lr-field">
      <span className="lr-label">{label}{required ? '' : ' (optional)'}</span>
      <div className="lr-star-rating" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={star + ' out of 5'}
            className={'lr-star' + (value >= star ? ' is-filled' : '')}
            onClick={() => onChange(star)}
          >
            <Star size={22} fill={value >= star ? 'currentColor' : 'none'} />
          </button>
        ))}
        <span className="lr-muted lr-text-sm">{value ? value + ' / 5' : 'Not rated'}</span>
      </div>
    </div>
  );
}

export function FeedbackPage() {
  const courses = useLearnerResource(() => learnerApi.getFeedbackCourses().then(unwrap), []);
  const mine = useLearnerResource(() => learnerApi.getMyFeedback().then(unwrap), []);
  const [open, setOpen] = useState(false);
  const [course, setCourse] = useState(null);
  const [form, setForm] = useState({ courseRating: 0, experienceRating: 0, contentRating: 0, instructorRating: 0, comments: '', suggestions: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);

  const start = (item, existing) => {
    setCourse(item);
    setForm(existing ? {
      courseRating: existing.courseRating || 0,
      experienceRating: existing.experienceRating || 0,
      contentRating: existing.contentRating || 0,
      instructorRating: existing.instructorRating || 0,
      comments: existing.comments || '',
      suggestions: existing.suggestions || '',
    } : { courseRating: 0, experienceRating: 0, contentRating: 0, instructorRating: 0, comments: '', suggestions: '' });
    setFormError(null);
    setOpen(true);
  };

  const submit = async () => {
    if (!form.courseRating || !form.experienceRating) {
      setFormError('Please rate the course and your overall experience.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      unwrap(await learnerApi.submitFeedback({
        courseId: course.courseId,
        courseRating: form.courseRating,
        experienceRating: form.experienceRating,
        contentRating: form.contentRating || null,
        instructorRating: form.instructorRating || null,
        comments: form.comments,
        suggestions: form.suggestions,
      }));
      setOpen(false);
      setNotice('Thank you. Your feedback helps improve the course.');
      courses.refetch();
      mine.refetch();
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setBusy(false);
    }
  };

  const courseRows = courses.data || [];
  const feedbackRows = mine.data || [];

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Course feedback"
        title="Tell us how it went"
        description="Feedback is shared with your course team without your email. You can update a review at any time."
      />

      {notice ? <div className="lr-alert lr-alert--success" role="status">{notice}</div> : null}

      {courses.loading ? (
        <LoadingState label="Loading your courses" />
      ) : courses.error ? (
        <ErrorState error={courses.error} onRetry={courses.refetch} />
      ) : courseRows.length ? (
        <SectionCard title="Your courses" subtitle="Rate the ones you have experienced">
          <ul className="lr-feedback-course-list">
            {courseRows.map((item) => {
              const existing = feedbackRows.find((row) => row.courseId === item.courseId);
              return (
                <li className="lr-feedback-course" key={item.courseId}>
                  <div>
                    <p className="lr-feedback-course__title">{item.title}</p>
                    <p className="lr-muted lr-text-sm">
                      {item.category || 'Course'} · {item.progress}% complete
                      {item.hasFeedback ? ' · reviewed ' + formatDate(item.feedbackAt) : ''}
                    </p>
                  </div>
                  {item.hasFeedback ? (
                    <div className="lr-toolbar">
                      <span className="lr-feedback-stars" aria-label={item.courseRating + ' out of 5'}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} size={14} fill={item.courseRating >= star ? 'currentColor' : 'none'} />
                        ))}
                      </span>
                      <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => start(item, existing)}>Update</button>
                    </div>
                  ) : (
                    <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={() => start(item, null)}>
                      <MessageSquareHeart size={15} /> Give feedback
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </SectionCard>
      ) : (
        <SectionCard>
          <EmptyState
            icon={MessageSquareHeart}
            title="No courses to review yet"
            description="Enroll in a course and come back once you have started learning."
          />
        </SectionCard>
      )}

      <SectionCard title="My feedback" subtitle="What you have shared so far">
        {mine.loading ? (
          <LoadingState label="Loading feedback" />
        ) : mine.error ? (
          <ErrorState error={mine.error} onRetry={mine.refetch} />
        ) : feedbackRows.length ? (
          <ul className="lr-feedback-history">
            {feedbackRows.map((row) => (
              <li key={row.id}>
                <div className="lr-feedback-history__head">
                  <strong>{row.courseTitle}</strong>
                  <span className="lr-feedback-stars" aria-label={row.courseRating + ' out of 5'}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} size={13} fill={row.courseRating >= star ? 'currentColor' : 'none'} />
                    ))}
                  </span>
                </div>
                {row.comments ? <p>{row.comments}</p> : null}
                {row.suggestions ? <p className="lr-muted lr-text-sm">Suggestion: {row.suggestions}</p> : null}
                <p className="lr-muted lr-text-sm">Updated {formatDate(row.updatedAt)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lr-muted">You have not submitted feedback yet.</p>
        )}
        <p className="lr-muted lr-text-sm"><CheckCircle2 size={13} /> Feedback is stored against your account only; it is never posted publicly.</p>
      </SectionCard>

      <FormModal
        open={open}
        title={course ? 'Feedback for ' + course.title : 'Course feedback'}
        submitLabel="Submit feedback"
        busy={busy}
        error={formError}
        wide
        onCancel={() => setOpen(false)}
        onSubmit={submit}
      >
        {RATING_FIELDS.map((field) => (
          <StarRating
            key={field.key}
            label={field.label}
            required={field.required}
            value={form[field.key]}
            onChange={(value) => setForm((previous) => ({ ...previous, [field.key]: value }))}
          />
        ))}
        <div className="lr-field">
          <label className="lr-label" htmlFor="feedback-comments">What worked well?</label>
          <textarea id="feedback-comments" className="lr-textarea" rows={3} maxLength={2000} value={form.comments} onChange={(event) => setForm((previous) => ({ ...previous, comments: event.target.value }))} />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="feedback-suggestions">What could be better?</label>
          <textarea id="feedback-suggestions" className="lr-textarea" rows={3} maxLength={2000} value={form.suggestions} onChange={(event) => setForm((previous) => ({ ...previous, suggestions: event.target.value }))} />
        </div>
      </FormModal>
    </div>
  );
}
