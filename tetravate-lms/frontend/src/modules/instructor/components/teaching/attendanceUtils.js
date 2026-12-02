/**
 * Shared utilities for Instructor Attendance Management & Reporting (Step 8).
 */

export const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

export const ATTENDANCE_RULE_NOTE =
  'Attendance Rate = (Present + Late) / Total Marked Records across non-cancelled sessions. Excused and absent records are included in marked records; unmarked sessions are never counted as present.';

export function formatDateTime(isoValue, fallback = '—') {
  if (!isoValue) return fallback;
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(isoValue, fallback = '—') {
  if (!isoValue) return fallback;
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function paginateItems(items = [], page = 1, pageSize = 10) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    totalPages,
    safePage,
  };
}
