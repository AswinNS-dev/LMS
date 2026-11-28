import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../../hooks/useAuth';

export function InstructorRoute({ children }) {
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
        Verifying instructor session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== 'INSTRUCTOR') {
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
        <div className="inst-card" style={{ maxWidth: '460px', width: '100%', textAlign: 'center' }}>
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
            Instructor Access Required
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '1.25rem' }}>
            Your current role (<span className="inst-mono-id">{user.role}</span>) does not have
            permission to access the Instructor workspace.
          </p>
          <Link to="/" className="inst-btn-primary">
            <ArrowLeft size={16} />
            Return to Platform Home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
