import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, RefreshCw, ListPlus, Users, BarChart3 } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';

export function QuizDetails() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getQuizById(quizId);
    if (res.success && res.data?.quiz) {
      setQuiz(res.data.quiz);
    } else {
      setError(res.message || 'Quiz not found or access denied');
    }
    setLoading(false);
  }, [quizId]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  if (loading) return <div className="inst-card" style={{ height: '220px', opacity: 0.65 }} />;

  if (error || !quiz) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
          <Link to="/instructor/assessments" className="inst-btn-secondary"><ArrowLeft size={14} /> Back</Link>
          <button type="button" className="inst-btn-primary" onClick={loadQuiz}><RefreshCw size={14} /> Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/assessments" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Quizzes</Link>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to={`/instructor/assessments/${quiz.id}/questions`} className="inst-btn-primary">
            <ListPlus size={15} /> Question Builder ({quiz.questionCount})
          </Link>
          <Link to={`/instructor/assessments/${quiz.id}/attempts`} className="inst-btn-secondary">
            <Users size={15} /> Attempts ({quiz.attemptCount})
          </Link>
          <Link to={`/instructor/assessments/${quiz.id}/results`} className="inst-btn-secondary">
            <BarChart3 size={15} /> Results & Analytics
          </Link>
        </div>
      </div>

      <div className="inst-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <span className="inst-badge inst-badge-info">{quiz.courseTitle}</span>
          <AssignmentStatusBadge status={quiz.status} />
          <span className="inst-mono-id">ID: {quiz.id}</span>
        </div>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginBottom: '0.5rem' }}>{quiz.title}</h2>
        <p style={{ fontSize: '14px', color: 'var(--color-text-body)' }}>{quiz.description || 'No description provided.'}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Marks</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginTop: '0.25rem' }}>{quiz.totalMarks}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Duration</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginTop: '0.25rem' }}>{quiz.durationMinutes} mins</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Passing Score</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginTop: '0.25rem' }}>{quiz.passingPercentage}%</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Max Attempts</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginTop: '0.25rem' }}>{quiz.maxAttempts}</div>
        </div>
      </div>

      <div className="inst-card" style={{ fontSize: '13px', color: 'var(--color-text-muted)', display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        <span>Available From: <strong>{quiz.availableFrom ? new Date(quiz.availableFrom).toLocaleString() : 'Immediate'}</strong></span>
        <span>Available Until: <strong>{quiz.availableUntil ? new Date(quiz.availableUntil).toLocaleString() : 'No deadline'}</strong></span>
      </div>
    </div>
  );
}
