import React from 'react';
import { useAuth } from '../../../../hooks/useAuth';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function WelcomeSection() {
  const { user, organization } = useAuth();

  const firstName =
    user?.firstName ||
    (user?.email ? user.email.split('@')[0] : 'Instructor');

  return (
    <div
      style={{
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        padding: '1.25rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}
    >
      <div>
        <h2
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '22px',
            fontWeight: 700,
            color: 'var(--color-text-primary)',
            marginBottom: '0.25rem',
          }}
        >
          {getGreeting()}, {firstName} 👋
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
          {organization?.name && (
            <span
              style={{
                color: 'var(--color-primary)',
                fontWeight: 600,
                marginRight: '0.5rem',
              }}
            >
              {organization.name}
            </span>
          )}
          Here's an overview of your teaching workspace.
        </p>
      </div>
      <div
        style={{
          fontSize: '13px',
          color: 'var(--color-text-muted)',
          background: 'var(--color-bg-subtle)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          padding: '0.4rem 0.85rem',
          whiteSpace: 'nowrap',
        }}
      >
        {formatDate()}
      </div>
    </div>
  );
}
