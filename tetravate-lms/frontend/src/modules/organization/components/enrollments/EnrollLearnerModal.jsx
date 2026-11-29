import React, { useState } from 'react';
import { Modal } from '../common/Modal';

export const EnrollLearnerModal = ({
  isOpen,
  onClose,
  onEnroll,
  learners = [],
  courses = [],
  batches = [],
}) => {
  const [target, setTarget] = useState(learners[0]?.name || '');
  const [course, setCourse] = useState(courses[0]?.title || '');
  const [batch, setBatch] = useState(batches[0]?.name || 'Autumn 2026 Cohort');
  const [deadline, setDeadline] = useState('2026-12-30');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!target || !course) return;

    onEnroll({
      target,
      course,
      batch,
      deadline,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Enroll Learner into Course"
      subtitle="Assign an enrolled student to an active course curriculum and cohort batch."
      maxWidth="max-w-md"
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
            Confirm Enrollment
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
        <div>
          <label className="form-label">Select Learner *</label>
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="input-field cursor-pointer font-medium"
          >
            {learners.map((lrn) => (
              <option key={lrn.id} value={lrn.name}>
                {lrn.name} ({lrn.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">Select Course *</label>
          <select
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="input-field cursor-pointer font-medium"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.title}>
                {c.code}: {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">Cohort Batch Allocation</label>
          <select
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className="input-field cursor-pointer"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name} ({b.status})
              </option>
            ))}
            <option value="Self-Paced Track">Self-Paced Track (No Cohort)</option>
          </select>
        </div>

        <div>
          <label className="form-label">Completion Target Deadline</label>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="input-field font-mono"
          />
        </div>
      </form>
    </Modal>
  );
};

export default EnrollLearnerModal;
