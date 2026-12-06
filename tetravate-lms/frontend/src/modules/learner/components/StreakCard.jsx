import React from 'react';
import { Flame } from 'lucide-react';

const DAY_SHORT = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/**
 * Shows the streak week strip. Presentational only: the parent owns fetching so
 * the dashboard and the achievements page can share one payload.
 */
export function StreakCard({ streak, compact = false }) {
  if (!streak) return null;
  const week = streak.week || [];
  return (
    <div className={'lr-streak-card' + (compact ? ' lr-streak-card--compact' : '')}>
      <div className="lr-streak-card__head">
        <span className="lr-streak-card__flame" aria-hidden="true"><Flame size={compact ? 18 : 22} /></span>
        <div>
          <p className="lr-streak-card__value">{streak.currentStreak} day{streak.currentStreak === 1 ? '' : 's'}</p>
          <p className="lr-muted lr-text-sm">Current streak · longest {streak.longestStreak} days</p>
        </div>
      </div>
      <div className="lr-streak-week" aria-label="This week's activity">
        {week.map((day, index) => (
          <div
            key={day.date}
            className={
              'lr-streak-day' +
              (day.active ? ' is-active' : '') +
              (day.isToday ? ' is-today' : '') +
              (day.isFuture ? ' is-future' : '')
            }
            title={day.date + (day.active ? ' · active' : ' · no activity')}
          >
            <span className="lr-streak-day__label">{DAY_SHORT[index]}</span>
            <span className="lr-streak-day__dot" aria-hidden="true" />
          </div>
        ))}
      </div>
      {!compact ? (
        <p className="lr-muted lr-text-sm">
          {streak.activeToday ? 'You have already learned today. Nice work.' : 'Complete a lesson, practice round or flashcard review to keep it alive.'}
        </p>
      ) : null}
    </div>
  );
}
