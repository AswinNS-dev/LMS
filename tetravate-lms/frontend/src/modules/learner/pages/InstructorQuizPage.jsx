import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  HelpCircle,
  History,
  Play,
  RotateCcw,
  Send,
  Trophy,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';

const STATUS_LABELS = {
  IN_PROGRESS: 'In progress',
  PENDING_EVALUATION: 'Awaiting instructor review',
  AUTO_GRADED: 'Submitted',
  GRADED: 'Graded',
  SUBMITTED: 'Submitted',
  TIMED_OUT: 'Time expired',
};

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRemaining(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const safe = Math.max(0, seconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hours, minutes, secs].filter((_, index) => hours > 0 || index > 0)
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

function optionsFor(question) {
  if (question.questionType === 'TRUE_FALSE') {
    return [
      { id: 'true', text: 'True' },
      { id: 'false', text: 'False' },
    ];
  }
  return question.options || [];
}

function typeLabel(type) {
  if (type === 'MULTIPLE_SELECT') return 'Select all that apply';
  if (type === 'DESCRIPTIVE') return 'Written answer';
  if (type === 'TRUE_FALSE') return 'True or false';
  return 'Choose one answer';
}

export function InstructorQuizPage() {
  const { quizId } = useParams();
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getQuiz(quizId),
    [quizId]
  );
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const autoSubmitted = useRef(false);

  const quiz = data?.quiz || null;
  const questions = data?.questions || [];
  const attempts = data?.attempts || [];

  useEffect(() => {
    if (!attempt) {
      setRemaining(null);
      return undefined;
    }
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)
      );
      setRemaining(seconds);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [attempt]);

  const submitAnswers = useCallback(async () => {
    if (!attempt || !quiz || submitting || submission) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const payload = questions.map((question) => {
        const answer = answers[question.id] || {};
        return {
          questionId: question.id,
          selectedAnswers: answer.selectedAnswers || [],
          descriptiveAnswer: answer.descriptiveAnswer || '',
        };
      });
      const response = await learnerApi.submitQuizAttempt(quiz.id, attempt.id, payload);
      setSubmission(unwrap(response));
      setAttempt(null);
      refetch();
    } catch (submitError) {
      setActionError({
        message: submitError?.message || 'Your quiz could not be submitted.',
      });
    } finally {
      setSubmitting(false);
    }
  }, [answers, attempt, questions, quiz, refetch, submission, submitting]);

  useEffect(() => {
    if (
      attempt &&
      remaining === 0 &&
      !autoSubmitted.current &&
      !submitting &&
      !submission
    ) {
      autoSubmitted.current = true;
      submitAnswers();
    }
  }, [attempt, remaining, submission, submitting, submitAnswers]);

  const handleStart = async () => {
    if (!quiz) return;
    setStarting(true);
    setActionError(null);
    try {
      const response = await learnerApi.startQuizAttempt(quiz.id);
      const result = unwrap(response);
      autoSubmitted.current = false;
      setAnswers({});
      setSubmission(null);
      setAttempt({
        id: result.attempt.id,
        startedAt: result.startedAt,
        expiresAt: result.expiresAt,
      });
    } catch (startError) {
      setActionError({
        message: startError?.message || 'The quiz could not be started.',
      });
    } finally {
      setStarting(false);
    }
  };

  const updateAnswer = (question, value, multiple = false) => {
    setAnswers((previous) => {
      const current = previous[question.id] || {
        selectedAnswers: [],
        descriptiveAnswer: '',
      };
      if (question.questionType === 'DESCRIPTIVE') {
        return {
          ...previous,
          [question.id]: { ...current, descriptiveAnswer: value },
        };
      }
      if (multiple) {
        const selected = current.selectedAnswers.includes(value)
          ? current.selectedAnswers.filter((item) => item !== value)
          : [...current.selectedAnswers, value];
        return { ...previous, [question.id]: { ...current, selectedAnswers: selected } };
      }
      return { ...previous, [question.id]: { ...current, selectedAnswers: [value] } };
    });
  };

  const answeredCount = useMemo(
    () =>
      questions.filter((question) => {
        const answer = answers[question.id];
        if (!answer) return false;
        if (question.questionType === 'DESCRIPTIVE') {
          return String(answer.descriptiveAnswer || '').trim() !== '';
        }
        return (answer.selectedAnswers || []).length > 0;
      }).length,
    [answers, questions]
  );

  const bestPublishedScore = attempts.length
    ? attempts.reduce(
        (best, entry) =>
          entry.resultPublished && entry.score !== null && entry.score > best
            ? entry.score
            : best,
        -1
      )
    : null;

  if (loading) {
    return (
      <div className="lr-page">
        <LoadingState label="Loading quiz" rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="Course quiz" description="A quiz published by your instructor." />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="lr-page">
        <PageHeader title="Course quiz" description="A quiz published by your instructor." />
        <EmptyState
          icon={HelpCircle}
          title="Quiz unavailable"
          description="This quiz is not published for a course you are enrolled in."
          action={<Link className="lr-btn lr-btn--secondary" to="/learner/assessments">Back to assessments</Link>}
        />
      </div>
    );
  }

  if (submission) {
    const awaiting = submission.requiresManualGrading || submission.status === 'PENDING_EVALUATION';
    return (
      <div className="lr-page">
        <PageHeader
          title={quiz.title}
          description={quiz.courseTitle}
          actions={<Link className="lr-btn lr-btn--secondary" to="/learner/assessments">All assessments</Link>}
        />
        <section className="lr-result-hero lr-quiz-result">
          <span className="lr-result-hero__icon">
            {awaiting ? <Clock3 size={26} /> : <CheckCircle2 size={26} />}
          </span>
          <h2>{awaiting ? 'Quiz submitted for review' : 'Quiz submitted'}</h2>
          <p>
            {awaiting
              ? 'Your written answers need instructor review. Your result will appear here once it is published.'
              : 'Your answers were saved. Your result will appear here after your instructor publishes it.'}
          </p>
          <dl className="lr-meta-grid">
            <div><dt>Submitted</dt><dd>{formatDateTime(submission.submittedAt)}</dd></div>
            <div><dt>Status</dt><dd>{STATUS_LABELS[submission.status] || submission.status}</dd></div>
            <div><dt>Questions answered</dt><dd>{answeredCount} of {questions.length}</dd></div>
            {awaiting ? null : (
              <div><dt>Auto-graded</dt><dd>{submission.autoMarks} / {submission.totalMarks} marks</dd></div>
            )}
          </dl>
          <Link className="lr-btn lr-btn--primary" to="/learner/assessments">Back to assessments</Link>
        </section>
      </div>
    );
  }

  if (attempt) {
    return (
      <div className="lr-page lr-exam">
        <div className="lr-exam__bar">
          <div className="lr-exam__bar-text">
            <span className="lr-eyebrow">Course quiz</span>
            <h1 className="lr-exam__title">{quiz.title}</h1>
            <span className="lr-muted">{quiz.courseTitle}</span>
          </div>
          <div className={'lr-exam__timer' + (remaining !== null && remaining < 60 ? ' is-warning' : '')} role="timer">
            <Clock3 size={16} /> {formatRemaining(remaining)}
          </div>
        </div>

        {actionError ? (
          <div className="lr-alert lr-alert--error" role="alert">
            <AlertCircle size={18} /> <span>{actionError.message}</span>
          </div>
        ) : null}

        <div className="lr-exam__status">
          <span>{answeredCount} of {questions.length} answered</span>
          <span>{quiz.passingPercentage}% needed to pass</span>
        </div>

        <div className="lr-exam__main">
          {questions.map((question, index) => {
            const answer = answers[question.id] || { selectedAnswers: [], descriptiveAnswer: '' };
            const multiple = question.questionType === 'MULTIPLE_SELECT';
            return (
              <section className="lr-question" key={question.id}>
                <div className="lr-question__head">
                  <span className="lr-question__number">Question {index + 1}</span>
                  <span className="lr-question__points">{question.marks} marks</span>
                </div>
                <p className="lr-question__type">{typeLabel(question.questionType)}</p>
                <h2 className="lr-question__text">{question.questionText}</h2>

                {question.questionType === 'DESCRIPTIVE' ? (
                  <label className="lr-field">
                    <span className="lr-field-label">Your answer</span>
                    <textarea
                      className="lr-textarea"
                      rows={6}
                      value={answer.descriptiveAnswer}
                      onChange={(event) => updateAnswer(question, event.target.value)}
                      placeholder="Write your answer here"
                    />
                  </label>
                ) : (
                  <div
                    className="lr-options"
                    role={multiple ? 'group' : 'radiogroup'}
                    aria-label={'Question ' + (index + 1)}
                  >
                    {optionsFor(question).map((option) => {
                      const selected = answer.selectedAnswers.includes(String(option.id));
                      return (
                        <label
                          className={'lr-option' + (selected ? ' is-selected' : '')}
                          key={option.id}
                        >
                          <input
                            type={multiple ? 'checkbox' : 'radio'}
                            name={'quiz-' + question.id}
                            value={option.id}
                            checked={selected}
                            onChange={() => updateAnswer(question, String(option.id), multiple)}
                          />
                          <span>{option.text}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}

          <div className="lr-exam__nav">
            <span className="lr-muted">{answeredCount} of {questions.length} answered</span>
            <button
              type="button"
              className="lr-btn lr-btn--primary"
              onClick={submitAnswers}
              disabled={submitting}
            >
              <Send size={16} /> {submitting ? 'Submitting…' : 'Submit quiz'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canAttempt =
    quiz.isAvailable &&
    quiz.questionCount > 0 &&
    (quiz.maxAttempts === null || quiz.attemptsUsed < quiz.maxAttempts);
  const reason = !quiz.isAvailable
    ? 'This quiz is outside its availability window.'
    : quiz.maxAttempts !== null && quiz.attemptsUsed >= quiz.maxAttempts
      ? 'You have used all attempts for this quiz.'
      : quiz.questionCount === 0
        ? 'This quiz does not have published questions yet.'
        : '';

  return (
    <div className="lr-page">
      <PageHeader
        title={quiz.title}
        description={quiz.courseTitle}
        actions={<Link className="lr-btn lr-btn--secondary" to="/learner/assessments"><ArrowLeft size={16} /> All assessments</Link>}
      />

      {actionError ? (
        <div className="lr-alert lr-alert--error" role="alert">
          <AlertCircle size={18} /> <span>{actionError.message}</span>
        </div>
      ) : null}

      <section className="lr-assessment-hero">
        <div className="lr-assessment-hero__text">
          <span className="lr-eyebrow">Course quiz</span>
          <h1 className="lr-assessment-hero__title">{quiz.title}</h1>
          <p className="lr-assessment-hero__description">
            {quiz.description || 'A quiz published by your instructor for this course.'}
          </p>
          <div className="lr-assessment-hero__badges">
            <span><HelpCircle size={14} /> {quiz.questionCount} questions</span>
            <span><Clock3 size={14} /> {quiz.durationMinutes} minutes</span>
            <span><Trophy size={14} /> Pass {quiz.passingPercentage}%</span>
          </div>
        </div>
        <div className="lr-assessment-hero__score">
          <strong>{bestPublishedScore !== null && bestPublishedScore >= 0 ? bestPublishedScore + '%' : '—'}</strong>
          <span>Best published score</span>
        </div>
      </section>

      <div className="lr-assessment-layout">
        <div className="lr-assessment-main">
          <section className="lr-card">
            <div className="lr-card__header"><h2 className="lr-card__title">Quiz details</h2></div>
            <div className="lr-card__body">
            <dl className="lr-meta-grid">
              <div><dt>Questions</dt><dd>{quiz.questionCount}</dd></div>
              <div><dt>Time limit</dt><dd>{quiz.durationMinutes} minutes</dd></div>
              <div><dt>Pass mark</dt><dd>{quiz.passingPercentage}%</dd></div>
              <div>
                <dt>Attempts</dt>
                <dd>{quiz.attemptsUsed} used of {quiz.maxAttempts === null ? 'unlimited' : quiz.maxAttempts}</dd>
              </div>
              <div><dt>Available from</dt><dd>{quiz.availableFrom ? formatDateTime(quiz.availableFrom) : 'Immediately'}</dd></div>
              <div><dt>Closes</dt><dd>{quiz.availableUntil ? formatDateTime(quiz.availableUntil) : 'No closing date'}</dd></div>
            </dl>
            </div>
          </section>

          <section className="lr-card">
            <div className="lr-card__header"><h2 className="lr-card__title">Attempt history</h2></div>
            <div className="lr-card__body">
            {attempts.length ? (
              <ul className="lr-attempt-list">
                {attempts.map((entry) => (
                  <li className="lr-attempt" key={entry.id}>
                    <span className="lr-attempt__icon" aria-hidden="true"><History size={17} /></span>
                    <div className="lr-attempt__body">
                      <span className="lr-attempt__title">Attempt {entry.attemptNumber}</span>
                      <span className="lr-attempt__meta">
                        {entry.submittedAt ? 'Submitted ' + formatDateTime(entry.submittedAt) : 'Started ' + formatDateTime(entry.startedAt)}
                      </span>
                    </div>
                    <span className="lr-attempt__score">
                      {entry.resultPublished && entry.score !== null ? entry.score + '%' : '—'}
                    </span>
                    <span className="lr-badge">{STATUS_LABELS[entry.status] || entry.status}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lr-muted">Your attempts will appear here after you start the quiz.</p>
            )}
            </div>
          </section>
        </div>

        <aside className="lr-assessment-aside">
          <section className="lr-card">
            <div className="lr-card__header"><h2 className="lr-card__title">{quiz.activeAttemptId ? 'Resume your quiz' : 'Ready to begin?'}</h2></div>
            <div className="lr-card__body">
            <p className="lr-muted">
              {quiz.activeAttemptId
                ? 'You have an open attempt. The timer continues while you are away.'
                : quiz.attemptsUsed > 0
                  ? 'Review your previous attempt before deciding whether to retake.'
                  : 'The timer starts when you open the quiz and continues if you leave the page.'}
            </p>
            <button
              type="button"
              className="lr-btn lr-btn--primary lr-btn--full"
              onClick={handleStart}
              disabled={starting || !canAttempt}
            >
              {quiz.activeAttemptId ? <Play size={16} /> : quiz.attemptsUsed > 0 ? <RotateCcw size={16} /> : <Play size={16} />}
              {starting ? 'Starting…' : quiz.activeAttemptId ? 'Resume quiz' : quiz.attemptsUsed > 0 ? 'Retake quiz' : 'Start quiz'}
            </button>
            {reason ? <p className="lr-form-hint">{reason}</p> : null}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
