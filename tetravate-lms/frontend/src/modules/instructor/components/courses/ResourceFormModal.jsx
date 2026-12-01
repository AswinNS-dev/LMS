import React, { useState } from 'react';
import { Modal, FormField, Input, Select, FormAlert, Button } from '../shared/ui';

export const RESOURCE_TYPES = [
  { value: 'PDF', label: 'PDF Document' },
  { value: 'PRESENTATION', label: 'Presentation' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'EXTERNAL_URL', label: 'External URL' },
  { value: 'DOWNLOADABLE', label: 'Downloadable Resource' },
];

export function ResourceFormModal({
  lessonTitle = '',
  initialData = null,
  onClose,
  onSave,
}) {
  const isEdit = Boolean(initialData?.id);
  const [title, setTitle] = useState(initialData?.title || '');
  const [resourceType, setResourceType] = useState(initialData?.resourceType || 'EXTERNAL_URL');
  const [resourceUrl, setResourceUrl] = useState(initialData?.resourceUrl || '');
  const [fileName, setFileName] = useState(initialData?.fileName || '');
  const [isPublished, setIsPublished] = useState(
    typeof initialData?.isPublished === 'boolean' ? initialData.isPublished : true
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Resource title is required.');
      return;
    }
    try {
      const parsed = new URL(resourceUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('Resource URL must use http:// or https://');
        return;
      }
    } catch {
      setError('Please enter a valid http:// or https:// resource URL.');
      return;
    }

    setSubmitting(true);
    const res = await onSave({
      title: title.trim(),
      resourceType,
      resourceUrl: resourceUrl.trim(),
      fileName: fileName.trim() || null,
      isPublished,
    });
    setSubmitting(false);

    if (!res?.success) {
      setError(res?.message || 'Failed to save learning resource');
      return;
    }
    onClose();
  };

  return (
    <Modal
      title={isEdit ? 'Edit Learning Resource' : 'Add Learning Resource'}
      onClose={onClose}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-resource-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Resource'}
          </Button>
        </>
      }
    >
      {lessonTitle && (
        <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginBottom: '0.85rem' }}>
          Lesson: <strong style={{ color: 'var(--color-text-primary)' }}>{lessonTitle}</strong>
        </p>
      )}

      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      <form
        id="inst-resource-form"
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
      >
        <FormField label="Resource Title" required>
          <Input
            type="text"
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Week 1 Architecture Slides"
            required
          />
        </FormField>

        <div className="inst-modal-grid-2">
          <FormField label="Resource Type" required>
            <Select value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
              {RESOURCE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Display File Name" hint="Optional metadata">
            <Input
              type="text"
              maxLength={255}
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="e.g. slides-week-1.pdf"
            />
          </FormField>
        </div>

        <FormField
          label="Resource URL"
          required
          hint="External http:// or https:// link (direct binary file upload is not yet enabled)."
        >
          <Input
            type="url"
            value={resourceUrl}
            onChange={(e) => setResourceUrl(e.target.value)}
            placeholder="https://..."
            required
          />
        </FormField>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '13px',
            color: 'var(--color-text-body)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
          />
          <span>Visible to enrolled learners (Published)</span>
        </label>
      </form>
    </Modal>
  );
}
