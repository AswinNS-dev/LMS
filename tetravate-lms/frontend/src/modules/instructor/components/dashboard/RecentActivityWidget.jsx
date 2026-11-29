import React from 'react';
import { Activity, UserPlus } from 'lucide-react';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const TYPE_CONFIG = {
  ENROLLMENT: {
    icon: UserPlus,
    color: 'var(--color-success)',
    soft: 'var(--color-success-soft)',
    label: 'enrolled in',
  },
};

export function RecentActivityWidget({ activity, loading }) {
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
        <Activity size={16} style={{ color: 'var(--color-primary)' }} />
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
          Recent Activity
        </span>
      </div>

      <div style={{ padding: '0 1.25rem' }}>
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} style={{ padding: '0.85rem 0', borderBottom: '1px solid var(--color-border)', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--color-bg-subtle)', flexShrink: 0, animation: 'inst-pulse 1.5s ease-in-out infinite' }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div style={{ height: '13px', width: '70%', borderRadius: '4px', background: 'var(--color-bg-subtle)', animation: 'inst-pulse 1.5s ease-in-out infinite' }} />
                <div style={{ height: '11px', width: '40%', borderRadius: '4px', background: 'var(--color-bg-subtle)', animation: 'inst-pulse 1.5s ease-in-out infinite' }} />
              </div>
            </div>
          ))
        ) : !activity?.length ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
            No recent activity yet. Activity will appear once learners enroll in your courses.
          </div>
        ) : (
          activity.map((item) => {
            const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.ENROLLMENT;
            const Icon = cfg.icon;
            return (
              <div
                key={item.id}
                style={{
                  padding: '0.85rem 0',
                  borderBottom: '1px solid var(--color-border)',
                  display: 'flex',
                  gap: '0.75rem',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: cfg.soft,
                    color: cfg.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '1px',
                  }}
                >
                  <Icon size={15} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-primary)' }}>
                    <span style={{ fontWeight: 600 }}>{item.actor}</span>
                    {' '}{cfg.label}{' '}
                    <span style={{ fontWeight: 600 }}>{item.subject}</span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                    {timeAgo(item.occurredAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
