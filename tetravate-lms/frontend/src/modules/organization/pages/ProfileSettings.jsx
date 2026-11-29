import React, { useState } from 'react';
import { User, KeyRound, Shield, Clock, Save } from 'lucide-react';

export const ProfileSettings = ({ data }) => {
  const [profile, setProfile] = useState({
    name: data.adminProfile?.name || 'Rohan Kapoor',
    email: data.adminProfile?.email || 'rohan.k@apextech.edu',
    phone: data.adminProfile?.phone || '+1 (555) 234-8901',
    title: data.adminProfile?.title || 'Lead Operations Administrator',
    timezone: data.adminProfile?.timezone || 'America/Los_Angeles (PST)',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    data.updateAdminProfile(profile);
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      setPasswordError('Please enter your existing password');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    setPasswordError('');
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    data.showToast('Administrator password updated successfully');
  };

  return (
    <div className="space-y-6 text-left max-w-4xl">
      <div>
        <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
          Administrator Profile &amp; Security
        </h1>
        <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
          Manage your account credentials, contact information, and security preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Personal Identity & Contact (7 cols) */}
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-display font-bold text-[16px] shadow-sm"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {data.adminProfile?.avatarInitials || 'RK'}
            </div>
            <div>
              <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
                {profile.name}
              </h3>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded pill-navy font-semibold">
                Organization Admin
              </span>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-3.5 text-left">
            <div>
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="form-label">Contact Phone</label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="form-label">Administrative Job Title</label>
              <input
                type="text"
                value={profile.title}
                onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="form-label">Preferred Timezone</label>
              <select
                value={profile.timezone}
                onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                className="input-field cursor-pointer"
              >
                <option value="America/Los_Angeles (PST)">America/Los_Angeles (PST - UTC-8)</option>
                <option value="America/New_York (EST)">America/New_York (EST - UTC-5)</option>
                <option value="Europe/London (GMT)">Europe/London (GMT - UTC+0)</option>
                <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST - UTC+5:30)</option>
                <option value="Asia/Singapore (SGT)">Asia/Singapore (SGT - UTC+8)</option>
              </select>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Profile Changes</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Password Change Form (5 cols) */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <KeyRound style={{ width: '20px', height: '20px', color: 'var(--color-primary)' }} />
            <div>
              <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
                Change Password
              </h3>
              <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                Update your account password
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-3.5 text-left">
            <div>
              <label className="form-label">Current Password *</label>
              <input
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                placeholder="••••••••••••"
                className="input-field"
              />
            </div>

            <div>
              <label className="form-label">New Password *</label>
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder="••••••••••••"
                className="input-field"
              />
              <p className="form-help">Minimum 8 characters with letters, numbers, and symbols.</p>
            </div>

            <div>
              <label className="form-label">Confirm New Password *</label>
              <input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="••••••••••••"
                className="input-field"
              />
            </div>

            {passwordError && (
              <p className="text-[11.5px] font-medium" style={{ color: 'var(--color-error)' }}>
                {passwordError}
              </p>
            )}

            <button
              type="submit"
              className="w-full btn-primary h-9 rounded-xl text-[12.5px] cursor-pointer mt-2"
            >
              Update Password
            </button>
          </form>

          <div className="p-3.5 rounded-xl border text-[11.5px] space-y-1 mt-4" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
            <p className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text-primary)' }}>
              <Shield style={{ width: '14px', height: '14px', color: 'var(--color-success)' }} />
              <span>Active Session Attestation:</span>
            </p>
            <p style={{ color: 'var(--color-text-muted)' }}>
              Logged in from Chrome on Windows • IP 192.168.1.42 • Session expires in 58 minutes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
