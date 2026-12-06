import React, { useEffect, useState } from 'react';
import { Save, Sun, Moon, Monitor } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';

export function PlatformSettings({ showToast, themeMode, onSetThemeMode }) {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const res = await platformAdminApi.getSettings();
      if (res.success) setSettings(res.data.settings);
      else showToast(res.message || 'Failed to load settings', 'error');
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleSaveCategory = async (category) => {
    if (!settings?.[category]) return;
    setSaving(true);
    const res = await platformAdminApi.updateSettings(category, settings[category]);
    setSaving(false);
    if (res.success) {
      setIsDirty(false);
      showToast(`Saved ${category} settings`, 'success');
    } else {
      showToast(res.message || 'Failed to save settings', 'error');
    }
  };

  const updateField = (category, field, value) => {
    setIsDirty(true);
    setSettings((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [field]: value,
      },
    }));
  };

  if (loading || !settings) {
    return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>Loading platform settings...</div>;
  }

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Platform Settings</h1>
          <p className="pa-page-subtitle">
            Configure global branding, appearance defaults, security policies, and tenant onboarding rules.
          </p>
        </div>
        {isDirty && (
          <div className="pa-page-actions">
            <span className="pa-badge pa-badge-warning">Unsaved changes</span>
          </div>
        )}
      </div>

      <div className="pa-tabs">
        {[
          { key: 'general', label: 'General Settings' },
          { key: 'appearance', label: 'Appearance' },
          { key: 'security', label: 'Security Settings' },
          { key: 'configuration', label: 'Platform Configuration' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={`pa-tab ${activeTab === t.key ? 'active' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'general' && (
        <div className="pa-card">
          <div className="pa-grid-2" style={{ marginBottom: 0, gap: 14 }}>
            <div className="pa-form-group">
              <label className="pa-form-label">Platform Name</label>
              <input className="pa-input" value={settings.general.platformName || ''} onChange={(e) => updateField('general', 'platformName', e.target.value)} />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Platform Logo URL</label>
              <input className="pa-input" value={settings.general.platformLogoUrl || ''} onChange={(e) => updateField('general', 'platformLogoUrl', e.target.value)} placeholder="https://..." />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Support Email</label>
              <input className="pa-input" type="email" value={settings.general.supportEmail || ''} onChange={(e) => updateField('general', 'supportEmail', e.target.value)} />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Contact Information</label>
              <input className="pa-input" value={settings.general.contactPhone || ''} onChange={(e) => updateField('general', 'contactPhone', e.target.value)} />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Default Timezone</label>
              <select className="pa-select" value={settings.general.defaultTimezone || 'UTC'} onChange={(e) => updateField('general', 'defaultTimezone', e.target.value)}>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              </select>
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Default Language</label>
              <select className="pa-select" value={settings.general.defaultLanguage || 'en-US'} onChange={(e) => updateField('general', 'defaultLanguage', e.target.value)}>
                <option value="en-US">English (US)</option>
                <option value="en-GB">English (UK)</option>
                <option value="de-DE">German</option>
                <option value="es-ES">Spanish</option>
              </select>
            </div>
          </div>

          <div className="pa-form-group">
            <label className="pa-form-label">Platform Description</label>
            <textarea className="pa-textarea" value={settings.general.platformDescription || ''} onChange={(e) => updateField('general', 'platformDescription', e.target.value)} />
          </div>

          <button type="button" className="pa-btn pa-btn-primary" disabled={saving} onClick={() => handleSaveCategory('general')}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save General Settings'}
          </button>
        </div>
      )}

      {activeTab === 'appearance' && (
        <div className="pa-card">
          <h3 className="pa-section-title" style={{ marginBottom: 14 }}>Theme Preference</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
            {[
              { key: 'light', label: 'Light Theme', icon: Sun },
              { key: 'dark', label: 'Dark Theme', icon: Moon },
              { key: 'system', label: 'System Theme', icon: Monitor },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = themeMode === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    onSetThemeMode(opt.key);
                    updateField('appearance', 'defaultTheme', opt.key);
                  }}
                  className={`pa-btn ${active ? 'pa-btn-primary' : 'pa-btn-secondary'}`}
                >
                  <Icon size={15} /> {opt.label}
                </button>
              );
            })}
          </div>

          <div className="pa-form-group">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(settings.appearance.sidebarDefaultCollapsed)}
                onChange={(e) => updateField('appearance', 'sidebarDefaultCollapsed', e.target.checked)}
              />
              Collapse sidebar by default on desktop
            </label>
          </div>

          <button type="button" className="pa-btn pa-btn-primary" disabled={saving} onClick={() => handleSaveCategory('appearance')}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Appearance'}
          </button>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="pa-card">
          <div className="pa-grid-2" style={{ marginBottom: 0, gap: 14 }}>
            <div className="pa-form-group">
              <label className="pa-form-label">Minimum Password Length</label>
              <input className="pa-input" type="number" min="8" max="32" value={settings.security.minPasswordLength || 8} onChange={(e) => updateField('security', 'minPasswordLength', Number(e.target.value))} />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Session Timeout (Minutes)</label>
              <input className="pa-input" type="number" min="5" max="1440" value={settings.security.sessionTimeoutMinutes || 60} onChange={(e) => updateField('security', 'sessionTimeoutMinutes', Number(e.target.value))} />
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Max Failed Login Attempts</label>
              <input className="pa-input" type="number" min="3" max="20" value={settings.security.maxFailedLoginAttempts || 5} onChange={(e) => updateField('security', 'maxFailedLoginAttempts', Number(e.target.value))} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '8px 0 18px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.security.requireUppercase)} onChange={(e) => updateField('security', 'requireUppercase', e.target.checked)} />
              Require uppercase letters in passwords
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.security.requireNumbers)} onChange={(e) => updateField('security', 'requireNumbers', e.target.checked)} />
              Require numeric digits in passwords
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.security.enforceMfaForAdmins)} onChange={(e) => updateField('security', 'enforceMfaForAdmins', e.target.checked)} />
              Enforce multi-factor authentication for Platform & Organization Admins
            </label>
          </div>

          <button type="button" className="pa-btn pa-btn-primary" disabled={saving} onClick={() => handleSaveCategory('security')}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Security Settings'}
          </button>
        </div>
      )}

      {activeTab === 'configuration' && (
        <div className="pa-card">
          <div className="pa-grid-2" style={{ marginBottom: 0, gap: 14 }}>
            <div className="pa-form-group">
              <label className="pa-form-label">Default Subscription Plan Slug</label>
              <select className="pa-select" value={settings.configuration.defaultPlanSlug || 'starter'} onChange={(e) => updateField('configuration', 'defaultPlanSlug', e.target.value)}>
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
            <div className="pa-form-group">
              <label className="pa-form-label">Default Trial Duration (Days)</label>
              <input className="pa-input" type="number" min="0" max="90" value={settings.configuration.trialDays ?? 14} onChange={(e) => updateField('configuration', 'trialDays', Number(e.target.value))} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '8px 0 18px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.configuration.allowSelfRegistration)} onChange={(e) => updateField('configuration', 'allowSelfRegistration', e.target.checked)} />
              Allow self-service organization registration
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.configuration.requireOrgApproval)} onChange={(e) => updateField('configuration', 'requireOrgApproval', e.target.checked)} />
              Require Platform Admin approval before activating new organizations
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.configuration.enableEmailNotifications)} onChange={(e) => updateField('configuration', 'enableEmailNotifications', e.target.checked)} />
              Enable platform-wide administrative email notifications
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(settings.configuration.enableAuditLogging)} onChange={(e) => updateField('configuration', 'enableAuditLogging', e.target.checked)} />
              Record all administrative mutations in immutable audit ledger
            </label>
          </div>

          <button type="button" className="pa-btn pa-btn-primary" disabled={saving} onClick={() => handleSaveCategory('configuration')}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      )}
    </div>
  );
}
