import React, { useMemo } from 'react';
import { Award, Lock, Sparkles, Star } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { ProgressBar } from '../components/ProgressBar';
import { StreakCard } from '../components/StreakCard';
import { LoadingState, ErrorState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate } from '../utils/format';

const CATEGORY_LABEL = {
  PROGRESS: 'Progress',
  STREAK: 'Consistency',
  PRACTICE: 'Practice',
  PLANNING: 'Planning',
  ASSESSMENT: 'Assessment',
};

export function AchievementsPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getAchievements().then(unwrap),
    []
  );
  const streak = useLearnerResource(() => learnerApi.getStreak().then(unwrap), []);

  const badges = data?.badges || [];
  const summary = data?.summary || { earned: 0, total: 0, latest: null };

  const grouped = useMemo(() => {
    const groups = new Map();
    for (const badge of badges) {
      const key = badge.category || 'OTHER';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(badge);
    }
    return [...groups.entries()];
  }, [badges]);

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Achievements"
        title="Your milestones"
        description="Badges are earned automatically from real learning activity. No points for logging in and out."
      />

      {loading ? (
        <LoadingState label="Loading achievements" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <div className="lr-achievement-summary">
            <div className="lr-achievement-summary__count">
              <TrophyRing earned={summary.earned} total={summary.total} />
              <div>
                <p className="lr-achievement-summary__label">Badges earned</p>
                <p className="lr-muted">
                  {summary.latest
                    ? 'Latest: ' + summary.latest.title + ' · ' + formatDate(summary.latest.earnedAt)
                    : 'Complete your first lesson to unlock a badge.'}
                </p>
              </div>
            </div>
            {streak.data ? <StreakCard streak={streak.data} compact /> : null}
          </div>

          {grouped.map(([category, items]) => (
            <SectionCard key={category} title={CATEGORY_LABEL[category] || category} subtitle={items.filter((badge) => badge.earned).length + ' of ' + items.length + ' earned'}>
              <div className="lr-badge-grid">
                {items.map((badge) => (
                  <article
                    key={badge.code}
                    className={'lr-achievement' + (badge.earned ? ' is-earned' : ' is-locked')}
                  >
                    <span className="lr-achievement__icon" aria-hidden="true">
                      {badge.earned ? <Award size={22} /> : <Lock size={18} />}
                    </span>
                    <h3 className="lr-achievement__title">{badge.title}</h3>
                    <p className="lr-achievement__description">{badge.description}</p>
                    {badge.earned ? (
                      <p className="lr-achievement__earned"><Star size={13} /> Earned {formatDate(badge.earnedAt)}</p>
                    ) : (
                      <ProgressBar
                        size="sm"
                        value={badge.threshold ? Math.round((badge.progress / badge.threshold) * 100) : 0}
                        label={badge.progress + ' / ' + badge.threshold}
                      />
                    )}
                  </article>
                ))}
              </div>
            </SectionCard>
          ))}

          <SectionCard title="Learning consistency" subtitle="Streaks count days with real learning activity (UTC)">
            {streak.loading ? (
              <LoadingState label="Loading streak" />
            ) : streak.error ? (
              <ErrorState error={streak.error} onRetry={streak.refetch} />
            ) : (
              <StreakCard streak={streak.data} />
            )}
          </SectionCard>

          <p className="lr-muted lr-text-sm">
            <Sparkles size={13} /> Badges and streaks are calculated on the server from your real activity, never from client-side timers.
          </p>
        </>
      )}
    </div>
  );
}

function TrophyRing({ earned, total }) {
  const percent = total ? Math.round((earned / total) * 100) : 0;
  return (
    <div className="lr-trophy-ring" style={{ '--lr-ring-value': percent + '%' }} role="img" aria-label={earned + ' of ' + total + ' badges earned'}>
      <span className="lr-trophy-ring__value">{earned}<small>/{total}</small></span>
    </div>
  );
}
