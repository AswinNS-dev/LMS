import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Clock3, HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatDateTime, dueLabel } from '../utils/format';

function actionFor(assessment) {
  if (assessment.activeAttemptId) return { label: 'Resume assessment', icon: ArrowRight };
  if (assessment.canAttempt) return { label: 'Start assessment', icon: ArrowRight };
  if (assessment.attemptsUsed > 0) return { label: 'Review results', icon: RotateCcw };
  return { label: 'View assessment', icon: ArrowRight };
}

export function AssessmentCard({ assessment }) {
  const action = actionFor(assessment);
  const ActionIcon = action.icon;
  const due = dueLabel(assessment.dueAt);
  const dueIn = assessment.dueAt ? new Date(assessment.dueAt).getTime() - Date.now() : null;
  const dueSoon = dueIn !== null && dueIn >= 0 && dueIn < 3 * 86400000;

  return (
    <article className="lr-assessment-card">
      <div className="lr-assessment-card__head">
        <span className="lr-assessment-card__icon" aria-hidden="true">
          <HelpCircle size={20} />
        </span>
        <div className="lr-assessment-card__heading">
          <p className="lr-assessment-card__course">{assessment.courseTitle}</p>
          <h3 className="lr-assessment-card__title">
            <Link to={'/learner/assessments/' + assessment.id}>{assessment.title}</Link>
          </h3>
        </div>
        {assessment.activeAttemptId ? (
          <StatusBadge variant="primary" dot>In progress</StatusBadge>
        ) : assessment.attemptsUsed > 0 ? (
          <StatusBadge variant={assessment.passed ? 'success' : 'error'} dot>
            {assessment.passed ? 'Passed' : 'Not passed'}
          </StatusBadge>
        ) : (
          <StatusBadge variant="neutral" dot>Not started</StatusBadge>
        )}
      </div>

      <ul className="lr-assessment-card__meta">
        <li><HelpCircle size={14} /> {assessment.questionCount} questions</li>
        <li><Clock3 size={14} /> {assessment.durationMinutes ? assessment.durationMinutes + ' min' : 'Untimed'}</li>
        <li>
          <Trophy size={14} /> Pass mark {assessment.passingScore}%
        </li>
        <li className={dueSoon ? 'is-warning' : ''}>
          <CalendarClock size={14} /> {assessment.dueAt ? 'Due ' + formatDateTime(assessment.dueAt) : 'No due date'}
        </li>
      </ul>

      <div className="lr-assessment-card__footer">
        <div className="lr-assessment-card__score">
          <span>Best score</span>
          <strong>{assessment.bestScore === null ? '—' : assessment.bestScore + '%'}</strong>
          <small>
            {assessment.attemptsUsed} of{' '}
            {assessment.maxAttempts === null ? 'unlimited' : assessment.maxAttempts} attempts used
          </small>
        </div>
        <Link
          className={'lr-btn lr-btn--sm ' + (assessment.canAttempt || assessment.activeAttemptId ? 'lr-btn--primary' : 'lr-btn--secondary')}
          to={'/learner/assessments/' + assessment.id}
        >
          {action.label}
          <ActionIcon size={15} />
        </Link>
      </div>
      {due ? (
        <p className={'lr-assessment-card__due' + (dueSoon ? ' is-warning' : '')}>{due}</p>
      ) : null}
    </article>
  );
}
