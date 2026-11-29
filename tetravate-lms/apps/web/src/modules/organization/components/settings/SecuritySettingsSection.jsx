import React, { useState } from 'react';
import { ShieldCheck, Save } from 'lucide-react';

export const SecuritySettingsSection = ({ settings, onSave }) => {
  const [security, setSecurity] = useState({
    require2FA: settings?.security?.require2FA ?? true,
    passwordExpirationDays: settings?.security?.passwordExpirationDays || 90,
    sessionTimeoutMinutes: settings?.security?.sessionTimeoutMinutes || 60,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ security });
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <ShieldCheck style={{ width: '20px', height: '20px', color: 'var(--color-success)' }} />
        <div>
          <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
            Security & Authentication Policies
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Enterprise password requirements, session boundaries, and 2FA enforcement.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Password Rotation Cycle (Days)</label>
            <input
              type="number"
              min={30}
              max={365}
              value={security.passwordExpirationDays}
              onChange={(e) => setSecurity({ ...security, passwordExpirationDays: parseInt(e.target.value, 10) || 90 })}
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="form-label">Idle Session Inactivity Timeout (Minutes)</label>
            <input
              type="number"
              min={15}
              max={240}
              value={security.sessionTimeoutMinutes}
              onChange={(e) => setSecurity({ ...security, sessionTimeoutMinutes: parseInt(e.target.value, 10) || 60 })}
              className="input-field font-mono"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={security.require2FA}
              onChange={(e) => setSecurity({ ...security, require2FA: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-[13px] font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
                Enforce Two-Factor Authentication (2FA) for All Organization Users
              </span>
              <span className="text-[11.5px] block" style={{ color: 'var(--color-text-muted)' }}>
                Mandates TOTP authenticator verification upon login for administrators and faculty.
              </span>
            </div>
          </label>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Security Policies</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default SecuritySettingsSection;
