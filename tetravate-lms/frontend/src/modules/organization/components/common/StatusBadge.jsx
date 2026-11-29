import React from 'react';

export const StatusBadge = ({
  status,
  variant,
  className = '',
  size = 'md',
}) => {
  let computedVariant = variant;

  if (!computedVariant && status) {
    const s = String(status).toLowerCase();
    if (s === 'active' || s === 'published' || s === 'completed' || s === 'passed') {
      computedVariant = 'success';
    } else if (s === 'draft' || s === 'pending' || s === 'upcoming' || s === 'pending evaluation' || s === 'maintenance window') {
      computedVariant = 'warning';
    } else if (s === 'inactive' || s === 'archived' || s === 'failed' || s === 'cancelled' || s === 'rejected' || s === 'deadline reminder' || s === 'urgent alert') {
      computedVariant = 'error';
    } else if (s === 'organization admin') {
      computedVariant = 'navy';
    } else if (s === 'instructor' || s === 'curriculum update' || s === 'scheduled') {
      computedVariant = 'info';
    } else if (s === 'learner' || s === 'system notice') {
      computedVariant = 'primary';
    } else {
      computedVariant = 'primary';
    }
  }

  const variantClass = `pill-${computedVariant || 'primary'}`;
  const sizeClass = size === 'sm' ? 'text-[10.5px] px-2 py-0.5' : 'text-[11.5px] px-2.5 py-0.5';

  return (
    <span className={`pill-badge ${variantClass} ${sizeClass} ${className}`}>
      {status}
    </span>
  );
};

export default StatusBadge;
