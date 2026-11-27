import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading…', rows = 3, variant = 'list' }) {
  return (
    <div className="lr-loading" role="status" aria-live="polite">
      <span className="lr-sr-only">{label}</span>
      {variant === 'cards' ? (
        <div className="lr-skeleton-grid">
          {Array.from({ length: rows }).map((_, index) => (
            <div className="lr-skeleton-card" key={index}>
              <div className="lr-skeleton lr-skeleton--banner" />
              <div className="lr-skeleton lr-skeleton--line" />
              <div className="lr-skeleton lr-skeleton--line lr-skeleton--short" />
              <div className="lr-skeleton lr-skeleton--bar" />
            </div>
          ))}
        </div>
      ) : (
        <div className="lr-skeleton-list">
          {Array.from({ length: rows }).map((_, index) => (
            <div className="lr-skeleton-row" key={index}>
              <div className="lr-skeleton lr-skeleton--avatar" />
              <div className="lr-skeleton-lines">
                <div className="lr-skeleton lr-skeleton--line" />
                <div className="lr-skeleton lr-skeleton--line lr-skeleton--short" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ErrorState({ title, error, onRetry, action }) {
  const isUnavailable = error?.code === 'LEARNER_DATA_UNAVAILABLE';
  const resolvedTitle =
    title || (isUnavailable ? 'Learner data is unavailable' : 'We could not load this page');

  return (
    <div className="lr-state lr-state--error" role="alert">
      <span className="lr-state__icon">
        <AlertCircle size={24} />
      </span>
      <div className="lr-state__body">
        <h2 className="lr-state__title">{resolvedTitle}</h2>
        <p className="lr-state__text">
          {error?.message || 'An unexpected error occurred. Please try again.'}
        </p>
        {isUnavailable ? (
          <p className="lr-state__hint">
            The learner database schema may not be applied yet. Ask your administrator to run the
            learner migration, then retry.
          </p>
        ) : null}
        {error?.code ? <code className="lr-state__code">{error.code}</code> : null}
        <div className="lr-state__actions">
          {onRetry ? (
            <button type="button" className="lr-btn lr-btn--primary" onClick={onRetry}>
              <RefreshCw size={16} />
              Try again
            </button>
          ) : null}
          {action}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="lr-state lr-state--empty">
      <span className="lr-state__icon lr-state__icon--muted">
        <Icon size={24} />
      </span>
      <div className="lr-state__body">
        <h2 className="lr-state__title">{title}</h2>
        {description ? <p className="lr-state__text">{description}</p> : null}
        {action ? <div className="lr-state__actions">{action}</div> : null}
      </div>
    </div>
  );
}
