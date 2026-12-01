import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  EyeOff,
  History,
  Send,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuizStatusBadge } from '../components/assessments/QuizStatusBadge';
import {
  QUESTION_TYPE_LABELS,
  formatDateTime,
  formatDurationSeconds,
} from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  FormField,
  IconButton,
  Input,
  Textarea,
} from '../components/shared/ui';

export function AttemptDetails() {
  const { attemptId } = useParams();

  const [attempt, setAttempt] = useState(null);
  const [responses, setResponses] = useState([]);
  const [evaluations, setEvaluations] = useState([]);

  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState('');
  const [publishNow, setPublishNow] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAttemptById(attemptId);
      if (!res.success || !res.data?.attempt) {
        setError(res.message || 'Attempt not found or access denied.');
        setLoading(false);
        return;
      }

      const loadedAttempt = res.data.attempt;
      const loadedResponses = res.data.responses || [];
      const loadedEvaluations = res.data.evaluations || [];

      setAttempt(loadedAttempt);
      setResponses(loadedResponses);
      setEvaluations(loadedEvaluations);
      setPublishNow(Boolean(loadedAttempt.resultPublished));

      const latestEval = loadedEvaluations.find((ev) => ev.isLatest);
      setFeedback(latestEval?.feedback || '');

      const init = {};
      loadedResponses.forEach((r) => {
        if (r.questionType === 'DESCRIPTIVE') {
          init[r.questionId] = {
            marksAwarded: r.requiresManualGrading ? '' : String(r.marksAwarded ?? 0),
            feedback: r.feedback || '',
          };
        }
      });
      setScores(init);
    } catch {
      setError('Unable to load attempt details right now.');
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveEvaluation = async (e) => {
    e.preventDefault();
    if (!attempt) return;
    setBanner(null);

    const descriptiveResponses = responses.filter((r) => r.questionType === 'DESCRIPTIVE');
    const questionScores = [];

    for (const r of descriptiveResponses) {
      const entry = scores[r.questionId] || { marksAwarded: '', feedback: '' };
      const rawMarks = String(entry.marksAwarded ?? '').trim();
      if (rawMarks === '') {
        continue; // Allow intentional partial evaluation without fabricating 0 marks
      }
      const numMarks = Number(rawMarks);
      if (!Number.isFinite(numMarks) || numMarks < 0) {
        setBanner({ variant: 'error', message: 'Awarded marks cannot be negative.' });
        return;
      }
      if (numMarks > r.maxMarks) {
        setBanner({
          variant: 'error',
          message: `Marks (${numMarks}) cannot exceed question maximum (${r.maxMarks}).`,
        });
        return;
      }
      questionScores.push({
        questionId: r.questionId,
        marksAwarded: numMarks,
        feedback: String(entry.feedback || '').trim(),
      });
    }

    setSubmitting(true);
    try {
      const payload = {
        questionScores,
        feedback: feedback.trim(),
        ...(attempt.resultPublished
          ? { publishResult: true }
          : publishNow
          ? { publishResult: true }
          : {}),
      };

      const res = await instructorApi.evaluateAttempt(attemptId, payload);
      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Failed to save evaluation.' });
        return;
      }

      setBanner({
        variant: 'success',
        message: attempt.resultPublished
          ? 'Attempt evaluation updated while preserving published result status.'
          : publishNow
          ? 'Attempt evaluated and results published to learner.'
          : 'Attempt evaluation saved cleanly.',
      });
      await loadData();
    } catch {
      setBanner({ variant: 'error', message: 'Failed to save evaluation due to a network error.' });
    } finally {
      setSubmitting(false);
    }
  };

  const executePublishToggle = async () => {
    if (!confirmState) return;
    setSubmitting(true);
    try {
      const res = await instructorApi.publishAttemptResult(attemptId, {
        resultPublished: confirmState.nextPublished,
      });
      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Unable to update result publication.' });
      } else {
        setBanner({
          variant: 'success',
          message: confirmState.nextPublished
            ? 'Attempt result published to the learner.'
            : 'Attempt result unpublished cleanly.',
        });
        await loadData();
      }
    } catch {
      setBanner({ variant: 'error', message: 'Unable to update publication state.' });
    } finally {
      setSubmitting(false);
      setConfirmState(null);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '360px' }} />
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="inst-page">
        <Link to="/instructor/assessments/grading" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Grading Queue
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Attempt not found.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadData}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const isFinalized = attempt.status === 'GRADED' || attempt.status === 'AUTO_GRADED';
  const percentage =
    isFinalized && attempt.totalMarks > 0
      ? Math.round((attempt.finalMarks / attempt.totalMarks) * 1000) / 10
      : null;
  const passed = percentage !== null ? percentage >= attempt.passingPercentage : null;
  const hasAnyDescriptive = responses.some((r) => r.questionType === 'DESCRIPTIVE');
  const pendingDescriptiveCount = responses.filter(
    (r) => r.questionType === 'DESCRIPTIVE' && r.requiresManualGrading
  ).length;

  return (
    <div className="inst-page">
      <div className="inst-asg-sub-nav">
        <Link to={`/instructor/assessments/${attempt.quizId}/attempts`} className="inst-back-link">
          <ArrowLeft size={16} /> Quiz Attempts
        </Link>
        <Link to="/instructor/assessments/grading" className="inst-back-link">
          Assessment Grading Queue
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <div className="inst-asg-detail-meta-row">
            <span className="inst-asg-course-pill">{attempt.courseTitle}</span>
            <QuizStatusBadge status={attempt.status} type="attempt" />
            <Badge variant="neutral">Attempt #{attempt.attemptNumber}</Badge>
            {passed !== null && (
              <Badge variant={passed ? 'success' : 'error'}>
                {passed ? 'Passed' : 'Below Pass Mark'} ({percentage}%)
              </Badge>
            )}
            {attempt.resultPublished ? (
              <Badge variant="success">
                <CheckCircle2 size={12} /> Result Published
              </Badge>
            ) : (
              <Badge variant="neutral">Result Unpublished</Badge>
            )}
          </div>
          <h1 className="inst-asg-heading">{attempt.quizTitle}</h1>
          <p className="inst-asg-subheading">
            <span className="inst-asg-inline-date">
              <User size={14} />
              <strong>
                {attempt.learnerFirstName} {attempt.learnerLastName}
              </strong>{' '}
              ({attempt.learnerEmail})
            </span>{' '}
            ·{' '}
            <span className="inst-asg-inline-date">
              <Clock size={13} />
              Duration: {formatDurationSeconds(attempt.durationSeconds)}
            </span>{' '}
            · Submitted: {formatDateTime(attempt.submittedAt)}
          </p>
        </div>

        <div className="inst-page-header-actions">
          <Button as={Link} to={`/instructor/learners/${attempt.learnerId}`} variant="ghost" size="sm">
            Learner Profile
          </Button>
          {!attempt.resultPublished && isFinalized && (
            <Button
              variant="primary"
              disabled={submitting}
              loading={submitting}
              onClick={() =>
                setConfirmState({
                  nextPublished: true,
                  title: 'Publish Attempt Result',
                  message: `Publish score and feedback for ${attempt.learnerFirstName} ${attempt.learnerLastName}?`,
                  details: `Final score: ${attempt.finalMarks} / ${attempt.totalMarks} (${percentage}%).`,
                  confirmLabel: 'Publish Result',
                  variant: 'primary',
                })
              }
            >
              <Send size={15} />
              Publish Result
            </Button>
          )}
          {attempt.resultPublished && (
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={() =>
                setConfirmState({
                  nextPublished: false,
                  title: 'Unpublish Attempt Result',
                  message: `Hide published quiz results from ${attempt.learnerFirstName} ${attempt.learnerLastName}?`,
                  details: 'Recorded scores and evaluation audit logs remain preserved.',
                  confirmLabel: 'Unpublish Result',
                  variant: 'destructive',
                })
              }
            >
              <EyeOff size={15} />
              Unpublish Result
            </Button>
          )}
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>{banner.message}</FormAlert>
          <IconButton aria-label="Dismiss notification" onClick={() => setBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      {/* Score Summary Strip */}
      <div className="inst-quiz-kpi-grid">
        <Card compact>
          <span className="inst-asg-kpi-label">Auto-Graded (Objective)</span>
          <div className="inst-asg-kpi-value">{attempt.autoMarks}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Manual (Descriptive)</span>
          <div className="inst-asg-kpi-value">
            {pendingDescriptiveCount > 0 ? `${attempt.manualMarks} (Pending)` : attempt.manualMarks}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Total / Max Marks</span>
          <div className="inst-asg-kpi-value">
            {attempt.status === 'PENDING_EVALUATION'
              ? `${attempt.finalMarks} / ${attempt.totalMarks} (Provisional)`
              : `${attempt.finalMarks} / ${attempt.totalMarks}`}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Passing Threshold</span>
          <div className="inst-asg-kpi-value">{attempt.passingPercentage}%</div>
        </Card>
      </div>

      {attempt.resultPublished && (
        <FormAlert variant="success">
          Result published {attempt.publishedAt ? `on ${formatDateTime(attempt.publishedAt)}` : ''}. Saving
          a re-evaluation updates descriptive marks and preserves publication visibility.
        </FormAlert>
      )}

      {/* Question Responses & Evaluation Form */}
      <form onSubmit={handleSaveEvaluation} className="inst-quiz-q-list">
        {responses.length === 0 ? (
          <Card className="inst-empty-state">
            <p className="inst-text-muted">No individual question responses recorded for this attempt.</p>
          </Card>
        ) : (
          responses.map((r, idx) => {
            const isDescriptive = r.questionType === 'DESCRIPTIVE';
            const selectedIds = Array.isArray(r.selectedAnswers) ? r.selectedAnswers.map(String) : [];
            const correctIds = Array.isArray(r.correctAnswers) ? r.correctAnswers.map(String) : [];

            return (
              <Card key={r.id} className="inst-quiz-q-card">
                <div className="inst-quiz-q-top">
                  <div className="inst-quiz-q-badges">
                    <Badge variant="neutral">Q{idx + 1}</Badge>
                    <Badge variant="info">
                      {QUESTION_TYPE_LABELS[r.questionType] || r.questionType}
                    </Badge>
                    <Badge variant="neutral">Max: {r.maxMarks} marks</Badge>
                    {!isDescriptive && (
                      <Badge variant={r.isCorrect ? 'success' : 'error'}>
                        {r.isCorrect ? (
                          <>
                            <CheckCircle2 size={12} /> Correct ({r.marksAwarded}/{r.maxMarks})
                          </>
                        ) : (
                          <>
                            <XCircle size={12} /> Incorrect ({r.marksAwarded}/{r.maxMarks})
                          </>
                        )}
                      </Badge>
                    )}
                    {isDescriptive && r.requiresManualGrading && (
                      <Badge variant="warning">Pending Manual Score</Badge>
                    )}
                  </div>
                </div>

                <div className="inst-quiz-q-text">{r.questionText}</div>

                {isDescriptive ? (
                  <div className="inst-asg-detail-sections">
                    <div>
                      <div className="inst-asg-kpi-label" style={{ marginBottom: '0.35rem' }}>
                        Learner Response
                      </div>
                      <div className="inst-asg-instructions-box">
                        {r.descriptiveAnswer || 'No written answer provided.'}
                      </div>
                    </div>

                    {r.expectedAnswer && (
                      <div className="inst-asg-cell-sub">
                        <strong>Expected Answer / Rubric:</strong> {r.expectedAnswer}
                      </div>
                    )}

                    <div className="inst-modal-grid-2">
                      <FormField label={`Awarded Marks (0 – ${r.maxMarks})`}>
                        <Input
                          type="number"
                          min="0"
                          max={r.maxMarks}
                          step="0.5"
                          placeholder="Enter marks..."
                          value={scores[r.questionId]?.marksAwarded ?? ''}
                          onChange={(e) =>
                            setScores((prev) => ({
                              ...prev,
                              [r.questionId]: {
                                ...prev[r.questionId],
                                marksAwarded: e.target.value,
                              },
                            }))
                          }
                          disabled={submitting}
                        />
                      </FormField>
                      <FormField label="Question Feedback (Optional)">
                        <Input
                          type="text"
                          placeholder="Specific comment for this question..."
                          value={scores[r.questionId]?.feedback || ''}
                          onChange={(e) =>
                            setScores((prev) => ({
                              ...prev,
                              [r.questionId]: {
                                ...prev[r.questionId],
                                feedback: e.target.value,
                              },
                            }))
                          }
                          disabled={submitting}
                        />
                      </FormField>
                    </div>
                  </div>
                ) : (
                  <div className="inst-quiz-opt-preview">
                    {r.questionType === 'TRUE_FALSE' ? (
                      <>
                        <div
                          className={`inst-quiz-opt-pill ${
                            correctIds.includes('TRUE') ? 'is-correct' : ''
                          } ${selectedIds.includes('TRUE') ? 'is-selected' : ''}`}
                        >
                          <span>
                            True {selectedIds.includes('TRUE') ? '(Learner Selected)' : ''}
                            {correctIds.includes('TRUE') ? ' · Correct Answer' : ''}
                          </span>
                        </div>
                        <div
                          className={`inst-quiz-opt-pill ${
                            correctIds.includes('FALSE') ? 'is-correct' : ''
                          } ${selectedIds.includes('FALSE') ? 'is-selected' : ''}`}
                        >
                          <span>
                            False {selectedIds.includes('FALSE') ? '(Learner Selected)' : ''}
                            {correctIds.includes('FALSE') ? ' · Correct Answer' : ''}
                          </span>
                        </div>
                      </>
                    ) : (
                      (r.options || []).map((opt) => {
                        const isCorrect = correctIds.includes(String(opt.id));
                        const isSelected = selectedIds.includes(String(opt.id));
                        return (
                          <div
                            key={opt.id}
                            className={`inst-quiz-opt-pill ${isCorrect ? 'is-correct' : ''} ${
                              isSelected ? 'is-selected' : ''
                            }`}
                          >
                            {isCorrect && <CheckCircle2 size={13} />}
                            <span>
                              {opt.text}
                              {isSelected ? ' (Selected)' : ''}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}

        {hasAnyDescriptive && (
          <Card>
            <CardHeader>
              <CardTitle>Save Descriptive Evaluation</CardTitle>
              <CardDescription>
                Objective marks ({attempt.autoMarks}) are preserved automatically; leave an ungraded descriptive score blank only if saving partial progress.
              </CardDescription>
            </CardHeader>

            <div className="inst-asg-form">
              <FormField label="Overall Evaluation Feedback">
                <Textarea
                  rows={3}
                  maxLength={5000}
                  placeholder="Summary feedback for this attempt..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  disabled={submitting}
                />
              </FormField>

              {!attempt.resultPublished && (
                <label className="inst-asg-checkbox-row">
                  <input
                    type="checkbox"
                    checked={publishNow}
                    onChange={(e) => setPublishNow(e.target.checked)}
                    disabled={submitting}
                  />
                  <span>Publish final score & feedback immediately (requires all descriptive questions graded)</span>
                </label>
              )}

              <div>
                <Button type="submit" variant="primary" loading={submitting}>
                  <CheckCircle2 size={15} />
                  {attempt.resultPublished
                    ? 'Save & Keep Published'
                    : publishNow
                    ? 'Save & Publish Result'
                    : 'Save Evaluation'}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </form>

      {evaluations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="inst-asg-history-title">
              <History size={16} /> Evaluation History ({evaluations.length})
            </CardTitle>
            <CardDescription>
              Auditable log of descriptive scoring updates and result publication events.
            </CardDescription>
          </CardHeader>

          <div className="inst-asg-history-list">
            {evaluations.map((ev) => (
              <div key={ev.id} className={`inst-asg-history-item ${ev.isLatest ? 'is-latest' : ''}`}>
                <div className="inst-asg-history-top">
                  <div className="inst-asg-history-badges">
                    <QuizStatusBadge status={ev.action} type="evaluation" />
                    {ev.isLatest && <Badge variant="primary">Latest</Badge>}
                  </div>
                  <span className="inst-asg-cell-sub">
                    <Calendar size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    {formatDateTime(ev.evaluatedAt)}
                  </span>
                </div>

                <div className="inst-asg-history-meta">
                  <strong>{ev.evaluatorName}</strong> · Manual: <strong>{ev.manualMarks}</strong> ·
                  Final: <strong>{ev.finalMarks} / {attempt.totalMarks}</strong>
                </div>

                {ev.feedback && <p className="inst-asg-history-feedback">{ev.feedback}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {confirmState && (
        <ConfirmDialog
          open
          title={confirmState.title}
          message={confirmState.message}
          details={confirmState.details}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          loading={submitting}
          onConfirm={executePublishToggle}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
