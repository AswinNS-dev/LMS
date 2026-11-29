import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const res =
      mode === 'login'
        ? await login(email, password)
        : await register({ email, password, firstName, lastName, organizationName });

    setSubmitting(false);
    if (res.success) {
      const role = res.data?.user?.role;
      const requested = location.state?.from;
      const requestedPath = typeof requested === 'string' ? requested : requested?.pathname;
      const isSafePath = (prefix) =>
        typeof requestedPath === 'string' &&
        (requestedPath === prefix || requestedPath.startsWith(`${prefix}/`)) &&
        !requestedPath.startsWith(`${prefix}//`) &&
        !requestedPath.includes('..') &&
        !requestedPath.includes('\\');

      if (role === 'INSTRUCTOR') {
        navigate(isSafePath('/instructor') ? requestedPath : '/instructor', { replace: true });
      } else if (role === 'LEARNER') {
        navigate(isSafePath('/learner') ? requestedPath : '/learner/dashboard', { replace: true });
      } else if (role === 'ORG_ADMIN') {
        navigate(isSafePath('/organization') ? requestedPath : '/organization/dashboard', { replace: true });
      } else {
        navigate('/');
      }
    } else {
      setError(res.message || 'Authentication failed');
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '2rem auto' }}>
      <div className="card">
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            Register Organization
          </button>
        </div>

        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.35rem' }}>
          {mode === 'login' ? 'Welcome back' : 'Create your tenant account'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          {mode === 'login'
            ? 'Sign in with your TETRAVATE LMS credentials.'
            : 'Register a new user and organization workspace.'}
        </p>

        {error && (
          <div
            style={{
              background: 'var(--status-error-bg)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              padding: '0.65rem 0.85rem',
              borderRadius: '0.5rem',
              fontSize: '0.825rem',
              marginBottom: '1rem',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    className="form-input"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    className="form-input"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Organization Name</label>
                <input
                  className="form-input"
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Acme Learning"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@organization.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
