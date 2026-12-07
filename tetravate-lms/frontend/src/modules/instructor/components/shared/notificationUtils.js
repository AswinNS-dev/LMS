import {
  Bell,
  FileText,
  ClipboardCheck,
  MessageSquare,
  UserPlus,
  Calendar,
} from 'lucide-react';

export const NOTIFICATION_TYPE_META = {
  ASSIGNMENT_SUBMISSION: {
    label: 'Assignment',
    icon: FileText,
    color: 'var(--color-primary)',
    bg: 'var(--color-primary-soft)',
  },
  ASSESSMENT_SUBMISSION: {
    label: 'Assessment',
    icon: ClipboardCheck,
    color: 'var(--color-success)',
    bg: 'var(--color-success-soft)',
  },
  NEW_MESSAGE: {
    label: 'Message',
    icon: MessageSquare,
    color: 'var(--color-info)',
    bg: 'var(--color-info-soft)',
  },
  NEW_ENROLLMENT: {
    label: 'Enrollment',
    icon: UserPlus,
    color: 'var(--color-warning)',
    bg: 'var(--color-warning-soft)',
  },
  CLASS_UPDATED: {
    label: 'Schedule',
    icon: Calendar,
    color: 'var(--color-error)',
    bg: 'var(--color-error-soft)',
  },
  GENERAL: {
    label: 'Update',
    icon: Bell,
    color: 'var(--color-primary)',
    bg: 'var(--color-primary-soft)',
  },
};

export function getNotificationMeta(type) {
  return NOTIFICATION_TYPE_META[type] || NOTIFICATION_TYPE_META.GENERAL;
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return dt.toLocaleDateString();
}
