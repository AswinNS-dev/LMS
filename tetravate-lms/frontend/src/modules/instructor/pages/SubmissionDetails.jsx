import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  FileText,
  History,
  RotateCcw,
  Send,
  User,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';
import { formatDateTime, isSafeHttpUrl } from '../components/assignments/assignmentUtils';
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

export function SubmissionDetails() {
  const { submissionId } = useParams();

  const [submission, setSubmission] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [marksAwarded, setMarksAwarded] = useState('');
  const [feedback, setFeedback] = useState('');
  const [publishNow, setPublishNow] = useState(false);

  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionBanner, setActionBanner] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const loadSubmission = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getSubmissionById(submissionId);
      if (!res.success || !res.data?.submission) {
        setError(res.message || 'Submission not found or access denied.');
        setLoading(false);
        return;
      }

      const sub = res.data.submission;
      const evalList = res.data.evaluations || [];
      setSubmission(sub);
      setEvaluations(evalList);
      setPublishNow(Boolean(sub.resultPublished));

      const latest = evalList.find((e) => e.isLatest);
      if (latest) {
        setMarksAwarded(String(latest.marksAwarded));
        setFeedback(latest.feedback || '');
      } else {
        setMarksAwarded('');
        setFeedback('');
      }
    } catch {
      setError('Unable to load submission details right now.');
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  useEffect(() => {
    loadSubmission();
  }, [loadSubmission]);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!submission) return;

    setActionBanner(null);
    const trimmedMarks = String(marksAwarded).trim();
    if (trimmedMarks === '') {
      setActionBanner({ variant: 'error', message: 'Please enter awarded marks before saving.' });
      return;
    }

    const numericMarks = Number(trimmedMarks);
    if (!Number.isFinite(numericMarks) || numericMarks < 0) {
      setActionBanner({ variant: 'error', message: 'Awarded marks must be 0 or greater.' });
      return;
    }
    if (numericMarks > submission.maxMarks) {
      setActionBanner({
        variant: 'error',
        message: `Awarded marks (${numericMarks}) cannot exceed maximum marks (${submission.maxMarks}).`,
      });
      return;
    }

    setSubmittingAction(true);
    try {
      // Preserve published visibility if already published; otherwise respect explicit publish checkbox
      const payload = {
        marksAwarded: numericMarks,
        feedback: feedback.trim(),
        ...(submission.resultPublished
          ? { publishResult: true }
          : publishNow
          ? { publishResult: true }
          : {}),
      };

      const res = await instructorApi.evaluateSubmission(submissionId, payload);
      if (!res.success) {
        setActionBanner({ variant: 'error', message: res.message || 'Evaluation failed.' });
        return;
      }

      setActionBanner({
        variant: 'success',
        message: submission.resultPublished
          ? 'Evaluation updated and published result preserved.'
          : publishNow
          ? 'Evaluation saved and results published to learner.'
          : 'Evaluation saved cleanly. Publish results when ready for the learner to view.',
      });
      await loadSubmission();
    } catch {
      setActionBanner({ variant: 'error', message: 'Failed to save evaluation.' });
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleOpenResubmissionConfirm = () => {
    setActionBanner(null);
    if (!feedback.trim()) {
      setActionBanner({
        variant: 'error',
        message: 'Please provide clear feedback explaining what needs revision before requesting resubmission.',
      });
      return;
    }

    setConfirmState({
      type: 'resubmission',
      title: 'Request Learner Resubmission',
      message: `Ask ${submission.learnerFirstName} ${submission.learnerLastName} to resubmit "${submission.assignmentTitle}"?`,
      details:
        'This sets the submission status to Resubmission Requested, appends your feedback to the audit trail, and unpublishes any prior score until re-evaluated.',
      confirmLabel: 'Request Resubmission',
      variant: 'primary',
    });
  };

  const handleOpenPublishToggleConfirm = (nextPublished) => {
    setActionBanner(null);
    setConfirmState({
      type: 'publishToggle',
      nextPublished,
      title: nextPublished ? 'Publish Evaluation Results' : 'Unpublish Evaluation Results',
      message: nextPublished
        ? `Publish marks and feedback for ${submission.learnerFirstName} ${submission.learnerLastName}?`
        : `Hide published marks and feedback from ${submission.learnerFirstName} ${submission.learnerLastName}?`,
      details: nextPublished
        ? 'The learner will immediately see their awarded marks and feedback.'
        : 'Your evaluation marks and audit history stay saved, but become hidden from the learner.',
      confirmLabel: nextPublished ? 'Publish Results' : 'Unpublish Results',
      variant: nextPublished ? 'primary' : 'destructive',
    });
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setSubmittingAction(true);
    try {
      if (confirmState.type === 'publishToggle') {
        const res = await instructorApi.publishSubmissionResult(submissionId, {
          resultPublished: confirmState.nextPublished,
        });
        if (!res.success) {
          setActionBanner({ variant: 'error', message: res.message || 'Unable to update publication state.' });
        } else {
          setActionBanner({
            variant: 'success',
            message: confirmState.nextPublished
              ? 'Results published to the learner.'
              : 'Results unpublished safely; evaluation score preserved.',
          });
          await loadSubmission();
        }
      } else if (confirmState.type === 'resubmission') {
        const res = await instructorApi.requestResubmission(submissionId, feedback.trim());
        if (!res.success) {
          setActionBanner({ variant: 'error', message: res.message || 'Unable to request resubmission.' });
        } else {
          setActionBanner({
            variant: 'success',
            message: 'Resubmission requested with feedback recorded in evaluation history.',
          });
          await loadSubmission();
        }
      }
    } catch {
      setActionBanner({ variant: 'error', message: 'Operation failed due to a network or server error.' });
    } finally {
      setSubmittingAction(false);
      setConfirmState(null);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '380px' }} />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="inst-page">
        <Link to="/instructor/grading" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Grading Queue
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Submission not found.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadSubmission}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const safeSubmissionUrl = submission.submissionUrl && isSafeHttpUrl(submission.submissionUrl);
  const latestEvaluation = evaluations.find((ev) => ev.isLatest) || null;

  return (
    <div className="inst-page">
      <div className="inst-asg-sub-nav">
        <Link
          to={`/instructor/assignments/${submission.assignmentId}/submissions`}
          className="inst-back-link"
        >
          <ArrowLeft size={16} /> Assignment Submissions
        </Link>
        <Link to="/instructor/grading" className="inst-back-link">
          Grading Queue
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <div className="inst-asg-detail-meta-row">
            <span className="inst-asg-course-pill">{submission.courseTitle}</span>
            <AssignmentStatusBadge status={submission.status} type="submission" />
            <Badge variant="neutral">Attempt #{submission.attemptNumber}</Badge>
            {submission.isLate && <Badge variant="error">Late Submission</Badge>}
            {submission.resultPublished ? (
              <Badge variant="success">
                <CheckCircle2 size={12} />
                Result Published
              </Badge>
            ) : (
              <Badge variant="neutral">Result Unpublished</Badge>
            )}
          </div>
          <h1 className="inst-asg-heading">{submission.assignmentTitle}</h1>
          <p className="inst-asg-subheading">
            <span className="inst-asg-inline-date">
              <User size={14} />
              <strong>
                {submission.learnerFirstName} {submission.learnerLastName}
              </strong>{' '}
              ({submission.learnerEmail})
            </span>{' '}
            · Submitted {formatDateTime(submission.submittedAt)} · Max Marks:{' '}
            <strong>{submission.maxMarks}</strong>
          </p>
        </div>

        <div className="inst-page-header-actions">
          <Button
            as={Link}
            to={`/instructor/learners/${submission.learnerId}`}
            variant="ghost"
            size="sm"
          >
            Learner Profile
          </Button>
          {submission.status === 'GRADED' && !submission.resultPublished && (
            <Button
              variant="primary"
              disabled={submittingAction}
              loading={submittingAction}
              onClick={() => handleOpenPublishToggleConfirm(true)}
            >
              <Send size={15} />
              Publish Result
            </Button>
          )}
          {submission.resultPublished && (
            <Button
              variant="secondary"
              disabled={submittingAction}
              onClick={() => handleOpenPublishToggleConfirm(false)}
            >
              <EyeOff size={15} />
              Unpublish Result
            </Button>
          )}
        </div>
      </div>

      {actionBanner && (
        <div className="inst-asg-banner">
          <FormAlert variant={actionBanner.variant}>{actionBanner.message}</FormAlert>
          <IconButton aria-label="Dismiss alert" onClick={() => setActionBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      <div className="inst-asg-eval-layout">
        {/* Left Column: Submission Artifact & Evaluation History */}
        <div className="inst-asg-eval-col">
          <Card>
            <CardHeader>
              <CardTitle>Learner Submission</CardTitle>
              <CardDescription>
                Due {formatDateTime(submission.dueDate)} · Received{' '}
                {formatDateTime(submission.submittedAt)}
              </CardDescription>
            </CardHeader>

            <div className="inst-asg-detail-sections">
              <div className="inst-asg-detail-section">
                <h4>Submitted Notes / Answer</h4>
                <div className="inst-asg-instructions-box">
                  {submission.submissionText || 'No written submission text provided.'}
                </div>
              </div>

              {submission.submissionUrl && (
                <div className="inst-asg-detail-section">
                  <h4>Submitted Attachment / Link</h4>
                  {safeSubmissionUrl ? (
                    <a
                      href={submission.submissionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inst-asg-attachment-link"
                    >
                      <FileText size={15} />
                      <span>{submission.fileName || submission.submissionUrl}</span>
                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <FormAlert variant="warning">
                      Submitted URL does not use http:// or https:// and was blocked for safety.
                    </FormAlert>
                  )}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="inst-asg-history-title">
                <History size={16} /> Evaluation History ({evaluations.length})
              </CardTitle>
              <CardDescription>
                Append-only audit log of every evaluation, resubmission request, and result publication.
              </CardDescription>
            </CardHeader>

            {evaluations.length === 0 ? (
              <p className="inst-text-muted" style={{ fontSize: '13.5px' }}>
                No evaluation records recorded yet for this submission.
              </p>
            ) : (
              <div className="inst-asg-history-list">
                {evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className={`inst-asg-history-item ${ev.isLatest ? 'is-latest' : ''}`}
                  >
                    <div className="inst-asg-history-top">
                      <div className="inst-asg-history-badges">
                        <AssignmentStatusBadge status={ev.action} type="evaluation" />
                        {ev.isLatest && <Badge variant="primary">Latest</Badge>}
                      </div>
                      <span className="inst-asg-cell-sub">
                        <Calendar size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                        {formatDateTime(ev.evaluatedAt)}
                      </span>
                    </div>

                    <div className="inst-asg-history-meta">
                      <strong>{ev.evaluatorName}</strong>
                      {ev.action !== 'RESUBMISSION_REQUESTED' && (
                        <span>
                          {' '}
                          · Score:{' '}
                          <strong>
                            {ev.marksAwarded} / {submission.maxMarks}
                          </strong>
                        </span>
                      )}
                    </div>

                    {ev.feedback && <p className="inst-asg-history-feedback">{ev.feedback}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Evaluation Form */}
        <Card className="inst-asg-eval-form-card">
          <CardHeader>
            <CardTitle>Evaluate & Grade</CardTitle>
            <CardDescription>
              {latestEvaluation
                ? `Current score: ${latestEvaluation.marksAwarded} / ${submission.maxMarks}`
                : `Enter marks out of ${submission.maxMarks} and actionable learner feedback.`}
            </CardDescription>
          </CardHeader>

          {submission.resultPublished && (
            <div style={{ marginBottom: '1rem' }}>
              <FormAlert variant="success">
                Result published {submission.publishedAt ? `on ${formatDateTime(submission.publishedAt)}` : ''}.
                Saving a re-evaluation updates marks & feedback while keeping the result published.
              </FormAlert>
            </div>
          )}

          <form onSubmit={handleEvaluate} className="inst-asg-form">
            <FormField
              label={`Awarded Marks (0 – ${submission.maxMarks})`}
              required
              hint="Decimal values (e.g. 87.5) are supported"
            >
              <Input
                type="number"
                min="0"
                max={submission.maxMarks}
                step="0.5"
                value={marksAwarded}
                onChange={(e) => setMarksAwarded(e.target.value)}
                disabled={submittingAction}
                required
              />
            </FormField>

            <FormField
              label="Instructor Feedback"
              hint="Required if requesting a learner resubmission"
            >
              <Textarea
                rows={5}
                maxLength={5000}
                placeholder="Provide constructive evaluation comments, strengths, and areas to improve..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                disabled={submittingAction}
              />
            </FormField>

            {!submission.resultPublished && (
              <label className="inst-asg-checkbox-row">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(e) => setPublishNow(e.target.checked)}
                  disabled={submittingAction}
                />
                <span>Publish grade & feedback immediately to the learner</span>
              </label>
            )}

            <div className="inst-asg-eval-actions">
              <Button type="submit" variant="primary" loading={submittingAction}>
                <CheckCircle2 size={15} />
                {submission.resultPublished
                  ? 'Save & Keep Published'
                  : publishNow
                  ? 'Save & Publish Grade'
                  : 'Save Evaluation'}
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={submittingAction}
                onClick={handleOpenResubmissionConfirm}
              >
                <RotateCcw size={15} />
                Request Resubmission
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {confirmState && (
        <ConfirmDialog
          open
          title={confirmState.title}
          message={confirmState.message}
          details={confirmState.details}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          loading={submittingAction}
          onConfirm={executeConfirmedAction}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
