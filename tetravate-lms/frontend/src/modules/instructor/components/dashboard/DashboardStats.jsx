import React from 'react';
import { BookOpen, Users, PlayCircle, ClipboardList } from 'lucide-react';

const STAT_CONFIGS = [
  {
    key: 'assignedCourses',
    label: 'Assigned Courses',
    icon: BookOpen,
    color: 'var(--color-primary)',
    softColor: 'var(--color-primary-soft)',
  },
  {
    key: 'totalLearners',
    label: 'Total Learners',
    icon: Users,
    color: 'var(--color-success)',
    softColor: 'var(--color-success-soft)',
  },
  {
    key: 'activeCourses',
    label: 'Active Courses',
    icon: PlayCircle,
    color: 'var(--color-info)',
    softColor: 'var(--color-info-soft)',
  },
  {
    key: 'pendingEvaluations',
    label: 'Pending Evaluations',
    icon: ClipboardList,
    color: 'var(--color-warning)',
    softColor: 'var(--color-warning-soft)',
  },
];

function SkeletonCard() {
  return (
    <div
      style={{
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        padding: '1.25rem',
      }}
    >
      <div
        style={{
          height: '36px',
          width: '36px',
          borderRadius: '8px',
          background: 'var(--color-bg-subtle)',
          marginBottom: '0.75rem',
          animation: 'inst-pulse 1.5s ease-in-out infinite',
        }}
      />
      <div
        style={{
          height: '28px',
          width: '48px',
          borderRadius: '6px',
          background: 'var(--color-bg-subtle)',
          marginBottom: '0.4rem',
          animation: 'inst-pulse 1.5s ease-in-out infinite',
        }}
      />
      <div
        style={{
          height: '14px',
          width: '100px',
          borderRadius: '4px',
          background: 'var(--color-bg-subtle)',
          animation: 'inst-pulse 1.5s ease-in-out infinite',
        }}
      />
    </div>
  );
}

export function DashboardStats({ kpis, loading }) {
  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {STAT_CONFIGS.map((s) => <SkeletonCard key={s.key} />)}
      </div>
    );
  }

  return (
    <>
      <style>{`
        @keyframes inst-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {STAT_CONFIGS.map(({ key, label, icon: Icon, color, softColor }) => (
          <div
            key={key}
            style={{
              background: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.25rem',
            }}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '9px',
                background: softColor,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.85rem',
              }}
            >
              <Icon size={19} />
            </div>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '28px',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                lineHeight: 1,
                marginBottom: '0.3rem',
              }}
            >
              {kpis?.[key] ?? 0}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', fontWeight: 500 }}>
              {label}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
