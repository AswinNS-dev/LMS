import React from 'react';

/**
 * Standardized surface card container with subtle border and minimal shadow.
 */
export function Card({
  compact = false,
  interactive = false,
  className = '',
  children,
  ...props
}) {
  const classes = [
    'inst-card',
    compact ? 'inst-card-compact' : '',
    interactive ? 'inst-card-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ className = '', children, ...props }) {
  return (
    <div className={`inst-card-header ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ as: Component = 'h3', className = '', children, ...props }) {
  return (
    <Component className={`inst-card-title ${className}`.trim()} {...props}>
      {children}
    </Component>
  );
}

export function CardDescription({ className = '', children, ...props }) {
  return (
    <p className={`inst-card-subtitle ${className}`.trim()} {...props}>
      {children}
    </p>
  );
}

export function CardFooter({ className = '', children, ...props }) {
  return (
    <div className={`inst-card-footer ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}
