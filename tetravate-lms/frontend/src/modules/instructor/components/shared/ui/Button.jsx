import React from 'react';

const VARIANT_CLASS = {
  primary: 'inst-btn-primary',
  secondary: 'inst-btn-secondary',
  outline: 'inst-btn-outline',
  ghost: 'inst-btn-ghost',
  destructive: 'inst-btn-destructive',
  'destructive-soft': 'inst-btn-destructive-soft',
};

const SIZE_CLASS = {
  sm: 'inst-btn-sm',
  md: '',
  lg: 'inst-btn-lg',
};

/**
 * Standardized Instructor workspace button with variants, sizing, and loading state.
 */
export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const variantClass = VARIANT_CLASS[variant] || VARIANT_CLASS.primary;
  const sizeClass = SIZE_CLASS[size] || '';
  const isButton = Component === 'button';

  return (
    <Component
      {...(isButton ? { type, disabled: disabled || loading } : {})}
      aria-busy={loading || undefined}
      className={`${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {loading && <span className="inst-spinner" aria-hidden="true" />}
      {children}
    </Component>
  );
}

/**
 * Compact square icon button for toolbar and row actions.
 */
export function IconButton({
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inst-icon-btn ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
