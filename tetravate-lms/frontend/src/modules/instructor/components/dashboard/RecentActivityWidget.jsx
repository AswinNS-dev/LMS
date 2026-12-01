import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, UserPlus, FileText, RotateCcw, ClipboardCheck } from 'lucide-react';
import { Card, FormAlert, Button } from '../shared/ui';

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const TYPE_CONFIG = {
  ENROLLMENT: {
    icon: UserPlus,
    color: 'var(--color-success)',
    soft: 'var(--color-success-soft)',
    label: 'enrolled in',
  },
  SUBMISSION: {
    icon: FileText,
    color: 'var(--color-warning)',
    soft: 'var(--color-warning-soft)',
    label: 'submitted',
  },
  RESUBMISSION: {
    icon: RotateCcw,
    color: 'var(--color-info)',
    soft: 'var(--color-info-soft)',
    label: 'resubmitted',
  },
  QUIZ_ATTEMPT: {
    icon: ClipboardCheck,
    color: 'var(--color-primary)',
    soft: 'var(--color-primary-soft)',
    label: 'completed quiz',
  },
};

function SkeletonRow() {
  return (
    <div className="inst-widget-row" aria-hidden="true">
      <div className="inst-skeleton" style={{ width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0 }} />
      <div className="inst-widget-row-main">
        <div className="inst-skeleton" style={{ height: '13px', width: '70%', marginBottom: '0.35rem' }} />
        <div className="inst-skeleton" style={{ height: '11px', width: '36%' }} />
      </div>
    </div>
  );
}

export function RecentActivityWidget({ activity, loading, error, onRetry }) {
  const items = activity || [];

  return (
    <Card className="inst-widget-card">
      <div className="inst-widget-header">
        <div className="inst-widget-title-group">
          <Activity size={16} style={{ color: 'var(--color-primary)', flexShrink: 0 }} aria-hidden="true" />
          <h3 className="inst-widget-title">Recent Activity</h3>
        </div>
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
            <div className="inst-widget-empty-icon" aria-hidden="true">
              <Activity size={19} />
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              No recent activity yet
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', maxWidth: '300px' }}>
              Learner enrollments, assignment submissions, and quiz completions will appear here.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.ENROLLMENT;
            const Icon = cfg.icon;
            return (
              <div key={`${item.type}-${item.id}`} className="inst-widget-row" style={{ alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: cfg.soft,
                    color: cfg.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '1px',
                  }}
                  aria-hidden="true"
                >
                  <Icon size={15} />
                </div>

                <div className="inst-widget-row-main">
                  <div style={{ fontSize: '13px', color: 'var(--color-text-primary)', lineHeight: 1.4 }}>
                    <span style={{ fontWeight: 600 }}>{item.actor}</span>
                    {' '}{cfg.label}{' '}
                    {item.link ? (
                      <Link
                        to={item.link}
                        style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}
                      >
                        {item.subject}
                      </Link>
                    ) : (
                      <span style={{ fontWeight: 600 }}>{item.subject}</span>
                    )}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                    {timeAgo(item.occurredAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
