import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Clock, Map, RefreshCw, Sparkles } from 'lucide-react';
import { SectionCard } from './SectionCard';
import { ErrorState, LoadingState } from './States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate, pluralize } from '../utils/format';

const TYPE_LABEL = {
  LESSON: 'Lesson',
  PRACTICE: 'Practice',
  FLASHCARD: 'Flashcards',
  ASSESSMENT: 'Assessment',
};

export function LearningPathPanel({ compact = false }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getLearningPath(refreshKey > 0).then(unwrap),
    [refreshKey]
  );
  const [regenerating, setRegenerating] = useState(false);

  const regenerate = () => {
    setRegenerating(true);
    setRefreshKey((key) => key + 1);
    setTimeout(() => setRegenerating(false), 600);
  };

  const steps = data?.steps || [];
  const totalMinutes = steps.reduce((total, step) => total + (Number(step.estimatedMinutes) || 0), 0);

  return (
    <SectionCard
      title="Your learning path"
      subtitle="Built from your courses, deadlines and practice results"
      action={
        <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={regenerate} disabled={regenerating || loading}>
          <RefreshCw size={14} className={regenerating ? 'lr-spin' : undefined} /> Rebuild
        </button>
      }
    >
      {loading ? (
        <LoadingState label="Building your path" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : steps.length ? (
        <>
          <p className="lr-path-summary"><Map size={16} /> {data.summary}</p>
          <p className="lr-muted lr-text-sm">
            {pluralize(steps.length, 'step')} · about {totalMinutes} minutes · updated {formatDate(data.generatedAt)}
          </p>
          <ol className="lr-path">
            {steps.map((step) => (
              <li className="lr-path__step" key={step.type + ':' + (step.lessonId || step.assessmentId || step.courseId || step.title)}>
                <span className="lr-path__marker" aria-hidden="true">{step.position}</span>
                <div className="lr-path__body">
                  <div className="lr-path__head">
                    <span className={'lr-badge lr-badge--' + (step.type === 'ASSESSMENT' ? 'warning' : 'info')}>{TYPE_LABEL[step.type] || step.type}</span>
                    {step.estimatedMinutes ? <span className="lr-muted lr-text-sm"><Clock size={12} /> {step.estimatedMinutes} min</span> : null}
                  </div>
                  <p className="lr-path__title">{step.title}</p>
                  <p className="lr-path__reason">{step.reason}</p>
                  {step.link ? (
                    <Link className="lr-link" to={step.link}>Open step</Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          {data.coachNote ? (
            <p className="lr-path__coach"><Bot size={15} /> {data.coachNote}</p>
          ) : (
            <p className="lr-muted lr-text-sm"><Sparkles size={13} /> This plan is rule-based and adjusts when your progress changes.</p>
          )}
        </>
      ) : (
        <div className="lr-empty-inline">
          <p>Your path appears once you are enrolled in a course with lessons.</p>
          <Link className="lr-btn lr-btn--secondary lr-btn--sm" to="/learner/courses">Browse courses</Link>
        </div>
      )}
    </SectionCard>
  );
}
