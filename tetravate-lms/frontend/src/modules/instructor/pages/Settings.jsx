import React, { useState } from 'react';
import { Sun, Moon, Lock, BellOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { instructorApi } from '../services/instructorApi';

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function Settings() {
  const { theme, setTheme } = useTheme();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (newPassword !== confirmPassword) {
      setErr('New password and confirmation do not match');
      return;
    }
    setSubmitting(true);
    const res = await instructorApi.updateSettings({ currentPassword, newPassword });
    setSubmitting(false);
    if (!res.success) {
      setErr(res.message || 'Failed to update password');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setMsg('Password updated successfully.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '720px' }}>
      {/* Appearance */}
      <div className="inst-card">
        <h3 className="inst-card-title" style={{ marginBottom: '0.4rem' }}>Appearance</h3>
        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '0.9rem' }}>
          Choose your preferred interface theme. Changes apply immediately and persist across sessions.
        </p>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <button
            type="button"
            className={theme === 'light' ? 'inst-btn-primary' : 'inst-btn-secondary'}
            onClick={() => setTheme('light')}
          >
            <Sun size={15} /> Light Mode
          </button>
          <button
            type="button"
            className={theme === 'dark' ? 'inst-btn-primary' : 'inst-btn-secondary'}
            onClick={() => setTheme('dark')}
          >
            <Moon size={15} /> Dark Mode
          </button>
        </div>
      </div>

      {/* Security: Change Password */}
      <form onSubmit={handlePasswordChange} className="inst-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Lock size={16} style={{ color: 'var(--color-primary)' }} />
          <h3 className="inst-card-title">Security — Change Password</h3>
        </div>

        {err && <div style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><AlertCircle size={14} /> {err}</div>}
        {msg && <div style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><CheckCircle2 size={14} /> {msg}</div>}

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Current Password *</label>
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required style={inputStyle} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>New Password (min 8 characters) *</label>
          <input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required style={inputStyle} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '0.3rem' }}>Confirm New Password *</label>
          <input type="password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={inputStyle} />
        </div>

        <div>
          <button type="submit" className="inst-btn-primary" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Notifications (Unavailable until Notification Module M14) */}
      <div className="inst-card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--color-bg-subtle)' }}>
        <BellOff size={18} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 600, fontSize: '13.5px' }}>Notification Preferences — Unavailable</div>
          <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
            Email and push notification preferences will be enabled once the Notification Management module is implemented.
          </div>
        </div>
      </div>
    </div>
  );
}
