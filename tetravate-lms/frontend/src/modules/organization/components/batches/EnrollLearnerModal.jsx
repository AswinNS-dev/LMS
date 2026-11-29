import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Search, UserCheck, AlertCircle, Plus, Users } from 'lucide-react';

export const EnrollLearnerModal = ({
  isOpen,
  onClose,
  batch,
  learners = [],
  onEnroll,
}) => {
  const [search, setSearch] = useState('');
  const [selectedLearnerId, setSelectedLearnerId] = useState(null);

  if (!batch) return null;

  const enrolledIds = new Set(
    (batch.enrolledLearners || []).map((l) => l.id || l.learnerId)
  );

  const availableLearners = learners.filter((lrn) => {
    const isEnrolled = enrolledIds.has(lrn.id) || enrolledIds.has(lrn.learnerId);
    if (isEnrolled) return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      lrn.name.toLowerCase().includes(q) ||
      (lrn.email && lrn.email.toLowerCase().includes(q)) ||
      (lrn.learnerId && lrn.learnerId.toLowerCase().includes(q)) ||
      (lrn.dept && lrn.dept.toLowerCase().includes(q))
    );
  });

  const currentCount = batch.enrolledLearners ? batch.enrolledLearners.length : (batch.learnersCount || 0);
  const maxSeats = batch.capacity || 50;
  const isFull = currentCount >= maxSeats;

  const handleConfirm = () => {
    if (!selectedLearnerId || isFull) return;
    onEnroll(batch.id, selectedLearnerId);
    setSelectedLearnerId(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Enroll Learner into Cohort"
      subtitle={`Add registered students to "${batch.name}" (${batch.batchId || batch.id}).`}
      maxWidth="max-w-lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-[12px] font-mono">
            <span style={{ color: 'var(--color-text-muted)' }}>Seats: </span>
            <strong style={{ color: isFull ? 'var(--color-warning)' : 'var(--color-primary)' }}>
              {currentCount} / {maxSeats} {isFull ? '(FULL)' : ''}
            </strong>
          </div>

          <div className="flex items-center gap-2">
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
              disabled={!selectedLearnerId || isFull}
              className={`btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 ${
                !selectedLearnerId || isFull ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Plus style={{ width: '15px', height: '15px' }} />
              <span>Enroll Learner</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Capacity Warning Banner if full */}
        {isFull ? (
          <div
            className="p-3.5 rounded-xl border flex items-center gap-2.5"
            style={{ backgroundColor: 'var(--color-warning-soft, rgba(245, 158, 11, 0.1))', borderColor: 'var(--color-warning)' }}
          >
            <AlertCircle style={{ width: '18px', height: '18px', color: 'var(--color-warning)' }} />
            <div className="text-[12px]" style={{ color: 'var(--color-text-primary)' }}>
              <strong>Cohort Maximum Capacity Reached ({maxSeats} seats).</strong> Please increase the batch capacity in Batch Settings before adding more learners.
            </div>
          </div>
        ) : (
          <div
            className="p-3 rounded-xl border flex items-center justify-between text-[12px]"
            style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}
          >
            <div className="flex items-center gap-2">
              <Users style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
              <span>Available Capacity:</span>
            </div>
            <strong className="font-mono text-[13px]" style={{ color: 'var(--color-emerald, #10B981)' }}>
              {maxSeats - currentCount} seats remaining
            </strong>
          </div>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search
            style={{
              width: '15px',
              height: '15px',
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search learners by name, email, or ID..."
            className="input-field pl-9"
            disabled={isFull}
          />
        </div>

        {/* Available Learners List */}
        <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scroll pr-1">
          {availableLearners.length === 0 ? (
            <div className="py-6 text-center text-[12.5px]" style={{ color: 'var(--color-text-muted)' }}>
              No eligible learners found matching your search.
            </div>
          ) : (
            availableLearners.map((lrn) => {
              const isSelected = selectedLearnerId === lrn.id;

              return (
                <div
                  key={lrn.id}
                  onClick={() => !isFull && setSelectedLearnerId(lrn.id)}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2.5 ${
                    isFull ? 'opacity-50 pointer-events-none' : ''
                  }`}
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
                      {lrn.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[12.5px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                          {lrn.name}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.2 rounded" style={{ backgroundColor: 'var(--color-bg-subtle)', color: 'var(--color-text-muted)' }}>
                          {lrn.learnerId || lrn.id}
                        </span>
                      </div>
                      <span className="text-[11px] block truncate" style={{ color: 'var(--color-text-muted)' }}>
                        {lrn.email} • {lrn.dept || 'Engineering'}
                      </span>
                    </div>
                  </div>

                  <div
                    className="w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0"
                    style={{
                      borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border)',
                      backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                    }}
                  >
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
};

export default EnrollLearnerModal;
