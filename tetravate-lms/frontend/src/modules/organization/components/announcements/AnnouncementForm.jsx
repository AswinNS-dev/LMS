import React, { useState, useEffect, useMemo } from 'react';
import {
  Send,
  Eye,
  Save,
  CalendarClock,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  Clock,
  FileEdit,
  X,
} from 'lucide-react';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_TYPES,
  ANNOUNCEMENT_PRIORITIES,
} from '../../constants/organizationConstants';

const getDefaultScheduleDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

const INITIAL_FORM = {
  subject: '',
  message: '',
  audience: ANNOUNCEMENT_AUDIENCES[0],
  type: ANNOUNCEMENT_TYPES[0],
  priority: 'Normal',
  publishOption: 'immediately',
  scheduledDate: getDefaultScheduleDate(),
  scheduledTime: '09:00',
};

export const AnnouncementForm = ({
  onSubmitAnnouncement,
  onPreview,
  editingAnnouncement = null,
  onCancelEdit,
  courses = [],
  batches = [],
  subjectInputRef,
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(editingAnnouncement);

  // Sync form when entering/exiting edit mode
  useEffect(() => {
    if (editingAnnouncement) {
      const nextOption =
        editingAnnouncement._forceSchedule
          ? 'scheduled'
          : editingAnnouncement.status === 'Scheduled'
            ? 'scheduled'
            : editingAnnouncement.status === 'Draft'
              ? 'draft'
              : 'immediately';

      setFormData({
        subject: editingAnnouncement.subject || '',
        message: editingAnnouncement.message || '',
        audience: editingAnnouncement.audience || ANNOUNCEMENT_AUDIENCES[0],
        type: editingAnnouncement.type || ANNOUNCEMENT_TYPES[0],
        priority:
          ANNOUNCEMENT_PRIORITIES.includes(editingAnnouncement.priority)
            ? editingAnnouncement.priority
            : 'Normal',
        publishOption: nextOption,
        scheduledDate: editingAnnouncement.scheduledDate || getDefaultScheduleDate(),
        scheduledTime: editingAnnouncement.scheduledTime || '09:00',
      });
      setFieldErrors({});
      setFormError('');
    }
  }, [editingAnnouncement]);

  // Audience groups: base groups + real organization courses & batches
  const audienceGroups = useMemo(() => {
    const core = [
      'All Organization Users',
      'All Learners',
      'All Instructors',
    ];
    const courseTargets = courses
      .filter((c) => c.status !== 'Archived')
      .map((c) => `${c.code}: ${c.title} Learners`);
    const batchTargets = batches
      .filter((b) => b.status !== 'Completed' && b.status !== 'Cancelled')
      .map((b) => `${b.name} (${b.batchId || b.id})`);

    const legacyTargets = ANNOUNCEMENT_AUDIENCES.filter(
      (a) => !core.includes(a)
    );

    // Ensure currently selected/editing audience is always selectable
    const allKnown = new Set([...core, ...courseTargets, ...batchTargets, ...legacyTargets]);
    const custom =
      formData.audience && !allKnown.has(formData.audience)
        ? [formData.audience]
        : [];

    return {
      core: [...core, ...custom],
      cohorts: [...new Set([...batchTargets, ...courseTargets, ...legacyTargets])],
    };
  }, [courses, batches, formData.audience]);

  const handleReset = () => {
    setFormData({
      ...INITIAL_FORM,
      scheduledDate: getDefaultScheduleDate(),
    });
    setFieldErrors({});
    setFormError('');
    if (isEditing && onCancelEdit) {
      onCancelEdit();
    }
  };

  const validate = (targetMode) => {
    const errors = {};
    if (!formData.subject.trim()) {
      errors.subject = 'Subject headline is required.';
    } else if (formData.subject.trim().length < 4) {
      errors.subject = 'Subject headline must be at least 4 characters.';
    }

    if (!formData.message.trim()) {
      errors.message = 'Announcement content is required.';
    } else if (formData.message.trim().length < 10) {
      errors.message = 'Please enter at least 10 characters of announcement details.';
    }

    if (targetMode === 'scheduled') {
      if (!formData.scheduledDate) {
        errors.scheduledDate = 'Select a delivery date.';
      }
      if (!formData.scheduledTime) {
        errors.scheduledTime = 'Select a delivery time.';
      }
      if (formData.scheduledDate && formData.scheduledTime) {
        const scheduledAt = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
        if (Number.isNaN(scheduledAt.getTime())) {
          errors.scheduledDate = 'Invalid schedule date or time.';
        } else if (scheduledAt.getTime() <= Date.now()) {
          errors.scheduledDate = 'Scheduled delivery must be in the future.';
        }
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError('Please resolve the highlighted fields before continuing.');
      return false;
    }
    setFormError('');
    return true;
  };

  const executeSubmission = async (targetMode) => {
    if (submitting) return;
    if (!validate(targetMode)) return;

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        publishOption: targetMode,
        status:
          targetMode === 'draft'
            ? 'Draft'
            : targetMode === 'scheduled'
              ? 'Scheduled'
              : 'Published',
      };
      await Promise.resolve(onSubmitAnnouncement(payload, editingAnnouncement?.id || null));
      setFormData({
        ...INITIAL_FORM,
        scheduledDate: getDefaultScheduleDate(),
      });
      setFieldErrors({});
      setFormError('');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimarySubmit = (e) => {
    e.preventDefault();
    executeSubmission(formData.publishOption);
  };

  const handleSaveDraftClick = () => {
    executeSubmission('draft');
  };

  const handlePreviewClick = () => {
    const errors = {};
    if (!formData.subject.trim()) {
      errors.subject = 'Enter a subject headline to preview.';
    }
    if (!formData.message.trim()) {
      errors.message = 'Enter announcement content to preview.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setFormError('Please provide both subject and content before previewing.');
      return;
    }
    setFormError('');
    onPreview({ ...formData });
  };

  const updateField = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
    if (formError) setFormError('');
  };

  const primaryButtonLabel = () => {
    if (submitting) {
      if (formData.publishOption === 'draft') return 'Saving Draft...';
      if (formData.publishOption === 'scheduled') return 'Scheduling...';
      return 'Publishing...';
    }
    if (formData.publishOption === 'draft') {
      return isEditing ? 'Update Draft' : 'Save as Draft';
    }
    if (formData.publishOption === 'scheduled') {
      return isEditing ? 'Update Schedule' : 'Schedule Announcement';
    }
    return isEditing ? 'Publish Announcement' : 'Publish Announcement';
  };

  return (
    <section className="org-ann-panel" aria-label="Announcement Composer">
      {/* Panel Header */}
      <div className="org-ann-panel-header">
        <div className="org-ann-panel-title-wrap">
          <div className="org-ann-panel-icon" aria-hidden="true">
            {isEditing ? <FileEdit className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="org-ann-panel-heading">
              {isEditing ? 'Edit Announcement' : 'Create Announcement'}
            </h2>
            <p className="org-ann-panel-sub">
              {isEditing
                ? 'Modify notice details, audience, or delivery schedule.'
                : 'Share important updates with selected audiences.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="org-ann-icon-action"
          title={isEditing ? 'Cancel editing and reset' : 'Reset form'}
          aria-label={isEditing ? 'Cancel editing and reset' : 'Reset form'}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Edit Mode Context Banner */}
      {isEditing && (
        <div className="org-ann-edit-banner mb-4">
          <span className="truncate">
            Editing {editingAnnouncement.status} notice ({editingAnnouncement.id})
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="org-ann-btn org-ann-btn-sm btn-secondary"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel Edit</span>
          </button>
        </div>
      )}

      <form onSubmit={handlePrimarySubmit} className="org-ann-form" noValidate>
        {/* Section A: Announcement Content */}
        <div className="org-ann-section org-ann-section-grow">
          <div className="org-ann-section-label">Announcement Content</div>

          <div>
            <div className="org-ann-label-row">
              <label htmlFor="ann-subject" className="form-label">
                Subject Headline *
              </label>
              <span
                className={`org-ann-char-count ${
                  formData.subject.length >= 85 ? 'near-limit' : ''
                }`}
              >
                {formData.subject.length}/100
              </span>
            </div>
            <input
              ref={subjectInputRef}
              id="ann-subject"
              type="text"
              maxLength={100}
              value={formData.subject}
              onChange={(e) => updateField('subject', e.target.value)}
              placeholder="e.g. Autumn Cohort Lab Sandbox Maintenance Window"
              className={`input-field ${fieldErrors.subject ? 'has-error' : ''}`}
              disabled={submitting}
            />
            {fieldErrors.subject && (
              <span className="org-ann-field-error">{fieldErrors.subject}</span>
            )}
          </div>

          <div className="org-ann-textarea-field">
            <div className="org-ann-label-row">
              <label htmlFor="ann-message" className="form-label">
                Announcement Content *
              </label>
              <span
                className={`org-ann-char-count ${
                  formData.message.length >= 430 ? 'near-limit' : ''
                }`}
              >
                {formData.message.length}/500
              </span>
            </div>
            <textarea
              id="ann-message"
              rows={4}
              maxLength={500}
              value={formData.message}
              onChange={(e) => updateField('message', e.target.value)}
              placeholder="Write clear, actionable details for the selected audience..."
              className={`input-field org-ann-textarea ${fieldErrors.message ? 'has-error' : ''}`}
              disabled={submitting}
            />
            {fieldErrors.message && (
              <span className="org-ann-field-error">{fieldErrors.message}</span>
            )}
          </div>
        </div>

        {/* Section B: Audience & Classification */}
        <div className="org-ann-section">
          <div className="org-ann-section-label">Audience &amp; Classification</div>

          <div>
            <label htmlFor="ann-audience" className="form-label">
              Target Audience *
            </label>
            <select
              id="ann-audience"
              value={formData.audience}
              onChange={(e) => updateField('audience', e.target.value)}
              className="input-field cursor-pointer"
              disabled={submitting}
            >
              <optgroup label="Organization Groups">
                {audienceGroups.core.map((aud) => (
                  <option key={aud} value={aud}>
                    {aud}
                  </option>
                ))}
              </optgroup>
              {audienceGroups.cohorts.length > 0 && (
                <optgroup label="Courses & Active Batches">
                  {audienceGroups.cohorts.map((aud) => (
                    <option key={aud} value={aud}>
                      {aud}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="org-ann-row-2">
            <div>
              <label htmlFor="ann-type" className="form-label">
                Notice Type *
              </label>
              <select
                id="ann-type"
                value={formData.type}
                onChange={(e) => updateField('type', e.target.value)}
                className="input-field cursor-pointer"
                disabled={submitting}
              >
                {ANNOUNCEMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ann-priority" className="form-label">
                Priority
              </label>
              <select
                id="ann-priority"
                value={formData.priority}
                onChange={(e) => updateField('priority', e.target.value)}
                className="input-field cursor-pointer"
                disabled={submitting}
              >
                {ANNOUNCEMENT_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section C: Delivery Schedule */}
        <div className="org-ann-section">
          <div className="org-ann-section-label">Delivery Schedule</div>

          <div className="org-ann-delivery-grid" role="radiogroup" aria-label="Delivery options">
            {[
              { id: 'immediately', label: 'Publish Immediately', icon: Send },
              { id: 'scheduled', label: 'Schedule for Later', icon: CalendarClock },
              { id: 'draft', label: 'Save as Draft', icon: Save },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = formData.publishOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateField('publishOption', opt.id)}
                  className={`org-ann-delivery-btn ${active ? 'active' : ''}`}
                  disabled={submitting}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {formData.publishOption === 'scheduled' && (
            <div className="org-ann-schedule-box">
              <div>
                <label htmlFor="ann-sched-date" className="form-label">
                  Publish Date *
                </label>
                <input
                  id="ann-sched-date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={formData.scheduledDate}
                  onChange={(e) => updateField('scheduledDate', e.target.value)}
                  className={`input-field ${fieldErrors.scheduledDate ? 'has-error' : ''}`}
                  disabled={submitting}
                />
                {fieldErrors.scheduledDate && (
                  <span className="org-ann-field-error">{fieldErrors.scheduledDate}</span>
                )}
              </div>

              <div>
                <label htmlFor="ann-sched-time" className="form-label">
                  Publish Time *
                </label>
                <input
                  id="ann-sched-time"
                  type="time"
                  value={formData.scheduledTime}
                  onChange={(e) => updateField('scheduledTime', e.target.value)}
                  className={`input-field ${fieldErrors.scheduledTime ? 'has-error' : ''}`}
                  disabled={submitting}
                />
                {fieldErrors.scheduledTime && (
                  <span className="org-ann-field-error">{fieldErrors.scheduledTime}</span>
                )}
              </div>
            </div>
          )}

          {formData.publishOption === 'draft' && (
            <div className="org-ann-draft-hint">
              Draft announcements remain private to Organization Admins until published or scheduled.
            </div>
          )}
        </div>

        {/* Form Error Banner */}
        {formError && (
          <div className="org-ann-error-banner" role="alert">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Section D: Form Actions */}
        <div className="org-ann-form-actions">
          <div className="org-ann-form-actions-secondary">
            {formData.publishOption !== 'draft' && (
              <button
                type="button"
                onClick={handleSaveDraftClick}
                disabled={submitting}
                className="btn-secondary org-ann-btn"
              >
                <Save className="w-4 h-4" />
                <span>Save Draft</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePreviewClick}
              disabled={submitting}
              className="btn-secondary org-ann-btn"
            >
              <Eye className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
              <span>Preview</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary org-ann-btn"
          >
            {formData.publishOption === 'scheduled' ? (
              <Clock className="w-4 h-4" />
            ) : formData.publishOption === 'draft' ? (
              <Save className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>{primaryButtonLabel()}</span>
          </button>
        </div>
      </form>
    </section>
  );
};

export default AnnouncementForm;
