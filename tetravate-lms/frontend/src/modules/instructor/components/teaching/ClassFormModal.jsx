import React, { useState } from 'react';
import { Modal, FormField, Input, Select, Textarea, FormAlert, Button } from '../shared/ui';

function toLocalDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toLocalTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ClassFormModal({ courses = [], initialData = null, onClose, onSave }) {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!startDate || !endDate || !startTime || !endTime) {
      setError('Start date/time and end date/time are required');
      return;
    }

    const startIso = new Date(`${startDate}T${startTime}`).toISOString();
    const endIso = new Date(`${endDate}T${endTime}`).toISOString();

    setSubmitting(true);
    const res = await onSave({
      ...(isEdit ? {} : { courseId }),
      title,
      description,
      instructions,
      startTime: startIso,
      endTime: endIso,
      classType,
      location,
      meetingUrl: meetingUrl.trim() || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.message || 'Failed to save class');
      return;
    }
    onClose();
  };

  return (
    <Modal
      title={isEdit ? 'Edit Class Session' : 'Schedule New Class'}
      onClose={onClose}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="inst-class-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Schedule Class'}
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
        id="inst-class-form"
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

        <FormField label="Class Title" required>
          <Input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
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
              required
            />
          </FormField>
          <FormField label="Start Time" required>
            <Input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </FormField>
          <FormField label="End Date" required>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </FormField>
          <FormField label="End Time" required>
            <Input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </FormField>
        </div>

        <div className="inst-modal-grid-2">
          <FormField label="Class Type" required>
            <Select value={classType} onChange={(e) => setClassType(e.target.value)}>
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
            />
          </FormField>
        </div>

        <FormField label="Meeting Link (https://)">
          <Input
            type="url"
            placeholder="https://meet.example.com/..."
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
          />
        </FormField>

        <FormField label="Description">
          <Textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>

        <FormField label="Meeting Instructions" hint="Optional">
          <Textarea
            rows={2}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </FormField>
      </form>
    </Modal>
  );
}
