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

export function ProfileFormModal({ profile, onClose, onSave }) {
  const [firstName, setFirstName] = useState(profile?.firstName || '');
  const [lastName, setLastName] = useState(profile?.lastName || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await onSave({ firstName, lastName });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to update profile');
      return;
    }
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 60 }}>
      <div className="inst-card" style={{ maxWidth: '460px', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700 }}>Edit Profile</h3>
          <button type="button" className="inst-icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        {error && (
          <div style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', padding: '0.65rem 0.85rem', borderRadius: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>First Name *</label>
            <input type="text" maxLength={100} value={firstName} onChange={(e) => setFirstName(e.target.value)} required style={inputStyle} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Last Name *</label>
            <input type="text" maxLength={100} value={lastName} onChange={(e) => setLastName(e.target.value)} required style={inputStyle} />
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Email and organization membership are managed by your organization administrator.
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
            <button type="button" className="inst-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="inst-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
