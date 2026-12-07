import React from 'react';
import { CheckCircle2, Clock, UserPlus, Layers, Award, ArrowUpRight } from 'lucide-react';

export const PendingApprovals = ({ approvals = [], onResolve, onNavigateToQueue }) => {
  const getTypeIcon = (type) => {
    switch (type) {
      case 'Enrollment Request':
        return <UserPlus className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />;
      case 'Grade Sign-Off':
        return <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--color-success)' }} />;
      case 'Batch Transfer':
        return <Layers className="w-3.5 h-3.5" style={{ color: 'var(--color-warning)' }} />;
      case 'Certificate Issuance':
        return <Award className="w-3.5 h-3.5" style={{ color: 'var(--color-info)' }} />;
      default:
        return <Clock className="w-3.5 h-3.5" style={{ color: 'var(--color-warning)' }} />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'Enrollment Request':
        return 'var(--color-primary)';
      case 'Grade Sign-Off':
        return 'var(--color-success)';
      case 'Batch Transfer':
        return 'var(--color-warning)';
      case 'Certificate Issuance':
        return 'var(--color-info)';
      default:
        return 'var(--color-warning)';
    }
  };

  return (
    <div className="surface-card rounded-2xl p-5 flex flex-col justify-between h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-2 min-w-0">
            <Clock style={{ width: '16px', height: '16px', color: 'var(--color-warning)' }} />
            <div>
              <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                Pending Operations Queue
              </h3>
              <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                Administrative sign-offs requiring action
              </p>
            </div>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-0.5 rounded pill-warning font-semibold tabular-nums">
            {approvals.length} Pending
          </span>
        </div>

        {/* List of Approvals */}
        {approvals.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <CheckCircle2 style={{ width: '28px', height: '28px', color: 'var(--color-success)', margin: '0 auto', display: 'block' }} />
            <p className="text-[13px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
              All operations cleared
            </p>
            <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
              No pending enrollment requests or administrative sign-offs.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {approvals.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all"
                style={{
                  backgroundColor: 'var(--color-bg-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="min-w-0 flex items-start gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}
                  >
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold" style={{ color: getTypeColor(item.type) }}>
                        {item.type}
                      </span>
                      <span style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>•</span>
                      <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                        {item.time}
                      </span>
                    </div>
                    <p className="text-[12.5px] font-semibold truncate mt-0.5" style={{ color: 'var(--color-text-primary)' }} title={item.subject}>
                      {item.subject}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onResolve(item.id, true)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-opacity cursor-pointer hover:opacity-85"
                    style={{
                      backgroundColor: 'var(--color-success-soft)',
                      color: 'var(--color-success)',
                      border: '1px solid var(--color-success-border)',
                    }}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolve(item.id, false)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-opacity cursor-pointer hover:opacity-85"
                    style={{
                      backgroundColor: 'var(--color-error-soft)',
                      color: 'var(--color-error)',
                      border: '1px solid var(--color-error-border)',
                    }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clean Bottom Summary / SLA Indicator */}
      <div className="pt-3 mt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11.5px]" style={{ borderColor: 'var(--color-border)' }}>
        <span style={{ color: 'var(--color-text-muted)' }}>
          Queue Status: <strong style={{ color: 'var(--color-success)' }}>SLA Compliant (0 Overdue)</strong>
        </span>
        <button
          type="button"
          onClick={onNavigateToQueue}
          className="text-[11.5px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
          style={{ color: 'var(--color-primary)' }}
        >
          <span>Operations Queue</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export default PendingApprovals;
