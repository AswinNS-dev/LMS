import React from 'react';

const STATUS_MAP = {
  ACTIVE: { label: 'Active', cls: 'pa-badge-success' },
  PUBLISHED: { label: 'Published', cls: 'pa-badge-success' },
  PAID: { label: 'Paid', cls: 'pa-badge-success' },
  SUCCESS: { label: 'Success', cls: 'pa-badge-success' },

  PENDING: { label: 'Pending', cls: 'pa-badge-warning' },
  EXPIRING: { label: 'Expiring', cls: 'pa-badge-warning' },
  DRAFT: { label: 'Draft', cls: 'pa-badge-warning' },
  WARNING: { label: 'Warning', cls: 'pa-badge-warning' },

  SUSPENDED: { label: 'Suspended', cls: 'pa-badge-error' },
  EXPIRED: { label: 'Expired', cls: 'pa-badge-error' },
  OVERDUE: { label: 'Overdue', cls: 'pa-badge-error' },
  FAILURE: { label: 'Failure', cls: 'pa-badge-error' },
  ERROR: { label: 'Error', cls: 'pa-badge-error' },

  INACTIVE: { label: 'Inactive', cls: 'pa-badge-neutral' },
  ARCHIVED: { label: 'Archived', cls: 'pa-badge-neutral' },
  CANCELLED: { label: 'Cancelled', cls: 'pa-badge-neutral' },

  PLATFORM_ADMIN: { label: 'Platform Admin', cls: 'pa-badge-primary' },
  ORG_ADMIN: { label: 'Org Admin', cls: 'pa-badge-info' },
  INSTRUCTOR: { label: 'Instructor', cls: 'pa-badge-success' },
  LEARNER: { label: 'Learner', cls: 'pa-badge-neutral' },
};

export function StatusBadge({ value, customLabel }) {
  const key = String(value || '').toUpperCase();
  const cfg = STATUS_MAP[key] || { label: value || 'Unknown', cls: 'pa-badge-neutral' };
  return <span className={`pa-badge ${cfg.cls}`}>{customLabel || cfg.label}</span>;
}
