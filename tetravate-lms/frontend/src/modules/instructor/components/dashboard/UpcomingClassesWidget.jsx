import React from 'react';
import { Calendar } from 'lucide-react';

export function UpcomingClassesWidget({ classes, available }) {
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
          gap: '0.5rem',
        }}
      >
        <Calendar size={16} style={{ color: 'var(--color-info)' }} />
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
          Upcoming Classes
        </span>
      </div>

      <div style={{ padding: '2rem 1.25rem', textAlign: 'center' }}>
        {!available ? (
          <>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: 'var(--color-info-soft)',
                color: 'var(--color-info)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <Calendar size={20} />
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '0.35rem' }}>
              Schedule coming in Phase 7
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
              Class schedule and upcoming sessions will appear here once scheduling is set up.
            </div>
          </>
        ) : classes?.length === 0 ? (
          <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No upcoming classes scheduled.
          </div>
        ) : null}
      </div>
    </div>
  );
}
