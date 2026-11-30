import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, Info, Loader2, ArrowLeft } from 'lucide-react';
import { apiService } from '../services/api';
import { AuthLayout } from './auth/AuthLayout';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setStatusMessage(null);

    if (!email.trim()) {
      setFieldError('Email address is required.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setFieldError('Please enter a valid email address.');
      return;
    }
    setFieldError('');

    setSubmitting(true);
    const res = await apiService.forgotPassword(email.trim());
    setSubmitting(false);

    if (res.success) {
      setStatusMessage({ type: 'success', text: res.message });
    } else if (res.error?.code === 'EMAIL_NOT_CONFIGURED') {
      setStatusMessage({
        type: 'warning',
        text: 'Automated password reset emails are not configured on this server. Please contact your Platform or Organization Administrator to reset your password.',
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: res.message || 'Unable to process password reset request.',
      });
    }
  };

  return (
    <AuthLayout>
      <h2 className="tv-auth-title">Reset your password</h2>
      <p className="tv-auth-subtitle">
        Enter the email address associated with your TETRAVATE LMS account.
      </p>

      {statusMessage && (
        <div className={`tv-auth-alert ${statusMessage.type}`} role="alert">
          {statusMessage.type === 'warning' ? (
            <Info size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="tv-auth-field">
          <label htmlFor="forgot-email" className="tv-auth-label">Email Address</label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            className={`tv-auth-input ${fieldError ? 'has-error' : ''}`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldError) setFieldError('');
            }}
            placeholder="name@organization.com"
            disabled={submitting}
          />
          {fieldError && <span className="tv-auth-field-error">{fieldError}</span>}
        </div>

        <button type="submit" className="tv-auth-submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={16} className="spin" />
              <span>Checking reset options...</span>
            </>
          ) : (
            <>
              <Mail size={16} />
              <span>Request Password Reset</span>
            </>
          )}
        </button>
      </form>

      <div className="tv-auth-switch">
        <Link to="/login" className="tv-auth-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ArrowLeft size={14} /> Back to Sign In
        </Link>
      </div>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
