import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, Users, Save } from 'lucide-react';
import { Modal } from '../common/Modal';
import {
  CALENDAR_CATEGORIES,
  CALENDAR_AUDIENCES,
  toIsoDate,
} from '../../data/academicCalendarMockData';

const createEmptyForm = (defaultDate, defaultStartTime = '09:00') => ({
  title: '',
  description: '',
  category: 'Course Schedule',
  startDate: defaultDate || toIsoDate(new Date()),
  endDate: defaultDate || toIsoDate(new Date()),
  startTime: defaultStartTime || '09:00',
  endTime: '10:30',
  allDay: false,
  targetAudience: 'Entire Organization',
  courseId: '',
  batchId: '',
  location: '',
});

export const EventFormModal = ({
  isOpen,
  onClose,
  onSave,
  editingEvent = null,
  defaultDate,
  defaultStartTime,
  courses = [],
  batches = [],
}) => {
  const [form, setForm] = useState(() => createEmptyForm(defaultDate, defaultStartTime));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (editingEvent) {
      setForm({
        title: editingEvent.title || '',
        description: editingEvent.description || '',
        category: editingEvent.category || 'Course Schedule',
        startDate: editingEvent.startDate || toIsoDate(new Date()),
        endDate: editingEvent.endDate || editingEvent.startDate || toIsoDate(new Date()),
        startTime: editingEvent.startTime || '09:00',
        endTime: editingEvent.endTime || '10:30',
        allDay: Boolean(editingEvent.allDay),
        targetAudience: editingEvent.targetAudience || 'Entire Organization',
        courseId: editingEvent.courseId || '',
        batchId: editingEvent.batchId || '',
        location: editingEvent.location || '',
      });
    } else {
      setForm(createEmptyForm(defaultDate, defaultStartTime));
    }
  }, [isOpen, editingEvent, defaultDate, defaultStartTime]);

  const setField = (key, val) => {
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'startDate' && next.endDate < val) {
        next.endDate = val;
      }
      return next;
    });
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) {
      nextErrors.title = 'Event title is required.';
    }
    if (!form.startDate) {
      nextErrors.startDate = 'Start date is required.';
    }
    if (form.endDate && form.startDate && form.endDate < form.startDate) {
      nextErrors.endDate = 'End date must be on or after the start date.';
    }
    if (!form.allDay) {
      if (!form.startTime) {
        nextErrors.startTime = 'Start time is required.';
      }
      if (!form.endTime) {
        nextErrors.endTime = 'End time is required.';
      }
      if (
        form.startDate === (form.endDate || form.startDate) &&
        form.startTime &&
        form.endTime &&
        form.endTime <= form.startTime
      ) {
        nextErrors.endTime = 'End time must be later than start time.';
      }
    }
    if (form.targetAudience === 'Selected Courses' && !form.courseId) {
      nextErrors.courseId = 'Select a course for this audience.';
    }
    if (form.targetAudience === 'Selected Batches' && !form.batchId) {
      nextErrors.batchId = 'Select a cohort batch for this audience.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const selectedCourse = courses.find((c) => c.id === form.courseId);
    const selectedBatch = batches.find((b) => b.id === form.batchId);

    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      startDate: form.startDate,
      endDate: form.endDate || form.startDate,
      startTime: form.allDay ? '00:00' : form.startTime,
      endTime: form.allDay ? '23:59' : form.endTime,
      allDay: form.allDay,
      targetAudience: form.targetAudience,
      courseId: selectedCourse?.id || form.courseId || '',
      courseCode: selectedCourse?.code || '',
      courseName: selectedCourse?.title || '',
      batchId: selectedBatch?.id || form.batchId || '',
      batchCode: selectedBatch?.batchId || '',
      batchName: selectedBatch?.name || '',
      location: form.location.trim(),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingEvent ? 'Edit Academic Event' : 'Create Academic Event'}
      subtitle="Schedule classes, cohort milestones, assessments, examinations, or institutional holidays."
      maxWidth="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="cal-event-form"
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{editingEvent ? 'Update Event' : 'Save Event'}</span>
          </button>
        </>
      }
    >
      <form id="cal-event-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
            Event Title *
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            placeholder="e.g., CS-402 Midterm Assessment Window"
            className={`input-field ${errors.title ? 'border-red-500' : ''}`}
          />
          {errors.title && (
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
              {errors.title}
            </p>
          )}
        </div>

        {/* Category + Target Audience */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
              Event Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              className="input-field cursor-pointer"
            >
              {CALENDAR_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
                Target Audience *
              </span>
            </label>
            <select
              value={form.targetAudience}
              onChange={(e) => setField('targetAudience', e.target.value)}
              className="input-field cursor-pointer"
            >
              {CALENDAR_AUDIENCES.map((aud) => (
                <option key={aud} value={aud}>
                  {aud}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Schedule Dates & All-Day Toggle */}
        <div className="cal-form-section">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-[12px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
              <Calendar className="w-3.5 h-3.5" />
              Date & Time Schedule
            </span>

            <label className="inline-flex items-center gap-2 cursor-pointer text-[12.5px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(e) => setField('allDay', e.target.checked)}
                className="w-4 h-4 rounded cursor-pointer"
              />
              <span>All-Day Event</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--color-text-body)' }}>
                Start Date *
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setField('startDate', e.target.value)}
                className={`input-field font-mono ${errors.startDate ? 'border-red-500' : ''}`}
              />
              {errors.startDate && (
                <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
                  {errors.startDate}
                </p>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--color-text-body)' }}>
                End Date
              </label>
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(e) => setField('endDate', e.target.value)}
                className={`input-field font-mono ${errors.endDate ? 'border-red-500' : ''}`}
              />
              {errors.endDate && (
                <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
                  {errors.endDate}
                </p>
              )}
            </div>

            {!form.allDay && (
              <>
                <div>
                  <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--color-text-body)' }}>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Start Time *
                    </span>
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setField('startTime', e.target.value)}
                    className={`input-field font-mono ${errors.startTime ? 'border-red-500' : ''}`}
                  />
                  {errors.startTime && (
                    <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
                      {errors.startTime}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--color-text-body)' }}>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      End Time *
                    </span>
                  </label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setField('endTime', e.target.value)}
                    className={`input-field font-mono ${errors.endTime ? 'border-red-500' : ''}`}
                  />
                  {errors.endTime && (
                    <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
                      {errors.endTime}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Conditional / Optional Course & Batch Associations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
              Associated Course {form.targetAudience === 'Selected Courses' ? '*' : '(Optional)'}
            </label>
            <select
              value={form.courseId}
              onChange={(e) => setField('courseId', e.target.value)}
              className={`input-field cursor-pointer ${errors.courseId ? 'border-red-500' : ''}`}
            >
              <option value="">— No Specific Course —</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}: {c.title}
                </option>
              ))}
            </select>
            {errors.courseId && (
              <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
                {errors.courseId}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
              Associated Batch {form.targetAudience === 'Selected Batches' ? '*' : '(Optional)'}
            </label>
            <select
              value={form.batchId}
              onChange={(e) => setField('batchId', e.target.value)}
              className={`input-field cursor-pointer ${errors.batchId ? 'border-red-500' : ''}`}
            >
              <option value="">— No Specific Batch —</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.batchId})
                </option>
              ))}
            </select>
            {errors.batchId && (
              <p className="text-[11.5px] mt-1" style={{ color: 'var(--color-error)' }}>
                {errors.batchId}
              </p>
            )}
          </div>
        </div>

        {/* Location / Meeting Link */}
        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
              Location or Meeting Link
            </span>
          </label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => setField('location', e.target.value)}
            placeholder="e.g., Cluster Sandbox Alpha or https://meet.apextech.edu/session"
            className="input-field"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
            Description & Instructions
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
            placeholder="Provide schedule agenda, preparation materials, or exam instructions..."
            className="input-field py-2.5"
            style={{ height: 'auto', minHeight: '84px', resize: 'vertical' }}
          />
        </div>
      </form>
    </Modal>
  );
};
