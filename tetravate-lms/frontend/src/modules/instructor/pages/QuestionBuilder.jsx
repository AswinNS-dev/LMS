import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, ArrowUp, ArrowDown, Edit2, Trash2, Database, AlertCircle } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuestionEditorModal } from '../components/assessments/QuestionEditorModal';

export function QuestionBuilder() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQ, setEditingQ] = useState(null);

  const [bankOpen, setBankOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [selectedBankIds, setSelectedBankIds] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getQuizQuestions(quizId);
    if (res.success && res.data) {
      setQuiz(res.data.quiz);
      setQuestions(res.data.questions || []);
    } else {
      setError(res.message || 'Failed to load quiz questions');
    }
    setLoading(false);
  }, [quizId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveQuestion = async (payload) => {
    const res = editingQ
      ? await instructorApi.updateQuizQuestion(editingQ.id, payload)
      : await instructorApi.addQuizQuestion(quizId, payload);
    if (res.success) loadData();
    return res;
  };

  const handleDelete = async (qId) => {
    setActionError('');
    const res = await instructorApi.deleteQuizQuestion(qId);
    if (!res.success) {
      setActionError(res.message || 'Cannot delete question');
      return;
    }
    loadData();
  };

  const handleReorder = async (qId, dir) => {
    setActionError('');
    const res = await instructorApi.reorderQuizQuestion(qId, dir);
    if (res.success && res.data?.questions) {
      setQuestions(res.data.questions);
    } else if (!res.success) {
      setActionError(res.message || 'Failed to reorder');
    }
  };

  const openBankPicker = async () => {
    if (!quiz) return;
    const res = await instructorApi.getQuestionBank({ courseId: quiz.courseId });
    if (res.success && res.data?.questions) {
      setBankQuestions(res.data.questions);
      setSelectedBankIds([]);
      setBankOpen(true);
    }
  };

  const handleAttachBank = async () => {
    setActionError('');
    const res = await instructorApi.attachQuestionsFromBank(quizId, selectedBankIds);
    if (!res.success) {
      setActionError(res.message || 'Failed to attach questions');
      return;
    }
    setBankOpen(false);
    loadData();
  };

  if (loading) return <div className="inst-card" style={{ height: '200px', opacity: 0.65 }} />;
  if (error) return <div className="inst-card">{error}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to={`/instructor/assessments/${quizId}`} className="inst-btn-secondary">
          <ArrowLeft size={14} /> Back to Quiz
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="inst-btn-secondary" onClick={openBankPicker}>
            <Database size={14} /> Add from Question Bank
          </button>
          <button type="button" className="inst-btn-primary" onClick={() => { setEditingQ(null); setEditorOpen(true); }}>
            <Plus size={14} /> Add Question
          </button>
        </div>
      </div>

      {quiz && (
        <div className="inst-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700 }}>{quiz.title} — Questions</h2>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Total Questions: {questions.length}</div>
          </div>
          <div className="inst-badge inst-badge-info" style={{ fontSize: '13px' }}>
            Calculated Total Marks: {quiz.totalMarks}
          </div>
        </div>
      )}

      {actionError && (
        <div className="inst-card" style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={15} /> {actionError}
        </div>
      )}

      {questions.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>No questions yet</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Add questions directly or import snapshots from your course question bank.
          </p>
        </div>
      ) : (
        questions.map((q, idx) => (
          <div key={q.id} className="inst-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                <span className="inst-mono-id">Q{idx + 1}</span>
                <span className="inst-badge inst-badge-info">{q.questionType}</span>
                <span className="inst-badge inst-badge-success">{q.marks} marks</span>
              </div>
              <div style={{ fontWeight: 600, fontSize: '14.5px', color: 'var(--color-text-primary)' }}>{q.questionText}</div>
            </div>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <button type="button" className="inst-icon-btn" onClick={() => handleReorder(q.id, 'up')} disabled={idx === 0}><ArrowUp size={14} /></button>
              <button type="button" className="inst-icon-btn" onClick={() => handleReorder(q.id, 'down')} disabled={idx === questions.length - 1}><ArrowDown size={14} /></button>
              <button type="button" className="inst-icon-btn" onClick={() => { setEditingQ(q); setEditorOpen(true); }}><Edit2 size={14} /></button>
              <button type="button" className="inst-icon-btn" onClick={() => handleDelete(q.id)} style={{ color: 'var(--color-error)' }}><Trash2 size={14} /></button>
            </div>
          </div>
        ))
      )}

      {editorOpen && (
        <QuestionEditorModal
          initialData={editingQ}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveQuestion}
        />
      )}

      {bankOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 60 }}>
          <div className="inst-card" style={{ maxWidth: '600px', width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700, marginBottom: '0.75rem' }}>
              Select Questions from Bank
            </h3>
            {bankQuestions.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                No bank questions found for this course.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                {bankQuestions.map((bq) => (
                  <label key={bq.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', padding: '0.65rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedBankIds.includes(bq.id)}
                      onChange={() =>
                        setSelectedBankIds((prev) =>
                          prev.includes(bq.id) ? prev.filter((id) => id !== bq.id) : [...prev, bq.id]
                        )
                      }
                    />
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{bq.questionText}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                        {bq.questionType} · {bq.marks} marks {bq.topic ? `· ${bq.topic}` : ''}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="inst-btn-secondary" onClick={() => setBankOpen(false)}>Cancel</button>
              <button type="button" className="inst-btn-primary" disabled={selectedBankIds.length === 0} onClick={handleAttachBank}>
                Attach Selected ({selectedBankIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
