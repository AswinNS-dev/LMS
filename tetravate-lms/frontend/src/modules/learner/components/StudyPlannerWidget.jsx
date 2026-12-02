import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, Clock, Play } from 'lucide-react';
import { SectionCard } from './SectionCard';
import { EmptyState, LoadingState } from './States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate } from '../utils/format';

export function StudyPlannerWidget() {
  const { data, loading } = useLearnerResource(
    () => learnerApi.getPlannerOverview().then(unwrap),
    []
  );

  const today = data?.today || [];
  const upcoming = (data?.upcoming || []).slice(0, 3);

  return (
    <SectionCard
      title="Today's study plan"
      subtitle={data?.week ? data.week.completedSessions + ' of ' + data.week.targetSessions + ' sessions this week' : 'Plan your learning time'}
      action={<Link className="lr-link" to="/learner/study-planner">Planner</Link>}
    >
      {loading ? (
        <LoadingState label="Loading plan" rows={2} />
      ) : today.length ? (
        <ul className="lr-planner-widget">
          {today.map((session) => (
            <li key={session.id} className={'lr-planner-widget__item' + (session.status === 'COMPLETED' ? ' is-done' : '')}>
              <span className="lr-planner-widget__time">{session.startTime || 'Anytime'}</span>
              <span className="lr-planner-widget__body">
                <strong>{session.title}</strong>
                <span className="lr-muted lr-text-sm">
                  {session.courseTitle || 'Study session'} · {session.durationMinutes} min
                </span>
              </span>
              {session.status === 'COMPLETED' ? (
                <CheckCircle2 size={16} aria-label="Completed" />
              ) : session.lessonId ? (
                <Link className="lr-icon-btn" to={'/learner/courses/' + session.courseId + '/learn/' + session.lessonId} aria-label={'Open ' + session.title}>
                  <Play size={14} />
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={CalendarPlus}
          title="Nothing planned for today"
          description="A short session is enough to keep momentum."
          action={<Link className="lr-btn lr-btn--secondary lr-btn--sm" to="/learner/study-planner">Plan a session</Link>}
        />
      )}
      {upcoming.length ? (
        <div className="lr-planner-widget__upcoming">
          <p className="lr-label">Coming up</p>
          {upcoming.map((session) => (
            <p key={session.id} className="lr-muted lr-text-sm">
              <Clock size={12} /> {formatDate(session.studyDate, { weekday: true })} · {session.title}
            </p>
          ))}
        </div>
      ) : null}
    </SectionCard>
  );
}
