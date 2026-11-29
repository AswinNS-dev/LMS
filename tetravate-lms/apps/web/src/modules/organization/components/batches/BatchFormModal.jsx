import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { BATCH_STATUS } from '../../constants/organizationConstants';

export const BatchFormModal = ({
  isOpen,
  onClose,
  onCreate,
  courses = [],
  instructors = [],
}) => {
  const [formData, setFormData] = useState({
    name: '',
    courseCode: courses[0]?.code || 'CS-402',
    instructor: instructors[0]?.name || 'Dr. Vikram Sethi',
    capacity: 50,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
    schedule: 'Mon, Wed 10:00 AM – 12:00 PM EST',
    status: BATCH_STATUS.UPCOMING,
  });
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Batch cohort name is required';
    if (!formData.courseCode) newErrors.courseCode = 'Course must be selected';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const selectedCourse = courses.find(c => c.code === formData.courseCode);

    onCreate({
      ...formData,
      courseTitle: selectedCourse ? selectedCourse.title : 'Distributed Systems',
      capacity: parseInt(formData.capacity, 10) || 50,
    });
    onClose();
    setFormData({
      name: '',
      courseCode: courses[0]?.code || 'CS-402',
      instructor: instructors[0]?.name || 'Dr. Vikram Sethi',
      capacity: 50,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      schedule: 'Mon, Wed 10:00 AM – 12:00 PM EST',
      status: BATCH_STATUS.UPCOMING,
    });
    setErrors({});
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Training Batch"
      subtitle="Establish a dedicated student cohort with scheduled timelines and allocated instructor."
      maxWidth="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Create Batch Cohort
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
        <div>
          <label className="form-label">Batch Cohort Name *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Winter 2027 Cloud Accelerator Cohort"
            className="input-field"
          />
          {errors.name && <span className="text-[11px] text-red-500 mt-1 block">{errors.name}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="form-label">Associated Course *</label>
            <select
              value={formData.courseCode}
              onChange={(e) => setFormData({ ...formData, courseCode: e.target.value })}
              className="input-field cursor-pointer font-medium"
            >
              {courses.map((course) => (
                <option key={course.code} value={course.code}>
                  {course.code}: {course.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Lead Instructor *</label>
            <select
              value={formData.instructor}
              onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
              className="input-field cursor-pointer font-medium"
            >
              {instructors.map((inst) => (
                <option key={inst.id} value={inst.name}>
                  {inst.name} ({inst.dept})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="form-label">Start Date *</label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="form-label">End Date *</label>
            <input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="form-label">Max Seat Capacity</label>
            <input
              type="number"
              min={5}
              max={200}
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
              className="input-field font-mono"
            />
          </div>
        </div>

        <div>
          <label className="form-label">Class Schedule & Timings</label>
          <input
            type="text"
            value={formData.schedule}
            onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
            placeholder="e.g. Tue, Thu 02:00 PM – 04:00 PM EST"
            className="input-field"
          />
        </div>

        <div>
          <label className="form-label">Cohort Initial Status</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            className="input-field cursor-pointer"
          >
            <option value={BATCH_STATUS.UPCOMING}>{BATCH_STATUS.UPCOMING}</option>
            <option value={BATCH_STATUS.ACTIVE}>{BATCH_STATUS.ACTIVE}</option>
          </select>
        </div>
      </form>
    </Modal>
  );
};

export default BatchFormModal;
