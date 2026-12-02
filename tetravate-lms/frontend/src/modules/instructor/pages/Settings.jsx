import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellOff,
  Eye,
  EyeOff,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { instructorApi } from '../services/instructorApi';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  FormAlert,
  FormField,
  Input,
} from '../components/shared/ui';

export function Settings() {
  const { theme, setTheme } = useTheme();
  const [settingsMeta, setSettingsMeta] = useState({
    supportedPreferences: ['theme'],
    notificationsAvailable: false,
    passwordChangeSupported: true,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    instructorApi
      .getSettings()
      .then((res) => {
        if (res?.success && res.data?.settings) {
          setSettingsMeta(res.data.settings);
        }
      })
      .catch(() => {});
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setErr('');
    setMsg('');

    if (!currentPassword) {
      setErr('Current password is required.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setErr('New password must be between 8 and 128 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr('New password and confirmation do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setErr('New password must be different from your current password.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await instructorApi.updateSettings({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!res?.success) {
        setErr(res?.message || 'Failed to update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMsg('Password updated successfully. Use your new password on your next sign-in.');
    } catch (error) {
      setErr(error.message || 'Failed to update password.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Settings & Security</h1>
          <p className="inst-asg-subheading">
            Manage your appearance preferences and account password security.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/profile" variant="outline">
            <User size={15} /> View Profile
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 760 }}>
        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Synchronized with the Instructor workspace theme and persisted in your browser.
            </CardDescription>
          </CardHeader>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Button
              variant={theme === 'light' ? 'primary' : 'outline'}
              onClick={() => setTheme('light')}
            >
              <Sun size={15} /> Light Mode
            </Button>
            <Button
              variant={theme === 'dark' ? 'primary' : 'outline'}
              onClick={() => setTheme('dark')}
            >
              <Moon size={15} /> Dark Mode
            </Button>
          </div>
        </Card>

        {/* Security — Change Password */}
        <Card>
          <CardHeader>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={17} style={{ color: 'var(--color-primary)' }} />
              <CardTitle>Account Security — Change Password</CardTitle>
            </div>
            <CardDescription>
              Verify your current password before setting a new password (8–128 characters).
            </CardDescription>
          </CardHeader>

          <form
            onSubmit={handlePasswordChange}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
          >
            {err && <FormAlert variant="error">{err}</FormAlert>}
            {msg && <FormAlert variant="success">{msg}</FormAlert>}

            <FormField label="Current Password" required>
              <Input
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                disabled={submitting}
                required
              />
            </FormField>

            <FormField label="New Password" required hint="Minimum 8 characters">
              <Input
                type={showPasswords ? 'text' : 'password'}
                minLength={8}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                disabled={submitting}
                required
              />
            </FormField>

            <FormField label="Confirm New Password" required>
              <Input
                type={showPasswords ? 'text' : 'password'}
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                disabled={submitting}
                required
              />
            </FormField>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPasswords((v) => !v)}
              >
                {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPasswords ? 'Hide Passwords' : 'Show Passwords'}
              </Button>

              <Button type="submit" variant="primary" loading={submitting}>
                {submitting ? 'Updating Password...' : 'Update Password'}
              </Button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                fontSize: 12,
                color: 'var(--color-text-muted)',
                paddingTop: 6,
                borderTop: '1px solid var(--color-border)',
              }}
            >
              <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                Passwords are verified and hashed using scrypt. Existing active 24-hour JWT
                sessions remain valid until expiration because server-side token revocation is not
                enabled.
              </span>
            </div>
          </form>
        </Card>

        {/* Notifications (Honest Capability Status) */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
            <BellOff size={19} style={{ color: 'var(--color-text-muted)', marginTop: 2, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 14 }}>Notification Preferences</strong>
                <Badge variant="neutral">
                  {settingsMeta.notificationsAvailable ? 'Available' : 'Not Supported Yet'}
                </Badge>
              </div>
              <p className="inst-text-muted" style={{ fontSize: 13, marginTop: 4, marginBottom: 0 }}>
                Email and in-app notification toggles are not persisted in the current database
                schema and will be enabled when instructor notification preferences are introduced.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
