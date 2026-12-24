import {
  ROLE_PERMISSIONS, audit, cleanupSessions, destroySession, expiredCookie, getSession, issueSession,
  sessionCookie,
} from './auth.js';
import { setting } from './database.js';
import { hashPassword, passwordIssue, randomToken, verifyPassword } from './security.js';
import { verifySupabaseGoogleUser } from './supabase-auth.js';
import { HttpError, email as parseEmail, optionalString, requiredString } from './utils.js';

const DUMMY_HASH = hashPassword('not-a-real-password-4821');

function publicStaff(staff) {
  return {
    id: staff.id,
    name: staff.name,
    email: staff.email,
    role: staff.role,
    lastLoginAt: staff.last_login_at,
    createdAt: staff.created_at,
  };
}

export function registerAuthRoutes(router, db, { limiter }) {
  router.post('/api/admin/login', (ctx) => {
    const key = `login:${ctx.ip}`;
    if (!limiter.check(key, 10, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
    }
    const email = parseEmail(ctx.body.email);
    const password = typeof ctx.body.password === 'string' ? ctx.body.password : '';
    if (!password) throw new HttpError(422, 'Password is required.');
    const staff = db.prepare('SELECT * FROM staff WHERE email = ? COLLATE NOCASE').get(email);
    const valid = verifyPassword(password, staff?.password_hash ?? DUMMY_HASH);
    if (!staff || !valid || staff.status !== 'active') {
      throw new HttpError(401, 'Invalid email or password.');
    }
    limiter.reset(key);
    const session = issueSession(db, staff.id, {
      ip: ctx.ip,
      userAgent: ctx.req.headers['user-agent'] ?? '',
      remember: Boolean(ctx.body.remember),
    });
    const now = new Date().toISOString();
    db.prepare('UPDATE staff SET last_login_at = ?, updated_at = ? WHERE id = ?').run(now, now, staff.id);
    cleanupSessions(db);
    audit(db, staff, 'auth.login', 'staff', staff.id, 'Signed in to the admin portal.', ctx.ip);
    ctx.res.setHeader('Set-Cookie', sessionCookie(session.token, session.maxAge));
    return {
      data: {
        staff: publicStaff({ ...staff, last_login_at: now }),
        csrfToken: session.csrf,
        permissions: ROLE_PERMISSIONS[staff.role] ?? [],
        storeName: setting(db, 'store_name', 'Broad Basket'),
        currency: setting(db, 'currency', 'QAR'),
      },
    };
  }, { auth: false });


  router.post('/api/admin/auth/google', async (ctx) => {
    const key = `login-google:${ctx.ip}`;
    if (!limiter.check(key, 10, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
    }
    const accessToken = typeof ctx.body.accessToken === 'string' ? ctx.body.accessToken : '';
    if (!accessToken) throw new HttpError(422, 'Missing Google sign-in token.');
    const googleUser = await verifySupabaseGoogleUser(accessToken);
    const email = parseEmail(googleUser.email);
    const allowlist = String(process.env.ADMIN_GOOGLE_EMAILS || '')
      .split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
    let staff = db.prepare('SELECT * FROM staff WHERE email = ? COLLATE NOCASE').get(email);
    if (!staff && allowlist.includes(email.toLowerCase())) {
      const now = new Date().toISOString();
      const name = optionalString(
        googleUser.user_metadata?.full_name || googleUser.user_metadata?.name || email.split('@')[0], 120,
      ) || email.split('@')[0];
      const result = db.prepare(`
        INSERT INTO staff (name, email, password_hash, role, status, created_at, updated_at)
        VALUES (?, ?, ?, 'owner', 'active', ?, ?)
      `).run(name, email, hashPassword(randomToken()), now, now);
      staff = db.prepare('SELECT * FROM staff WHERE id = ?').get(Number(result.lastInsertRowid));
      audit(db, staff, 'auth.google_staff_created', 'staff', staff.id, 'Owner staff account created from Google sign-in allowlist.', ctx.ip);
    }
    if (!staff || staff.status !== 'active') {
      throw new HttpError(403, 'This Google account is not authorised for the admin portal.');
    }
    limiter.reset(key);
    const session = issueSession(db, staff.id, {
      ip: ctx.ip,
      userAgent: ctx.req.headers['user-agent'] ?? '',
      remember: true,
    });
    const now = new Date().toISOString();
    db.prepare('UPDATE staff SET last_login_at = ?, updated_at = ? WHERE id = ?').run(now, now, staff.id);
    cleanupSessions(db);
    audit(db, staff, 'auth.google_login', 'staff', staff.id, 'Signed in to the admin portal with Google via Supabase.', ctx.ip);
    ctx.res.setHeader('Set-Cookie', sessionCookie(session.token, session.maxAge));
    return {
      data: {
        staff: publicStaff({ ...staff, last_login_at: now }),
        csrfToken: session.csrf,
        permissions: ROLE_PERMISSIONS[staff.role] ?? [],
        storeName: setting(db, 'store_name', 'Broad Basket'),
        currency: setting(db, 'currency', 'QAR'),
      },
    };
  }, { auth: false });

  router.post('/api/admin/logout', (ctx) => {
    destroySession(db, ctx.req);
    audit(db, ctx.staff, 'auth.logout', 'staff', ctx.staff.id, 'Signed out.', ctx.ip);
    ctx.res.setHeader('Set-Cookie', expiredCookie());
    return { data: { message: 'Signed out.' } };
  });

  router.get('/api/admin/session', (ctx) => {
    const session = getSession(db, ctx.req);
    if (!session) return { data: { authenticated: false } };
    return {
      data: {
        authenticated: true,
        staff: session.staff,
        csrfToken: session.csrf,
        permissions: ROLE_PERMISSIONS[session.staff.role] ?? [],
        storeName: setting(db, 'store_name', 'Broad Basket'),
        currency: setting(db, 'currency', 'QAR'),
        currencySymbol: setting(db, 'currency_symbol', 'QAR'),
        role: session.staff.role,
      },
    };
  }, { auth: false });

  router.get('/api/admin/me', (ctx) => ({
    data: {
      staff: ctx.staff,
      csrfToken: ctx.session.csrf,
      permissions: ROLE_PERMISSIONS[ctx.staff.role] ?? [],
      storeName: setting(db, 'store_name', 'Broad Basket'),
      currency: setting(db, 'currency', 'QAR'),
      currencySymbol: setting(db, 'currency_symbol', 'QAR'),
      role: ctx.staff.role,
    },
  }));

  router.patch('/api/admin/me', (ctx) => {
    const name = requiredString(ctx.body.name, 'Name', { max: 120 });
    const mail = parseEmail(ctx.body.email);
    const duplicate = db.prepare('SELECT id FROM staff WHERE email = ? COLLATE NOCASE AND id <> ?').get(mail, ctx.staff.id);
    if (duplicate) throw new HttpError(409, 'Another team member already uses that email address.');
    db.prepare('UPDATE staff SET name = ?, email = ?, updated_at = ? WHERE id = ?').run(name, mail, new Date().toISOString(), ctx.staff.id);
    audit(db, ctx.staff, 'profile.updated', 'staff', ctx.staff.id, 'Updated their profile.', ctx.ip);
    return { data: { message: 'Profile updated.' } };
  });

  router.post('/api/admin/me/password', (ctx) => {
    const current = typeof ctx.body.currentPassword === 'string' ? ctx.body.currentPassword : '';
    const next = typeof ctx.body.newPassword === 'string' ? ctx.body.newPassword : '';
    const row = db.prepare('SELECT password_hash FROM staff WHERE id = ?').get(ctx.staff.id);
    if (!row || !verifyPassword(current, row.password_hash)) {
      throw new HttpError(401, 'Your current password is incorrect.');
    }
    const issue = passwordIssue(next);
    if (issue) throw new HttpError(422, issue);
    if (current === next) throw new HttpError(422, 'Choose a password different from your current one.');
    db.prepare('UPDATE staff SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(next), new Date().toISOString(), ctx.staff.id);
    db.prepare('DELETE FROM sessions WHERE staff_id = ? AND token_hash <> ?').run(ctx.staff.id, ctx.session.tokenHash);
    audit(db, ctx.staff, 'profile.password_changed', 'staff', ctx.staff.id, 'Changed their password.', ctx.ip);
    return { data: { message: 'Password updated. Other sessions have been signed out.' } };
  });
}
