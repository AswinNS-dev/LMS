import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckSquare, ArrowRight } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function AssessmentGrading() {
  const [attempts, setAttempts] = useState([]);
  const [status, setStatus] = useState('PENDING_EVALUATION');
  const [loading, setLoading] = useState(true);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const res = await instructorApi.getAssessmentGradingQueue(status);
    if (res.success && res.data) {
      setAttempts(res.data.attempts || []);
    }
    setLoading(false);
  }, [status]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/assessments" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Quizzes</Link>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-surface)', color: 'var(--color-text-primary)' }}>
          <option value="PENDING_EVALUATION">Pending Manual Grading</option>
          <option value="GRADED">Graded</option>
          <option value="AUTO_GRADED">Auto Graded</option>
          <option value="ALL">All Attempts</option>
        </select>
      </div>

      {loading ? (
        <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />
      ) : attempts.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <CheckSquare size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700 }}>No attempts in this queue</div>
        </div>
      ) : (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Quiz / Course</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Score</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right', fontSize: '12px', color: 'var(--color-text-muted)' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{a.learnerFirstName} {a.learnerLastName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{a.learnerEmail}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{a.quizTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{a.courseTitle}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}><span className="inst-badge inst-badge-info">{a.status}</span></td>
                  <td style={{ padding: '0.85rem 1rem' }}>{a.finalMarks} / {a.totalMarks}</td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <Link to={`/instructor/attempts/${a.id}`} className="inst-btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '12.5px' }}>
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
