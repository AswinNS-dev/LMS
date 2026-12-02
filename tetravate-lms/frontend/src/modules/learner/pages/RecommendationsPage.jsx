import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { RecommendationCard } from '../components/RecommendationCard';
import { LearningPathPanel } from '../components/LearningPathPanel';
import { SectionCard } from '../components/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { timeAgo } from '../utils/format';

const FILTERS = [
  { id: 'all', label: 'All recommendations' },
  { id: 'continue', label: 'Continue learning' },
  { id: 'revision', label: 'Revision focus' },
];

function ctaLabel(recommendation) {
  if (recommendation.type === 'REVISION') {
    return recommendation.lessonId ? 'Review course material' : 'Open assessment';
  }
  return recommendation.type === 'START' ? 'Start this lesson' : 'Continue this lesson';
}

export function RecommendationsPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getRecommendations(),
    []
  );
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const refresh = () => refetch();
    window.addEventListener('learner:progress-updated', refresh);
    return () => window.removeEventListener('learner:progress-updated', refresh);
  }, [refetch]);

  const recommendations = data?.recommendations || [];
  const counts = useMemo(() => ({
    all: recommendations.length,
    continue: recommendations.filter((item) => item.type === 'LESSON' || item.type === 'START').length,
    revision: recommendations.filter((item) => item.type === 'REVISION').length,
  }), [recommendations]);

  const filtered = useMemo(() => recommendations.filter((item) => {
    if (filter === 'continue') return item.type === 'LESSON' || item.type === 'START';
    if (filter === 'revision') return item.type === 'REVISION';
    return true;
  }), [recommendations, filter]);

  if (loading && !data) {
    return (
      <div className="lr-page">
        <PageHeader title="Recommended for you" description="Building your recommendations from real learning data." />
        <LoadingState label="Building recommendations" rows={4} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="lr-page">
        <PageHeader title="Recommended for you" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const featured = filtered[0] || null;
  const rest = filtered.slice(1);

  return (
    <div className="lr-page">
      <PageHeader
        title="Recommended for you"
        description="Personalised next steps based on your course progress and assessment results - never generated or invented."
        actions={
          <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={refetch}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <div className="lr-alert lr-alert--neutral" role="status">
        <ShieldCheck size={18} />
        <div>
          <strong>These recommendations are deterministic — not AI-generated.</strong>
          <p>{data.disclaimer}</p>
          <span className="lr-alert__meta">
            Calculated {timeAgo(data.generatedAt)} · Source: your learning data · No AI text is used for these items
          </span>
        </div>
      </div>

      <div className="lr-recommendations-layout">
        <div className="lr-recommendations-main">
 <LearningPathPanel />
          <div className="lr-filter-tabs lr-filter-tabs--plain" role="group" aria-label="Filter recommendations">
            {FILTERS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={'lr-filter-tab' + (filter === option.id ? ' is-active' : '')}
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
                <span className="lr-filter-tab__count">{counts[option.id]}</span>
              </button>
            ))}
          </div>

          {featured ? (
            <>
              <article className="lr-next-action">
                <div className="lr-next-action__body">
                  <span className="lr-chip lr-chip--accent"><Target size={13} /> Next best step</span>
                  <span className="lr-next-action__source">
                    <ShieldCheck size={12} /> Rule-based · Calculated from your learning data
                  </span>
                  <h2 className="lr-next-action__title">{featured.title}</h2>
                  <p className="lr-next-action__course">{featured.courseTitle}</p>
                  <p className="lr-next-action__reason">
                    <span className="lr-next-action__why">Why this?</span>
                    {featured.reason}
                  </p>
                  <Link className="lr-btn lr-btn--primary" to={featured.link}>
                    {ctaLabel(featured)} <ArrowRight size={16} />
                  </Link>
                </div>
                <div className="lr-next-action__art" aria-hidden="true">
                  <BookOpen size={44} />
                </div>
              </article>

              {rest.length ? (
                <div className="lr-recommendation-grid">
                  {rest.map((recommendation) => (
                    <RecommendationCard recommendation={recommendation} key={recommendation.id} />
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={Sparkles}
              title={recommendations.length ? 'No recommendations in this filter' : 'You are all caught up'}
              description={recommendations.length
                ? 'Try another filter to see your other recommendations.'
                : 'There are no unfinished lessons or failed assessments to prioritise right now. New recommendations appear as your learning data changes.'}
              action={recommendations.length ? (
                <button type="button" className="lr-btn lr-btn--secondary" onClick={() => setFilter('all')}>
                  Show all recommendations
                </button>
              ) : (
                <Link className="lr-btn lr-btn--secondary" to="/learner/courses">Browse my courses</Link>
              )}
            />
          )}
        </div>

        <aside className="lr-recommendations-aside">
          <SectionCard title="How this works">
            <ul className="lr-factor-list">
              <li>
                <span className="lr-factor-list__icon"><BookOpen size={15} /></span>
                <div><strong>Course progress</strong><p>Your next incomplete lesson in each enrolled course.</p></div>
              </li>
              <li>
                <span className="lr-factor-list__icon"><Target size={15} /></span>
                <div><strong>Assessment results</strong><p>Courses where your best score is below the pass mark.</p></div>
              </li>
              <li>
                <span className="lr-factor-list__icon"><ShieldCheck size={15} /></span>
                <div><strong>Published content only</strong><p>We only recommend lessons that are available to you.</p></div>
              </li>
            </ul>
            <div className="lr-ai-note">
              <span className={'lr-status-dot ' + (data.aiConfigured ? 'is-online' : 'is-offline')} />
              <div>
                <strong>AI learning assistant {data.aiConfigured ? 'available' : 'not configured'}</strong>
                <p>
                  {data.aiConfigured
                    ? 'The AI assistant is available for questions about your courses. Recommendations on this page still come from your learning data.'
                    : 'Recommendations stay rule-based and are calculated from your learning record.'}
                </p>
              </div>
            </div>
            <Link className="lr-link" to="/learner/ai-assistant">
              Open AI learning assistant <ArrowRight size={14} />
            </Link>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
