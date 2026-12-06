import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save, KeyRound } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../../../hooks/useAuth';

export function AdminProfilePage({ adminUser, showToast }) {
  const auth = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'security' ? 'security' : 'profile');
  const [firstName, setFirstName] = useState(adminUser?.firstName || 'Aarav');
  const [lastName, setLastName] = useState(adminUser?.lastName || 'Mehta');
  const [email, setEmail] = useState(adminUser?.email || 'admin@tetravate.com');
  const [phone, setPhone] = useState(adminUser?.phone || '+1 (415) 555-0101');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await platformAdminApi.updateUser(adminUser?.id || 'usr-pa-001', {
      firstName,
      lastName,
      email,
      phone,
    });
    setSubmitting(false);
    if (res.success) {
      if (auth?.refreshUser) await auth.refreshUser();
      showToast('Profile updated successfully', 'success');
    } else showToast(res.message || 'Failed to update profile', 'error');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('Password must be at least 8 characters long', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setSubmitting(true);
    const res = await platformAdminApi.resetUserPassword(adminUser?.id || 'usr-pa-001', newPassword);
    setSubmitting(false);
    if (res.success) {
      showToast('Password changed successfully', 'success');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      showToast(res.message || 'Failed to change password', 'error');
    }
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Administrator Profile</h1>
          <p className="pa-page-subtitle">Manage your Platform Administrator account details and security credentials.</p>
        </div>
      </div>

      <div className="pa-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--pa-brand-dark)', color: '#FFFFFF', fontSize: 20, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {firstName[0]}{lastName[0]}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: 'var(--pa-text-primary)' }}>{firstName} {lastName}</h2>
              <StatusBadge value="PLATFORM_ADMIN" />
            </div>
            <div style={{ fontSize: 13, color: 'var(--pa-text-muted)', marginTop: 2 }}>{email}</div>
          </div>
        </div>
      </div>

      <div className="pa-tabs">
        <button type="button" className={`pa-tab ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
          My Profile
        </button>
        <button type="button" className={`pa-tab ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>
          Change Password
        </button>
      </div>

      {tab === 'profile' ? (
        <form className="pa-card" onSubmit={handleProfileSave}>
          <div className="pa-grid-2" style={{ marginBottom: 0, gap: 14 }}>
            <div className="pa-form-group">
              <label className="pa-form-label">First Name</label>
              <input className="pa-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Last Name</label>
              <input className="pa-input" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Email Address</label>
              <input className="pa-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Phone Number</label>
              <input className="pa-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="pa-btn pa-btn-primary" disabled={submitting}>
            <Save size={15} /> {submitting ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      ) : (
        <form className="pa-card" onSubmit={handlePasswordChange} style={{ maxWidth: 520 }}>
          <div className="pa-form-group">
            <label className="pa-form-label">New Password</label>
            <input className="pa-input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 8 characters" required />
          </div>
          <div className="pa-form-group">
            <label className="pa-form-label">Confirm New Password</label>
            <input className="pa-input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" required />
          </div>
          <button type="submit" className="pa-btn pa-btn-primary" disabled={submitting}>
            <KeyRound size={15} /> {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </div>
  );
}
