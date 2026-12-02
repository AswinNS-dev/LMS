import React from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { CALENDAR_VIEWS, CALENDAR_CATEGORIES, toIsoDate } from '../../data/academicCalendarMockData';

const formatPeriodLabel = (viewMode, currentDate) => {
  if (viewMode === 'month') {
    return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  if (viewMode === 'week') {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const sameMonth = start.getMonth() === end.getMonth();
    const startFmt = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endFmt = end.toLocaleDateString('en-US', {
      month: sameMonth ? undefined : 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${startFmt} – ${endFmt}`;
  }
  if (viewMode === 'day') {
    return currentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return `${currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} • Chronological Agenda`;
};

export const CalendarToolbar = ({
  viewMode,
  onViewChange,
  currentDate,
  onPrev,
  onNext,
  onToday,
  visibleCount,
}) => {
  const periodTitle = formatPeriodLabel(viewMode, currentDate);
  const isTodaySelected = toIsoDate(currentDate) === toIsoDate(new Date());

  return (
    <div className="cal-toolbar">
      <div className="cal-toolbar-top">
        {/* Left: Prev / Today / Next + Period Label */}
        <div className="cal-nav-cluster">
          <div className="cal-nav-btn-group" role="group" aria-label="Calendar period navigation">
            <button
              type="button"
              onClick={onPrev}
              className="cal-icon-btn"
              title="Previous period"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToday}
              className={`cal-today-btn ${isTodaySelected ? 'is-today' : ''}`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={onNext}
              className="cal-icon-btn"
              title="Next period"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="cal-period-heading">
            <CalendarIcon className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
            <h2 className="font-display font-bold text-[16px] sm:text-[17px]" style={{ color: 'var(--color-text-primary)' }}>
              {periodTitle}
            </h2>
            <span className="pill-badge pill-primary text-[11px] px-2 py-0.5 tabular-nums">
              {visibleCount} {visibleCount === 1 ? 'Event' : 'Events'}
            </span>
          </div>
        </div>

        {/* Right: Segmented View Selector */}
        <div className="cal-view-segmented" role="tablist" aria-label="Calendar display view">
          {CALENDAR_VIEWS.map((v) => {
            const active = viewMode === v.id;
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onViewChange(v.id)}
                className={`cal-view-tab ${active ? 'active' : ''}`}
              >
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Color Legend */}
      <div className="cal-legend-strip">
        {CALENDAR_CATEGORIES.map((cat) => (
          <span key={cat.id} className="cal-legend-chip">
            <span className="cal-legend-dot" style={{ backgroundColor: cat.accent }} />
            <span>{cat.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
};
