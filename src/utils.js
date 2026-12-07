export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function requiredString(value, field, { min = 1, max = 5000 } = {}) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min) throw new HttpError(422, `${field} is required.`, { field });
  if (text.length > max) throw new HttpError(422, `${field} is too long.`, { field });
  return text;
}

export function optionalString(value, max = 5000) {
  if (value === null || value === undefined) return '';
  return String(value).trim().slice(0, max);
}

export function email(value) {
  const text = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (text.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) {
    throw new HttpError(422, 'Enter a valid email address.', { field: 'email' });
  }
  return text;
}

export function intValue(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER, fallback = 0 } = {}) {
  if (value === '' || value === null || value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new HttpError(422, `${field} must be a whole number between ${min} and ${max}.`, { field });
  }
  return number;
}

export function boolValue(value) {
  return value === true || value === 1 || value === '1' || value === 'true' || value === 'on';
}

export function comparable(value) {
  return Number(String(value).replace(/[^0-9]/g, '')) || 0;
}

export function moneyToCents(value, field = 'Amount', { min = 0, max = 100000000 } = {}) {
  const raw = String(value ?? '').replace(/[$,\s]/g, '');
  const number = Number(raw);
  if (!Number.isFinite(number) || number < 0) {
    throw new HttpError(422, `${field} must be a valid positive amount.`, { field });
  }
  const cents = Math.round(number * 100);
  if (cents < min || cents > max) {
    throw new HttpError(422, `${field} is outside the allowed range.`, { field });
  }
  return cents;
}

export function parsePagination(query, defaultLimit = 20, maxLimit = 100) {
  const page = Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit ?? String(defaultLimit), 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

export function paginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function parseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function dateRange(range, from, to) {
  const end = to ? new Date(`${to}T23:59:59.999Z`) : new Date();
  let start;
  if (from) {
    start = new Date(`${from}T00:00:00.000Z`);
  } else {
    const days = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 }[range] ?? 30;
    start = new Date(end.getTime() - (days - 1) * 86400000);
    start.setUTCHours(0, 0, 0, 0);
  }
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new HttpError(422, 'Invalid date range.');
  }
  return { start: start.toISOString(), end: end.toISOString() };
}

export function csvEscape(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(csvEscape).join(',')];
  for (const row of rows) lines.push(row.map(csvEscape).join(','));
  return `\uFEFF${lines.join('\r\n')}`;
}

export function normalizeKey(key) {
  return String(key).replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80);
}

export function isHexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value));
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
