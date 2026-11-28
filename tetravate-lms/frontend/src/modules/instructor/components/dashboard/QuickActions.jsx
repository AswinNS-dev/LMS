import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FolderKanban, Users, FileText, CheckSquare } from 'lucide-react';

const ACTIONS = [
  { label: 'My Courses',     to: '/instructor/courses',     icon: BookOpen,     color: 'var(--color-primary)',  soft: 'var(--color-primary-soft)' },
  { label: 'Course Content', to: '/instructor/content',     icon: FolderKanban, color: 'var(--color-info)',     soft: 'var(--color-info-soft)'    },
  { label: 'My Learners',    to: '/instructor/learners',    icon: Users,        color: 'var(--color-success)',  soft: 'var(--color-success-soft)' },
  { label: 'Assignments',    to: '/instructor/assignments', icon: FileText,     color: 'var(--color-warning)',  soft: 'var(--color-warning-soft)' },
  { label: 'Grading',        to: '/instructor/grading',     icon: CheckSquare,  color: '#8B5CF6',               soft: '#EDE9FE'                   },
];

export function QuickActions() {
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
        }}
      >
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
          Quick Actions
        </span>
      </div>
      <div
        style={{
          padding: '1rem 1.25rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '0.75rem',
        }}
      >
        {ACTIONS.map(({ label, to, icon: Icon, color, soft }) => (
          <Link
            key={to}
            to={to}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '1rem 0.5rem',
              borderRadius: '10px',
              background: 'var(--color-bg-subtle)',
              border: '1px solid var(--color-border)',
              textDecoration: 'none',
              transition: 'border-color 0.15s, background 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = color;
              e.currentTarget.style.background = soft;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.background = 'var(--color-bg-subtle)';
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: soft,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={18} />
            </div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-body)', textAlign: 'center' }}>
              {label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
