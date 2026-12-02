import React, { useMemo } from 'react';
import { Clock, MapPin, Users, BookOpen, Layers } from 'lucide-react';
import {
  formatEventTimeSummary,
  getCategoryMeta,
  parseIsoDate,
  toIsoDate,
} from '../../data/academicCalendarMockData';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';

export const CalendarAgendaView = ({
  events,
  onSelectEvent,
  onResetFilters,
}) => {
  const todayIso = toIsoDate(new Date());

  const groupedByDate = useMemo(() => {
    const groups = new Map();
    for (const ev of events) {
      if (!groups.has(ev.startDate)) {
        groups.set(ev.startDate, []);
      }
      groups.get(ev.startDate).push(ev);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [events]);

  if (groupedByDate.length === 0) {
    return (
      <EmptyState
        iconName="CalendarDays"
        title="No matching calendar events"
        description="Try broadening your search keywords or clearing active date and category filters."
        actionText="Clear Filters"
        onAction={onResetFilters}
      />
    );
  }

  return (
    <div className="cal-agenda-list">
      {groupedByDate.map(([dateIso, dayEvents]) => {
        const dt = parseIsoDate(dateIso);
        const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
        const monthDay = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const isToday = dateIso === todayIso;

        return (
          <div key={dateIso} className="cal-agenda-group">
            <div className="cal-agenda-date-col">
              <div className={`cal-agenda-date-badge ${isToday ? 'is-today' : ''}`}>
                <span className="text-[11px] font-bold uppercase tracking-wider">{weekday}</span>
                <span className="font-display font-bold text-[19px] leading-tight tabular-nums">
                  {dt.getDate()}
                </span>
              </div>
              <div className="text-[12px] font-medium mt-1" style={{ color: 'var(--color-text-muted)' }}>
                {monthDay}
              </div>
              {isToday && (
                <span className="pill-badge pill-primary text-[10px] px-2 py-0.5 mt-1">
                  Today
                </span>
              )}
            </div>

            <div className="cal-agenda-events-col">
              {dayEvents.map((ev) => {
                const cat = getCategoryMeta(ev.category);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className="cal-agenda-card"
                    style={{ borderLeft: `4px solid ${cat.accent}` }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 text-left min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="cal-cat-chip" data-cat={cat.id}>
                            {ev.category}
                          </span>
                          <span className="text-[12px] font-mono inline-flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
                            <Clock className="w-3.5 h-3.5" />
                            {formatEventTimeSummary(ev)}
                            {ev.endDate && ev.endDate !== ev.startDate ? ` (through ${ev.endDate})` : ''}
                          </span>
                        </div>
                        <h4 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                          {ev.title}
                        </h4>
                        {ev.description && (
                          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
                            {ev.description}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={ev.status} size="sm" />
                    </div>

                    <div className="cal-agenda-meta">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {ev.targetAudience}
                      </span>
                      {ev.courseName && (
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          {ev.courseCode ? `${ev.courseCode}: ${ev.courseName}` : ev.courseName}
                        </span>
                      )}
                      {ev.batchName && (
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          {ev.batchName}
                        </span>
                      )}
                      {ev.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {ev.location}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
