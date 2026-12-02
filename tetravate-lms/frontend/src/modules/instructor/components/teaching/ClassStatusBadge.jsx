import React from 'react';
import { Badge } from '../shared/ui';

const CLASS_STATUS_MAP = {
  SCHEDULED: { label: 'Scheduled', variant: 'info' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
};

export function ClassStatusBadge({ status }) {
  const cfg = CLASS_STATUS_MAP[status] || { label: status || 'Unknown', variant: 'neutral' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
