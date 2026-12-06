import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const ROLE_HOME = {
  PLATFORM_ADMIN: '/platform-admin/dashboard',
  ORG_ADMIN: '/organization/dashboard',
  INSTRUCTOR: '/instructor',
  LEARNER: '/learner/dashboard',
};

export function NotFoundPage() {
  const { user } = useAuth();
  const homePath = user ? ROLE_HOME[user.role] || '/' : '/';

  return (
    <div
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
      }}
    >
      <div className="card" style={{ maxWidth: '460px', width: '100%', textAlign: 'center' }}>
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '12px',
            backgroundColor: 'var(--color-warning-soft)',
            color: 'var(--color-warning)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '1rem',
          }}
        >
          <AlertTriangle size={26} />
        </div>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.85rem',
            fontWeight: 700,
            color: 'var(--color-primary)',
            marginBottom: '0.35rem',
          }}
        >
          404 • PAGE NOT FOUND
        </div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          The page you requested does not exist
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Check the URL or return to your workspace.
        </p>
        <Link to={homePath} className="btn btn-primary">
          <ArrowLeft size={16} />
          <span>{user ? 'Return to My Workspace' : 'Return to Home'}</span>
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
