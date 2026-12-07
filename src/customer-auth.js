import { parseCookies } from './auth.js';
import { randomToken, sha256 } from './security.js';

export const CUSTOMER_COOKIE = 'bb_customer_session';
export const CUSTOMER_SESSION_DAYS = 30;

export function issueCustomerSession(db, accountId, { ip = '', userAgent = '' } = {}) {
  const token = randomToken(32);
  const csrf = randomToken(24);
  const expires = new Date(Date.now() + CUSTOMER_SESSION_DAYS * 86400000);
  db.prepare(`
    INSERT INTO customer_sessions (token_hash, customer_account_id, csrf_token, expires_at, created_at, ip, user_agent)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(sha256(token), accountId, csrf, expires.toISOString(), new Date().toISOString(), ip, String(userAgent).slice(0, 300));
  return { token, csrf, expires, maxAge: CUSTOMER_SESSION_DAYS * 86400 };
}

export function customerCookie(token, maxAge) {
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  return `${CUSTOMER_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function expiredCustomerCookie() {
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  return `${CUSTOMER_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function getCustomerSession(db, req) {
  const token = parseCookies(req.headers.cookie)[CUSTOMER_COOKIE];
  if (!token) return null;
  const row = db.prepare(`
    SELECT cs.token_hash, cs.csrf_token, cs.expires_at, cs.customer_account_id,
      ca.email AS account_email, ca.status AS account_status, ca.email_verified_at,
      c.id AS customer_id, c.name, c.email, c.phone, c.status AS customer_status,
      c.marketing_opt_in, c.created_at AS customer_created_at
    FROM customer_sessions cs
    JOIN customer_accounts ca ON ca.id = cs.customer_account_id
    JOIN customers c ON c.id = ca.customer_id
    WHERE cs.token_hash = ?
  `).get(sha256(token));
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now() || row.account_status !== 'active' || row.customer_status !== 'active' || !row.email_verified_at) {
    db.prepare('DELETE FROM customer_sessions WHERE token_hash = ?').run(row.token_hash);
    return null;
  }
  return {
    tokenHash: row.token_hash,
    csrf: row.csrf_token,
    expiresAt: row.expires_at,
    accountId: row.customer_account_id,
    customerId: row.customer_id,
    customer: {
      id: row.customer_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      marketingOptIn: Boolean(row.marketing_opt_in),
      createdAt: row.customer_created_at,
    },
  };
}

export function destroyCustomerSession(db, req) {
  const token = parseCookies(req.headers.cookie)[CUSTOMER_COOKIE];
  if (token) db.prepare('DELETE FROM customer_sessions WHERE token_hash = ?').run(sha256(token));
}

export function cleanupCustomerSessions(db) {
  db.prepare('DELETE FROM customer_sessions WHERE expires_at <= ?').run(new Date().toISOString());
}
