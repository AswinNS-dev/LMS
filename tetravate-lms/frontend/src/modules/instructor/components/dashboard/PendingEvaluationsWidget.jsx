import React from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ChevronRight, Clock, CheckCircle2 } from 'lucide-react';
import { Card, Badge, Button, FormAlert } from '../shared/ui';
import { AssignmentStatusBadge } from '../assignments/AssignmentStatusBadge';

function formatSubmittedDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function SkeletonRow() {
  return (
    <div className="inst-widget-row" aria-hidden="true">
      <div className="inst-widget-row-main">
        <div className="inst-skeleton" style={{ height: '14px', width: '62%', marginBottom: '0.4rem' }} />
        <div className="inst-skeleton" style={{ height: '12px', width: '48%' }} />
      </div>
      <div className="inst-skeleton" style={{ height: '28px', width: '72px' }} />
    </div>
  );
}

export function PendingEvaluationsWidget({
  evaluations,
  totalPending,
  loading,
  error,
  onRetry,
}) {
  const items = evaluations || [];

  return (
    <Card className="inst-widget-card">
      <div className="inst-widget-header">
        <div className="inst-widget-title-group">
          <ClipboardList size={16} style={{ color: 'var(--color-warning)', flexShrink: 0 }} aria-hidden="true" />
          <h3 className="inst-widget-title">Pending Evaluations</h3>
          {typeof totalPending === 'number' && totalPending > 0 && (
            <Badge variant="warning">{totalPending}</Badge>
          )}
        </div>
        <Link to="/instructor/grading" className="inst-widget-link">
          View all <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="inst-widget-body">
        {loading ? (
          [1, 2, 3].map((i) => <SkeletonRow key={i} />)
        ) : error ? (
          <div style={{ padding: '1rem 0' }}>
            <FormAlert variant="error">
              <div>{error}</div>
              {onRetry && (
                <div style={{ marginTop: '0.5rem' }}>
                  <Button variant="secondary" size="sm" onClick={onRetry}>
                    Retry
                  </Button>
                </div>
              )}
            </FormAlert>
          </div>
        ) : items.length === 0 ? (
          <div className="inst-widget-empty">
            <div
              className="inst-widget-empty-icon"
              style={{
                backgroundColor: 'var(--color-success-soft)',
                borderColor: 'transparent',
                color: 'var(--color-success)',
              }}
              aria-hidden="true"
            >
              <CheckCircle2 size={19} />
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              All caught up
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', maxWidth: '300px' }}>
              No ungraded assignment submissions or resubmissions are waiting right now.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="inst-widget-row">
              <div className="inst-widget-row-main">
                <Link
                  to={`/instructor/submissions/${item.id}`}
                  className="inst-widget-row-title"
                  title={item.assignmentTitle}
                >
                  {item.assignmentTitle}
                </Link>
                <div className="inst-widget-row-meta">
                  <span style={{ fontWeight: 600, color: 'var(--color-text-body)' }}>
                    {item.learnerName}
                  </span>
                  <span>·</span>
                  <span>{item.courseTitle}</span>
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={11} aria-hidden="true" />
                    {formatSubmittedDate(item.submittedAt)}
                  </span>
                </div>
              </div>

              <div className="inst-widget-row-aside">
                {item.isLate && item.status !== 'LATE' && (
                  <Badge variant="error">Late</Badge>
                )}
                <AssignmentStatusBadge status={item.status} type="submission" />
                {item.attemptNumber > 1 && item.status !== 'RESUBMITTED' && (
                  <Badge variant="info">Attempt #{item.attemptNumber}</Badge>
                )}
                <Button
                  as={Link}
                  to={`/instructor/submissions/${item.id}`}
                  variant="secondary"
                  size="sm"
                >
                  Grade
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
