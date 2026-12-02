import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Clock, Video, MapPin } from 'lucide-react';
import { Card, Badge, Button, FormAlert } from '../shared/ui';

function formatSessionDate(startIso) {
  if (!startIso) return '—';
  return new Date(startIso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimeRange(startIso, endIso) {
  if (!startIso || !endIso) return '';
  const opts = { hour: 'numeric', minute: '2-digit' };
  const start = new Date(startIso).toLocaleTimeString(undefined, opts);
  const end = new Date(endIso).toLocaleTimeString(undefined, opts);
  return `${start} – ${end}`;
}

function SkeletonRow() {
  return (
    <div className="inst-widget-row" aria-hidden="true">
      <div className="inst-widget-row-main">
        <div className="inst-skeleton" style={{ height: '14px', width: '60%', marginBottom: '0.4rem' }} />
        <div className="inst-skeleton" style={{ height: '12px', width: '50%' }} />
      </div>
      <div className="inst-skeleton" style={{ height: '24px', width: '66px', borderRadius: '9999px' }} />
    </div>
  );
}

export function UpcomingClassesWidget({
  classes,
  totalUpcoming,
  loading,
  error,
  onRetry,
}) {
  const items = classes || [];

  return (
    <Card className="inst-widget-card">
      <div className="inst-widget-header">
        <div className="inst-widget-title-group">
          <Calendar size={16} style={{ color: 'var(--color-info)', flexShrink: 0 }} aria-hidden="true" />
          <h3 className="inst-widget-title">Upcoming Classes</h3>
          {typeof totalUpcoming === 'number' && totalUpcoming > 0 && (
            <Badge variant="info">{totalUpcoming}</Badge>
          )}
        </div>
        <Link to="/instructor/schedule" className="inst-widget-link">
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
            <div className="inst-widget-empty-icon" aria-hidden="true">
              <Calendar size={19} />
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              No upcoming classes scheduled
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', maxWidth: '300px' }}>
              Scheduled online and in-person sessions will appear here in chronological order.
            </p>
            <div style={{ marginTop: '0.35rem' }}>
              <Button as={Link} to="/instructor/schedule" variant="secondary" size="sm">
                Open Schedule
              </Button>
            </div>
          </div>
        ) : (
          items.map((session) => {
            const isOnline = session.classType === 'ONLINE';
            return (
              <div key={session.id} className="inst-widget-row">
                <div className="inst-widget-row-main">
                  <Link
                    to={`/instructor/classes/${session.id}`}
                    className="inst-widget-row-title"
                    title={session.title}
                  >
                    {session.title}
                  </Link>
                  <div className="inst-widget-row-meta">
                    <span style={{ fontWeight: 600, color: 'var(--color-text-body)' }}>
                      {session.courseTitle}
                    </span>
                    <span>·</span>
                    <span>{formatSessionDate(session.startTime)}</span>
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock size={11} aria-hidden="true" />
                      {formatTimeRange(session.startTime, session.endTime)}
                    </span>
                    {session.location && (
                      <>
                        <span>·</span>
                        <span>{session.location}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="inst-widget-row-aside">
                  <Badge variant={isOnline ? 'info' : 'neutral'}>
                    {isOnline ? <Video size={11} aria-hidden="true" /> : <MapPin size={11} aria-hidden="true" />}
                    {isOnline ? 'Online' : 'In-Person'}
                  </Badge>
                  <Badge variant="primary">Scheduled</Badge>
                  <Link
                    to={`/instructor/classes/${session.id}`}
                    className="inst-icon-btn"
                    style={{ width: '30px', height: '30px' }}
                    aria-label={`View details for ${session.title}`}
                    title="View class details"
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
