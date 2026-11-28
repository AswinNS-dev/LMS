import React from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ChevronRight } from 'lucide-react';

export function PendingEvaluationsWidget({ evaluations, available }) {
  return (
    <div
      style={{
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '1rem 1.25rem',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ClipboardList size={16} style={{ color: 'var(--color-warning)' }} />
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Pending Evaluations
          </span>
        </div>
        <Link
          to="/instructor/grading"
          style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
        >
          Go to Grading <ChevronRight size={13} />
        </Link>
      </div>

      <div style={{ padding: '2rem 1.25rem', textAlign: 'center' }}>
        {!available ? (
          <>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: 'var(--color-warning-soft)',
                color: 'var(--color-warning)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <ClipboardList size={20} />
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '0.35rem' }}>
              Assignments coming in Phase 5
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
              Pending submission evaluations will appear here once assignments are set up.
            </div>
          </>
        ) : evaluations?.length === 0 ? (
          <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No pending evaluations — all caught up!
          </div>
        ) : null}
      </div>
    </div>
  );
}
