import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';

export const PendingEnrollmentsTable = ({
  pendingEnrollments = [],
  onDecide,
}) => {
  return (
    <div className="surface-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center gap-2">
          <Clock style={{ width: '16px', height: '16px', color: 'var(--color-warning)' }} />
          <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
            Pending Learner Enrollment Requests
          </h3>
        </div>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded pill-warning font-semibold tabular-nums">
          {pendingEnrollments.length} Pending
        </span>
      </div>

      {pendingEnrollments.length === 0 ? (
        <div className="py-6 text-center space-y-1">
          <CheckCircle2 style={{ width: '24px', height: '24px', color: 'var(--color-success)', margin: '0 auto', display: 'block' }} />
          <p className="text-[13px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
            All requests processed
          </p>
          <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
            No pending enrollment authorizations awaiting approval.
          </p>
        </div>
      ) : (
        <div className="org-table-container">
          <table className="org-table">
            <thead>
            <tr>
              <th style={{ minWidth: '180px' }}>Learner</th>
              <th style={{ minWidth: '220px' }}>Requested Course</th>
              <th style={{ minWidth: '130px' }}>Requested Date</th>
              <th className="text-right" style={{ minWidth: '160px' }}>Actions</th>
            </tr>
            </thead>
            <tbody>
              {pendingEnrollments.map((pe) => (
                <tr key={pe.id}>
                  <td>
                    <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      {pe.learner}
                    </p>
                    <span className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                      {pe.email || 'learner@apextech.edu'}
                    </span>
                  </td>
                  <td>
                    <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                      {pe.course}
                    </span>
                    <span className="text-[11px] block mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      Batch: {pe.batch || 'General Cohort'}
                    </span>
                  </td>
                  <td className="font-mono text-[12px]">
                    {pe.date}
                  </td>
                  <td className="text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => onDecide(pe.id, true)}
                      className="px-3 py-1 rounded-lg pill-success text-[11.5px] font-semibold hover:opacity-85 transition-opacity cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecide(pe.id, false)}
                      className="px-3 py-1 rounded-lg pill-error text-[11.5px] font-semibold hover:opacity-85 transition-opacity cursor-pointer"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PendingEnrollmentsTable;
