import React from 'react';

export function ProgressBar({ value = 0, tone = 'primary', size = 'md', label }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className={'lr-progress lr-progress--' + size + ' lr-progress--' + tone}
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(safe)}
      aria-label={label || 'Course progress'}
    >
      <span className="lr-progress__fill" style={{ width: safe + '%' }} />
    </div>
  );
}
