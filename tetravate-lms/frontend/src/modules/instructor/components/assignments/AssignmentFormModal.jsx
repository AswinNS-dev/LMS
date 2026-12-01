import React, { useState } from 'react';
import { Button, FormAlert, FormField, Input, Modal, Select, Textarea } from '../shared/ui';
import { isSafeHttpUrl, toLocalDateTimeInput } from './assignmentUtils';

export function AssignmentFormModal({ courses = [], initialData = null, onClose, onSave }) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [instructions, setInstructions] = useState(initialData?.instructions || '');
  const [maxMarks, setMaxMarks] = useState(initialData?.maxMarks ?? 100);
  const [dueDate, setDueDate] = useState(toLocalDateTimeInput(initialData?.dueDate));
  const [attachmentUrl, setAttachmentUrl] = useState(initialData?.attachmentUrl || '');
  const [attachmentName, setAttachmentName] = useState(initialData?.attachmentName || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEdit && !courseId) {
      setError('Please select a course for this assignment.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Assignment title is required.');
      return;
    }

    const numericMarks = Number(maxMarks);
    if (!Number.isFinite(numericMarks) || numericMarks <= 0) {
      setError('Maximum marks must be a positive number.');
      return;
    }

    const parsedDue = dueDate ? new Date(dueDate) : null;
    if (!parsedDue || Number.isNaN(parsedDue.getTime())) {
      setError('Please enter a valid due date and time.');
      return;
    }

    const trimmedAttachmentUrl = attachmentUrl.trim();
    if (trimmedAttachmentUrl && !isSafeHttpUrl(trimmedAttachmentUrl)) {
      setError('Reference attachment URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSave({
        ...(isEdit ? {} : { courseId }),
        title: trimmedTitle,
        description: description.trim(),
        instructions: instructions.trim(),
        maxMarks: numericMarks,
        dueDate: parsedDue.toISOString(),
        attachmentUrl: trimmedAttachmentUrl || null,
        attachmentName: attachmentName.trim() || null,
      });

      if (!res?.success) {
        setError(res?.message || 'Failed to save assignment.');
        return;
      }
      onClose();
    } catch {
      setError('Unexpected error while saving assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit Assignment' : 'Create Assignment'}
      onClose={submitting ? undefined : onClose}
      closeOnBackdrop={!submitting}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-assignment-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Assignment'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      <form id="inst-assignment-form" onSubmit={handleSubmit} className="inst-asg-form">
        {!isEdit ? (
          <FormField label="Course" required>
            <Select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              disabled={submitting}
              required
            >
              <option value="">-- Select a course --</option>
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

        <FormField label="Title" required>
          <Input
            type="text"
            maxLength={255}
            placeholder="e.g. REST API Security Lab"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>

        <FormField label="Description">
          <Textarea
            rows={2}
            placeholder="Brief overview for learners..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
          />
        </FormField>

        <FormField label="Instructions" hint="Required before publishing to learners">
          <Textarea
            rows={3}
            placeholder="Deliverables, grading expectations, and submission format..."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            disabled={submitting}
          />
        </FormField>

        <div className="inst-modal-grid-2">
          <FormField label="Maximum Marks" required>
            <Input
              type="number"
              min="1"
              step="0.5"
              value={maxMarks}
              onChange={(e) => setMaxMarks(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
          <FormField label="Due Date" required>
            <Input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
        </div>

        <div className="inst-modal-grid-2">
          <FormField label="Reference Attachment URL" hint="Optional (http/https)">
            <Input
              type="url"
              placeholder="https://..."
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Attachment Label" hint="Optional">
            <Input
              type="text"
              placeholder="e.g. Grading Rubric.pdf"
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              disabled={submitting}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
