import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

export function AttemptDetails() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [responses, setResponses] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await instructorApi.getAttemptById(attemptId);
    if (res.success && res.data) {
      setAttempt(res.data.attempt);
      setResponses(res.data.responses || []);
      setEvaluations(res.data.evaluations || []);
      const init = {};
      (res.data.responses || []).forEach((r) => {
        if (r.questionType === 'DESCRIPTIVE') {
          init[r.questionId] = { marksAwarded: r.marksAwarded ?? 0, feedback: r.feedback || '' };
        }
      });
      setScores(init);
    }
    setLoading(false);
  }, [attemptId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const questionScores = Object.entries(scores).map(([questionId, val]) => ({
      questionId,
      marksAwarded: Number(val.marksAwarded),
      feedback: val.feedback,
    }));
    const res = await instructorApi.evaluateAttempt(attemptId, { questionScores, feedback });
    if (!res.success) {
      setErr(res.message || 'Failed to save evaluation');
      return;
    }
    setMsg('Evaluation saved.');
    loadData();
  };

  const handlePublish = async () => {
    setErr('');
    setMsg('');
    const res = await instructorApi.publishAttemptResult(attemptId);
    if (!res.success) {
      setErr(res.message || 'Failed to publish result');
      return;
    }
    setMsg('Result published.');
    loadData();
  };

  if (loading) return <div className="inst-card" style={{ height: '200px', opacity: 0.65 }} />;
  if (!attempt) return <div className="inst-card">Attempt not found.</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to={`/instructor/assessments/${attempt.quizId}/attempts`} className="inst-btn-secondary">
          <ArrowLeft size={14} /> Back to Attempts
        </Link>
        {!attempt.resultPublished && (attempt.status === 'GRADED' || attempt.status === 'AUTO_GRADED') && (
          <button type="button" className="inst-btn-primary" onClick={handlePublish}>
            <Send size={14} /> Publish Result
          </button>
        )}
      </div>

      <div className="inst-card">
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700 }}>
          {attempt.learnerFirstName} {attempt.learnerLastName} — {attempt.quizTitle}
        </h2>
        <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
          Status: <strong>{attempt.status}</strong> · Auto Marks: <strong>{attempt.autoMarks}</strong> · Manual Marks: <strong>{attempt.manualMarks}</strong> · Final: <strong>{attempt.finalMarks} / {attempt.totalMarks}</strong>
        </div>
      </div>

      {err && <div className="inst-card" style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)' }}>{err}</div>}
      {msg && <div className="inst-card" style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><CheckCircle2 size={15} /> {msg}</div>}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {responses.map((r, idx) => (
          <div key={r.id} className="inst-card">
            <div style={{ fontWeight: 600, marginBottom: '0.4rem' }}>
              Q{idx + 1}. {r.questionText} ({r.maxMarks} marks)
            </div>
            {r.questionType === 'DESCRIPTIVE' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', fontSize: '13.5px' }}>
                  {r.descriptiveAnswer || 'No answer provided.'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min="0"
                    max={r.maxMarks}
                    step="0.5"
                    value={scores[r.questionId]?.marksAwarded ?? 0}
                    onChange={(e) => setScores((p) => ({ ...p, [r.questionId]: { ...p[r.questionId], marksAwarded: e.target.value } }))}
                    style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid var(--color-border)' }}
                  />
                  <input
                    placeholder="Question feedback"
                    value={scores[r.questionId]?.feedback || ''}
                    onChange={(e) => setScores((p) => ({ ...p, [r.questionId]: { ...p[r.questionId], feedback: e.target.value } }))}
                    style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid var(--color-border)' }}
                  />
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                Auto-graded: <strong>{r.marksAwarded} / {r.maxMarks}</strong> ({r.isCorrect ? 'Correct' : 'Incorrect'})
              </div>
            )}
          </div>
        ))}

        <div className="inst-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <textarea
            rows={2}
            placeholder="Overall evaluation feedback..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)' }}
          />
          <div>
            <button type="submit" className="inst-btn-primary">Save Evaluation</button>
          </div>
        </div>
      </form>

      {evaluations.length > 0 && (
        <div className="inst-card">
          <h3 className="inst-card-title" style={{ marginBottom: '0.6rem' }}>Evaluation History</h3>
          {evaluations.map((ev) => (
            <div key={ev.id} style={{ fontSize: '12.5px', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
              <strong>{ev.evaluatorName}</strong> · Final: {ev.finalMarks} · {new Date(ev.evaluatedAt).toLocaleString()}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
