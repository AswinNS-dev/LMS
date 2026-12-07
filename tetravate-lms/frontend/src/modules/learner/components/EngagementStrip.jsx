import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Flame, TrendingUp } from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';

export function EngagementStrip() {
  const streak = useLearnerResource(() => learnerApi.getStreak().then(unwrap), []);
  const achievements = useLearnerResource(() => learnerApi.getAchievements().then(unwrap), []);

  const summary = achievements.data?.summary;
  const days = streak.data?.currentStreak || 0;

  return (
    <div className="lr-engagement-strip">
      <Link className="lr-engagement-strip__item" to="/learner/achievements">
        <span className="lr-engagement-strip__icon" aria-hidden="true"><Flame size={18} /></span>
        <span>
          <strong>{streak.loading ? '—' : days + ' day' + (days === 1 ? '' : 's')}</strong>
          <small>Learning streak</small>
        </span>
      </Link>
      <Link className="lr-engagement-strip__item" to="/learner/achievements">
        <span className="lr-engagement-strip__icon" aria-hidden="true"><Award size={18} /></span>
        <span>
          <strong>{summary ? summary.earned + ' / ' + summary.total : '—'}</strong>
          <small>Badges earned</small>
        </span>
      </Link>
      <Link className="lr-engagement-strip__item" to="/learner/achievements">
        <span className="lr-engagement-strip__icon" aria-hidden="true"><TrendingUp size={18} /></span>
        <span>
          <strong>{streak.loading ? '—' : (streak.data?.longestStreak || 0) + ' day' + ((streak.data?.longestStreak || 0) === 1 ? '' : 's')}</strong>
          <small>Longest streak</small>
        </span>
      </Link>
    </div>
  );
}
