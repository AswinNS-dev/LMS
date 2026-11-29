import React from 'react';
import { DetailDrawer } from '../common/DetailDrawer';
import { StatusBadge } from '../common/StatusBadge';
import { BATCH_STATUS } from '../../constants/organizationConstants';
import { Calendar, Users, Clock, Trash2 } from 'lucide-react';

export const BatchDetailDrawer = ({
  isOpen,
  onClose,
  batch,
  onUpdateStatus,
  onDeleteBatch,
}) => {
  if (!batch) return null;

  const pctFilled = Math.min(100, Math.round(((batch.learnersCount || 0) / (batch.capacity || 50)) * 100));

  return (
    <DetailDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={batch.name}
      subtitle={`Batch ID: ${batch.batchId || batch.id}`}
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onDeleteBatch(batch.id);
              onClose();
            }}
            className="text-[12px] font-medium hover:underline flex items-center gap-1 cursor-pointer"
            style={{ color: 'var(--color-error)' }}
          >
            <Trash2 style={{ width: '14px', height: '14px', color: 'var(--color-error)' }} />
            <span>Delete Batch</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>Status:</span>
            <select
              value={batch.status}
              onChange={(e) => onUpdateStatus(batch.id, e.target.value)}
              className="input-field text-[11.5px] h-8 px-2 py-0.5 cursor-pointer font-medium w-32"
            >
              {Object.values(BATCH_STATUS).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Course & Faculty Info */}
        <div className="p-4 rounded-xl border space-y-2.5" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded pill-primary">
              {batch.courseCode}
            </span>
            <StatusBadge status={batch.status} />
          </div>

          <p className="font-semibold text-[14px]" style={{ color: 'var(--color-text-primary)' }}>
            {batch.courseTitle}
          </p>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Assigned Lead Instructor: <strong>{batch.instructor}</strong>
          </p>
        </div>

        {/* Capacity Utilization */}
        <div className="p-4 rounded-xl border space-y-2" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-surface)' }}>
          <div className="flex items-center justify-between text-[12px] font-medium">
            <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
              <Users style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
              <span>Learner Seat Allocation:</span>
            </span>
            <span className="font-mono font-bold" style={{ color: 'var(--color-text-primary)' }}>
              {batch.learnersCount || 0} / {batch.capacity || 50} ({pctFilled}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${pctFilled}%`,
                backgroundColor: pctFilled > 90 ? 'var(--color-warning)' : 'var(--color-primary)',
              }}
            />
          </div>
        </div>

        {/* Schedule & Dates */}
        <div className="space-y-2.5">
          <h4 className="font-display font-bold text-[13.5px] flex items-center gap-1.5" style={{ color: 'var(--color-text-primary)' }}>
            <Calendar style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
            <span>Timeline & Class Schedule</span>
          </h4>
          <div className="p-3.5 rounded-xl border text-[12px] space-y-2" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-surface)' }}>
            <div className="flex justify-between">
              <span style={{ color: 'var(--color-text-muted)' }}>Start Date:</span>
              <span className="font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>{batch.startDate}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--color-text-muted)' }}>End Date:</span>
              <span className="font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>{batch.endDate}</span>
            </div>
            <div className="pt-2 border-t flex items-start gap-1.5" style={{ borderColor: 'var(--color-border)' }}>
              <Clock style={{ width: '14px', height: '14px', color: 'var(--color-warning)', flexShrink: 0, marginTop: '2px' }} />
              <span style={{ color: 'var(--color-text-body)' }}>{batch.schedule}</span>
            </div>
          </div>
        </div>
      </div>
    </DetailDrawer>
  );
};

export default BatchDetailDrawer;
