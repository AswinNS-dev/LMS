import React from 'react';

export function StatusBadge({ variant = 'neutral', children, dot = false }) {
  return (
    <span className={'lr-badge lr-badge--' + variant}>
      {dot ? <span className="lr-badge__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
