import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Play, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';

const META = {
  START: { icon: Play, label: 'Start learning' },
  LESSON: { icon: BookOpen, label: 'Continue lesson' },
  REVISION: { icon: RefreshCw, label: 'Revision focus' },
};

function ctaLabel(recommendation) {
  if (recommendation.type === 'REVISION') {
    return recommendation.actionLabel ||
      (recommendation.lessonId ? 'Review course material' : 'Open assessment');
  }
  if (recommendation.type === 'START') return 'Start this lesson';
  return 'Continue this lesson';
}

export function RecommendationCard({ recommendation, compact = false }) {
  const meta = META[recommendation.type] || META.LESSON;
  const Icon = meta.icon;

  return (
    <article className={'lr-recommendation' + (compact ? ' lr-recommendation--compact' : '')}>
      <div className="lr-recommendation__head">
        <span className="lr-recommendation__icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        <span className="lr-recommendation__type">
          <Sparkles size={12} /> {meta.label}
        </span>
        <span className="lr-recommendation__source" title="Calculated from your learning data; not AI-generated">
          <ShieldCheck size={11} /> Rule-based
        </span>
      </div>
      <h3 className="lr-recommendation__title">{recommendation.title}</h3>
      <p className="lr-recommendation__course">{recommendation.courseTitle}</p>
      <p className="lr-recommendation__reason">
        <span className="lr-recommendation__why">Why this?</span>
        {recommendation.reason}
      </p>
      <Link className="lr-recommendation__link" to={recommendation.link}>
        {ctaLabel(recommendation)}
        <ArrowRight size={15} />
      </Link>
    </article>
  );
}
