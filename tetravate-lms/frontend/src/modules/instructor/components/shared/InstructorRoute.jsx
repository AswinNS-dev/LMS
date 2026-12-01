import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { Card, Button } from './ui';
import '../../styles/instructor.css';

export function InstructorRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  useTheme();

  if (loading) {
    return (
      <div className="inst-auth-shell">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', fontSize: '14px', color: 'var(--color-text-muted)' }}>
          <span className="inst-spinner" aria-hidden="true" />
          <span>Verifying instructor session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== 'INSTRUCTOR') {
    return (
      <div className="inst-auth-shell">
        <Card style={{ maxWidth: '460px', width: '100%', textAlign: 'center' }}>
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
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '20px',
              fontWeight: 700,
              color: 'var(--color-text-primary)',
              marginBottom: '0.5rem',
            }}
          >
            Instructor Access Required
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '1.25rem' }}>
            Your current role (<span className="inst-mono-id">{user.role}</span>) does not have
            permission to access the Instructor workspace.
          </p>
          <Button as={Link} to="/" variant="primary">
            <ArrowLeft size={16} />
            Return to Platform Home
          </Button>
        </Card>
      </div>
    );
  }

  return children;
}
