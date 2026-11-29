import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { BATCH_STATUS } from '../../constants/organizationConstants';
import {
  Layers,
  Calendar,
  Clock,
  Users,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
} from 'lucide-react';

const WEEKDAYS = [
  { key: 'Mon', label: 'Monday' },
  { key: 'Tue', label: 'Tuesday' },
  { key: 'Wed', label: 'Wednesday' },
  { key: 'Thu', label: 'Thursday' },
  { key: 'Fri', label: 'Friday' },
  { key: 'Sat', label: 'Saturday' },
  { key: 'Sun', label: 'Sunday' },
];

const TIMEZONES = [
  'America/New_York (EST)',
  'America/Chicago (CST)',
  'America/Denver (MST)',
  'America/Los_Angeles (PST)',
  'Europe/London (GMT/BST)',
  'Europe/Berlin (CET)',
  'Asia/Kolkata (IST)',
  'Asia/Singapore (SGT)',
  'UTC',
];

export const BatchFormWizardModal = ({
  isOpen,
  onClose,
  onSubmit,
  batch = null, // null for create, object for edit
  courses = [],
  instructors = [],
}) => {
  const isEdit = Boolean(batch);
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    batchId: '',
    courseCode: '',
    courseTitle: '',
    instructor: '',
    instructorId: '',
    startDate: '',
    endDate: '',
    days: ['Mon', 'Wed'],
    startTime: '10:00',
    endTime: '12:00',
    timezone: 'America/New_York (EST)',
    capacity: 50,
    status: BATCH_STATUS.UPCOMING,
    location: 'Virtual Lab Sandbox Alpha',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (batch) {
      setFormData({
        name: batch.name || '',
        description: batch.description || '',
        batchId: batch.batchId || batch.id || '',
        courseCode: batch.courseCode || courses[0]?.code || 'CS-402',
        courseTitle: batch.courseTitle || courses[0]?.title || '',
        instructor: batch.instructor || instructors[0]?.name || '',
        instructorId: batch.instructorId || instructors[0]?.id || '',
        startDate: batch.startDate || new Date().toISOString().split('T')[0],
        endDate: batch.endDate || new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
        days: batch.days || ['Mon', 'Wed'],
        startTime: batch.timeSlot ? batch.timeSlot.split(' – ')[0] : '10:00',
        endTime: batch.timeSlot ? batch.timeSlot.split(' – ')[1] : '12:00',
        timezone: batch.timezone || 'America/New_York (EST)',
        capacity: batch.capacity || 50,
        status: batch.status || BATCH_STATUS.UPCOMING,
        location: batch.location || 'Virtual Lab Sandbox Alpha',
      });
    } else {
      setFormData({
        name: '',
        description: '',
        batchId: '',
        courseCode: courses[0]?.code || 'CS-402',
        courseTitle: courses[0]?.title || 'Distributed Cloud & AI Systems',
        instructor: instructors[0]?.name || 'Dr. Vikram Sethi',
        instructorId: instructors[0]?.id || 'inst-001',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 75 * 86400000).toISOString().split('T')[0],
        days: ['Mon', 'Wed'],
        startTime: '10:00',
        endTime: '12:00',
        timezone: 'America/New_York (EST)',
        capacity: 50,
        status: BATCH_STATUS.UPCOMING,
        location: 'Virtual Lab Sandbox Alpha',
      });
    }
    setStep(1);
    setErrors({});
  }, [batch, courses, instructors, isOpen]);

  const toggleDay = (dayKey) => {
    setFormData((prev) => {
      const exists = prev.days.includes(dayKey);
      const nextDays = exists ? prev.days.filter((d) => d !== dayKey) : [...prev.days, dayKey];
      return { ...prev, days: nextDays.length > 0 ? nextDays : [dayKey] };
    });
  };

  const handleCourseChange = (e) => {
    const code = e.target.value;
    const selectedCourse = courses.find((c) => c.code === code);
    setFormData((prev) => ({
      ...prev,
      courseCode: code,
      courseTitle: selectedCourse ? selectedCourse.title : prev.courseTitle,
    }));
  };

  const handleInstructorChange = (e) => {
    const name = e.target.value;
    const selectedInst = instructors.find((i) => i.name === name);
    setFormData((prev) => ({
      ...prev,
      instructor: name,
      instructorId: selectedInst ? selectedInst.id : prev.instructorId,
    }));
  };

  const validateStep = (currentStep) => {
    const newErrors = {};

    if (currentStep === 1) {
      if (!formData.name.trim()) newErrors.name = 'Batch cohort name is required';
      else if (formData.name.length < 4) newErrors.name = 'Batch name must be at least 4 characters';
    }

    if (currentStep === 2) {
      if (!formData.courseCode) newErrors.courseCode = 'Course selection is required';
      if (!formData.instructor) newErrors.instructor = 'Instructor selection is required';
    }

    if (currentStep === 3) {
      if (!formData.startDate) newErrors.startDate = 'Start date is required';
      if (!formData.endDate) newErrors.endDate = 'End date is required';
      if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
        newErrors.endDate = 'End date cannot be earlier than start date';
      }
      if (!formData.days || formData.days.length === 0) {
        newErrors.days = 'Select at least one meeting day';
      }
    }

    if (currentStep === 4) {
      const capNum = parseInt(formData.capacity, 10);
      if (!capNum || capNum < 1) newErrors.capacity = 'Capacity must be at least 1';
      else if (isEdit && batch?.enrolledLearners && capNum < batch.enrolledLearners.length) {
        newErrors.capacity = `Capacity cannot be lower than current enrollment (${batch.enrolledLearners.length})`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => Math.min(5, prev + 1));
    }
  };

  const handlePrev = () => {
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!validateStep(step)) return;

    // Build synthesized schedule string e.g. "Mon, Wed 10:00 AM – 12:00 PM EST"
    const tzCode = formData.timezone.includes('EST') ? 'EST' : formData.timezone.includes('PST') ? 'PST' : 'UTC';
    const scheduleStr = `${formData.days.join(', ')} ${formData.startTime} – ${formData.endTime} ${tzCode}`;

    const payload = {
      ...formData,
      schedule: scheduleStr,
      timeSlot: `${formData.startTime} – ${formData.endTime}`,
      capacity: parseInt(formData.capacity, 10) || 50,
    };

    onSubmit(payload);
    onClose();
  };

  const stepTitles = [
    { num: 1, label: 'Identity' },
    { num: 2, label: 'Curriculum & Faculty' },
    { num: 3, label: 'Schedule' },
    { num: 4, label: 'Capacity' },
    { num: 5, label: 'Review' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Batch Cohort: ${formData.batchId || batch?.name}` : 'Establish New Batch Cohort'}
      subtitle={
        isEdit
          ? 'Modify cohort syllabus parameters, schedule windows, faculty allocation, and capacity.'
          : 'Define a dedicated student cohort with scheduled timelines, curriculum binding, and seat quotas.'
      }
      maxWidth="max-w-2xl"
      footer={
        <div className="w-full flex items-center justify-between">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
              >
                <ChevronLeft style={{ width: '15px', height: '15px' }} />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
            >
              Cancel
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
              >
                <span>Continue</span>
                <ChevronRight style={{ width: '15px', height: '15px' }} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="btn-primary h-9 px-5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 style={{ width: '15px', height: '15px' }} />
                <span>{isEdit ? 'Save Changes' : 'Confirm & Create Cohort'}</span>
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-left">
        {/* Step Indicator Header */}
        <div className="flex items-center justify-between p-2 rounded-xl" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
          {stepTitles.map((st) => {
            const isActive = step === st.num;
            const isCompleted = step > st.num;

            return (
              <button
                key={st.num}
                type="button"
                onClick={() => {
                  if (st.num < step || validateStep(step)) {
                    setStep(st.num);
                  }
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--color-primary)' : isCompleted ? 'rgba(37, 99, 235, 0.1)' : 'transparent',
                  color: isActive ? '#FFFFFF' : isCompleted ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  border: 'none',
                }}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-bold"
                  style={{
                    backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : isCompleted ? 'var(--color-primary)' : 'var(--color-border)',
                    color: isActive || isCompleted ? '#FFFFFF' : 'var(--color-text-muted)',
                  }}
                >
                  {isCompleted ? '✓' : st.num}
                </span>
                <span className="hidden sm:inline">{st.label}</span>
              </button>
            );
          })}
        </div>

        {/* Step 1: Basic Information */}
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in">
            <div>
              <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Cohort Batch Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Autumn 2026 Cloud Engineering Cohort"
                className="input-field mt-1"
                autoFocus
              />
              {errors.name ? (
                <span className="text-[11.5px] text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle style={{ width: '13px', height: '13px' }} /> {errors.name}
                </span>
              ) : (
                <span className="text-[11px] mt-1 block" style={{ color: 'var(--color-text-muted)' }}>
                  Give the cohort a recognizable and descriptive academic title.
                </span>
              )}
            </div>

            <div>
              <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Cohort Description &amp; Objective
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the cohort focus, prerequisites, or specialized curriculum tracks..."
                className="input-field mt-1 custom-scroll"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  Batch Monospace Identifier
                </label>
                <input
                  type="text"
                  value={formData.batchId}
                  onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                  placeholder="Auto-generated (e.g. B-2026-AUTUMN-A)"
                  className="input-field font-mono mt-1 text-[12px]"
                />
              </div>

              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  Initial Cohort Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="input-field mt-1 cursor-pointer font-medium"
                >
                  <option value={BATCH_STATUS.UPCOMING}>{BATCH_STATUS.UPCOMING}</option>
                  <option value={BATCH_STATUS.ACTIVE}>{BATCH_STATUS.ACTIVE}</option>
                  <option value={BATCH_STATUS.COMPLETED}>{BATCH_STATUS.COMPLETED}</option>
                  <option value={BATCH_STATUS.CANCELLED}>{BATCH_STATUS.CANCELLED}</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Course & Instructor */}
        {step === 2 && (
          <div className="space-y-4 animate-in fade-in">
            <div>
              <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Associated Course Curriculum *
              </label>
              <select
                value={formData.courseCode}
                onChange={handleCourseChange}
                className="input-field mt-1 cursor-pointer font-medium"
              >
                {courses.map((course) => (
                  <option key={course.code || course.id} value={course.code}>
                    {course.code} – {course.title}
                  </option>
                ))}
              </select>
              {errors.courseCode && (
                <span className="text-[11.5px] text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle style={{ width: '13px', height: '13px' }} /> {errors.courseCode}
                </span>
              )}
            </div>

            <div>
              <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Lead Faculty Instructor *
              </label>
              <select
                value={formData.instructor}
                onChange={handleInstructorChange}
                className="input-field mt-1 cursor-pointer font-medium"
              >
                {instructors.map((inst) => (
                  <option key={inst.id} value={inst.name}>
                    {inst.name} ({inst.dept || 'Engineering'} • {inst.workload || 50}% Workload)
                  </option>
                ))}
              </select>
              {errors.instructor && (
                <span className="text-[11.5px] text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle style={{ width: '13px', height: '13px' }} /> {errors.instructor}
                </span>
              )}
            </div>

            <div>
              <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Classroom / Cluster Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Virtual Lab Pod 01 / Hall 4B"
                className="input-field mt-1"
              />
            </div>
          </div>
        )}

        {/* Step 3: Schedule & Timeline */}
        {step === 3 && (
          <div className="space-y-4 animate-in fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  Start Date *
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="input-field font-mono mt-1"
                />
                {errors.startDate && <span className="text-[11px] text-red-500 mt-1 block">{errors.startDate}</span>}
              </div>

              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  End Date *
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="input-field font-mono mt-1"
                />
                {errors.endDate && <span className="text-[11px] text-red-500 mt-1 block">{errors.endDate}</span>}
              </div>
            </div>

            <div>
              <label className="form-label font-semibold text-[13px] block mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                Weekly Meeting Days *
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((w) => {
                  const isSelected = formData.days.includes(w.key);
                  return (
                    <button
                      key={w.key}
                      type="button"
                      onClick={() => toggleDay(w.key)}
                      className="px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: isSelected ? 'var(--color-primary)' : 'var(--color-bg-subtle)',
                        color: isSelected ? '#FFFFFF' : 'var(--color-text-body)',
                        border: '1px solid',
                        borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border)',
                      }}
                    >
                      {w.key}
                    </button>
                  );
                })}
              </div>
              {errors.days && <span className="text-[11px] text-red-500 mt-1 block">{errors.days}</span>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  Start Time
                </label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="input-field font-mono mt-1"
                />
              </div>

              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  End Time
                </label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="input-field font-mono mt-1"
                />
              </div>

              <div>
                <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  Timezone
                </label>
                <select
                  value={formData.timezone}
                  onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                  className="input-field font-medium mt-1 cursor-pointer text-[12px]"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Capacity */}
        {step === 4 && (
          <div className="space-y-4 animate-in fade-in">
            <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center pill-primary flex-shrink-0">
                  <Users style={{ width: '20px', height: '20px' }} />
                </div>
                <div>
                  <h4 className="font-semibold text-[13.5px]" style={{ color: 'var(--color-text-primary)' }}>
                    Cohort Seat Quota Configuration
                  </h4>
                  <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                    Set maximum student capacity. Once capacity is reached, new learner enrollments will be queued or blocked.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="form-label font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Maximum Seat Capacity *
              </label>
              <input
                type="number"
                min={isEdit && batch?.enrolledLearners ? batch.enrolledLearners.length : 5}
                max={250}
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                className="input-field font-mono mt-1 text-[15px] font-bold"
              />
              {errors.capacity ? (
                <span className="text-[11.5px] text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle style={{ width: '13px', height: '13px' }} /> {errors.capacity}
                </span>
              ) : (
                <span className="text-[11.5px] mt-1 block" style={{ color: 'var(--color-text-muted)' }}>
                  Standard recommended enterprise cohort size is between 25 and 60 learners.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Step 5: Review & Confirmation */}
        {step === 5 && (
          <div className="space-y-4 animate-in fade-in">
            <div
              className="p-4 rounded-xl border space-y-3"
              style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display font-bold text-[16px]" style={{ color: 'var(--color-text-primary)' }}>
                    {formData.name}
                  </h3>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded pill-primary mt-1 inline-block">
                    {formData.batchId || 'B-NEW-COHORT'}
                  </span>
                </div>
                <span className="pill-primary font-bold text-[11.5px] px-2.5 py-1 rounded-full">
                  {formData.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t text-[12.5px]" style={{ borderColor: 'var(--color-border)' }}>
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>Course Curriculum</span>
                  <strong style={{ color: 'var(--color-text-primary)' }}>
                    {formData.courseCode} – {formData.courseTitle}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>Lead Instructor</span>
                  <strong style={{ color: 'var(--color-text-primary)' }}>{formData.instructor}</strong>
                </div>
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>Timeline Range</span>
                  <span className="font-mono font-medium" style={{ color: 'var(--color-text-primary)' }}>
                    {formData.startDate} → {formData.endDate}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>Meeting Schedule</span>
                  <span style={{ color: 'var(--color-text-primary)' }}>
                    {formData.days.join(', ')} • {formData.startTime} – {formData.endTime} ({formData.timezone.split(' ')[0]})
                  </span>
                </div>
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>Max Seat Capacity</span>
                  <strong style={{ color: 'var(--color-text-primary)' }}>{formData.capacity} Seats</strong>
                </div>
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>Classroom / Pod</span>
                  <span style={{ color: 'var(--color-text-primary)' }}>{formData.location}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default BatchFormWizardModal;
