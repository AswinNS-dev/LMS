import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Users, ArrowRight } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function QuizAttempts() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadAttempts = useCallback(async () => {
    setLoading(true);
    const res = await instructorApi.getQuizAttempts(quizId, status);
    if (res.success && res.data) {
      setQuiz(res.data.quiz);
      setAttempts(res.data.attempts || []);
    }
    setLoading(false);
  }, [quizId, status]);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to={`/instructor/assessments/${quizId}`} className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Quiz</Link>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg-surface)', color: 'var(--color-text-primary)' }}>
          <option value="ALL">All Attempts</option>
          <option value="PENDING_EVALUATION">Pending Manual Grading</option>
          <option value="GRADED">Graded</option>
          <option value="AUTO_GRADED">Auto Graded</option>
          <option value="IN_PROGRESS">In Progress</option>
        </select>
      </div>

      {quiz && (
        <div className="inst-card">
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700 }}>{quiz.title} — Attempts</h2>
        </div>
      )}

      {loading ? (
        <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />
      ) : attempts.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <Users size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700 }}>No attempts recorded yet</div>
        </div>
      ) : (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Learner</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '12px', color: 'var(--color-text-muted)' }}>Attempt</th>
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
                  <td style={{ padding: '0.85rem 1rem' }}><span className="inst-mono-id">#{a.attemptNumber}</span></td>
                  <td style={{ padding: '0.85rem 1rem' }}><span className="inst-badge inst-badge-info">{a.status}</span></td>
                  <td style={{ padding: '0.85rem 1rem' }}>{a.finalMarks} / {a.totalMarks}</td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <Link to={`/instructor/attempts/${a.id}`} className="inst-btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '12.5px' }}>
                      Review <ArrowRight size={13} />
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
