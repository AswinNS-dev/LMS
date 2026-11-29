import React, { useState } from 'react';
import { Bell, Save } from 'lucide-react';

export const NotificationSettingsSection = ({ settings, onSave }) => {
  const [notifications, setNotifications] = useState({
    emailOnEnrollment: settings?.notifications?.emailOnEnrollment ?? true,
    emailOnCourseComplete: settings?.notifications?.emailOnCourseComplete ?? true,
    digestFrequency: settings?.notifications?.digestFrequency || 'Daily',
    urgentBroadcastAlerts: settings?.notifications?.urgentBroadcastAlerts ?? true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ notifications });
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <Bell style={{ width: '20px', height: '20px', color: 'var(--color-warning)' }} />
        <div>
          <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
            Notification & Delivery Preferences
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Configure automated administrative emails, enrollment confirmations, and event digests.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifications.emailOnEnrollment}
              onChange={(e) => setNotifications({ ...notifications, emailOnEnrollment: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-[13px] font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
                Email Confirmation on New Enrollment
              </span>
              <span className="text-[11.5px] block" style={{ color: 'var(--color-text-muted)' }}>
                Send automated onboarding email with schedule details when a learner is enrolled.
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifications.emailOnCourseComplete}
              onChange={(e) => setNotifications({ ...notifications, emailOnCourseComplete: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-[13px] font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
                Course Completion & Certificate Delivery
              </span>
              <span className="text-[11.5px] block" style={{ color: 'var(--color-text-muted)' }}>
                Dispatch certificate download link directly to student upon finishing curriculum requirements.
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifications.urgentBroadcastAlerts}
              onChange={(e) => setNotifications({ ...notifications, urgentBroadcastAlerts: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-[13px] font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
                Allow Urgent High-Priority Broadcast Alerts
              </span>
              <span className="text-[11.5px] block" style={{ color: 'var(--color-text-muted)' }}>
                Deliver emergency maintenance and deadline alerts with prominent portal banners.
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
            <span>Save Notification Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default NotificationSettingsSection;
