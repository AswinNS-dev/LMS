import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, AlertCircle, CheckCircle2, RotateCcw, Send } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';

export function SubmissionDetails() {
  const { submissionId } = useParams();
  const [submission, setSubmission] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [marksAwarded, setMarksAwarded] = useState('');
  const [feedback, setFeedback] = useState('');
  const [publishNow, setPublishNow] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getSubmissionById(submissionId);
    if (res.success && res.data?.submission) {
      setSubmission(res.data.submission);
      setEvaluations(res.data.evaluations || []);
      const latest = (res.data.evaluations || []).find((e) => e.isLatest);
      if (latest) {
        setMarksAwarded(String(latest.marksAwarded));
        setFeedback(latest.feedback || '');
      }
    } else {
      setError(res.message || 'Submission not found or access denied');
    }
    setLoading(false);
  }, [submissionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    setActionErr('');
    setActionMsg('');
    setSubmitting(true);
    const res = await instructorApi.evaluateSubmission(submissionId, {
      marksAwarded: Number(marksAwarded),
      feedback,
      publishResult: publishNow,
    });
    setSubmitting(false);
    if (!res.success) {
      setActionErr(res.message || 'Failed to save evaluation');
      return;
    }
    setActionMsg('Evaluation saved successfully.');
    loadData();
  };

  const handlePublish = async () => {
    setActionErr('');
    setActionMsg('');
    const res = await instructorApi.publishSubmissionResult(submissionId);
    if (!res.success) {
      setActionErr(res.message || 'Failed to publish result');
      return;
    }
    setActionMsg('Result published to learner.');
    loadData();
  };

  const handleRequestResubmission = async () => {
    setActionErr('');
    setActionMsg('');
    const res = await instructorApi.requestResubmission(submissionId, feedback);
    if (!res.success) {
      setActionErr(res.message || 'Feedback is required to request resubmission');
      return;
    }
    setActionMsg('Resubmission requested.');
    loadData();
  };

  if (loading) return <div className="inst-card" style={{ height: '240px', opacity: 0.65 }} />;

  if (error || !submission) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
        <Link to="/instructor/grading" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Grading</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to={`/instructor/assignments/${submission.assignmentId}/submissions`} className="inst-btn-secondary">
          <ArrowLeft size={14} /> Back to Submissions
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {submission.status === 'GRADED' && !submission.resultPublished && (
            <button type="button" className="inst-btn-primary" onClick={handlePublish}>
              <Send size={14} /> Publish Result
            </button>
          )}
        </div>
      </div>

      {/* Submission Work */}
      <div className="inst-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              {submission.courseTitle} · {submission.assignmentTitle}
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, marginTop: '0.2rem' }}>
              {submission.learnerFirstName} {submission.learnerLastName}
            </h2>
            <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
              {submission.learnerEmail} · Submitted {new Date(submission.submittedAt).toLocaleString()} · Attempt #{submission.attemptNumber}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <AssignmentStatusBadge status={submission.status} type="submission" />
            {submission.isLate && <span className="inst-badge inst-badge-error">Late</span>}
            {submission.resultPublished && <span className="inst-badge inst-badge-success">Result Published</span>}
          </div>
        </div>

        <div style={{ padding: '1rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)', marginBottom: '0.85rem' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '0.35rem' }}>Submitted Work</div>
          <div style={{ fontSize: '13.5px', whiteSpace: 'pre-wrap' }}>
            {submission.submissionText || 'No text content submitted.'}
          </div>
        </div>

        {submission.submissionUrl && (
          <a href={submission.submissionUrl} target="_blank" rel="noreferrer" className="inst-btn-secondary">
            <ExternalLink size={14} /> {submission.fileName || 'Open Submitted Attachment'}
          </a>
        )}
      </div>

      {/* Evaluation Form */}
      <form onSubmit={handleEvaluate} className="inst-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <h3 className="inst-card-title">Evaluate Submission (Max Marks: {submission.maxMarks})</h3>

        {actionErr && (
          <div style={{ padding: '0.65rem 0.85rem', borderRadius: '8px', background: 'var(--color-error-soft)', color: 'var(--color-error)', fontSize: '13px' }}>
            {actionErr}
          </div>
        )}
        {actionMsg && (
          <div style={{ padding: '0.65rem 0.85rem', borderRadius: '8px', background: 'var(--color-success-soft)', color: 'var(--color-success)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={15} /> {actionMsg}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>
              Marks Awarded (0 – {submission.maxMarks}) *
            </label>
            <input
              type="number"
              min="0"
              max={submission.maxMarks}
              step="0.5"
              value={marksAwarded}
              onChange={(e) => setMarksAwarded(e.target.value)}
              required
              style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)', color: 'var(--color-text-primary)' }}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '13px', cursor: 'pointer', marginTop: '1.25rem' }}>
            <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
            Publish result immediately to learner
          </label>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>
            Instructor Feedback
          </label>
          <textarea
            rows={4}
            maxLength={5000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Provide constructive evaluation feedback..."
            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)', color: 'var(--color-text-primary)' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="submit" className="inst-btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Evaluation'}
          </button>
          <button type="button" className="inst-btn-secondary" onClick={handleRequestResubmission}>
            <RotateCcw size={14} /> Request Resubmission
          </button>
        </div>
      </form>

      {/* Auditable Evaluation History */}
      <div className="inst-card">
        <h3 className="inst-card-title" style={{ marginBottom: '0.75rem' }}>Evaluation History (Audit Log)</h3>
        {evaluations.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No evaluations recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {evaluations.map((ev) => (
              <div key={ev.id} style={{ padding: '0.8rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '12.5px' }}>
                  <span><strong>{ev.evaluatorName}</strong> · {ev.action} · Marks: <strong>{ev.marksAwarded}</strong></span>
                  <span style={{ color: 'var(--color-text-muted)' }}>{new Date(ev.evaluatedAt).toLocaleString()}</span>
                </div>
                {ev.feedback && <p style={{ fontSize: '13px', marginTop: '0.35rem' }}>{ev.feedback}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
