import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

export function ResetPasswordModal({ open, user, onClose, onSubmit, submitting }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPassword('');
      setConfirm('');
      setError('');
    }
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    onSubmit(password);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Reset Password — ${user?.firstName || ''} ${user?.lastName || ''}`}
      maxWidth={440}
      footer={
        <>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="pa-reset-pw-form" className="pa-btn pa-btn-primary" disabled={submitting}>
            {submitting ? 'Updating...' : 'Reset Password'}
          </button>
        </>
      }
    >
      <form id="pa-reset-pw-form" onSubmit={handleSubmit}>
        <p style={{ marginTop: 0, fontSize: 13, color: 'var(--pa-text-muted)' }}>
          Set a temporary password for <strong>{user?.email}</strong>. The action will be recorded in the platform audit log.
        </p>
        {error && <div className="pa-form-error" style={{ marginBottom: 10 }}>{error}</div>}
        <div className="pa-form-group">
          <label className="pa-form-label">New Password</label>
          <input className="pa-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 characters" />
        </div>
        <div className="pa-form-group">
          <label className="pa-form-label">Confirm Password</label>
          <input className="pa-input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" />
        </div>
      </form>
    </Modal>
  );
}
