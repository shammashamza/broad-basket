import { randomToken, sha256 } from './security.js';

export const SESSION_COOKIE = 'll_admin_session';
export const SESSION_HOURS = 12;
export const REMEMBER_DAYS = 7;

export const ROLE_PERMISSIONS = {
  owner: ['dashboard', 'catalog', 'orders', 'customers', 'marketing', 'content', 'settings', 'staff', 'reports', 'audit', 'inventory', 'returns', 'reviews', 'messages', 'notifications'],
  admin: ['dashboard', 'catalog', 'orders', 'customers', 'marketing', 'content', 'settings', 'staff', 'reports', 'audit', 'inventory', 'returns', 'reviews', 'messages', 'notifications'],
  support: ['dashboard', 'orders', 'customers', 'returns', 'reviews', 'messages', 'reports', 'notifications'],
};

export function parseCookies(header = '') {
  const out = {};
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  }
  return out;
}

export function issueSession(db, staffId, { ip = '', userAgent = '', remember = false } = {}) {
  const token = randomToken(32);
  const csrf = randomToken(24);
  const hours = remember ? REMEMBER_DAYS * 24 : SESSION_HOURS;
  const expires = new Date(Date.now() + hours * 3600000);
  db.prepare(`
    INSERT INTO sessions (token_hash, staff_id, csrf_token, expires_at, created_at, ip, user_agent)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(sha256(token), staffId, csrf, expires.toISOString(), new Date().toISOString(), ip, String(userAgent).slice(0, 300));
  return { token, csrf, expires, maxAge: hours * 3600 };
}

export function sessionCookie(token, maxAge) {
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function expiredCookie() {
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function getSession(db, req) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!token) return null;
  const row = db.prepare(`
    SELECT s.token_hash, s.csrf_token, s.expires_at, s.staff_id,
           st.name, st.email, st.role, st.status, st.last_login_at, st.created_at
    FROM sessions s JOIN staff st ON st.id = s.staff_id
    WHERE s.token_hash = ?
  `).get(sha256(token));
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now() || row.status !== 'active') {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(row.token_hash);
    return null;
  }
  return {
    tokenHash: row.token_hash,
    csrf: row.csrf_token,
    expiresAt: row.expires_at,
    staff: {
      id: row.staff_id,
      name: row.name,
      email: row.email,
      role: row.role,
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
    },
  };
}

export function destroySession(db, req) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}

export function cleanupSessions(db) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
}

export function can(staff, permission) {
  if (!staff) return false;
  return (ROLE_PERMISSIONS[staff.role] ?? []).includes(permission);
}

export function audit(db, staff, action, entityType, entityId, details, ip = '') {
  db.prepare(`
    INSERT INTO audit_logs (staff_id, staff_name, action, entity_type, entity_id, details, ip, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    staff?.id ?? null,
    staff?.name ?? 'System',
    action,
    entityType ?? '',
    String(entityId ?? ''),
    typeof details === 'string' ? details : JSON.stringify(details ?? {}),
    ip,
    new Date().toISOString(),
  );
}
