import React, { useMemo, useState } from 'react';
import { Button, FormAlert, FormField, Input, Modal, Select, Textarea } from '../shared/ui';
import { formatDateTime, isSafeHttpsUrl } from './scheduleUtils';

function toLocalDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toLocalTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ClassFormModal({
  courses = [],
  existingClasses = [],
  initialData = null,
  rescheduleMode = false,
  onClose,
  onSave,
}) {
  const isEdit = Boolean(initialData?.id);
  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [instructions, setInstructions] = useState(initialData?.instructions || '');
  const [startDate, setStartDate] = useState(toLocalDate(initialData?.startTime));
  const [startTime, setStartTime] = useState(toLocalTime(initialData?.startTime) || '09:00');
  const [endDate, setEndDate] = useState(toLocalDate(initialData?.endTime));
  const [endTime, setEndTime] = useState(toLocalTime(initialData?.endTime) || '10:00');
  const [classType, setClassType] = useState(initialData?.classType || 'ONLINE');
  const [location, setLocation] = useState(initialData?.location || '');
  const [meetingUrl, setMeetingUrl] = useState(initialData?.meetingUrl || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const conflictWarnings = useMemo(() => {
    if (!startDate || !endDate || !startTime || !endTime) return [];
    const s = new Date(`${startDate}T${startTime}`);
    const e = new Date(`${endDate}T${endTime}`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return [];

    return existingClasses.filter((c) => {
      if (c.status !== 'SCHEDULED') return false;
      if (isEdit && c.id === initialData.id) return false;
      const cs = new Date(c.startTime);
      const ce = new Date(c.endTime);
      return cs < e && ce > s;
    });
  }, [startDate, startTime, endDate, endTime, existingClasses, isEdit, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEdit && !courseId) {
      setError('Please select a course for this class.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Class title is required.');
      return;
    }

    if (!startDate || !endDate || !startTime || !endTime) {
      setError('Start date/time and end date/time are required.');
      return;
    }

    const startObj = new Date(`${startDate}T${startTime}`);
    const endObj = new Date(`${endDate}T${endTime}`);
    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime())) {
      setError('Please enter valid start and end dates and times.');
      return;
    }
    if (endObj <= startObj) {
      setError('End date/time must be strictly after start date/time.');
      return;
    }

    const trimmedUrl = meetingUrl.trim();
    if (trimmedUrl && !isSafeHttpsUrl(trimmedUrl)) {
      setError('Meeting link must be a valid https:// URL.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSave({
        ...(isEdit ? {} : { courseId }),
        title: trimmedTitle,
        description: description.trim(),
        instructions: instructions.trim(),
        startTime: startObj.toISOString(),
        endTime: endObj.toISOString(),
        classType,
        location: location.trim(),
        meetingUrl: trimmedUrl || null,
      });

      if (!res?.success) {
        setError(res?.message || 'Failed to save class session.');
        return;
      }
      onClose();
    } catch {
      setError('Unexpected error while saving class session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        rescheduleMode
          ? 'Reschedule Class Session'
          : isEdit
          ? 'Edit Class Session'
          : 'Schedule New Class'
      }
      onClose={submitting ? undefined : onClose}
      closeOnBackdrop={!submitting}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-class-form" variant="primary" loading={submitting}>
            {submitting
              ? 'Saving...'
              : rescheduleMode
              ? 'Save New Schedule'
              : isEdit
              ? 'Save Changes'
              : 'Schedule Class'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      {conflictWarnings.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="warning">
            Schedule overlap with {conflictWarnings.length} existing session
            {conflictWarnings.length !== 1 ? 's' : ''}:{' '}
            <strong>{conflictWarnings[0].title}</strong> ({formatDateTime(conflictWarnings[0].startTime)}).
          </FormAlert>
        </div>
      )}

      <form id="inst-class-form" onSubmit={handleSubmit} className="inst-asg-form">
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

        <FormField label="Class Title" required>
          <Input
            type="text"
            maxLength={255}
            placeholder="e.g. Week 4 Live Architecture Review"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>

        <div className="inst-modal-grid-2">
          <FormField label="Start Date" required>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (!endDate) setEndDate(e.target.value);
              }}
              disabled={submitting}
              required
            />
          </FormField>
          <FormField label="Start Time" required>
            <Input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
          <FormField label="End Date" required>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
          <FormField label="End Time" required>
            <Input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
        </div>

        <div className="inst-modal-grid-2">
          <FormField label="Class Type" required>
            <Select
              value={classType}
              onChange={(e) => setClassType(e.target.value)}
              disabled={submitting}
            >
              <option value="ONLINE">Online</option>
              <option value="OFFLINE">Offline / In-Person</option>
            </Select>
          </FormField>
          <FormField label="Location / Room">
            <Input
              type="text"
              placeholder="e.g. Room 204 or Virtual"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={submitting}
            />
          </FormField>
        </div>

        <FormField label="Meeting Link (https://)" hint="Optional">
          <Input
            type="url"
            placeholder="https://meet.example.com/..."
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
            disabled={submitting}
          />
        </FormField>

        <FormField label="Description">
          <Textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
          />
        </FormField>

        <FormField label="Session Instructions" hint="Optional">
          <Textarea
            rows={2}
            placeholder="Preparation notes, required reading, or joining instructions..."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            disabled={submitting}
          />
        </FormField>
      </form>
    </Modal>
  );
}
