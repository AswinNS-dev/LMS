import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { GraduationCap, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';

export const AssignInstructorModal = ({
  isOpen,
  onClose,
  batch,
  instructors = [],
  onAssign,
}) => {
  const [selectedInstructorId, setSelectedInstructorId] = useState(
    batch?.instructorId || instructors[0]?.id || ''
  );

  if (!batch) return null;

  const currentInstructor = instructors.find(
    (i) => i.id === batch.instructorId || i.name === batch.instructor
  );

  const handleConfirm = () => {
    const selectedInst = instructors.find((i) => i.id === selectedInstructorId);
    if (selectedInst) {
      onAssign(batch.id, selectedInst.name, selectedInst.id);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Lead Faculty Instructor"
      subtitle={`Allocate a qualified instructor to oversee "${batch.name}" (${batch.courseCode}).`}
      maxWidth="max-w-lg"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 style={{ width: '15px', height: '15px' }} />
            <span>Confirm Assignment</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Current Instructor Banner */}
        <div
          className="p-3.5 rounded-xl border flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-[12px]"
              style={{
                backgroundColor: 'var(--color-admin-navy, #0B1120)',
                color: '#FFFFFF',
              }}
            >
              {batch.instructor?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'IN'}
            </div>
            <div>
              <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>
                Current Lead Faculty
              </span>
              <strong className="text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                {batch.instructor || 'Unassigned'}
              </strong>
            </div>
          </div>
          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded pill-primary">
            {batch.courseCode}
          </span>
        </div>

        {/* Eligible Instructors List */}
        <div>
          <label className="form-label font-semibold text-[13px] block mb-2" style={{ color: 'var(--color-text-primary)' }}>
            Select Eligible Instructor
          </label>
          <div className="space-y-2 max-h-64 overflow-y-auto custom-scroll pr-1">
            {instructors.map((inst) => {
              const isSelected = selectedInstructorId === inst.id;
              const isCurrent = inst.name === batch.instructor;

              return (
                <div
                  key={inst.id}
                  onClick={() => setSelectedInstructorId(inst.id)}
                  className="p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--color-primary-soft, rgba(37, 99, 235, 0.08))'
                      : 'var(--color-bg-surface)',
                    borderColor: isSelected
                      ? 'var(--color-primary, #2563EB)'
                      : 'var(--color-border)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-[11px] flex-shrink-0"
                      style={{
                        backgroundColor: isSelected ? 'var(--color-primary)' : 'var(--color-bg-subtle)',
                        color: isSelected ? '#FFFFFF' : 'var(--color-text-primary)',
                      }}
                    >
                      {inst.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                          {inst.name}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded" style={{ backgroundColor: 'var(--color-bg-subtle)', color: 'var(--color-text-muted)' }}>
                            Current
                          </span>
                        )}
                      </div>
                      <span className="text-[11.5px] block truncate" style={{ color: 'var(--color-text-muted)' }}>
                        {inst.dept || 'Engineering'} • {inst.spec || 'Curriculum Instructor'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-right text-[11px]">
                      <span className="block font-medium" style={{ color: 'var(--color-text-muted)' }}>Workload</span>
                      <strong className="font-mono" style={{ color: (inst.workload || 50) > 80 ? 'var(--color-warning)' : 'var(--color-primary)' }}>
                        {inst.workload || 50}%
                      </strong>
                    </div>

                    <div
                      className="w-4 h-4 rounded-full border flex items-center justify-center"
                      style={{
                        borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border)',
                        backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                      }}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AssignInstructorModal;
