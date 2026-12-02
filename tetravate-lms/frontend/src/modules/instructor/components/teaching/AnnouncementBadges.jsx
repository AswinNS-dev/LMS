import React from 'react';
import { Badge } from '../shared/ui';

const STATUS_MAP = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'warning' },
  ARCHIVED: { label: 'Archived', variant: 'error' },
};

const PRIORITY_MAP = {
  NORMAL: { label: 'Normal', variant: 'info' },
  IMPORTANT: { label: 'Important', variant: 'warning' },
  URGENT: { label: 'Urgent', variant: 'error' },
};

export function AnnouncementStatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { label: status || 'Unknown', variant: 'neutral' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function AnnouncementPriorityBadge({ priority }) {
  const cfg = PRIORITY_MAP[priority] || { label: priority || 'Normal', variant: 'info' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
