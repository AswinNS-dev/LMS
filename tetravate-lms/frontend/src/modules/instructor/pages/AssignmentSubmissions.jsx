import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, RefreshCw, ArrowRight, ClipboardList } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';

export function AssignmentSubmissions() {
  const { assignmentId } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getAssignmentSubmissions(assignmentId, status);
    if (res.success && res.data) {
      setAssignment(res.data.assignment);
      setSubmissions(res.data.submissions || []);
    } else {
      setError(res.message || 'Failed to load submissions');
    }
    setLoading(false);
  }, [assignmentId, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to={`/instructor/assignments/${assignmentId}`} className="inst-btn-secondary">
          <ArrowLeft size={14} /> Back to Assignment
        </Link>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg-surface)',
            color: 'var(--color-text-primary)',
            fontSize: '13.5px',
          }}
        >
          <option value="ALL">All Submissions</option>
          <option value="PENDING">Pending Evaluation</option>
          <option value="EVALUATED">Evaluated</option>
          <option value="LATE">Late</option>
          <option value="RESUBMITTED">Resubmitted</option>
          <option value="RESUBMISSION_REQUESTED">Resubmission Requested</option>
        </select>
      </div>

      {assignment && (
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>{assignment.courseTitle}</div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, marginTop: '0.2rem' }}>
            {assignment.title} — Submissions
          </h2>
        </div>
      )}

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadData}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />}

      {!error && !loading && submissions.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <ClipboardList size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>No submissions found</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Learner submissions for this assignment will appear here.
          </p>
        </div>
      )}

      {!error && !loading && submissions.length > 0 && (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Submitted</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Attempt</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Score</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right', fontSize: '12px', color: 'var(--color-text-muted)' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{s.learnerFirstName} {s.learnerLastName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{s.learnerEmail}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                    {new Date(s.submittedAt).toLocaleString()}
                    {s.isLate && <span className="inst-badge inst-badge-error" style={{ marginLeft: '0.4rem' }}>Late</span>}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}><span className="inst-mono-id">#{s.attemptNumber}</span></td>
                  <td style={{ padding: '0.85rem 1rem' }}><AssignmentStatusBadge status={s.status} type="submission" /></td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {s.marksAwarded !== null ? `${s.marksAwarded} / ${s.maxMarks}` : '—'}
                  </td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <Link to={`/instructor/submissions/${s.id}`} className="inst-btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '12.5px' }}>
                      Evaluate <ArrowRight size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
