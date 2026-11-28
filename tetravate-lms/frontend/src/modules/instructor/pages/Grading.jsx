import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';

export function Grading() {
  const [submissions, setSubmissions] = useState([]);
  const [summary, setSummary] = useState({});
  const [status, setStatus] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getGradingQueue({ status });
    if (res.success && res.data) {
      setSubmissions(res.data.submissions || []);
      setSummary(res.data.summary || {});
    } else {
      setError(res.message || 'Failed to load grading queue');
    }
    setLoading(false);
  }, [status]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Grading Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Submissions</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginTop: '0.25rem' }}>{summary.totalSubmissions || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Pending Evaluations</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>{summary.pendingEvaluations || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Evaluated</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.25rem' }}>{summary.evaluatedSubmissions || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Late Submissions</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-error)', marginTop: '0.25rem' }}>{summary.lateSubmissions || 0}</div>
        </div>
      </div>

      <div className="inst-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <span style={{ fontWeight: 600 }}>Submission Evaluation Queue</span>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg-subtle)',
            color: 'var(--color-text-primary)',
            fontSize: '13.5px',
          }}
        >
          <option value="PENDING">Pending Evaluation</option>
          <option value="EVALUATED">Evaluated</option>
          <option value="LATE">Late</option>
          <option value="RESUBMITTED">Resubmitted</option>
          <option value="ALL">All Submissions</option>
        </select>
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadQueue}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />}

      {!error && !loading && submissions.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <CheckSquare size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>No submissions in this queue</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Submissions matching the selected filter will appear here.
          </p>
        </div>
      )}

      {!error && !loading && submissions.length > 0 && (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Assignment / Course</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Submitted</th>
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
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{s.assignmentTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{s.courseTitle}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                    {new Date(s.submittedAt).toLocaleString()}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}><AssignmentStatusBadge status={s.status} type="submission" /></td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {s.marksAwarded !== null ? `${s.marksAwarded} / ${s.maxMarks}` : '—'}
                  </td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <Link to={`/instructor/submissions/${s.id}`} className="inst-btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '12.5px' }}>
                      Grade <ArrowRight size={13} />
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
