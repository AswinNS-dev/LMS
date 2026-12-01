import React, { useState } from 'react';
import { Modal, FormField, Input, Select, Textarea, FormAlert, Button } from '../shared/ui';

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
    setSubmitting(true);
    const res = await onSave({
      ...(isEdit ? {} : { courseId, status, publishedAt: publishedAt || undefined }),
      title,
      content,
      priority,
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to save announcement');
      return;
    }
    onClose();
  };

  return (
    <Modal
      title={isEdit ? 'Edit Announcement' : 'Create Course Announcement'}
      onClose={onClose}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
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

      <form
        id="inst-announcement-form"
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
      >
        {!isEdit && (
          <FormField label="Course" required>
            <Select value={courseId} onChange={(e) => setCourseId(e.target.value)} required>
              <option value="">-- Select course --</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </FormField>
        )}

        <FormField label="Title" required>
          <Input
            type="text"
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </FormField>

        <div className="inst-modal-grid-2">
          <FormField label="Priority">
            <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </FormField>
          {!isEdit && (
            <FormField label="Initial Status">
              <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="DRAFT">Save as Draft</option>
                <option value="PUBLISHED">Publish Now</option>
              </Select>
            </FormField>
          )}
        </div>

        {!isEdit && status === 'PUBLISHED' && (
          <FormField label="Publish Date/Time" hint="Optional">
            <Input
              type="datetime-local"
              value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)}
            />
          </FormField>
        )}

        <FormField label="Content" required>
          <Textarea
            rows={5}
            maxLength={10000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
        </FormField>
      </form>
    </Modal>
  );
}
