import React, { useState } from 'react';
import { X, Plus, Trash2, AlertCircle } from 'lucide-react';

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

const DEFAULT_OPTIONS = [
  { id: 'opt-1', text: '' },
  { id: 'opt-2', text: '' },
];

export function QuestionEditorModal({
  courses = [],
  showCourseSelect = false,
  initialData = null,
  onClose,
  onSave,
}) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [topic, setTopic] = useState(initialData?.topic || '');
  const [questionType, setQuestionType] = useState(initialData?.questionType || 'MULTIPLE_CHOICE');
  const [questionText, setQuestionText] = useState(initialData?.questionText || '');
  const [marks, setMarks] = useState(initialData?.marks ?? 5);
  const [options, setOptions] = useState(
    initialData?.options?.length ? initialData.options : DEFAULT_OPTIONS
  );
  const [correctAnswers, setCorrectAnswers] = useState(
    initialData?.correctAnswers?.length
      ? initialData.correctAnswers
      : questionType === 'TRUE_FALSE'
      ? ['TRUE']
      : ['opt-1']
  );
  const [expectedAnswer, setExpectedAnswer] = useState(initialData?.expectedAnswer || '');
  const [explanation, setExplanation] = useState(initialData?.explanation || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleTypeChange = (nextType) => {
    setQuestionType(nextType);
    if (nextType === 'TRUE_FALSE') {
      setCorrectAnswers(['TRUE']);
    } else if (nextType === 'DESCRIPTIVE') {
      setCorrectAnswers([]);
    } else if (nextType === 'MULTIPLE_CHOICE') {
      setCorrectAnswers([options[0]?.id || 'opt-1']);
    }
  };

  const toggleCorrect = (optId) => {
    if (questionType === 'MULTIPLE_CHOICE') {
      setCorrectAnswers([optId]);
    } else {
      setCorrectAnswers((prev) =>
        prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
      );
    }
  };

  const addOption = () => {
    setOptions((prev) => [...prev, { id: `opt-${Date.now()}`, text: '' }]);
  };

  const removeOption = (optId) => {
    setOptions((prev) => prev.filter((o) => o.id !== optId));
    setCorrectAnswers((prev) => prev.filter((id) => id !== optId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await onSave({
      ...(showCourseSelect && !isEdit ? { courseId } : {}),
      topic,
      questionType,
      questionText,
      marks: Number(marks),
      options: questionType === 'MULTIPLE_CHOICE' || questionType === 'MULTIPLE_SELECT' ? options : [],
      correctAnswers: questionType === 'DESCRIPTIVE' ? [] : correctAnswers,
      expectedAnswer: questionType === 'DESCRIPTIVE' ? expectedAnswer : '',
      explanation,
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to save question');
      return;
    }
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 60 }}>
      <div className="inst-card" style={{ maxWidth: '620px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700 }}>
            {isEdit ? 'Edit Question' : 'Add Question'}
          </h3>
          <button type="button" className="inst-icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        {error && (
          <div style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', padding: '0.65rem 0.85rem', borderRadius: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {showCourseSelect && !isEdit && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Course *</label>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} required style={inputStyle}>
                <option value="">-- Select course --</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Question Type *</label>
              <select value={questionType} onChange={(e) => handleTypeChange(e.target.value)} style={inputStyle}>
                <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                <option value="MULTIPLE_SELECT">Multiple Select</option>
                <option value="TRUE_FALSE">True / False</option>
                <option value="DESCRIPTIVE">Descriptive (Manual Grading)</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Marks *</label>
              <input type="number" min="0.5" step="0.5" value={marks} onChange={(e) => setMarks(e.target.value)} required style={inputStyle} />
            </div>
            {showCourseSelect && (
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Topic</label>
                <input type="text" placeholder="e.g. SQL Joins" value={topic} onChange={(e) => setTopic(e.target.value)} style={inputStyle} />
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Question Text *</label>
            <textarea rows={3} value={questionText} onChange={(e) => setQuestionText(e.target.value)} required style={inputStyle} />
          </div>

          {(questionType === 'MULTIPLE_CHOICE' || questionType === 'MULTIPLE_SELECT') && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.4rem' }}>
                Answer Options (select {questionType === 'MULTIPLE_CHOICE' ? '1 correct' : '1+ correct'})
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {options.map((opt, idx) => (
                  <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type={questionType === 'MULTIPLE_CHOICE' ? 'radio' : 'checkbox'}
                      name="correctOpt"
                      checked={correctAnswers.includes(opt.id)}
                      onChange={() => toggleCorrect(opt.id)}
                    />
                    <input
                      type="text"
                      placeholder={`Option ${idx + 1}`}
                      value={opt.text}
                      onChange={(e) =>
                        setOptions((prev) =>
                          prev.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o))
                        )
                      }
                      required
                      style={inputStyle}
                    />
                    {options.length > 2 && (
                      <button type="button" className="inst-icon-btn" onClick={() => removeOption(opt.id)} style={{ color: 'var(--color-error)' }}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
                <div>
                  <button type="button" className="inst-btn-secondary" onClick={addOption} style={{ padding: '0.35rem 0.7rem', fontSize: '12.5px' }}>
                    <Plus size={13} /> Add Option
                  </button>
                </div>
              </div>
            </div>
          )}

          {questionType === 'TRUE_FALSE' && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Correct Answer *</label>
              <select value={correctAnswers[0] || 'TRUE'} onChange={(e) => setCorrectAnswers([e.target.value])} style={inputStyle}>
                <option value="TRUE">True</option>
                <option value="FALSE">False</option>
              </select>
            </div>
          )}

          {questionType === 'DESCRIPTIVE' && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Expected Answer / Evaluation Guidance</label>
              <textarea rows={2} value={expectedAnswer} onChange={(e) => setExpectedAnswer(e.target.value)} style={inputStyle} />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Explanation (optional)</label>
            <textarea rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="button" className="inst-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="inst-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
