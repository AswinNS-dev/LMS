import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import {
  toIsoDate,
  eventOccursOnDate,
  formatEventTimeSummary,
  getCategoryMeta,
} from '../../data/academicCalendarMockData';

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 07:00 to 20:00
const HOUR_HEIGHT = 56; // px per hour

const parseMinutes = (hhmm) => {
  if (!hhmm) return 9 * 60;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const CalendarWeekView = ({
  currentDate,
  selectedDate,
  events,
  onSelectDate,
  onSelectEvent,
  onQuickCreateForDate,
}) => {
  const todayIso = toIsoDate(new Date());

  const weekDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = toIsoDate(d);
      const dayEvents = events.filter((ev) => eventOccursOnDate(ev, iso));
      return {
        iso,
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
        isToday: iso === todayIso,
        allDayEvents: dayEvents.filter((ev) => ev.allDay),
        timedEvents: dayEvents.filter((ev) => !ev.allDay),
      };
    });
  }, [currentDate, events, todayIso]);

  return (
    <div className="cal-week-scroll custom-scroll">
      <div className="cal-week-inner">
        {/* Header Row */}
        <div className="cal-week-header">
          <div className="cal-time-gutter-head">Time</div>
          {weekDays.map((day) => (
            <button
              key={day.iso}
              type="button"
              onClick={() => onSelectDate(day.iso)}
              className={`cal-week-day-head ${day.isToday ? 'is-today' : ''} ${
                day.iso === selectedDate ? 'is-selected' : ''
              }`}
            >
              <span className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                {day.weekday}
              </span>
              <span className={`cal-week-day-num ${day.isToday ? 'today-badge' : ''}`}>
                {day.dayNum}
              </span>
              <span className="text-[10.5px]" style={{ color: 'var(--color-text-muted)' }}>
                {day.monthShort}
              </span>
            </button>
          ))}
        </div>

        {/* All-Day Row */}
        <div className="cal-week-allday-row">
          <div className="cal-time-gutter-label">All Day</div>
          {weekDays.map((day) => (
            <div key={`ad-${day.iso}`} className="cal-week-allday-cell">
              {day.allDayEvents.map((ev) => {
                const cat = getCategoryMeta(ev.category);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className="cal-event-pill"
                    data-cat={cat.id}
                    title={ev.title}
                  >
                    <span className="cal-event-dot" style={{ backgroundColor: cat.accent }} />
                    <span className="cal-event-pill-title">{ev.title}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Hourly Grid */}
        <div className="cal-week-body">
          {/* Left Time Labels */}
          <div className="cal-time-gutter">
            {HOURS.map((hr) => {
              const label = `${hr % 12 || 12}:00 ${hr >= 12 ? 'PM' : 'AM'}`;
              return (
                <div key={hr} className="cal-time-slot-label" style={{ height: `${HOUR_HEIGHT}px` }}>
                  {label}
                </div>
              );
            })}
          </div>

          {/* 7 Day Columns */}
          {weekDays.map((day) => (
            <div key={`col-${day.iso}`} className="cal-week-day-col">
              {HOURS.map((hr) => (
                <div
                  key={`${day.iso}-${hr}`}
                  className="cal-week-hour-cell"
                  style={{ height: `${HOUR_HEIGHT}px` }}
                  onClick={() => onQuickCreateForDate(day.iso)}
                  title={`Schedule on ${day.iso}`}
                >
                  <Plus className="cal-hour-plus w-3 h-3" />
                </div>
              ))}

              {/* Positioned Event Blocks */}
              {day.timedEvents.map((ev, idx) => {
                const startMin = Math.max(7 * 60, parseMinutes(ev.startTime));
                const endMin = Math.min(21 * 60, Math.max(startMin + 45, parseMinutes(ev.endTime)));
                const topPx = ((startMin - 7 * 60) / 60) * HOUR_HEIGHT;
                const heightPx = Math.max(36, ((endMin - startMin) / 60) * HOUR_HEIGHT);
                const cat = getCategoryMeta(ev.category);
                const offsetLeft = (idx % 2) * 4;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEvent(ev);
                    }}
                    className="cal-week-event-block"
                    data-cat={cat.id}
                    style={{
                      top: `${topPx + 2}px`,
                      height: `${heightPx - 4}px`,
                      left: `${4 + offsetLeft}px`,
                      right: '4px',
                      borderLeft: `3px solid ${cat.accent}`,
                    }}
                    title={`${ev.title} (${formatEventTimeSummary(ev)})`}
                  >
                    <div className="cal-week-event-time">{formatEventTimeSummary(ev)}</div>
                    <div className="cal-week-event-title">{ev.title}</div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
