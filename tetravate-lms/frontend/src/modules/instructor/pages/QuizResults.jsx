import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function QuizResults() {
  const { quizId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    instructorApi.getQuizResults(quizId).then((res) => {
      if (res.success && res.data) setData(res.data);
      setLoading(false);
    });
  }, [quizId]);

  if (loading) return <div className="inst-card" style={{ height: '200px', opacity: 0.65 }} />;
  if (!data) return <div className="inst-card">Unable to load quiz results.</div>;

  const { quiz, statistics, questionAnalysis } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <Link to={`/instructor/assessments/${quizId}`} className="inst-btn-secondary">
          <ArrowLeft size={14} /> Back to Quiz
        </Link>
      </div>

      <div className="inst-card">
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700 }}>{quiz.title} — Results & Question Analysis</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Total Attempts</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{statistics.totalAttempts}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Graded Attempts</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{statistics.gradedAttempts}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Average Score</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>
            {statistics.averageScore !== null ? `${statistics.averageScore} / ${quiz.totalMarks}` : '—'}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Pass Rate</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>
            {statistics.passRate !== null ? `${statistics.passRate}%` : '—'}
          </div>
        </div>
      </div>

      <div className="inst-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.9rem' }}>
          <BarChart3 size={17} style={{ color: 'var(--color-primary)' }} />
          <h3 className="inst-card-title">Question-Level Performance</h3>
        </div>

        {questionAnalysis.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No questions in this quiz yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {questionAnalysis.map((q, idx) => (
              <div key={q.questionId} style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
                <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>Q{idx + 1}. {q.questionText}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
                  <span>Responses: <strong>{q.responseCount}</strong></span>
                  <span>Correct: <strong>{q.correctPercentage !== null ? `${q.correctPercentage}%` : 'No attempts yet'}</strong></span>
                  <span>Incorrect: <strong>{q.incorrectPercentage !== null ? `${q.incorrectPercentage}%` : 'No attempts yet'}</strong></span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
