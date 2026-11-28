import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function QuizFormModal({ courses = [], initialData = null, onClose, onSave }) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [durationMinutes, setDurationMinutes] = useState(initialData?.durationMinutes ?? 30);
  const [passingPercentage, setPassingPercentage] = useState(initialData?.passingPercentage ?? 50);
  const [maxAttempts, setMaxAttempts] = useState(initialData?.maxAttempts ?? 1);
  const [availableFrom, setAvailableFrom] = useState(
    initialData?.availableFrom ? new Date(initialData.availableFrom).toISOString().slice(0, 16) : ''
  );
  const [availableUntil, setAvailableUntil] = useState(
    initialData?.availableUntil ? new Date(initialData.availableUntil).toISOString().slice(0, 16) : ''
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await onSave({
      ...(isEdit ? {} : { courseId }),
      title,
      description,
      durationMinutes: Number(durationMinutes),
      passingPercentage: Number(passingPercentage),
      maxAttempts: Number(maxAttempts),
      availableFrom: availableFrom || null,
      availableUntil: availableUntil || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to save quiz');
      return;
    }
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 60 }}>
      <div className="inst-card" style={{ maxWidth: '580px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700 }}>
            {isEdit ? 'Edit Quiz' : 'Create Quiz'}
          </h3>
          <button type="button" className="inst-icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        {error && (
          <div style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', padding: '0.65rem 0.85rem', borderRadius: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {!isEdit && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Course *</label>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} required style={inputStyle}>
                <option value="">-- Select course --</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Quiz Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required style={inputStyle} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Duration (mins) *</label>
              <input type="number" min="1" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Passing (%) *</label>
              <input type="number" min="0" max="100" step="0.5" value={passingPercentage} onChange={(e) => setPassingPercentage(e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Max Attempts *</label>
              <input type="number" min="1" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} required style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Available From</label>
              <input type="datetime-local" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Available Until</label>
              <input type="datetime-local" value={availableUntil} onChange={(e) => setAvailableUntil(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="button" className="inst-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="inst-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Quiz'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
