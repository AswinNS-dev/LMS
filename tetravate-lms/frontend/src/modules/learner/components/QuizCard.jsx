import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock3, HelpCircle, Trophy } from 'lucide-react';

function formatWindow(quiz) {
  if (!quiz.availableUntil) return 'No closing date';
  return 'Closes ' + new Date(quiz.availableUntil).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function QuizCard({ quiz }) {
  const attemptsLabel = quiz.maxAttempts
    ? quiz.attemptsUsed + ' of ' + quiz.maxAttempts + ' attempts used'
    : quiz.attemptsUsed + ' attempts used';

  return (
    <article className="lr-quiz-card">
      <div className="lr-quiz-card__top">
        <span className="lr-quiz-card__eyebrow">Course quiz</span>
        {quiz.passed === true ? (
          <span className="lr-badge lr-badge--success">
            <CheckCircle2 size={12} /> Passed
          </span>
        ) : null}
      </div>

      <h3 className="lr-quiz-card__title">
        <Link to={'/learner/quizzes/' + quiz.id}>{quiz.title}</Link>
      </h3>
      <p className="lr-quiz-card__course">{quiz.courseTitle}</p>
      {quiz.description ? <p className="lr-quiz-card__description">{quiz.description}</p> : null}

      <div className="lr-quiz-card__meta">
        <span><HelpCircle size={14} /> {quiz.questionCount} questions</span>
        <span><Clock3 size={14} /> {quiz.durationMinutes} min</span>
        <span><Trophy size={14} /> Pass {quiz.passingPercentage}%</span>
      </div>

      <div className="lr-quiz-card__footer">
        <span>{attemptsLabel} · {formatWindow(quiz)}</span>
        {quiz.bestScore !== null ? <strong>Best {quiz.bestScore}%</strong> : null}
      </div>

      {quiz.questionCount === 0 ? (
        <button type="button" className="lr-btn lr-btn--secondary lr-btn--full lr-btn--sm" disabled>
          No questions yet
        </button>
      ) : (
        <Link className="lr-btn lr-btn--secondary lr-btn--full lr-btn--sm" to={'/learner/quizzes/' + quiz.id}>
          {quiz.activeAttemptId ? 'Resume quiz' : quiz.passed ? 'View quiz' : 'Open quiz'}
          <ArrowRight size={15} />
        </Link>
      )}
    </article>
  );
}
