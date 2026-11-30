import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AuthLayout } from './auth/AuthLayout';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getFriendlyAuthError(res) {
  const code = res?.error?.code;
  if (code === 'INVALID_CREDENTIALS') return 'Invalid email address or password. Please try again.';
  if (code === 'ACCOUNT_INACTIVE') return 'Your account is inactive or deactivated. Please contact your administrator.';
  if (code === 'ORGANIZATION_INACTIVE') return 'Your organization workspace is currently suspended or inactive.';
  if (code === 'DATABASE_UNAVAILABLE') return 'Unable to connect to the database. Please ensure PostgreSQL is running.';
  if (code === 'NETWORK_ERROR') return 'Unable to reach the authentication server. Please try again.';
  return res?.message || 'Sign in failed. Please check your credentials and try again.';
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setServerError('');

    if (!validate()) return;

    setSubmitting(true);
    const res = await login(email.trim(), password);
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

      if (role === 'PLATFORM_ADMIN') {
        navigate(isSafePath('/platform-admin') ? requestedPath : '/platform-admin/dashboard', { replace: true });
      } else if (role === 'ORG_ADMIN') {
        navigate(isSafePath('/organization') ? requestedPath : '/organization/dashboard', { replace: true });
      } else if (role === 'INSTRUCTOR') {
        navigate(isSafePath('/instructor') ? requestedPath : '/instructor', { replace: true });
      } else if (role === 'LEARNER') {
        navigate(isSafePath('/learner') ? requestedPath : '/learner/dashboard', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } else {
      setServerError(getFriendlyAuthError(res));
    }
  };

  return (
    <AuthLayout>
      <h2 className="tv-auth-title">Sign in to your account</h2>
      <p className="tv-auth-subtitle">
        Enter your TETRAVATE LMS credentials to access your workspace.
      </p>

      {serverError && (
        <div className="tv-auth-alert error" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="tv-auth-field">
          <label htmlFor="signin-email" className="tv-auth-label">
            Email Address
          </label>
          <input
            id="signin-email"
            type="email"
            autoComplete="email"
            className={`tv-auth-input ${fieldErrors.email ? 'has-error' : ''}`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder="name@organization.com"
            disabled={submitting}
          />
          {fieldErrors.email && <span className="tv-auth-field-error">{fieldErrors.email}</span>}
        </div>

        <div className="tv-auth-field">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label htmlFor="signin-password" className="tv-auth-label">
              Password
            </label>
            <Link to="/forgot-password" className="tv-auth-link" style={{ fontSize: 12.5 }}>
              Forgot password?
            </Link>
          </div>
          <div className="tv-auth-input-wrap">
            <input
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`tv-auth-input has-toggle ${fieldErrors.password ? 'has-error' : ''}`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
              }}
              placeholder="Enter your password"
              disabled={submitting}
            />
            <button
              type="button"
              className="tv-auth-eye-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {fieldErrors.password && <span className="tv-auth-field-error">{fieldErrors.password}</span>}
        </div>

        <button type="submit" className="tv-auth-submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={16} className="spin" />
              <span>Signing you in...</span>
            </>
          ) : (
            <>
              <LogIn size={16} />
              <span>Sign In</span>
            </>
          )}
        </button>
      </form>

      <div className="tv-auth-switch">
        New organization?{' '}
        <Link to="/register" className="tv-auth-link">
          Register Organization
        </Link>
      </div>

      {/* Demo Credentials for Quick Testing */}
      <div
        style={{
          marginTop: 16,
          padding: '12px 14px',
          borderRadius: 10,
          background: 'var(--auth-subtle)',
          border: '1px solid var(--auth-border)',
          fontSize: 12,
        }}
      >
        <div
          style={{
            fontWeight: 700,
            color: 'var(--auth-text-primary)',
            marginBottom: 8,
            fontSize: 11.5,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          Demo Credentials (Click to Fill)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[
            { role: 'Org Admin', email: 'admin1@tetravate.local', pass: 'Tetravate@123' },
            { role: 'Instructor', email: 'instructor1a@tetravate.local', pass: 'Tetravate@123' },
            { role: 'Learner (QA)', email: 'learner1a@tetravate.local', pass: 'Tetravate@123' },
            { role: 'Learner (Demo)', email: 'learner@tetravate.local', pass: 'Learner@12345' },
          ].map((demo) => (
            <button
              key={demo.email}
              type="button"
              onClick={() => {
                setEmail(demo.email);
                setPassword(demo.pass);
                setFieldErrors({});
                setServerError('');
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '4px 8px',
                width: '100%',
                textAlign: 'left',
                padding: '6px 8px',
                borderRadius: 6,
                border: '1px solid var(--auth-border)',
                background: 'var(--auth-surface)',
                color: 'var(--auth-text-body)',
                cursor: 'pointer',
                fontSize: 11.5,
              }}
            >
              <strong style={{ color: 'var(--auth-primary)' }}>{demo.role}</strong>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, wordBreak: 'break-all' }}>
                {demo.email} / {demo.pass}
              </span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
