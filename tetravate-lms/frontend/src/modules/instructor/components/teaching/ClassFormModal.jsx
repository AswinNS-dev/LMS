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

function toLocalDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toLocalTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ClassFormModal({ courses = [], initialData = null, onClose, onSave }) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [instructions, setInstructions] = useState(initialData?.instructions || '');
  const [startDate, setStartDate] = useState(toLocalDate(initialData?.startTime));
  const [startTime, setStartTime] = useState(toLocalTime(initialData?.startTime) || '09:00');
  const [endDate, setEndDate] = useState(toLocalDate(initialData?.endTime));
  const [endTime, setEndTime] = useState(toLocalTime(initialData?.endTime) || '10:00');
  const [classType, setClassType] = useState(initialData?.classType || 'ONLINE');
  const [location, setLocation] = useState(initialData?.location || '');
  const [meetingUrl, setMeetingUrl] = useState(initialData?.meetingUrl || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!startDate || !endDate || !startTime || !endTime) {
      setError('Start date/time and end date/time are required');
      return;
    }

    const startIso = new Date(`${startDate}T${startTime}`).toISOString();
    const endIso = new Date(`${endDate}T${endTime}`).toISOString();

    setSubmitting(true);
    const res = await onSave({
      ...(isEdit ? {} : { courseId }),
      title,
      description,
      instructions,
      startTime: startIso,
      endTime: endIso,
      classType,
      location,
      meetingUrl: meetingUrl.trim() || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to save class');
      return;
    }
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 60 }}>
      <div className="inst-card" style={{ maxWidth: '580px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700 }}>
            {isEdit ? 'Edit Class Session' : 'Schedule New Class'}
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
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Class Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required style={inputStyle} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Start Date *</label>
              <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); if (!endDate) setEndDate(e.target.value); }} required style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Start Time *</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>End Date *</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>End Time *</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Class Type *</label>
              <select value={classType} onChange={(e) => setClassType(e.target.value)} style={inputStyle}>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline / In-Person</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Location / Room</label>
              <input type="text" placeholder="e.g. Room 204 or Virtual" value={location} onChange={(e) => setLocation(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Meeting Link (https://)</label>
            <input type="url" placeholder="https://meet.example.com/..." value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} style={inputStyle} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} style={inputStyle} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Meeting Instructions (optional)</label>
            <textarea rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="button" className="inst-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="inst-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Schedule Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
