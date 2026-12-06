import React from 'react';
import { StatusBadge } from '../common/StatusBadge';

export const ActiveEnrollmentsTable = ({
  enrollments = [],
  onCancelEnrollment,
}) => {
  return (
    <div className="surface-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div>
          <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
            Active Course Enrollments
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            Track active learner completion targets and cohort enrollment status
          </p>
        </div>
        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded pill-primary font-semibold tabular-nums">
          {enrollments.length} Active
        </span>
      </div>

      <div className="org-table-container">
        <table className="org-table">
          <thead>
            <tr>
              <th style={{ minWidth: '180px' }}>Learner / Cohort Target</th>
              <th style={{ minWidth: '200px' }}>Enrolled Course</th>
              <th style={{ minWidth: '120px' }}>Enrolled Date</th>
              <th style={{ minWidth: '120px' }}>Deadline</th>
              <th style={{ minWidth: '130px' }}>Progress</th>
              <th style={{ minWidth: '100px' }}>Status</th>
              <th className="text-right" style={{ minWidth: '90px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.map((ae) => (
              <tr key={ae.id}>
                <td>
                  <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    {ae.target || ae.learnerName || 'Learner'}
                  </p>
                  <span className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                    {ae.email || ae.learnerEmail || '—'}
                  </span>
                </td>
                <td>
                  <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                    {ae.course || ae.courseTitle || 'Assigned Course'}
                  </span>
                  <span className="text-[11px] block mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                    Batch: {ae.batch || 'General Cohort'}
                  </span>
                </td>
                <td className="font-mono text-[12px] whitespace-nowrap">{ae.enrolledOn || ae.enrolledAt || '—'}</td>
                <td className="font-mono text-[12px] font-semibold whitespace-nowrap">{ae.deadline || '—'}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-16 h-1.5 rounded-full overflow-hidden"
                      style={{ height: '6px', backgroundColor: 'var(--color-progress-track, var(--color-bg-subtle))' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${ae.progress || 0}%`,
                          backgroundColor: (ae.progress || 0) === 100 ? 'var(--color-success)' : 'var(--color-primary)',
                        }}
                      />
                    </div>
                    <span className="font-mono text-[11.5px] tabular-nums font-semibold">
                      {ae.progress || 0}%
                    </span>
                  </div>
                </td>
                <td>
                  <StatusBadge status={ae.status} />
                </td>
                <td className="text-right">
                  <button
                    type="button"
                    onClick={() => onCancelEnrollment(ae.id)}
                    className="btn-danger-outline"
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                  >
                    Cancel
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ActiveEnrollmentsTable;
