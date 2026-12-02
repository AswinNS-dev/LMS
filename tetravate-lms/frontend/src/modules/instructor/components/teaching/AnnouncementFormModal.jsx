import React, { useState } from 'react';
import { Button, FormAlert, FormField, Input, Modal, Select, Textarea } from '../shared/ui';
import { AnnouncementStatusBadge } from './AnnouncementBadges';

export function AnnouncementFormModal({ courses = [], initialData = null, onClose, onSave }) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [content, setContent] = useState(initialData?.content || '');
  const [priority, setPriority] = useState(initialData?.priority || 'NORMAL');
  const [status, setStatus] = useState(initialData?.status || 'DRAFT');
  const [publishedAt, setPublishedAt] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEdit && !courseId) {
      setError('Please select a target course.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Announcement title cannot be blank.');
      return;
    }

    const trimmedContent = content.trim();
    if (!trimmedContent) {
      setError('Announcement content cannot be blank.');
      return;
    }

    let publishedIso;
    if (!isEdit && status === 'PUBLISHED' && publishedAt) {
      const parsed = new Date(publishedAt);
      if (Number.isNaN(parsed.getTime())) {
        setError('Invalid publish date/time.');
        return;
      }
      publishedIso = parsed.toISOString();
    }

    setSubmitting(true);
    try {
      const res = await onSave({
        ...(isEdit ? {} : { courseId, status, publishedAt: publishedIso }),
        title: trimmedTitle,
        content: trimmedContent,
        priority,
      });

      if (!res?.success) {
        setError(res?.message || 'Failed to save announcement.');
        return;
      }
      onClose();
    } catch {
      setError('Unexpected error while saving announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit Announcement' : 'Create Course Announcement'}
      onClose={submitting ? undefined : onClose}
      closeOnBackdrop={!submitting}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-announcement-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Announcement'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      <form id="inst-announcement-form" onSubmit={handleSubmit} className="inst-asg-form">
        {!isEdit ? (
          <FormField
            label="Target Course (Enrolled Learners)"
            required
            hint="Announcements are scoped to active learners in the selected course"
          >
            <Select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              disabled={submitting}
              required
            >
              <option value="">-- Select course --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </FormField>
        ) : (
          <div className="inst-asg-course-readonly">
            <div>
              <span className="inst-asg-readonly-label">Course: </span>
              <span className="inst-asg-readonly-value">{initialData.courseTitle}</span>
            </div>
            <AnnouncementStatusBadge status={initialData.status} />
          </div>
        )}

        <FormField label="Title" required>
          <Input
            type="text"
            maxLength={255}
            placeholder="e.g. Week 5 Project Submission Reminder"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>

        <div className="inst-modal-grid-2">
          <FormField label="Priority">
            <Select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              disabled={submitting}
            >
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </FormField>
          {!isEdit && (
            <FormField label="Publication State">
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={submitting}
              >
                <option value="DRAFT">Save as Draft</option>
                <option value="PUBLISHED">Publish Immediately</option>
              </Select>
            </FormField>
          )}
        </div>

        {!isEdit && status === 'PUBLISHED' && (
          <FormField
            label="Publish Timestamp Override"
            hint="Optional; defaults to current time. Note: published announcements become visible immediately."
          >
            <Input
              type="datetime-local"
              value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)}
              disabled={submitting}
            />
          </FormField>
        )}

        <FormField label="Announcement Content" required>
          <Textarea
            rows={5}
            maxLength={10000}
            placeholder="Write clear details for your enrolled learners..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>
      </form>
    </Modal>
  );
}
