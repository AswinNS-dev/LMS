import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AuthLayout } from './auth/AuthLayout';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getFriendlyRegisterError(res) {
  const code = res?.error?.code;
  if (code === 'EMAIL_EXISTS') return 'An account with this email address already exists.';
  if (code === 'ORGANIZATION_EXISTS') return 'An organization with this name is already registered.';
  if (code === 'WEAK_PASSWORD') return 'Password must be at least 8 characters and include letters and numbers.';
  if (code === 'PASSWORD_MISMATCH') return 'Password and Confirm Password do not match.';
  if (code === 'DATABASE_UNAVAILABLE') return 'Database service is currently unavailable. Please verify PostgreSQL is running.';
  if (code === 'NETWORK_ERROR') return 'Unable to reach the registration server. Please try again.';
  return res?.message || 'Unable to complete registration. Please review your details and try again.';
}

export function RegisterOrganizationPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    organizationName: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registeredResult, setRegisteredResult] = useState(null);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!form.firstName.trim()) errors.firstName = 'First name is required.';
    if (!form.lastName.trim()) errors.lastName = 'Last name is required.';

    if (!form.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!form.password) {
      errors.password = 'Password is required.';
    } else if (
      form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/[0-9]/.test(form.password)
    ) {
      errors.password = 'Use at least 8 characters with both letters and numbers.';
    }

    if (!form.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!form.organizationName.trim()) {
      errors.organizationName = 'Organization name is required.';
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
    const res = await register({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
      organizationName: form.organizationName.trim(),
    });
    setSubmitting(false);

    if (res.success && res.data) {
      setRegisteredResult({
        organizationName: res.data.organization?.name || form.organizationName.trim(),
        adminEmail: res.data.user?.email || form.email.trim(),
      });
    } else {
      setServerError(getFriendlyRegisterError(res));
    }
  };

  if (registeredResult) {
    return (
      <AuthLayout>
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'var(--auth-success-soft)',
              color: 'var(--auth-success)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <CheckCircle2 size={28} />
          </div>

          <h2 className="tv-auth-title">Your organization has been successfully registered!</h2>
          <p className="tv-auth-subtitle" style={{ marginBottom: 20 }}>
            Your tenant workspace and administrator account are ready.
          </p>

          <div
            style={{
              textAlign: 'left',
              background: 'var(--auth-subtle)',
              border: '1px solid var(--auth-border)',
              borderRadius: 10,
              padding: '14px 16px',
              marginBottom: 22,
              fontSize: 13.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--auth-text-muted)' }}>Organization</span>
              <strong style={{ color: 'var(--auth-text-primary)' }}>{registeredResult.organizationName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--auth-text-muted)' }}>Administrator Email</span>
              <strong style={{ color: 'var(--auth-text-primary)' }}>{registeredResult.adminEmail}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--auth-text-muted)' }}>Assigned Role</span>
              <strong style={{ color: 'var(--auth-primary)' }}>Organization Admin</strong>
            </div>
          </div>

          <button
            type="button"
            className="tv-auth-submit"
            onClick={() => navigate('/organization/dashboard', { replace: true })}
          >
            <span>Continue to Organization Workspace</span>
            <ArrowRight size={16} />
          </button>

          <div className="tv-auth-switch">
            Want to sign in with another account?{' '}
            <Link to="/login" className="tv-auth-link">
              Go to Sign In
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h2 className="tv-auth-title">Register your organization</h2>
      <p className="tv-auth-subtitle">
        Create a dedicated tenant workspace and primary administrator account.
      </p>

      {serverError && (
        <div className="tv-auth-alert error" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="tv-auth-section-label">Administrator Information</div>

        <div className="tv-auth-row-2">
          <div className="tv-auth-field">
            <label htmlFor="reg-first-name" className="tv-auth-label">First Name</label>
            <input
              id="reg-first-name"
              type="text"
              autoComplete="given-name"
              className={`tv-auth-input ${fieldErrors.firstName ? 'has-error' : ''}`}
              value={form.firstName}
              onChange={(e) => setField('firstName', e.target.value)}
              placeholder="Jane"
              disabled={submitting}
            />
            {fieldErrors.firstName && <span className="tv-auth-field-error">{fieldErrors.firstName}</span>}
          </div>

          <div className="tv-auth-field">
            <label htmlFor="reg-last-name" className="tv-auth-label">Last Name</label>
            <input
              id="reg-last-name"
              type="text"
              autoComplete="family-name"
              className={`tv-auth-input ${fieldErrors.lastName ? 'has-error' : ''}`}
              value={form.lastName}
              onChange={(e) => setField('lastName', e.target.value)}
              placeholder="Doe"
              disabled={submitting}
            />
            {fieldErrors.lastName && <span className="tv-auth-field-error">{fieldErrors.lastName}</span>}
          </div>
        </div>

        <div className="tv-auth-field">
          <label htmlFor="reg-email" className="tv-auth-label">Email Address</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            className={`tv-auth-input ${fieldErrors.email ? 'has-error' : ''}`}
            value={form.email}
            onChange={(e) => setField('email', e.target.value)}
            placeholder="admin@organization.com"
            disabled={submitting}
          />
          {fieldErrors.email && <span className="tv-auth-field-error">{fieldErrors.email}</span>}
        </div>

        <div className="tv-auth-row-2">
          <div className="tv-auth-field">
            <label htmlFor="reg-password" className="tv-auth-label">Password</label>
            <div className="tv-auth-input-wrap">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={`tv-auth-input has-toggle ${fieldErrors.password ? 'has-error' : ''}`}
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                placeholder="Min 8 chars, letter + number"
                disabled={submitting}
              />
              <button
                type="button"
                className="tv-auth-eye-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && <span className="tv-auth-field-error">{fieldErrors.password}</span>}
          </div>

          <div className="tv-auth-field">
            <label htmlFor="reg-confirm-password" className="tv-auth-label">Confirm Password</label>
            <div className="tv-auth-input-wrap">
              <input
                id="reg-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                className={`tv-auth-input has-toggle ${fieldErrors.confirmPassword ? 'has-error' : ''}`}
                value={form.confirmPassword}
                onChange={(e) => setField('confirmPassword', e.target.value)}
                placeholder="Re-enter password"
                disabled={submitting}
              />
              <button
                type="button"
                className="tv-auth-eye-btn"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.confirmPassword && <span className="tv-auth-field-error">{fieldErrors.confirmPassword}</span>}
          </div>
        </div>

        <div className="tv-auth-section-label">Organization Information</div>

        <div className="tv-auth-field">
          <label htmlFor="reg-org-name" className="tv-auth-label">Organization Name</label>
          <input
            id="reg-org-name"
            type="text"
            className={`tv-auth-input ${fieldErrors.organizationName ? 'has-error' : ''}`}
            value={form.organizationName}
            onChange={(e) => setField('organizationName', e.target.value)}
            placeholder="e.g. Acme Learning Academy"
            disabled={submitting}
          />
          {fieldErrors.organizationName && <span className="tv-auth-field-error">{fieldErrors.organizationName}</span>}
        </div>

        <button type="submit" className="tv-auth-submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={16} className="spin" />
              <span>Creating your organization...</span>
            </>
          ) : (
            <>
              <Building2 size={16} />
              <span>Create Account</span>
            </>
          )}
        </button>
      </form>

      <div className="tv-auth-switch">
        Already have an account?{' '}
        <Link to="/login" className="tv-auth-link">
          Sign In
        </Link>
      </div>
    </AuthLayout>
  );
}

export default RegisterOrganizationPage;
