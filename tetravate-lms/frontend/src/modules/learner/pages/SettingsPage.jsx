import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Mail,
  Monitor,
  Moon,
  Palette,
  Sun,
  UserRound,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { useTheme } from '../hooks/useTheme';
import { learnerApi, unwrap } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { AccessibilityPanel } from '../components/AccessibilityPanel';
import { OfflinePanel } from '../components/OfflinePanel';
import { ErrorState, LoadingState } from '../components/States';

function ToggleRow({ id, title, description, checked, onChange, disabled }) {
  return (
    <label className={'lr-switch-row' + (disabled ? ' is-disabled' : '')} htmlFor={id}>
      <span className="lr-switch-row__text">
        <strong>{title}</strong>
        <span>{description}</span>
      </span>
      <span className="lr-switch">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
        />
        <span className="lr-switch__track" aria-hidden="true"><span className="lr-switch__thumb" /></span>
      </span>
    </label>
  );
}

export function SettingsPage() {
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getSettings(),
    []
  );
  const { theme, setTheme } = useTheme();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.preferences) {
      setForm({
        emailNotifications: data.preferences.emailNotifications !== false,
        deadlineReminders: data.preferences.deadlineReminders !== false,
        courseUpdates: data.preferences.courseUpdates !== false,
      });
    }
  }, [data]);

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="Settings" description="Loading your preferences." />
        <LoadingState label="Loading settings" rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="Settings" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const preferences = data.preferences;
  const emailDelivery = data.emailDelivery || { configured: false };
  const dirty = Boolean(
    form &&
    (form.emailNotifications !== preferences.emailNotifications ||
      form.deadlineReminders !== preferences.deadlineReminders ||
      form.courseUpdates !== preferences.courseUpdates ||
      theme !== preferences.theme)
  );
  const notificationsDisabled = emailDelivery.configured === false;

  const updateForm = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form || saving) return;

    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const payload = unwrap(await learnerApi.updateSettings({ ...form, theme }));
      setData((previous) => ({
        ...previous,
        preferences: payload.preferences,
        emailDelivery: payload.emailDelivery || previous.emailDelivery,
      }));
      setTheme(payload.preferences.theme);
      setSaved(true);
    } catch (requestError) {
      setSaveError({ message: requestError.message, code: requestError.code });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({
      emailNotifications: preferences.emailNotifications !== false,
      deadlineReminders: preferences.deadlineReminders !== false,
      courseUpdates: preferences.courseUpdates !== false,
    });
    setTheme(preferences.theme);
    setSaveError(null);
    setSaved(false);
  };

  return (
    <div className="lr-page">
      <PageHeader
        title="Settings"
        description="Control how the learner workspace looks and which updates you want to receive."
        actions={<Link className="lr-btn lr-btn--secondary lr-btn--sm" to="/learner/profile"><UserRound size={15} /> Edit profile</Link>}
      />

      {saved ? (
        <div className="lr-alert lr-alert--success" role="status">
          <CheckCircle2 size={17} />
          <span>Your settings have been saved.</span>
        </div>
      ) : null}

      {saveError ? (
        <div className="lr-alert lr-alert--error" role="alert">
          <AlertCircle size={17} />
          <span>{saveError.message}</span>
        </div>
      ) : null}

      <form className="lr-settings-layout" onSubmit={handleSubmit}>
        <div className="lr-settings-main">
 <SectionCard title="Accessibility" subtitle="Make the learner workspace easier to read and use.">
 <AccessibilityPanel />
 </SectionCard>

 <SectionCard title="Offline learning" subtitle="Saved lessons and queued activity from this browser.">
 <OfflinePanel />
 </SectionCard>
          <SectionCard
            title="Appearance"
            subtitle="Choose a light or dark interface. Your choice is remembered on this device."
          >
            <div className="lr-theme-options" role="radiogroup" aria-label="Interface theme">
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                className={'lr-theme-option' + (theme === 'light' ? ' is-selected' : '')}
                onClick={() => {
                  setTheme('light');
                  setSaved(false);
                }}
              >
                <span className="lr-theme-preview lr-theme-preview--light" aria-hidden="true">
                  <span className="lr-theme-preview__rail" />
                  <span className="lr-theme-preview__main">
                    <span /><span /><span />
                  </span>
                </span>
                <span className="lr-theme-option__label">
                  {theme === 'light' ? <CheckCircle2 size={16} /> : <Sun size={16} />}
                  Light theme
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                className={'lr-theme-option' + (theme === 'dark' ? ' is-selected' : '')}
                onClick={() => {
                  setTheme('dark');
                  setSaved(false);
                }}
              >
                <span className="lr-theme-preview lr-theme-preview--dark" aria-hidden="true">
                  <span className="lr-theme-preview__rail" />
                  <span className="lr-theme-preview__main">
                    <span /><span /><span />
                  </span>
                </span>
                <span className="lr-theme-option__label">
                  {theme === 'dark' ? <CheckCircle2 size={16} /> : <Moon size={16} />}
                  Dark theme
                </span>
              </button>
            </div>
            <p className="lr-form-hint">
              <Monitor size={14} /> The theme applies immediately and is also stored with your account preferences.
            </p>
          </SectionCard>

          <SectionCard
            title="Notifications"
            subtitle="Choose which learning updates you want to receive."
          >
            {notificationsDisabled ? (
              <div className="lr-alert lr-alert--warning">
                <Mail size={17} />
                <div>
                  <strong>Email delivery is not configured in this release.</strong>
                  <p>
                    {emailDelivery.note || 'Your notification preferences are saved for future delivery, but no emails will be sent yet.'}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="lr-switch-list">
              <ToggleRow
                id="lr-pref-email"
                title="Email notifications"
                description="Receive important account and learning updates by email."
                checked={form?.emailNotifications ?? true}
                onChange={(value) => updateForm('emailNotifications', value)}
                disabled={!form}
              />
              <ToggleRow
                id="lr-pref-deadlines"
                title="Assessment deadline reminders"
                description="Be reminded before an assessment's due date."
                checked={form?.deadlineReminders ?? true}
                onChange={(value) => updateForm('deadlineReminders', value)}
                disabled={!form}
              />
              <ToggleRow
                id="lr-pref-courses"
                title="Course updates"
                description="Hear about new lessons or assessments in courses you are enrolled in."
                checked={form?.courseUpdates ?? true}
                onChange={(value) => updateForm('courseUpdates', value)}
                disabled={!form}
              />
            </div>

            <p className="lr-form-hint">
              <Bell size={14} /> In-app notifications are always shown in the Notifications page.
            </p>
          </SectionCard>
        </div>

        <aside className="lr-settings-aside">
          <SectionCard title="Save your preferences">
            <p className="lr-muted">
              Changes are applied to this account only. Notification preferences do not affect your enrollment
              or course access.
            </p>
            <div className="lr-settings-actions">
              <button type="submit" className="lr-btn lr-btn--primary lr-btn--full" disabled={!dirty || saving}>
                {saving ? 'Saving…' : 'Save settings'}
              </button>
              <button
                type="button"
                className="lr-btn lr-btn--secondary lr-btn--full"
                onClick={handleCancel}
                disabled={!dirty || saving}
              >
                Cancel changes
              </button>
            </div>
            {dirty ? <p className="lr-form-hint">You have unsaved changes.</p> : null}
          </SectionCard>

          <SectionCard title="Account">
            <ul className="lr-quick-links">
              <li>
                <Link className="lr-quick-link" to="/learner/profile">
                  <span className="lr-quick-link__icon"><UserRound size={16} /></span>
                  <span><strong>Profile details</strong><small>Update your name and view account information</small></span>
                </Link>
              </li>
              <li>
                <Link className="lr-quick-link" to="/learner/notifications">
                  <span className="lr-quick-link__icon"><Bell size={16} /></span>
                  <span><strong>Notifications</strong><small>Review your in-app notification history</small></span>
                </Link>
              </li>
              <li>
                <Link className="lr-quick-link" to="/learner/ai-assistant">
                  <span className="lr-quick-link__icon"><Palette size={16} /></span>
                  <span><strong>AI learning assistant</strong><small>Check assistant availability and search materials</small></span>
                </Link>
              </li>
            </ul>
          </SectionCard>
        </aside>
      </form>
    </div>
  );
}
