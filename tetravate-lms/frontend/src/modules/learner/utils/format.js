// Small presentation helpers shared by the learner module.
export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const formatOptions = { month: 'short', day: 'numeric' };
  if (options.year !== false) formatOptions.year = 'numeric';
 if (options.weekday) formatOptions.weekday = 'short';
  return date.toLocaleDateString('en-US', formatOptions);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 45) return 'Just now';
  if (seconds < 3600) {
    const minutes = Math.max(1, Math.floor(seconds / 60));
    return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
  }
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    return hours + (hours === 1 ? ' hour ago' : ' hours ago');
  }
  if (seconds < 604800) {
    const days = Math.floor(seconds / 86400);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }
  return formatDate(value);
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || minutes === '') return '—';
  const total = Number(minutes);
  // Course duration is stored as free text in the existing schema (for example
  // "6 Weeks"), while lesson estimates are numeric minutes. Preserve readable
  // text instead of showing a dash for valid course durations.
  if (!Number.isFinite(total)) return String(minutes).trim() || '—';
  if (total <= 0) return '—';
  if (total < 60) return total + ' min';
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? hours + 'h ' + rest + 'm' : hours + 'h';
}

export function formatSeconds(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}

export function initials(firstName, lastName, fallback = 'L') {
  const first = (firstName || '').trim().charAt(0);
  const last = (lastName || '').trim().charAt(0);
  const value = (first + last).toUpperCase();
  return value || fallback;
}

export function daysUntil(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Math.ceil((date.getTime() - Date.now()) / 86400000);
}

export function dueLabel(value) {
  const days = daysUntil(value);
  if (days === null) return null;
  if (days < 0) return 'Closed';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return 'Due in ' + days + ' days';
}

export function pluralize(count, singular, plural) {
  return count + ' ' + (count === 1 ? singular : plural || singular + 's');
}

export function safeInternalPath(path) {
  return typeof path === 'string' && path.startsWith('/learner/') ? path : null;
}

// Learner content URLs come from organization-managed course records. Allow
// only http(s) and root-relative links so a malformed or hostile value cannot
// turn into a javascript: link in the learning workspace.
export function safeResourceUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : null;
  } catch {
    return null;
  }
}
