import React, { useState } from 'react';
import { Send, Eye, RotateCcw, AlertTriangle, Sparkles } from 'lucide-react';
import { ANNOUNCEMENT_AUDIENCES, ANNOUNCEMENT_TYPES } from '../../constants/organizationConstants';

export const AnnouncementForm = ({ onBroadcast, onPreview }) => {
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    audience: ANNOUNCEMENT_AUDIENCES[0],
    type: ANNOUNCEMENT_TYPES[0],
    priority: 'Normal',
    publishOption: 'immediately',
  });
  const [error, setError] = useState('');

  const handleReset = () => {
    setFormData({
      subject: '',
      message: '',
      audience: ANNOUNCEMENT_AUDIENCES[0],
      type: ANNOUNCEMENT_TYPES[0],
      priority: 'Normal',
      publishOption: 'immediately',
    });
    setError('');
  };

  const handleBroadcast = (e) => {
    e.preventDefault();
    if (!formData.subject.trim()) {
      setError('Please provide an announcement subject line');
      return;
    }
    if (!formData.message.trim()) {
      setError('Please provide the announcement message content');
      return;
    }
    setError('');
    onBroadcast(formData);
    handleReset();
  };

  const handlePreviewClick = () => {
    if (!formData.subject.trim()) {
      setError('Please provide a subject line before previewing');
      return;
    }
    setError('');
    onPreview(formData);
  };

  return (
    <div className="surface-card rounded-2xl p-5 space-y-4">
      {/* Form Header */}
      <div className="pb-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
        <div>
          <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
            Compose Organization Broadcast
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Deliver updates, exam deadlines, and curriculum notices to targeted user groups
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          title="Reset Form"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <form onSubmit={handleBroadcast} className="space-y-3.5 text-left">
        {/* Subject Headline */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="form-label mb-0">Subject Headline *</label>
            <span className="text-[11px] font-mono text-slate-400">
              {formData.subject.length}/100
            </span>
          </div>
          <input
            type="text"
            maxLength={100}
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="e.g. Autumn Cohort Lab Sandbox Maintenance Window"
            className="input-field"
          />
        </div>

        {/* Announcement Content */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="form-label mb-0">Announcement Content *</label>
            <span className="text-[11px] font-mono text-slate-400">
              {formData.message.length}/500
            </span>
          </div>
          <textarea
            rows={4}
            maxLength={500}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="Write clear, actionable details for the selected audience..."
            className="input-field resize-none font-sans"
            style={{ fontFamily: 'inherit' }}
          />
        </div>

        {/* Target Audience (Full Width) */}
        <div>
          <label className="form-label">Target Audience *</label>
          <select
            value={formData.audience}
            onChange={(e) => setFormData({ ...formData, audience: e.target.value })}
            className="input-field cursor-pointer font-medium"
          >
            {ANNOUNCEMENT_AUDIENCES.map((aud) => (
              <option key={aud} value={aud}>{aud}</option>
            ))}
          </select>
        </div>

        {/* Notice Type & Priority Level (2 cols) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="form-label">Notice Type *</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="input-field cursor-pointer font-medium"
            >
              {ANNOUNCEMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Priority Level</label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              className="input-field cursor-pointer font-medium"
            >
              <option value="Normal">Normal Priority</option>
              <option value="High">High Priority (Urgent)</option>
              <option value="Low">Low Priority (Info)</option>
            </select>
          </div>
        </div>

        {/* Delivery Schedule */}
        <div>
          <label className="form-label">Delivery Schedule</label>
          <select
            value={formData.publishOption}
            onChange={(e) => setFormData({ ...formData, publishOption: e.target.value })}
            className="input-field cursor-pointer font-medium"
          >
            <option value="immediately">Publish Immediately</option>
            <option value="scheduled">Schedule for Next Window</option>
            <option value="draft">Save as Draft</option>
          </select>
        </div>

        {/* Error Notice */}
        {error && (
          <div
            className="p-2.5 rounded-xl border text-[12px] flex items-center gap-2"
            style={{
              backgroundColor: 'var(--color-error-soft)',
              borderColor: 'var(--color-error-border)',
              color: 'var(--color-error)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handlePreviewClick}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Eye style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Preview Notice</span>
          </button>
          <button
            type="submit"
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Send style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            <span>{formData.publishOption === 'draft' ? 'Save Draft' : formData.publishOption === 'scheduled' ? 'Schedule Broadcast' : 'Broadcast Now'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AnnouncementForm;
