// Shared validation and date helpers for the Learner Experience (Phase 2)
// services. Kept in one place so every new learner feature applies the same
// rules for identifiers, text limits, numbers and calendar dates.

export function httpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEMO_ID_PATTERN = /^[a-z][0-9a-f]{7}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(value, label) {
 // The SQLite demo mirror keeps readable ids such as l1000000-....
 // They are accepted only in demo mode; PostgreSQL deployments stay strict.
 const demoMode = process.env.DEMO_DB_MODE === '1' || process.env.DEMO_DB_MODE === '2';
 if (
 typeof value !== 'string' ||
 (!UUID_PATTERN.test(value) && !(demoMode && DEMO_ID_PATTERN.test(value)))
 ) {
 throw httpError(400, 'VALIDATION_ERROR', label + ' must be a valid identifier.');
 }
 return value;
}

export function optionalUuid(value, label) {
  if (value === null || value === undefined || value === '') return null;
  return assertUuid(value, label);
}

export function num(value) {
  if (value === null || value === undefined) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function round(value) {
  return Math.round(num(value) * 100) / 100;
}

// PostgreSQL returns booleans; the SQLite demo returns 0/1.
export function boolOf(value) {
  return value === true || value === 1 || value === '1' || value === 't' ||
    value === 'true';
}

export function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || value.trim() === '') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function cleanText(value, maxLength, label, { required = false } = {}) {
  if (value === null || value === undefined) {
    if (required) {
      throw httpError(400, 'VALIDATION_ERROR', label + ' is required.');
    }
    return null;
  }
  if (typeof value !== 'string') {
    throw httpError(400, 'VALIDATION_ERROR', label + ' must be text.');
  }
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (required && cleaned === '') {
    throw httpError(400, 'VALIDATION_ERROR', label + ' is required.');
  }
  if (cleaned.length > maxLength) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      label + ' must be ' + maxLength + ' characters or fewer.'
    );
  }
  return cleaned === '' ? null : cleaned;
}

export function clampInt(value, min, max, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function isoDate(date = new Date()) {
  return new Date(date).toISOString().slice(0, 10);
}

export function addDays(dateIso, days) {
  const base = new Date(dateIso + 'T00:00:00.000Z');
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

// Monday-based ISO week start. Activity and goals use UTC dates so a browser
// clock can never move a learner's streak or weekly goal.
export function startOfWeek(dateIso) {
  const base = new Date(dateIso + 'T00:00:00.000Z');
  const day = base.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(dateIso, diff);
}

export function daysBetween(fromIso, toIso) {
  const from = new Date(fromIso + 'T00:00:00.000Z').getTime();
  const to = new Date(toIso + 'T00:00:00.000Z').getTime();
  return Math.round((to - from) / 86400000);
}

export function isoDateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export function isoDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

export function timeToMinutes(value) {
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(String(value || ''));
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

export function normalizeTime(value, label) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value || ''));
  if (!match) {
    throw httpError(400, 'VALIDATION_ERROR', label + ' must use the HH:MM format.');
  }
  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  if (hours > 23 || minutes > 59) {
    throw httpError(400, 'VALIDATION_ERROR', label + ' is not a valid time.');
  }
  return match[1] + ':' + match[2] + ':00';
}

export function requireIsoDate(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, 'VALIDATION_ERROR', label + ' must use the YYYY-MM-DD format.');
  }
  const parsed = new Date(value + 'T00:00:00.000Z');
  if (Number.isNaN(parsed.getTime())) {
    throw httpError(400, 'VALIDATION_ERROR', label + ' is not a valid date.');
  }
  return value;
}

// Optional upstream tables (assignments, certificates) may be absent in a
// partially provisioned database. Reading them must not break a learner page.
export function isMissingTableError(error) {
  const message = String(error?.message || '');
  return error?.code === '42P01' || /no such table/i.test(message);
}

export function safeStringLimit(value, max) {
  const text = String(value ?? '');
  return text.length > max ? text.slice(0, max) : text;
}
