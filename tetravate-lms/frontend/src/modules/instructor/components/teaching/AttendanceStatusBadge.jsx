import React from 'react';
import { Badge } from '../shared/ui';

const STATUS_MAP = {
  PRESENT: { label: 'Present', variant: 'success' },
  ABSENT: { label: 'Absent', variant: 'error' },
  LATE: { label: 'Late', variant: 'warning' },
  EXCUSED: { label: 'Excused', variant: 'info' },
};

export function AttendanceStatusBadge({ status }) {
  if (!status) return <Badge variant="neutral">Unmarked</Badge>;
  const cfg = STATUS_MAP[status] || { label: status, variant: 'neutral' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
