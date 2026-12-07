import { HttpError, slugify } from '../utils.js';

export const ALL_ROLES = ['owner', 'admin', 'support'];
export const MANAGERS = ['owner', 'admin'];
export const OWNER = ['owner'];

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Record not found.');
  return id;
}

export function assetUrl(value, field = 'Image') {
  const url = String(value ?? '').trim();
  if (!url) return '';
  if (url.length > 2000) throw new HttpError(422, `${field} URL is too long.`, { field });
  if (/^https?:\/\/[^\s]+$/i.test(url)) return url;
  if (/^\/(?!\/)[^\s]*$/.test(url)) return url;
  throw new HttpError(422, `${field} must be a local path or an http(s) URL.`, { field });
}

export function uniqueSlug(db, table, requested, fallback, excludeId = null) {
  const base = slugify(requested || fallback) || `item-${Date.now()}`;
  let candidate = base;
  let counter = 2;
  while (true) {
    const row = excludeId
      ? db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id <> ?`).get(candidate, excludeId)
      : db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).get(candidate);
    if (!row) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export function uniqueSku(db, requested, fallback, excludeId = null) {
  const base = String(requested || fallback || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  let candidate = base || `SKU-${Date.now().toString(36).toUpperCase()}`;
  let counter = 2;
  while (true) {
    const row = excludeId
      ? db.prepare('SELECT id FROM products WHERE sku = ? COLLATE NOCASE AND id <> ?').get(candidate, excludeId)
      : db.prepare('SELECT id FROM products WHERE sku = ? COLLATE NOCASE').get(candidate);
    if (!row) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export function parseDate(value, { endOfDay = false } = {}) {
  if (!value) return null;
  let text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) text += endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw new HttpError(422, 'Enter a valid date.');
  return date.toISOString();
}

export function stringList(value, max = 20) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).slice(0, max);
  }
  return String(value ?? '').split(',').map((item) => item.trim()).filter(Boolean).slice(0, max);
}

export function pageData(rows, total, page, limit) {
  return {
    data: rows,
    pagination: {
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export function searchTerm(raw) {
  return `%${String(raw ?? '').trim().slice(0, 100)}%`;
}

export function safeSort(raw, map, fallback) {
  return map[raw] ?? fallback;
}
