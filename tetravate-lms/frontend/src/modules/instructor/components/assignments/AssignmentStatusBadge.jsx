import React from 'react';
import { Badge } from '../shared/ui';

const ASSIGNMENT_STYLES = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'warning' },
  ARCHIVED: { label: 'Archived', variant: 'error' },
};

const SUBMISSION_STYLES = {
  SUBMITTED: { label: 'Submitted', variant: 'info' },
  LATE: { label: 'Late', variant: 'error' },
  UNDER_REVIEW: { label: 'Under Review', variant: 'warning' },
  GRADED: { label: 'Graded', variant: 'success' },
  RESUBMISSION_REQUESTED: { label: 'Resubmission Requested', variant: 'warning' },
  RESUBMITTED: { label: 'Resubmitted', variant: 'info' },
};

const EVALUATION_STYLES = {
  GRADED: { label: 'Graded', variant: 'info' },
  RESUBMISSION_REQUESTED: { label: 'Resubmission Requested', variant: 'warning' },
  RESULT_PUBLISHED: { label: 'Result Published', variant: 'success' },
};

export function AssignmentStatusBadge({ status, type = 'assignment' }) {
  const map =
    type === 'submission'
      ? SUBMISSION_STYLES
      : type === 'evaluation'
      ? EVALUATION_STYLES
      : ASSIGNMENT_STYLES;
  const cfg = map[status] || { label: status || 'Unknown', variant: 'info' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
