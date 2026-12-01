import React, { useId } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

/**
 * Accessible form field wrapper with label, optional hint, and validation error.
 */
export function FormField({
  label,
  required = false,
  hint = '',
  error = '',
  htmlFor,
  className = '',
  children,
}) {
  const generatedId = useId();
  const controlId = htmlFor || generatedId;
  const errorId = error ? `${controlId}-error` : undefined;
  const hintId = hint && !error ? `${controlId}-hint` : undefined;

  const enhancedChild = React.isValidElement(children)
    ? React.cloneElement(children, {
        id: children.props.id || controlId,
        'aria-invalid': error ? true : children.props['aria-invalid'],
        'aria-describedby':
          [children.props['aria-describedby'], errorId, hintId].filter(Boolean).join(' ') ||
          undefined,
      })
    : children;

  return (
    <div className={`inst-field ${className}`.trim()}>
      {label && (
        <label htmlFor={controlId} className="inst-label">
          <span>{label}</span>
          {required && (
            <span className="inst-label-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {enhancedChild}
      {error && (
        <span id={errorId} className="inst-field-error" role="alert">
          {error}
        </span>
      )}
      {!error && hint && (
        <span id={hintId} className="inst-field-hint">
          {hint}
        </span>
      )}
    </div>
  );
}

export function Input({ invalid = false, className = '', ...props }) {
  return (
    <input
      className={`inst-input ${invalid ? 'inst-input-error' : ''} ${className}`.trim()}
      {...props}
    />
  );
}

export function Select({ invalid = false, className = '', children, ...props }) {
  return (
    <select
      className={`inst-select ${invalid ? 'inst-input-error' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ invalid = false, className = '', ...props }) {
  return (
    <textarea
      className={`inst-textarea ${invalid ? 'inst-input-error' : ''} ${className}`.trim()}
      {...props}
    />
  );
}

const ALERT_CONFIG = {
  error: { cls: 'inst-alert-error', Icon: AlertCircle },
  success: { cls: 'inst-alert-success', Icon: CheckCircle2 },
  warning: { cls: 'inst-alert-warning', Icon: AlertTriangle },
  info: { cls: 'inst-alert-info', Icon: Info },
};

export function FormAlert({ variant = 'error', className = '', children, ...props }) {
  if (!children) return null;
  const { cls, Icon } = ALERT_CONFIG[variant] || ALERT_CONFIG.error;
  return (
    <div
      className={`inst-alert ${cls} ${className}`.trim()}
      role={variant === 'error' ? 'alert' : 'status'}
      {...props}
    >
      <Icon size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
      <div>{children}</div>
    </div>
  );
}
