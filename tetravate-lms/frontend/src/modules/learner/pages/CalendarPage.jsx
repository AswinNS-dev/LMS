import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate } from '../utils/format';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const KIND_LABEL = { SESSION: 'Study session', ASSESSMENT: 'Assessment due', ASSIGNMENT: 'Assignment due' };

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function monthStart(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addDays(value, days) {
  const next = new Date(value);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function startOfGrid(month) {
  const weekday = (month.getUTCDay() + 6) % 7;
  return addDays(month, -weekday);
}

function buildGrid(month) {
  const start = startOfGrid(month);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

export function CalendarPage() {
  const [cursor, setCursor] = useState(() => monthStart(new Date()));
  const [selected, setSelected] = useState(() => isoDate(new Date()));
  const grid = useMemo(() => buildGrid(cursor), [cursor]);
  const from = isoDate(grid[0]);
  const to = isoDate(grid[grid.length - 1]);

  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getCalendar({ from, to }).then(unwrap),
    [from, to]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const event of data?.events || []) {
      if (!map.has(event.date)) map.set(event.date, []);
      map.get(event.date).push(event);
    }
    return map;
  }, [data]);

  const selectedEvents = eventsByDate.get(selected) || [];
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const today = isoDate(new Date());

  const goMonth = (offset) => {
    const next = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + offset, 1));
    setCursor(next);
    setSelected(isoDate(next));
  };

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Learning calendar"
        title="Your learning month"
        description="Study sessions, assessment deadlines and assignment due dates from your enrolled courses."
        actions={
          <div className="lr-toolbar">
            <button type="button" className="lr-btn lr-btn--secondary" onClick={() => {
              const now = new Date();
              setCursor(monthStart(now));
              setSelected(isoDate(now));
            }}>
              Today
            </button>
            <Link className="lr-btn lr-btn--primary" to="/learner/study-planner">
              <Plus size={16} /> Plan session
            </Link>
          </div>
        }
      />

      <div className="lr-calendar-layout">
        <SectionCard
          title={monthLabel}
          action={
            <div className="lr-toolbar">
              <button type="button" className="lr-icon-btn" aria-label="Previous month" onClick={() => goMonth(-1)}>
                <ChevronLeft size={17} />
              </button>
              <button type="button" className="lr-icon-btn" aria-label="Next month" onClick={() => goMonth(1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          }
        >
          {loading ? (
            <LoadingState label="Loading calendar" />
          ) : error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : (
            <div className="lr-calendar" role="grid" aria-label={'Calendar for ' + monthLabel}>
              <div className="lr-calendar__weekdays" role="row">
                {WEEKDAYS.map((day) => (
                  <span className="lr-calendar__weekday" key={day} role="columnheader">{day}</span>
                ))}
              </div>
              <div className="lr-calendar__grid">
                {grid.map((date) => {
                  const key = isoDate(date);
                  const events = eventsByDate.get(key) || [];
                  const isCurrentMonth = date.getUTCMonth() === cursor.getUTCMonth();
                  return (
                    <button
                      key={key}
                      type="button"
                      className={
                        'lr-calendar__day' +
                        (isCurrentMonth ? '' : ' is-outside') +
                        (key === today ? ' is-today' : '') +
                        (key === selected ? ' is-selected' : '')
                      }
                      onClick={() => setSelected(key)}
                      aria-pressed={key === selected}
                      aria-label={formatDate(key) + ', ' + events.length + ' events'}
                    >
                      <span className="lr-calendar__date">{date.getUTCDate()}</span>
                      <span className="lr-calendar__dots" aria-hidden="true">
                        {events.slice(0, 3).map((event) => (
                          <span key={event.id} className={'lr-calendar__dot lr-calendar__dot--' + event.kind.toLowerCase()} />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="lr-calendar__legend">
            <span><i className="lr-calendar__dot lr-calendar__dot--session" /> Study session</span>
            <span><i className="lr-calendar__dot lr-calendar__dot--assessment" /> Assessment</span>
            <span><i className="lr-calendar__dot lr-calendar__dot--assignment" /> Assignment</span>
          </div>
        </SectionCard>

        <SectionCard
          title={formatDate(selected, { weekday: true })}
          subtitle="Events on the selected day"
        >
          {selectedEvents.length ? (
            <ul className="lr-agenda">
              {selectedEvents.map((event) => (
                <li className="lr-agenda__item" key={event.kind + event.id}>
                  <div className="lr-agenda__head">
                    <span className="lr-badge lr-badge--neutral">{KIND_LABEL[event.kind]}</span>
                    {event.isOverdue ? <StatusBadge variant="warning" dot>Overdue</StatusBadge> : null}
                  </div>
                  <p className="lr-agenda__title">{event.title}</p>
                  <p className="lr-agenda__meta">
                    {event.subtitle}
                    {event.startTime ? ' · ' + event.startTime + '–' + event.endTime : ''}
                  </p>
                  <Link className="lr-link" to={event.link}>Open</Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="Nothing scheduled"
              description="Pick another day or schedule a study session."
              action={<Link className="lr-btn lr-btn--secondary lr-btn--sm" to="/learner/study-planner">Study planner</Link>}
            />
          )}
        </SectionCard>
      </div>
    </div>
  );
}
