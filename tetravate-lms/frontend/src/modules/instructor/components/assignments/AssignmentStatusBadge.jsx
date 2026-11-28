import React from 'react';

const ASSIGNMENT_STYLES = {
  PUBLISHED: { label: 'Published', className: 'inst-badge inst-badge-success' },
  DRAFT: { label: 'Draft', className: 'inst-badge inst-badge-warning' },
  ARCHIVED: { label: 'Archived', className: 'inst-badge inst-badge-error' },
};

const SUBMISSION_STYLES = {
  SUBMITTED: { label: 'Submitted', className: 'inst-badge inst-badge-info' },
  LATE: { label: 'Late', className: 'inst-badge inst-badge-error' },
  UNDER_REVIEW: { label: 'Under Review', className: 'inst-badge inst-badge-warning' },
  GRADED: { label: 'Graded', className: 'inst-badge inst-badge-success' },
  RESUBMISSION_REQUESTED: { label: 'Resubmission Requested', className: 'inst-badge inst-badge-warning' },
  RESUBMITTED: { label: 'Resubmitted', className: 'inst-badge inst-badge-info' },
};

export function AssignmentStatusBadge({ status, type = 'assignment' }) {
  const map = type === 'submission' ? SUBMISSION_STYLES : ASSIGNMENT_STYLES;
  const cfg = map[status] || { label: status || 'Unknown', className: 'inst-badge inst-badge-info' };
  return <span className={cfg.className}>{cfg.label}</span>;
}
