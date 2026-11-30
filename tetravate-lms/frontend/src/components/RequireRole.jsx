import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const ROLE_HOME = {
  PLATFORM_ADMIN: '/platform-admin/dashboard',
  ORG_ADMIN: '/organization/dashboard',
  INSTRUCTOR: '/instructor',
  LEARNER: '/learner/dashboard',
};

/**
 * Role-based route guard for protected LMS portals.
 * Redirects unauthenticated visitors to /login and blocks mismatched roles.
 */
export function RequireRole({ allowedRoles, portalName, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--color-bg-canvas)',
          color: 'var(--color-text-muted)',
          fontSize: '14px',
        }}
      >
        Verifying {portalName} session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const myHome = ROLE_HOME[user.role] || '/';
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--color-bg-canvas)',
          padding: '1.5rem',
        }}
      >
        <div className="card" style={{ maxWidth: '460px', width: '100%', textAlign: 'center' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              backgroundColor: 'var(--color-error-soft)',
              color: 'var(--color-error)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <ShieldAlert size={24} />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '0.5rem' }}>
            {portalName} Access Required
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '1.25rem' }}>
            Your current role (<code>{user.role}</code>) does not have permission to access the{' '}
            {portalName}.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to={myHome} className="btn btn-primary">
              Go to My Workspace
            </Link>
            <Link to="/" className="btn btn-secondary">
              <ArrowLeft size={16} />
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
