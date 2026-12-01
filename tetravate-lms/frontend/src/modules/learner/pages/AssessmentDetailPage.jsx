import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  History,
  Info,
  ListChecks,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { ProgressBar } from '../components/ProgressBar';
import { SectionCard } from '../components/SectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorState, LoadingState } from '../components/States';
import { dueLabel, formatDateTime, formatSeconds } from '../utils/format';

const ANSWER_KEY_PREFIX = 'tetravate_attempt_answers_';

function answerKey(attemptId) {
  return ANSWER_KEY_PREFIX + attemptId;
}

function readStoredAnswers(attemptId) {
  try {
    const raw = localStorage.getItem(answerKey(attemptId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function clearStoredAnswers(attemptId) {
  try {
    localStorage.removeItem(answerKey(attemptId));
  } catch {
    // Storage can be unavailable; submission still works.
  }
}

function statusVariant(assessment) {
  if (assessment.activeAttemptId) return 'primary';
  if (assessment.attemptsUsed > 0) return assessment.passed ? 'success' : 'error';
  return 'neutral';
}

function statusLabel(assessment) {
  if (assessment.activeAttemptId) return 'Attempt in progress';
  if (assessment.attemptsUsed > 0) return assessment.passed ? 'Passed' : 'Not passed';
  return 'Not attempted';
}

function unavailableReason(assessment) {
  if (assessment.activeAttemptId) return null;
  if (!assessment.questionCount) return 'This assessment does not have any published questions yet.';
  if (assessment.dueAt && new Date(assessment.dueAt).getTime() < Date.now()) {
    return 'The due date for this assessment has passed.';
  }
  if (assessment.availableFrom && new Date(assessment.availableFrom).getTime() > Date.now()) {
    return 'This assessment opens on ' + formatDateTime(assessment.availableFrom) + '.';
  }
  if (assessment.maxAttempts !== null && assessment.attemptsUsed >= assessment.maxAttempts) {
    return 'You have used all ' + assessment.maxAttempts + ' available attempts.';
  }
  return null;
}

function ResultView({ result, assessment, timeExpired, onBack }) {
  const passed = result.attempt.passed === true;
  const correctCount = result.questions.filter((question) => question.isCorrect).length;
  const expired = timeExpired || result.expired === true;

  return (
    <div className="lr-page">
      <button type="button" className="lr-back-link lr-back-link--button" onClick={onBack}>
        <ArrowLeft size={16} /> Assessment overview
      </button>

      <section className={'lr-result-hero ' + (passed ? 'is-passed' : 'is-failed')}>
        <div className="lr-result-hero__text">
          <p className="lr-eyebrow">{assessment.courseTitle}</p>
          <h1 className="lr-result-hero__title">{assessment.title}</h1>
          <p className="lr-result-hero__meta">
            Submitted {formatDateTime(result.attempt.submittedAt)}
          </p>
          <div className="lr-result-hero__badges">
            <StatusBadge variant={passed ? 'success' : 'error'} dot>
              {passed ? 'Passed' : 'Not passed'}
            </StatusBadge>
            <span className="lr-result-hero__pass">Pass mark {result.attempt.passingScore}%</span>
          </div>
        </div>
        <div className="lr-result-hero__score">
          <strong>{result.attempt.score}%</strong>
          <span>Final score</span>
        </div>
      </section>

      {expired ? (
        <div className="lr-alert lr-alert--warning" role="status">
          <Clock3 size={18} />
          <div>
            <strong>{result.expired ? 'Submitted after the server deadline.' : 'Time expired.'}</strong>
            <p>
              {result.expired
                ? 'The server clock had already passed the attempt deadline when this submission arrived. The attempt was finalized, but answers sent after the deadline were not accepted.'
                : 'Your assessment was submitted automatically with the answers saved at that moment.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="lr-alert lr-alert--success" role="status">
          <CheckCircle2 size={18} />
          <div>
            <strong>Attempt submitted.</strong>
            <p>This attempt is final and can no longer be changed. Your answers and score are shown below.</p>
          </div>
        </div>
      )}

      <div className="lr-result-metrics">
        <div className="lr-result-metric">
          <span>Points earned</span>
          <strong>{result.attempt.earnedPoints} / {result.attempt.totalPoints}</strong>
        </div>
        <div className="lr-result-metric">
          <span>Questions correct</span>
          <strong>{correctCount} / {result.questions.length}</strong>
        </div>
        <div className="lr-result-metric">
          <span>Passing score</span>
          <strong>{result.attempt.passingScore}%</strong>
        </div>
      </div>

      <SectionCard
        title="Review your answers"
        subtitle="Correct answers and explanations are shown for completed attempts."
      >
        <ol className="lr-review-list">
          {result.questions.map((question, index) => (
            <li className={'lr-review ' + (question.isCorrect ? 'is-correct' : 'is-incorrect')} key={question.id}>
              <div className="lr-review__head">
                <span className="lr-review__number">Question {index + 1}</span>
                <span className={'lr-review__verdict ' + (question.isCorrect ? 'is-correct' : 'is-incorrect')}>
                  {question.isCorrect ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {question.isCorrect ? 'Correct' : question.selectedOptionIndex === null ? 'Not answered' : 'Incorrect'}
                </span>
                <span className="lr-review__points">{question.pointsAwarded} / {question.points} pts</span>
              </div>
              <h3 className="lr-review__question">{question.questionText}</h3>
              <ul className="lr-review__options">
                {question.options.map((option, optionIndex) => {
                  const isCorrect = optionIndex === question.correctOptionIndex;
                  const isSelected = optionIndex === question.selectedOptionIndex;
                  const className = 'lr-review__option' +
                    (isCorrect ? ' is-correct' : '') +
                    (isSelected && !isCorrect ? ' is-wrong' : '');
                  return (
                    <li className={className} key={optionIndex}>
                      <span className="lr-review__marker">{String.fromCharCode(65 + optionIndex)}</span>
                      <span className="lr-review__option-text">{option}</span>
                      {isCorrect ? <CheckCircle2 size={16} aria-label="Correct answer" /> : null}
                      {isSelected && !isCorrect ? <XCircle size={16} aria-label="Your answer" /> : null}
                      {isSelected ? <span className="lr-sr-only"> (your answer)</span> : null}
                    </li>
                  );
                })}
              </ul>
              {question.explanation ? (
                <p className="lr-review__explanation">
                  <Info size={15} /> {question.explanation}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </SectionCard>

      <div className="lr-result-actions">
        <button type="button" className="lr-btn lr-btn--primary" onClick={onBack}>
          <ArrowLeft size={16} /> Back to assessment
        </button>
        <Link className="lr-btn lr-btn--secondary" to={'/learner/courses/' + assessment.courseId}>
          Open course
        </Link>
      </div>
    </div>
  );
}

export function AssessmentDetailPage() {
  const { assessmentId } = useParams();
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getAssessment(assessmentId),
    [assessmentId]
  );

  const [mode, setMode] = useState('overview');
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeExpired, setTimeExpired] = useState(false);
  const [viewingAttemptId, setViewingAttemptId] = useState(null);
  const [remaining, setRemaining] = useState(null);

  const answersRef = useRef(answers);
  const questionsRef = useRef(questions);
  const attemptRef = useRef(attempt);
  const submittingRef = useRef(false);
  answersRef.current = answers;
  questionsRef.current = questions;
  attemptRef.current = attempt;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [mode]);

  useEffect(() => {
    if (mode !== 'taking' || !attempt) return;
    try {
      localStorage.setItem(answerKey(attempt.id), JSON.stringify(answers));
    } catch {
      // Answers remain in memory when storage is unavailable.
    }
  }, [answers, attempt, mode]);

  const submitAnswers = useCallback(async (autoSubmit = false) => {
    const currentAttempt = attemptRef.current;
    if (!currentAttempt || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setActionError(null);

    const payload = questionsRef.current.map((question) => ({
      questionId: question.id,
      selectedOptionIndex:
        answersRef.current[question.id] === undefined ? null : answersRef.current[question.id],
    }));

    try {
      const submission = unwrap(
        await learnerApi.submitAttempt(assessmentId, currentAttempt.id, payload)
      );
      clearStoredAnswers(currentAttempt.id);
      setResult(submission);
      setMode('result');
      // The server is the authority on expiry. If the deadline passed while
      // the request was in flight, late answers were discarded server-side.
      setTimeExpired(Boolean(autoSubmit) || submission.expired === true);
      setAttempt(null);
      setQuestions([]);
      setAnswers({});
      setConfirmOpen(false);

      setData((previous) => {
        if (!previous) return previous;
        const attemptsUsed = (previous.assessment.attemptsUsed || 0) + 1;
        const bestScore = Math.max(
          previous.assessment.bestScore === null ? 0 : previous.assessment.bestScore,
          submission.attempt.score || 0
        );
        const canAttempt = previous.assessment.maxAttempts === null ||
          attemptsUsed < previous.assessment.maxAttempts;
        return {
          ...previous,
          assessment: {
            ...previous.assessment,
            attemptsUsed,
            bestScore,
            passed: previous.assessment.passed === true || submission.attempt.passed === true,
            activeAttemptId: null,
            canAttempt,
            learningStatus: submission.attempt.passed ? 'PASSED' : 'NOT_PASSED',
          },
          attempts: [
            {
              id: currentAttempt.id,
              status: 'SUBMITTED',
              startedAt: currentAttempt.startedAt,
              submittedAt: submission.attempt.submittedAt,
              expiresAt: currentAttempt.expiresAt,
              score: submission.attempt.score,
              passed: submission.attempt.passed,
            },
            ...(previous.attempts || []).filter((entry) => entry.id !== currentAttempt.id),
          ],
          activeAttempt: null,
          questions: [],
        };
      });
    } catch (requestError) {
      if (requestError.code === 'ATTEMPT_ALREADY_SUBMITTED') {
        // Another tab or request already finalized this attempt. Refresh so the
        // page shows the stored result instead of offering a duplicate submit.
        setActionError({
          message: 'This attempt has already been submitted. Refreshing its stored result.',
          code: requestError.code,
        });
        refetch();
        setConfirmOpen(false);
      } else {
        setActionError({ message: requestError.message, code: requestError.code });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [assessmentId, setData, refetch]);

  useEffect(() => {
    if (mode !== 'taking' || !attempt?.expiresAt) {
      setRemaining(null);
      return undefined;
    }

    let expired = false;
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)
      );
      setRemaining(seconds);
      if (seconds === 0 && !expired) {
        expired = true;
        submitAnswers(true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [mode, attempt?.expiresAt, submitAnswers]);

  const startOrResume = async () => {
    setStarting(true);
    setActionError(null);

    try {
      const payload = unwrap(await learnerApi.startAttempt(assessmentId));
      setAttempt(payload.attempt);
      setQuestions(payload.questions || []);
      setAnswers(readStoredAnswers(payload.attempt.id));
      setCurrentIndex(0);
      setTimeExpired(false);
      setMode('taking');
    } catch (requestError) {
      setActionError({ message: requestError.message, code: requestError.code });
    } finally {
      setStarting(false);
    }
  };

  const resumeExisting = () => {
    const active = attempt || data?.activeAttempt;
    const activeQuestions = questions.length ? questions : data?.questions || [];
    if (!active || activeQuestions.length === 0) {
      startOrResume();
      return;
    }
    setAttempt(active);
    setQuestions(activeQuestions);
    setAnswers(readStoredAnswers(active.id));
    setCurrentIndex(0);
    setTimeExpired(false);
    setMode('taking');
  };

  const viewAttempt = async (attemptId) => {
    setViewingAttemptId(attemptId);
    setActionError(null);
    try {
      const payload = unwrap(await learnerApi.getAttemptResult(assessmentId, attemptId));
      setResult(payload);
      setMode('result');
    } catch (requestError) {
      setActionError({ message: requestError.message, code: requestError.code });
    } finally {
      setViewingAttemptId(null);
    }
  };

  const backToOverview = () => {
    setMode('overview');
    setResult(null);
    setTimeExpired(false);
    setActionError(null);
    setCurrentIndex(0);
  };

  const currentQuestion = questions[currentIndex] || null;
  const answeredCount = useMemo(
    () => questions.filter((question) => answers[question.id] !== undefined && answers[question.id] !== null).length,
    [questions, answers]
  );
  const unansweredCount = questions.length - answeredCount;

  if (loading) {
    return (
      <div className="lr-page">
        <LoadingState label="Loading assessment" rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <Link className="lr-back-link" to="/learner/assessments"><ArrowLeft size={16} /> All assessments</Link>
        <ErrorState
          title={error.code === 'ASSESSMENT_ACCESS_DENIED' ? 'You do not have access to this assessment' : undefined}
          error={error}
          onRetry={error.code === 'ASSESSMENT_ACCESS_DENIED' ? undefined : refetch}
          action={<Link className="lr-btn lr-btn--secondary" to="/learner/assessments">Back to assessments</Link>}
        />
      </div>
    );
  }

  const assessment = data.assessment;
  const activeAttempt = attempt || data.activeAttempt;
  const attempts = data.attempts || [];
  const submittedAttempts = attempts.filter((entry) => entry.status === 'SUBMITTED');
  const reason = unavailableReason(assessment);

  if (mode === 'result' && result) {
    return (
      <ResultView
        result={result}
        assessment={{ ...assessment, ...result.assessment }}
        timeExpired={timeExpired}
        onBack={backToOverview}
      />
    );
  }

  if (mode === 'taking' && attempt && currentQuestion) {
    return (
      <div className="lr-exam">
        <div className="lr-exam__bar">
          <div className="lr-exam__bar-text">
            <p className="lr-eyebrow">{assessment.courseTitle}</p>
            <h1 className="lr-exam__title">{assessment.title}</h1>
          </div>
          <div className={'lr-exam__timer' + (remaining !== null && remaining < 60 ? ' is-warning' : '')} role="timer">
            <Clock3 size={18} />
            <span>{attempt.expiresAt ? (remaining === null ? '—' : formatSeconds(remaining)) : 'Untimed'}</span>
            <small>{attempt.expiresAt ? 'remaining' : 'no limit'}</small>
          </div>
          <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={backToOverview}>
            Exit attempt
          </button>
        </div>

        {actionError ? (
          <div className="lr-alert lr-alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{actionError.message}</span>
          </div>
        ) : null}

        <div className="lr-exam__layout">
          <div className="lr-exam__main">
            <div className="lr-exam__status">
              <span>Question {currentIndex + 1} of {questions.length}</span>
              <span>{answeredCount} answered · {unansweredCount} remaining</span>
            </div>
            <ProgressBar
              value={((currentIndex + 1) / questions.length) * 100}
              size="sm"
              label="Assessment progress"
            />

            <section className="lr-question">
              <div className="lr-question__head">
                <span className="lr-question__number">Question {currentIndex + 1}</span>
                <span className="lr-question__points">{currentQuestion.points} points</span>
              </div>
              <h2 className="lr-question__text" id="lr-question-text">
                {currentQuestion.questionText}
              </h2>

              <div className="lr-options" role="radiogroup" aria-labelledby="lr-question-text">
                {currentQuestion.options.map((option, optionIndex) => {
                  const selected = answers[currentQuestion.id] === optionIndex;
                  return (
                    <label
                      className={'lr-option' + (selected ? ' is-selected' : '')}
                      key={optionIndex}
                    >
                      <input
                        type="radio"
                        name={'question-' + currentQuestion.id}
                        value={optionIndex}
                        checked={selected}
                        onChange={() => setAnswers((previous) => ({
                          ...previous,
                          [currentQuestion.id]: optionIndex,
                        }))}
                      />
                      <span className="lr-option__marker" aria-hidden="true">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span className="lr-option__text">{option}</span>
                    </label>
                  );
                })}
              </div>
            </section>

            <div className="lr-exam__nav">
              <button
                type="button"
                className="lr-btn lr-btn--secondary"
                onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
                disabled={currentIndex === 0}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="lr-btn lr-btn--primary"
                  onClick={() => setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))}
                >
                  Next question <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="lr-btn lr-btn--primary"
                  onClick={() => setConfirmOpen(true)}
                >
                  Review &amp; submit <Send size={16} />
                </button>
              )}
            </div>
          </div>

          <aside className="lr-exam__aside">
            <SectionCard title="Questions" subtitle={answeredCount + ' of ' + questions.length + ' answered'}>
              <div className="lr-question-palette" role="group" aria-label="Jump to a question">
                {questions.map((question, index) => {
                  const answered = answers[question.id] !== undefined && answers[question.id] !== null;
                  return (
                    <button
                      type="button"
                      key={question.id}
                      className={
                        'lr-palette-btn' +
                        (answered ? ' is-answered' : '') +
                        (index === currentIndex ? ' is-current' : '')
                      }
                      onClick={() => setCurrentIndex(index)}
                      aria-label={'Go to question ' + (index + 1) + (answered ? ', answered' : ', unanswered')}
                      aria-current={index === currentIndex ? 'true' : undefined}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
              <div className="lr-exam-legend">
                <span><i className="lr-dot lr-dot--answered" /> Answered</span>
                <span><i className="lr-dot lr-dot--current" /> Current</span>
                <span><i className="lr-dot" /> Unanswered</span>
              </div>

              <button
                type="button"
                className="lr-btn lr-btn--primary lr-btn--full"
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
              >
                <Send size={16} /> {submitting ? 'Submitting…' : 'Submit assessment'}
              </button>
              <p className="lr-form-hint">
                <ShieldCheck size={14} /> Answers are saved on this device while the attempt is open.
              </p>
            </SectionCard>
          </aside>
        </div>

        <ConfirmationModal
          open={confirmOpen}
          title="Submit this assessment?"
          description={
            'You have answered ' + answeredCount + ' of ' + questions.length +
            ' questions. Once submitted, this attempt cannot be changed.'
          }
          confirmLabel="Submit assessment"
          busy={submitting}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => submitAnswers(false)}
        >
          {unansweredCount > 0 ? (
            <div className="lr-alert lr-alert--warning">
              <AlertCircle size={17} />
              <span>
                {unansweredCount} question{unansweredCount === 1 ? '' : 's'} will be submitted without an answer.
              </span>
            </div>
          ) : null}
        </ConfirmationModal>
      </div>
    );
  }

  return (
    <div className="lr-page">
      <Link className="lr-back-link" to="/learner/assessments">
        <ArrowLeft size={16} /> All assessments
      </Link>

      <section className="lr-assessment-hero">
        <div className="lr-assessment-hero__text">
          <span className="lr-chip lr-chip--on-dark">{assessment.courseTitle}</span>
          <h1 className="lr-assessment-hero__title">{assessment.title}</h1>
          <p className="lr-assessment-hero__description">
            {assessment.instructions || 'Read each question carefully and select the best answer before submitting.'}
          </p>
          <div className="lr-assessment-hero__badges">
            <StatusBadge variant={statusVariant(assessment)} dot>{statusLabel(assessment)}</StatusBadge>
            {assessment.dueAt ? (
              <span className="lr-assessment-hero__due">
                <CalendarClock size={14} /> {dueLabel(assessment.dueAt)} · {formatDateTime(assessment.dueAt)}
              </span>
            ) : (
              <span className="lr-assessment-hero__due"><CalendarClock size={14} /> No due date</span>
            )}
          </div>
        </div>
        <div className="lr-assessment-hero__score">
          <span>Best score</span>
          <strong>{assessment.bestScore === null ? '—' : assessment.bestScore + '%'}</strong>
          <small>Pass mark {assessment.passingScore}%</small>
        </div>
      </section>

      {actionError ? (
        <div className="lr-alert lr-alert--error" role="alert">
          <AlertCircle size={18} />
          <span>{actionError.message}</span>
        </div>
      ) : null}

      {activeAttempt ? (
        <div className="lr-alert lr-alert--info" role="status">
          <Info size={18} />
          <div>
            <strong>You have an assessment attempt in progress.</strong>
            <p>
              Started {formatDateTime(activeAttempt.startedAt || assessment.activeAttemptId)}.
              Resume to continue where you left off. The timer continues while you are away.
            </p>
            <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={resumeExisting}>
              <Play size={15} /> Resume attempt
            </button>
          </div>
        </div>
      ) : null}

      <div className="lr-assessment-layout">
        <div className="lr-assessment-main">
          <SectionCard title="Assessment details">
            <dl className="lr-meta-grid">
              <div><dt>Questions</dt><dd>{assessment.questionCount}</dd></div>
              <div><dt>Time limit</dt><dd>{assessment.durationMinutes ? assessment.durationMinutes + ' minutes' : 'Untimed'}</dd></div>
              <div><dt>Pass mark</dt><dd>{assessment.passingScore}%</dd></div>
              <div>
                <dt>Attempts</dt>
                <dd>{assessment.attemptsUsed} used of {assessment.maxAttempts === null ? 'unlimited' : assessment.maxAttempts}</dd>
              </div>
              <div>
                <dt>Available from</dt>
                <dd>{assessment.availableFrom ? formatDateTime(assessment.availableFrom) : 'Immediately'}</dd>
              </div>
              <div><dt>Due</dt><dd>{assessment.dueAt ? formatDateTime(assessment.dueAt) : 'No due date'}</dd></div>
            </dl>
          </SectionCard>

          <SectionCard title="Instructions">
            <p className="lr-preline">
              {assessment.instructions || 'There are no additional instructions for this assessment.'}
            </p>
            <ul className="lr-guidance">
              <li><ListChecks size={15} /> You can move between questions before submitting.</li>
              <li><Clock3 size={15} /> The timer begins when you start and continues if you leave the page.</li>
              <li><ShieldCheck size={15} /> Answers are kept on this device until you submit.</li>
              <li><Trophy size={15} /> The score is calculated automatically when you submit.</li>
            </ul>
          </SectionCard>

          <SectionCard
            title="Attempt history"
            subtitle={submittedAttempts.length ? submittedAttempts.length + ' completed attempt(s)' : 'No completed attempts yet'}
          >
            {submittedAttempts.length ? (
              <ul className="lr-attempt-list">
                {submittedAttempts.map((entry, index) => (
                  <li className="lr-attempt" key={entry.id}>
                    <span className="lr-attempt__icon" aria-hidden="true"><History size={17} /></span>
                    <div className="lr-attempt__body">
                      <span className="lr-attempt__title">Attempt {submittedAttempts.length - index}</span>
                      <span className="lr-attempt__meta">Submitted {formatDateTime(entry.submittedAt)}</span>
                    </div>
                    <span className="lr-attempt__score">{entry.score === null ? '—' : entry.score + '%'}</span>
                    <StatusBadge variant={entry.passed ? 'success' : 'error'}>
                      {entry.passed ? 'Passed' : 'Not passed'}
                    </StatusBadge>
                    <button
                      type="button"
                      className="lr-btn lr-btn--secondary lr-btn--sm"
                      onClick={() => viewAttempt(entry.id)}
                      disabled={viewingAttemptId === entry.id}
                    >
                      {viewingAttemptId === entry.id ? 'Loading…' : 'View result'}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lr-muted">Your submitted attempts will appear here with scores and a full answer review.</p>
            )}
          </SectionCard>
        </div>

        <aside className="lr-assessment-aside">
          <SectionCard title={activeAttempt ? 'Continue your attempt' : 'Ready to begin?'}>
            <p className="lr-muted">
              {activeAttempt
                ? 'Resume your open attempt. The timer is still running.'
                : assessment.attemptsUsed > 0
                  ? 'Review your previous result before deciding whether to retake.'
                  : 'Make sure you have enough uninterrupted time before starting.'}
            </p>
            {activeAttempt ? (
              <button type="button" className="lr-btn lr-btn--primary lr-btn--full" onClick={resumeExisting}>
                <Play size={16} /> Resume attempt
              </button>
            ) : (
              <button
                type="button"
                className="lr-btn lr-btn--primary lr-btn--full"
                onClick={startOrResume}
                disabled={starting || !assessment.canAttempt}
              >
                {assessment.attemptsUsed > 0 ? <RotateCcw size={16} /> : <Play size={16} />}
                {starting ? 'Starting…' : assessment.attemptsUsed > 0 ? 'Retake assessment' : 'Start assessment'}
              </button>
            )}
            {!activeAttempt && reason ? <p className="lr-form-hint">{reason}</p> : null}
          </SectionCard>

          <SectionCard title="Your progress">
            <div className="lr-aside-stat">
              <span className="lr-aside-stat__icon"><Trophy size={20} /></span>
              <div>
                <strong>{assessment.bestScore === null ? '—' : assessment.bestScore + '%'}</strong>
                <span>Best score so far</span>
              </div>
            </div>
            <div className="lr-progress-meta">
              <span>Attempts used</span>
              <strong>{assessment.attemptsUsed} / {assessment.maxAttempts === null ? '∞' : assessment.maxAttempts}</strong>
            </div>
            {assessment.maxAttempts === null ? (
              <p className="lr-form-hint">This assessment allows unlimited attempts.</p>
            ) : (
              <ProgressBar
                value={(assessment.attemptsUsed / assessment.maxAttempts) * 100}
                size="sm"
                label="Attempts used"
              />
            )}
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
