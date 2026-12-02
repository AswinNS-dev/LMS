import React, { useMemo } from 'react';
import { Plus, Clock } from 'lucide-react';
import {
  toIsoDate,
  eventOccursOnDate,
  formatTime12,
  formatEventTimeSummary,
  getCategoryMeta,
} from '../../data/academicCalendarMockData';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarMonthView = ({
  currentDate,
  selectedDate,
  events,
  onSelectDate,
  onSelectEvent,
  onQuickCreateForDate,
  onOpenDayView,
}) => {
  const todayIso = toIsoDate(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startWeekday);

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const iso = toIsoDate(d);
      const dayEvents = events.filter((ev) => eventOccursOnDate(ev, iso));
      cells.push({
        iso,
        dayNumber: d.getDate(),
        inCurrentMonth: d.getMonth() === month,
        isToday: iso === todayIso,
        events: dayEvents,
      });
    }
    return cells;
  }, [year, month, events, todayIso]);

  const selectedDayEvents = useMemo(
    () => events.filter((ev) => eventOccursOnDate(ev, selectedDate)),
    [events, selectedDate]
  );

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDate]);

  return (
    <div className="cal-month-wrapper">
      <div className="cal-month-scroll">
        {/* Weekday Headings */}
        <div className="cal-month-weekdays">
          {WEEKDAYS.map((day) => (
            <div key={day} className="cal-weekday-cell">
              {day}
            </div>
          ))}
        </div>

        {/* 6x7 Date Matrix */}
        <div className="cal-month-grid">
          {calendarCells.map((cell) => {
            const isSelected = cell.iso === selectedDate;
            const visibleEvents = cell.events.slice(0, 3);
            const overflowCount = cell.events.length - visibleEvents.length;

            return (
              <div
                key={cell.iso}
                onClick={() => onSelectDate(cell.iso)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDate(cell.iso);
                  }
                }}
                className={`cal-day-cell ${!cell.inCurrentMonth ? 'is-outside' : ''} ${
                  cell.isToday ? 'is-today' : ''
                } ${isSelected ? 'is-selected' : ''}`}
              >
                <div className="cal-day-cell-top">
                  <span className={`cal-day-number ${cell.isToday ? 'today-badge' : ''}`}>
                    {cell.dayNumber}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickCreateForDate(cell.iso);
                    }}
                    className="cal-cell-add-btn"
                    title={`Add event on ${cell.iso}`}
                    aria-label={`Add event on ${cell.iso}`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <div className="cal-cell-events">
                  {visibleEvents.map((ev) => {
                    const cat = getCategoryMeta(ev.category);
                    return (
                      <button
                        key={`${cell.iso}-${ev.id}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(ev);
                        }}
                        className="cal-event-pill"
                        data-cat={cat.id}
                        title={`${ev.title} (${formatEventTimeSummary(ev)})`}
                      >
                        <span className="cal-event-dot" style={{ backgroundColor: cat.accent }} />
                        {!ev.allDay && ev.startTime && (
                          <span className="cal-event-pill-time">
                            {formatTime12(ev.startTime).replace(':00 ', '')}
                          </span>
                        )}
                        <span className="cal-event-pill-title">{ev.title}</span>
                      </button>
                    );
                  })}

                  {overflowCount > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDayView(cell.iso);
                      }}
                      className="cal-overflow-link"
                    >
                      +{overflowCount} more
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Date Summary Strip (especially helpful on compact screens & overflow inspection) */}
      <div className="cal-selected-day-bar">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
              Selected Date Schedule
            </span>
            <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
              {selectedDateFormatted}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDayView(selectedDate)}
              className="btn-secondary h-8 px-3 rounded-lg text-[12px]"
            >
              Open Day Timeline
            </button>
            <button
              type="button"
              onClick={() => onQuickCreateForDate(selectedDate)}
              className="btn-primary h-8 px-3 rounded-lg text-[12px] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Event</span>
            </button>
          </div>
        </div>

        {selectedDayEvents.length === 0 ? (
          <p className="text-[12.5px]" style={{ color: 'var(--color-text-muted)' }}>
            No events scheduled on this date. Select “Add Event” to schedule a session, deadline, or assessment.
          </p>
        ) : (
          <div className="cal-selected-day-list">
            {selectedDayEvents.map((ev) => {
              const cat = getCategoryMeta(ev.category);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  className="cal-selected-item"
                >
                  <span className="cal-selected-accent" style={{ backgroundColor: cat.accent }} />
                  <div className="min-w-0 flex-1 text-left">
                    <div className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                      {ev.title}
                    </div>
                    <div className="flex items-center gap-2 text-[11.5px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatEventTimeSummary(ev)}
                      </span>
                      <span>•</span>
                      <span>{ev.category}</span>
                      {ev.courseCode && (
                        <>
                          <span>•</span>
                          <span className="font-mono">{ev.courseCode}</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
