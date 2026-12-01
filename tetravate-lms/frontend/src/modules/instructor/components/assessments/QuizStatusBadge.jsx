import React from 'react';
import { Badge } from '../shared/ui';

const QUIZ_STYLES = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'warning' },
  ARCHIVED: { label: 'Archived', variant: 'error' },
};

const ATTEMPT_STYLES = {
  IN_PROGRESS: { label: 'In Progress', variant: 'neutral' },
  SUBMITTED: { label: 'Submitted', variant: 'info' },
  AUTO_GRADED: { label: 'Auto Graded', variant: 'success' },
  PENDING_EVALUATION: { label: 'Pending Grading', variant: 'warning' },
  GRADED: { label: 'Graded', variant: 'success' },
  TIMED_OUT: { label: 'Timed Out', variant: 'error' },
};

const EVALUATION_STYLES = {
  GRADED: { label: 'Evaluated', variant: 'info' },
  RESULT_PUBLISHED: { label: 'Result Published', variant: 'success' },
};

export function QuizStatusBadge({ status, type = 'quiz' }) {
  const map =
    type === 'attempt'
      ? ATTEMPT_STYLES
      : type === 'evaluation'
      ? EVALUATION_STYLES
      : QUIZ_STYLES;
  const cfg = map[status] || { label: status || 'Unknown', variant: 'neutral' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
