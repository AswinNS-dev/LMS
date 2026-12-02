import React from 'react';

const BADGE_VARIANT_CLASS = {
  neutral: 'inst-badge-neutral',
  primary: 'inst-badge-primary',
  info: 'inst-badge-info',
  success: 'inst-badge-success',
  warning: 'inst-badge-warning',
  error: 'inst-badge-error',
};

/**
 * Standardized semantic status badge.
 */
export function Badge({ variant = 'neutral', className = '', children, ...props }) {
  const variantClass = BADGE_VARIANT_CLASS[variant] || BADGE_VARIANT_CLASS.neutral;
  return (
    <span className={`inst-badge ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </span>
  );
}
