import React, { useState } from 'react';
import { Button, FormAlert, FormField, Input, Modal, Select, Textarea } from '../shared/ui';
import { toLocalDateTimeInput } from './assessmentUtils';

export function QuizFormModal({ courses = [], initialData = null, onClose, onSave }) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [durationMinutes, setDurationMinutes] = useState(initialData?.durationMinutes ?? 30);
  const [passingPercentage, setPassingPercentage] = useState(initialData?.passingPercentage ?? 50);
  const [maxAttempts, setMaxAttempts] = useState(initialData?.maxAttempts ?? 1);
  const [availableFrom, setAvailableFrom] = useState(toLocalDateTimeInput(initialData?.availableFrom));
  const [availableUntil, setAvailableUntil] = useState(toLocalDateTimeInput(initialData?.availableUntil));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEdit && !courseId) {
      setError('Please select a course for this quiz.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Quiz title is required.');
      return;
    }

    const numericDuration = Number(durationMinutes);
    if (!Number.isInteger(numericDuration) || numericDuration <= 0) {
      setError('Duration must be a positive whole number of minutes.');
      return;
    }

    const numericPassing = Number(passingPercentage);
    if (
      String(passingPercentage).trim() === '' ||
      !Number.isFinite(numericPassing) ||
      numericPassing < 0 ||
      numericPassing > 100
    ) {
      setError('Passing percentage must be between 0 and 100.');
      return;
    }

    const numericAttempts = Number(maxAttempts);
    if (!Number.isInteger(numericAttempts) || numericAttempts < 1) {
      setError('Maximum attempts must be at least 1.');
      return;
    }

    const parsedFrom = availableFrom ? new Date(availableFrom) : null;
    const parsedUntil = availableUntil ? new Date(availableUntil) : null;
    if (parsedFrom && Number.isNaN(parsedFrom.getTime())) {
      setError('Availability start date/time is invalid.');
      return;
    }
    if (parsedUntil && Number.isNaN(parsedUntil.getTime())) {
      setError('Availability end date/time is invalid.');
      return;
    }
    if (parsedFrom && parsedUntil && parsedUntil <= parsedFrom) {
      setError('Availability end date/time must be after start date/time.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSave({
        ...(isEdit ? {} : { courseId }),
        title: trimmedTitle,
        description: description.trim(),
        durationMinutes: numericDuration,
        passingPercentage: numericPassing,
        maxAttempts: numericAttempts,
        availableFrom: parsedFrom ? parsedFrom.toISOString() : null,
        availableUntil: parsedUntil ? parsedUntil.toISOString() : null,
      });

      if (!res?.success) {
        setError(res?.message || 'Failed to save quiz.');
        return;
      }
      onClose();
    } catch {
      setError('Unexpected error while saving quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit Quiz Settings' : 'Create Quiz'}
      onClose={submitting ? undefined : onClose}
      closeOnBackdrop={!submitting}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-quiz-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Quiz'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      <form id="inst-quiz-form" onSubmit={handleSubmit} className="inst-asg-form">
        {!isEdit ? (
          <FormField label="Course" required>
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
          initialData?.courseTitle && (
            <div className="inst-asg-course-readonly">
              <span className="inst-asg-readonly-label">Course</span>
              <span className="inst-asg-readonly-value">{initialData.courseTitle}</span>
            </div>
          )
        )}

        <FormField label="Quiz Title" required>
          <Input
            type="text"
            maxLength={255}
            placeholder="e.g. Module 2 Architecture Checkpoint"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>

        <FormField label="Description">
          <Textarea
            rows={2}
            placeholder="Scope, topics covered, and assessment notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
          />
        </FormField>

        <div className="inst-modal-grid-3">
          <FormField label="Duration (mins)" required>
            <Input
              type="number"
              min="1"
              step="1"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
          <FormField label="Passing (%)" required>
            <Input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={passingPercentage}
              onChange={(e) => setPassingPercentage(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
          <FormField label="Max Attempts" required>
            <Input
              type="number"
              min="1"
              step="1"
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
        </div>

        <div className="inst-modal-grid-2">
          <FormField label="Available From" hint="Optional">
            <Input
              type="datetime-local"
              value={availableFrom}
              onChange={(e) => setAvailableFrom(e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Available Until" hint="Optional">
            <Input
              type="datetime-local"
              value={availableUntil}
              onChange={(e) => setAvailableUntil(e.target.value)}
              disabled={submitting}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
