import React, { useMemo } from 'react';
import { Clock, MapPin, Users, BookOpen, Plus } from 'lucide-react';
import {
  eventOccursOnDate,
  formatEventTimeSummary,
  getCategoryMeta,
} from '../../data/academicCalendarMockData';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';

const TIMELINE_HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 06:00 - 21:00

const getHourOfEvent = (ev) => {
  if (ev.allDay || !ev.startTime) return null;
  const h = Number(ev.startTime.split(':')[0]);
  return Number.isNaN(h) ? null : h;
};

export const CalendarDayView = ({
  selectedDate,
  events,
  onSelectEvent,
  onQuickCreateForDate,
}) => {
  const dayEvents = useMemo(
    () => events.filter((ev) => eventOccursOnDate(ev, selectedDate)),
    [events, selectedDate]
  );

  const allDayEvents = dayEvents.filter((ev) => ev.allDay);
  const timedEvents = dayEvents.filter((ev) => !ev.allDay);

  return (
    <div className="cal-day-view">
      {/* All-Day Banner Section */}
      {allDayEvents.length > 0 && (
        <div className="cal-day-allday-box">
          <div className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
            All-Day Events ({allDayEvents.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {allDayEvents.map((ev) => {
              const cat = getCategoryMeta(ev.category);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  className="cal-day-event-card"
                  style={{ borderLeft: `4px solid ${cat.accent}` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[13.5px] text-left" style={{ color: 'var(--color-text-primary)' }}>
                      {ev.title}
                    </span>
                    <StatusBadge status={ev.status} size="sm" />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[12px] mt-1.5" style={{ color: 'var(--color-text-muted)' }}>
                    <span>{ev.category}</span>
                    <span>•</span>
                    <span>{ev.targetAudience}</span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {ev.location}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {dayEvents.length === 0 ? (
        <EmptyState
          iconName="CalendarDays"
          title="No academic events on this day"
          description="Your daily schedule is open. Add a course session, assessment deadline, or batch checkpoint."
          actionText="Schedule Event on This Day"
          onAction={() => onQuickCreateForDate(selectedDate)}
        />
      ) : (
        <div className="cal-day-timeline">
          {TIMELINE_HOURS.map((hr) => {
            const slotEvents = timedEvents.filter((ev) => getHourOfEvent(ev) === hr);
            const hrLabel = `${hr % 12 || 12}:00 ${hr >= 12 ? 'PM' : 'AM'}`;

            return (
              <div key={hr} className="cal-day-hour-row">
                <div className="cal-day-hour-label font-mono">{hrLabel}</div>
                <div className="cal-day-hour-content">
                  {slotEvents.length > 0 ? (
                    <div className="space-y-2">
                      {slotEvents.map((ev) => {
                        const cat = getCategoryMeta(ev.category);
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => onSelectEvent(ev)}
                            className="cal-day-event-card"
                            style={{ borderLeft: `4px solid ${cat.accent}` }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="cal-cat-chip"
                                  data-cat={cat.id}
                                >
                                  {ev.category}
                                </span>
                                <h4 className="font-semibold text-[14px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                                  {ev.title}
                                </h4>
                              </div>
                              <StatusBadge status={ev.status} size="sm" />
                            </div>

                            {ev.description && (
                              <p className="text-[12.5px] mt-1.5 text-left line-clamp-2" style={{ color: 'var(--color-text-body)' }}>
                                {ev.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] mt-2" style={{ color: 'var(--color-text-muted)' }}>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {formatEventTimeSummary(ev)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-3.5 h-3.5" />
                                {ev.targetAudience}
                              </span>
                              {ev.courseCode && (
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <BookOpen className="w-3.5 h-3.5" />
                                  {ev.courseCode}
                                </span>
                              )}
                              {ev.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5" />
                                  {ev.location}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onQuickCreateForDate(selectedDate, `${String(hr).padStart(2, '0')}:00`)}
                      className="cal-day-empty-slot"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Schedule at {hrLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
