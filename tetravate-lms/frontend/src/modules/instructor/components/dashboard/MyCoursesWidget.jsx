import React from 'react';
import { Link } from 'react-router-dom';
import { Users, ChevronRight, BookOpen } from 'lucide-react';
import { Card, Badge, FormAlert, Button } from '../shared/ui';

const STATUS_BADGE = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'neutral' },
  ARCHIVED: { label: 'Archived', variant: 'warning' },
};

function SkeletonRow() {
  return (
    <div className="inst-widget-row" aria-hidden="true">
      <div className="inst-widget-row-main">
        <div className="inst-skeleton" style={{ height: '14px', width: '58%', marginBottom: '0.4rem' }} />
        <div className="inst-skeleton" style={{ height: '12px', width: '38%' }} />
      </div>
      <div className="inst-skeleton" style={{ height: '22px', width: '68px', borderRadius: '9999px' }} />
    </div>
  );
}

export function MyCoursesWidget({ courses, loading, error, onRetry }) {
  const list = courses || [];

  return (
    <Card className="inst-widget-card">
      <div className="inst-widget-header">
        <div className="inst-widget-title-group">
          <BookOpen size={16} style={{ color: 'var(--color-primary)', flexShrink: 0 }} aria-hidden="true" />
          <h3 className="inst-widget-title">My Courses</h3>
        </div>
        <Link to="/instructor/courses" className="inst-widget-link">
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
        ) : list.length === 0 ? (
          <div className="inst-widget-empty">
            <div className="inst-widget-empty-icon" aria-hidden="true">
              <BookOpen size={19} />
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              No courses assigned yet
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', maxWidth: '300px' }}>
              Courses assigned to you by your organization administrator will appear here.
            </p>
          </div>
        ) : (
          list.slice(0, 5).map((course) => {
            const st = STATUS_BADGE[course.status] || STATUS_BADGE.DRAFT;
            const learnerCount = course.enrolledCount ?? 0;
            return (
              <div key={course.id} className="inst-widget-row">
                <div className="inst-widget-row-main">
                  <Link
                    to={`/instructor/courses/${course.id}`}
                    className="inst-widget-row-title"
                    title={course.title}
                  >
                    {course.title}
                  </Link>
                  <div className="inst-widget-row-meta">
                    <span>{course.category || 'General'}</span>
                    {course.level && (
                      <>
                        <span>·</span>
                        <span>{course.level}</span>
                      </>
                    )}
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Users size={12} aria-hidden="true" />
                      {learnerCount} active learner{learnerCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="inst-widget-row-aside">
                  <Badge variant={st.variant}>{st.label}</Badge>
                  <Link
                    to={`/instructor/courses/${course.id}`}
                    className="inst-icon-btn"
                    style={{ width: '30px', height: '30px' }}
                    aria-label={`Open ${course.title}`}
                    title="View course details"
                  >
                    <ChevronRight size={15} />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
