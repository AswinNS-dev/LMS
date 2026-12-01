import React, { useState } from 'react';
import { Modal, FormField, Input, Select, Textarea, FormAlert, Button } from '../shared/ui';

const LEVEL_OPTIONS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

export function CourseFormModal({ course, onClose, onSave }) {
  const [title, setTitle] = useState(course?.title || '');
  const [description, setDescription] = useState(course?.description || '');
  const [category, setCategory] = useState(course?.category || 'General');
  const [duration, setDuration] = useState(course?.duration || '4 Weeks');
  const [level, setLevel] = useState(course?.level || 'Beginner');
  const [thumbnailUrl, setThumbnailUrl] = useState(course?.thumbnailUrl || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Course title is required.');
      return;
    }
    if (thumbnailUrl.trim()) {
      try {
        const parsed = new URL(thumbnailUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('Thumbnail URL must start with http:// or https://');
          return;
        }
      } catch {
        setError('Please enter a valid thumbnail URL.');
        return;
      }
    }

    setSubmitting(true);
    const res = await onSave({
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'General',
      duration: duration.trim() || 'Self-paced',
      level: level.trim() || 'Beginner',
      thumbnailUrl: thumbnailUrl.trim() || null,
    });
    setSubmitting(false);

    if (!res?.success) {
      setError(res?.message || 'Failed to update course details');
      return;
    }
    onClose();
  };

  return (
    <Modal
      title="Edit Course Details"
      onClose={onClose}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-course-edit-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : 'Save Changes'}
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
        id="inst-course-edit-form"
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
      >
        <FormField label="Course Title" required>
          <Input
            type="text"
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Full Stack Web Engineering"
            required
          />
        </FormField>

        <FormField label="Description">
          <Textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize learning outcomes, prerequisites, and key topics..."
          />
        </FormField>

        <div className="inst-modal-grid-3">
          <FormField label="Category">
            <Input
              type="text"
              maxLength={100}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Software Engineering"
            />
          </FormField>
          <FormField label="Difficulty Level">
            <Select value={level} onChange={(e) => setLevel(e.target.value)}>
              {!LEVEL_OPTIONS.includes(level) && level && (
                <option value={level}>{level}</option>
              )}
              {LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Duration">
            <Input
              type="text"
              maxLength={50}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 6 Weeks"
            />
          </FormField>
        </div>

        <FormField
          label="Course Thumbnail URL"
          hint="Optional http:// or https:// image URL. Leave blank to use the default monogram card header."
        >
          <Input
            type="url"
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="https://..."
          />
        </FormField>
      </form>
    </Modal>
  );
}
