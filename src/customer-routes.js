import { randomInt } from 'node:crypto';
import { audit } from './auth.js';
import { transaction } from './database.js';
import {
  cleanupCustomerSessions, customerCookie, destroyCustomerSession, expiredCustomerCookie,
  getCustomerSession, issueCustomerSession,
} from './customer-auth.js';
import { deliverEmail, emailDeliveryConfigured, queueEmail } from './mailer.js';
import {
  ensureCustomerPreferences, getTemplate, notificationsFor, notifyAdmin, notifyCustomer,
  renderTemplate, serializeNotification, unreadCount,
} from './notifications.js';
import { hashPassword, passwordIssue, randomToken, sha256, verifyPassword } from './security.js';
import { serializeOrder } from './serializers.js';
import { HttpError, boolValue, email as parseEmail, nowIso, optionalString, requiredString } from './utils.js';

const DUMMY_HASH = hashPassword('customer-not-a-real-password-7319');
const VERIFICATION_MINUTES = 15;
const RESET_MINUTES = 30;
const PUBLIC_EVENT_TYPES = new Set([
  'order_placed', 'status_changed', 'fulfilled', 'tracking_added', 'delivered', 'refunded', 'payment_received',
]);

function devPreview(code) {
  return process.env.NODE_ENV !== 'production' && !emailDeliveryConfigured() ? code : null;
}

function verificationCode() {
  return String(randomInt(100000, 1000000));
}

function codeHash(mail, purpose, code) {
  return sha256(`${String(mail).toLowerCase()}:${purpose}:${code}:${process.env.CUSTOMER_TOKEN_PEPPER ?? 'broad-basket-customer'}`);
}

function accountPayload(db, session) {
  const preferences = ensureCustomerPreferences(db, session.customerId);
  return {
    authenticated: true,
    customer: session.customer,
    csrfToken: session.csrf,
    unreadNotifications: unreadCount(db, 'customer', session.customerId),
    preferences: {
      orderUpdates: Boolean(preferences.order_updates),
      deliveryUpdates: Boolean(preferences.delivery_updates),
      offers: Boolean(preferences.offers),
      inApp: Boolean(preferences.in_app),
      emailUpdates: Boolean(preferences.email_updates),
    },
  };
}

function requireCustomer(ctx) {
  const session = getCustomerSession(ctx.db, ctx.req);
  if (!session) throw new HttpError(401, 'Please sign in to your account.');
  if (!['GET', 'HEAD'].includes(ctx.req.method) && ctx.req.headers['x-csrf-token'] !== session.csrf) {
    throw new HttpError(403, 'Security token mismatch. Refresh the page and try again.');
  }
  return session;
}

function auditCustomer(db, customer, action, details, ip = '') {
  audit(db, { id: null, name: `Customer: ${customer.name}` }, action, 'customer', String(customer.id), details, ip);
}

function sendCodeEmail(db, { templateKey, customerName, mail, code }) {
  const template = getTemplate(db, templateKey);
  const variables = { customer_name: customerName, code };
  const subject = renderTemplate(template?.subject ?? 'Your Broad Basket code', variables);
  const body = renderTemplate(template?.body ?? 'Your code is {{code}}.', variables);
  const emailId = queueEmail(db, { to: mail, subject, body, templateKey });
  deliverEmail(db, emailId).catch(() => {});
  return devPreview(code);
}

function supabaseAuthConfig() {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = String(process.env.SUPABASE_ANON_KEY || '');
  return url && anonKey ? { url, anonKey } : null;
}

async function verifySupabaseGoogleUser(accessToken) {
  const config = supabaseAuthConfig();
  if (!config) throw new HttpError(503, 'Google sign-in is not set up yet.');
  let response;
  try {
    response = await fetch(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.anonKey, Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    throw new HttpError(502, 'Could not reach the sign-in service. Please try again.');
  }
  if (!response.ok) throw new HttpError(401, 'Google sign-in could not be verified. Please try again.');
  const user = await response.json().catch(() => null);
  const providers = user?.app_metadata?.providers || [user?.app_metadata?.provider].filter(Boolean);
  const identityProviders = (user?.identities || []).map((identity) => identity.provider);
  if (!user?.email || (!providers.includes('google') && !identityProviders.includes('google'))) {
    throw new HttpError(401, 'Google sign-in could not be verified. Please try again.');
  }
  return user;
}

function customerOrderSummary(row) {
  return {
    id: row.id,
    number: row.order_number,
    status: row.status,
    paymentStatus: row.payment_status,
    fulfillmentStatus: row.fulfillment_status,
    totalCents: row.total_cents,
    refundedCents: row.refunded_cents,
    placedAt: row.placed_at,
    itemCount: row.item_count,
    trackingNumber: row.tracking_number,
    trackingUrl: row.tracking_url,
    carrier: row.carrier,
    shippingMethod: row.shipping_method,
  };
}

export function registerCustomerRoutes(router, db, { limiter }) {
  router.post('/api/store/auth/signup', (ctx) => {
    if (!limiter.check(`customer-signup:${ctx.ip}`, 8, 60 * 60 * 1000)) {
      throw new HttpError(429, 'Too many sign-up attempts. Please try again later.');
    }
    const name = requiredString(ctx.body.name, 'Full name', { max: 120 });
    const mail = parseEmail(ctx.body.email);
    const password = String(ctx.body.password ?? '');
    const issue = passwordIssue(password);
    if (issue) throw new HttpError(422, issue);
    const existingAccount = db.prepare('SELECT id FROM customer_accounts WHERE email = ? COLLATE NOCASE').get(mail);
    if (existingAccount) throw new HttpError(409, 'An account already exists for that email. Please sign in or reset your password.');
    const customer = db.prepare('SELECT * FROM customers WHERE email = ? COLLATE NOCASE').get(mail);
    if (customer?.status === 'blocked') throw new HttpError(403, 'This account cannot be created. Please contact support.');
    const now = nowIso();
    let customerId;
    if (customer) {
      customerId = customer.id;
      db.prepare('UPDATE customers SET name = ?, marketing_opt_in = CASE WHEN ? = 1 THEN 1 ELSE marketing_opt_in END, updated_at = ? WHERE id = ?')
        .run(name, boolValue(ctx.body.marketingOptIn) ? 1 : 0, now, customerId);
    } else {
      const result = db.prepare(`
        INSERT INTO customers (name, email, phone, marketing_opt_in, created_at, updated_at)
        VALUES (?, ?, '', ?, ?, ?)
      `).run(name, mail, boolValue(ctx.body.marketingOptIn) ? 1 : 0, now, now);
      customerId = Number(result.lastInsertRowid);
    }
    const code = verificationCode();
    const accountResult = db.prepare(`
      INSERT INTO customer_accounts (
        customer_id, email, password_hash, status, verification_token_hash, verification_expires_at, created_at, updated_at
      ) VALUES (?, ?, ?, 'active', ?, ?, ?, ?)
    `).run(
      customerId, mail, hashPassword(password), codeHash(mail, 'verify', code),
      new Date(Date.now() + VERIFICATION_MINUTES * 60000).toISOString(), now, now,
    );
    ensureCustomerPreferences(db, customerId);
    const preview = sendCodeEmail(db, { templateKey: 'email_verification', customerName: name, mail, code });
    auditCustomer(db, { id: customerId, name }, 'customer.signup', 'Customer account created; email verification sent.', ctx.ip);
    return {
      status: 201,
      data: {
        verificationRequired: true,
        email: mail,
        message: 'Check your inbox for a six-digit verification code.',
        verificationPreview: preview,
        accountId: Number(accountResult.lastInsertRowid),
      },
    };
  });

  router.post('/api/store/auth/verify-email', (ctx) => {
    if (!limiter.check(`customer-verify:${ctx.ip}`, 15, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many verification attempts. Please wait a few minutes.');
    }
    const mail = parseEmail(ctx.body.email);
    const code = requiredString(ctx.body.code, 'Verification code', { max: 12 }).replace(/\s+/g, '');
    const row = db.prepare(`
      SELECT ca.*, c.name, c.phone, c.status AS customer_status, c.marketing_opt_in, c.created_at AS customer_created_at
      FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
      WHERE ca.email = ? COLLATE NOCASE
    `).get(mail);
    if (!row) throw new HttpError(404, 'We could not find an account for that email.');
    if (row.email_verified_at) throw new HttpError(409, 'This email is already verified. Please sign in.');
    if (!row.verification_token_hash || !row.verification_expires_at || new Date(row.verification_expires_at).getTime() <= Date.now()) {
      throw new HttpError(410, 'That code has expired. Request a new verification email.');
    }
    if (codeHash(mail, 'verify', code) !== row.verification_token_hash) {
      throw new HttpError(400, 'That verification code is not correct.');
    }
    const now = nowIso();
    db.prepare(`
      UPDATE customer_accounts SET email_verified_at = ?, verification_token_hash = NULL,
        verification_expires_at = NULL, last_login_at = ?, updated_at = ? WHERE id = ?
    `).run(now, now, now, row.id);
    const session = issueCustomerSession(db, row.id, { ip: ctx.ip, userAgent: ctx.req.headers['user-agent'] ?? '' });
    cleanupCustomerSessions(db);
    ctx.res.setHeader('Set-Cookie', customerCookie(session.token, session.maxAge));
    const customer = { id: row.customer_id, name: row.name, email: row.email, phone: row.phone, marketingOptIn: Boolean(row.marketing_opt_in), createdAt: row.customer_created_at };
    auditCustomer(db, customer, 'customer.email_verified', 'Customer email verified.', ctx.ip);
    notifyAdmin(db, {
      templateKey: 'admin_account',
      variables: { customer_name: row.name, customer_email: row.email },
      link: `#/customers/${row.customer_id}`,
    });
    notifyCustomer(db, row.customer_id, {
      templateKey: 'customer_welcome',
      variables: { coupon_code: 'BROAD10' },
      link: '#/shop',
    });
    return { data: accountPayload(db, { customerId: row.customer_id, csrf: session.csrf, customer }) };
  });

  router.post('/api/store/auth/resend-verification', (ctx) => {
    if (!limiter.check(`customer-resend:${ctx.ip}`, 5, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many requests. Please wait a few minutes.');
    }
    const mail = parseEmail(ctx.body.email);
    const row = db.prepare(`
      SELECT ca.*, c.name FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
      WHERE ca.email = ? COLLATE NOCASE
    `).get(mail);
    if (!row) throw new HttpError(404, 'We could not find an account for that email.');
    if (row.email_verified_at) throw new HttpError(409, 'This email is already verified. Please sign in.');
    const code = verificationCode();
    db.prepare('UPDATE customer_accounts SET verification_token_hash = ?, verification_expires_at = ?, updated_at = ? WHERE id = ?')
      .run(codeHash(mail, 'verify', code), new Date(Date.now() + VERIFICATION_MINUTES * 60000).toISOString(), nowIso(), row.id);
    const preview = sendCodeEmail(db, { templateKey: 'email_verification', customerName: row.name, mail, code });
    return { data: { message: 'A new verification code is on its way.', verificationPreview: preview } };
  });

  router.post('/api/store/auth/login', (ctx) => {
    if (!limiter.check(`customer-login:${ctx.ip}`, 12, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many sign-in attempts. Please wait a few minutes.');
    }
    const mail = parseEmail(ctx.body.email);
    const password = typeof ctx.body.password === 'string' ? ctx.body.password : '';
    if (!password) throw new HttpError(422, 'Password is required.');
    const row = db.prepare(`
      SELECT ca.*, c.name, c.phone, c.status AS customer_status, c.marketing_opt_in, c.created_at AS customer_created_at
      FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
      WHERE ca.email = ? COLLATE NOCASE
    `).get(mail);
    const valid = verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !valid || row.status !== 'active' || row.customer_status !== 'active') {
      throw new HttpError(401, 'Invalid email or password.');
    }
    if (!row.email_verified_at) {
      throw new HttpError(403, 'Please verify your email before signing in.', { verificationRequired: true, email: mail });
    }
    limiter.reset(`customer-login:${ctx.ip}`);
    const session = issueCustomerSession(db, row.id, { ip: ctx.ip, userAgent: ctx.req.headers['user-agent'] ?? '' });
    db.prepare('UPDATE customer_accounts SET last_login_at = ?, updated_at = ? WHERE id = ?').run(nowIso(), nowIso(), row.id);
    cleanupCustomerSessions(db);
    ctx.res.setHeader('Set-Cookie', customerCookie(session.token, session.maxAge));
    auditCustomer(db, { id: row.customer_id, name: row.name }, 'customer.login', 'Customer signed in.', ctx.ip);
    const customer = { id: row.customer_id, name: row.name, email: row.email, phone: row.phone, marketingOptIn: Boolean(row.marketing_opt_in), createdAt: row.customer_created_at };
    return { data: accountPayload(db, { customerId: row.customer_id, csrf: session.csrf, customer }) };
  });


  router.get('/api/store/auth/google/config', () => {
    const config = supabaseAuthConfig();
    return { data: { enabled: Boolean(config), supabaseUrl: config ? config.url : null } };
  });

  router.post('/api/store/auth/google', async (ctx) => {
    if (!limiter.check(`customer-google:${ctx.ip}`, 12, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many sign-in attempts. Please wait a few minutes.');
    }
    const accessToken = typeof ctx.body.accessToken === 'string' ? ctx.body.accessToken : '';
    if (!accessToken) throw new HttpError(422, 'Missing Google sign-in token.');
    const googleUser = await verifySupabaseGoogleUser(accessToken);
    const mail = parseEmail(googleUser.email);
    const name = optionalString(
      googleUser.user_metadata?.full_name || googleUser.user_metadata?.name || mail.split('@')[0],
      120,
    ) || mail.split('@')[0];
    const now = nowIso();
    let row = db.prepare(`
      SELECT ca.*, c.name, c.phone, c.status AS customer_status, c.marketing_opt_in, c.created_at AS customer_created_at
      FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
      WHERE ca.email = ? COLLATE NOCASE
    `).get(mail);
    if (row) {
      if (row.status !== 'active' || row.customer_status !== 'active') {
        throw new HttpError(403, 'This account cannot be used. Please contact support.');
      }
      db.prepare(`
        UPDATE customer_accounts
        SET email_verified_at = COALESCE(email_verified_at, ?), verification_token_hash = NULL,
            verification_expires_at = NULL, last_login_at = ?, updated_at = ?
        WHERE id = ?
      `).run(now, now, now, row.id);
    } else {
      const customer = db.prepare('SELECT * FROM customers WHERE email = ? COLLATE NOCASE').get(mail);
      if (customer?.status === 'blocked') throw new HttpError(403, 'This account cannot be created. Please contact support.');
      let customerId;
      if (customer) {
        customerId = customer.id;
      } else {
        const result = db.prepare(`
          INSERT INTO customers (name, email, phone, marketing_opt_in, created_at, updated_at)
          VALUES (?, ?, '', 0, ?, ?)
        `).run(name, mail, now, now);
        customerId = Number(result.lastInsertRowid);
      }
      const accountResult = db.prepare(`
        INSERT INTO customer_accounts (
          customer_id, email, password_hash, status, email_verified_at, last_login_at, created_at, updated_at
        ) VALUES (?, ?, ?, 'active', ?, ?, ?, ?)
      `).run(customerId, mail, hashPassword(randomToken()), now, now, now, now);
      ensureCustomerPreferences(db, customerId);
      row = db.prepare(`
        SELECT ca.*, c.name, c.phone, c.status AS customer_status, c.marketing_opt_in, c.created_at AS customer_created_at
        FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
        WHERE ca.id = ?
      `).get(Number(accountResult.lastInsertRowid));
      notifyAdmin(db, {
        templateKey: 'admin_account',
        variables: { customer_name: row.name, customer_email: row.email },
        link: `#/customers/${row.customer_id}`,
      });
    }
    limiter.reset(`customer-google:${ctx.ip}`);
    const session = issueCustomerSession(db, row.id, { ip: ctx.ip, userAgent: ctx.req.headers['user-agent'] ?? '' });
    cleanupCustomerSessions(db);
    ctx.res.setHeader('Set-Cookie', customerCookie(session.token, session.maxAge));
    const customer = { id: row.customer_id, name: row.name, email: row.email, phone: row.phone, marketingOptIn: Boolean(row.marketing_opt_in), createdAt: row.customer_created_at };
    auditCustomer(db, customer, 'customer.google_login', 'Customer signed in with Google via Supabase.', ctx.ip);
    return { data: accountPayload(db, { customerId: row.customer_id, csrf: session.csrf, customer }) };
  });

  router.post('/api/store/auth/forgot-password', (ctx) => {
    if (!limiter.check(`customer-forgot:${ctx.ip}`, 5, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many requests. Please wait a few minutes.');
    }
    const mail = parseEmail(ctx.body.email);
    const generic = 'If an account exists for that email, a reset code has been sent.';
    const row = db.prepare(`
      SELECT ca.*, c.name FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
      WHERE ca.email = ? COLLATE NOCASE AND ca.status = 'active' AND ca.email_verified_at IS NOT NULL
    `).get(mail);
    if (!row) return { data: { message: generic, resetPreview: null } };
    const code = verificationCode();
    db.prepare('UPDATE customer_accounts SET reset_token_hash = ?, reset_expires_at = ?, updated_at = ? WHERE id = ?')
      .run(codeHash(mail, 'reset', code), new Date(Date.now() + RESET_MINUTES * 60000).toISOString(), nowIso(), row.id);
    const preview = sendCodeEmail(db, { templateKey: 'password_reset', customerName: row.name, mail, code });
    auditCustomer(db, { id: row.customer_id, name: row.name }, 'customer.password_reset_requested', 'Password reset code requested.', ctx.ip);
    return { data: { message: generic, resetPreview: preview } };
  });

  router.post('/api/store/auth/reset-password', (ctx) => {
    if (!limiter.check(`customer-reset:${ctx.ip}`, 10, 15 * 60 * 1000)) {
      throw new HttpError(429, 'Too many attempts. Please wait a few minutes.');
    }
    const mail = parseEmail(ctx.body.email);
    const code = requiredString(ctx.body.code, 'Reset code', { max: 12 }).replace(/\s+/g, '');
    const password = String(ctx.body.password ?? '');
    const issue = passwordIssue(password);
    if (issue) throw new HttpError(422, issue);
    const row = db.prepare(`
      SELECT ca.*, c.name FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
      WHERE ca.email = ? COLLATE NOCASE
    `).get(mail);
    if (!row || !row.reset_token_hash || !row.reset_expires_at || new Date(row.reset_expires_at).getTime() <= Date.now()) {
      throw new HttpError(410, 'That reset code is invalid or has expired.');
    }
    if (codeHash(mail, 'reset', code) !== row.reset_token_hash) throw new HttpError(400, 'That reset code is not correct.');
    const now = nowIso();
    db.prepare(`
      UPDATE customer_accounts SET password_hash = ?, reset_token_hash = NULL, reset_expires_at = NULL,
        email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?
    `).run(hashPassword(password), now, now, row.id);
    db.prepare('DELETE FROM customer_sessions WHERE customer_account_id = ?').run(row.id);
    auditCustomer(db, { id: row.customer_id, name: row.name }, 'customer.password_reset', 'Password reset completed; all sessions revoked.', ctx.ip);
    return { data: { message: 'Your password has been reset. Please sign in.' } };
  });

  router.post('/api/store/auth/logout', (ctx) => {
    const session = requireCustomer(ctx);
    const customer = db.prepare('SELECT id, name FROM customers WHERE id = ?').get(session.customerId);
    destroyCustomerSession(db, ctx.req);
    ctx.res.setHeader('Set-Cookie', expiredCustomerCookie());
    auditCustomer(db, customer, 'customer.logout', 'Customer signed out.', ctx.ip);
    return { data: { message: 'You have been signed out.' } };
  });

  router.get('/api/store/auth/session', (ctx) => {
    const session = getCustomerSession(db, ctx.req);
    if (!session) return { data: { authenticated: false } };
    return { data: accountPayload(db, session) };
  });

  router.get('/api/store/account', (ctx) => {
    const session = requireCustomer(ctx);
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(session.customerId);
    const account = db.prepare('SELECT created_at FROM customer_accounts WHERE id = ?').get(session.accountId);
    const preferences = ensureCustomerPreferences(db, session.customerId);
    const addresses = db.prepare('SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id').all(session.customerId).map((address) => ({
      id: address.id,
      label: address.label,
      name: address.name,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postalCode: address.postal_code,
      country: address.country,
      phone: address.phone,
      isDefault: Boolean(address.is_default),
    }));
    const orders = db.prepare(`
      SELECT o.*, (SELECT COALESCE(SUM(qty), 0) FROM order_items WHERE order_id = o.id) AS item_count
      FROM orders o WHERE o.customer_id = ? ORDER BY o.placed_at DESC LIMIT 50
    `).all(session.customerId).map(customerOrderSummary);
    const stats = db.prepare(`
      SELECT COUNT(*) AS orders, COALESCE(SUM(total_cents - refunded_cents), 0) AS spent
      FROM orders WHERE customer_id = ? AND status NOT IN ('cancelled')
    `).get(session.customerId);
    const notifications = notificationsFor(db, 'customer', session.customerId, 30).map(serializeNotification);
    return {
      data: {
        customer: {
          id: customer.id, name: customer.name, email: customer.email, phone: customer.phone,
          marketingOptIn: Boolean(customer.marketing_opt_in), createdAt: account?.created_at ?? customer.created_at,
        },
        csrfToken: session.csrf,
        preferences: {
          orderUpdates: Boolean(preferences.order_updates), deliveryUpdates: Boolean(preferences.delivery_updates),
          offers: Boolean(preferences.offers), inApp: Boolean(preferences.in_app), emailUpdates: Boolean(preferences.email_updates),
        },
        addresses,
        orders,
        stats: { orders: stats.orders, spentCents: stats.spent },
        notifications,
        unreadNotifications: unreadCount(db, 'customer', session.customerId),
      },
    };
  });

  router.patch('/api/store/account', (ctx) => {
    const session = requireCustomer(ctx);
    const name = requiredString(ctx.body.name, 'Full name', { max: 120 });
    const phone = optionalString(ctx.body.phone, 60);
    db.prepare('UPDATE customers SET name = ?, phone = ?, marketing_opt_in = ?, updated_at = ? WHERE id = ?')
      .run(name, phone, boolValue(ctx.body.marketingOptIn) ? 1 : 0, nowIso(), session.customerId);
    auditCustomer(db, { id: session.customerId, name }, 'customer.profile_updated', 'Customer profile updated.', ctx.ip);
    return { data: { message: 'Profile updated.' } };
  });

  router.post('/api/store/account/password', (ctx) => {
    const session = requireCustomer(ctx);
    const current = String(ctx.body.currentPassword ?? '');
    const next = String(ctx.body.newPassword ?? '');
    const row = db.prepare('SELECT * FROM customer_accounts WHERE id = ?').get(session.accountId);
    if (!verifyPassword(current, row.password_hash)) throw new HttpError(401, 'Your current password is incorrect.');
    const issue = passwordIssue(next);
    if (issue) throw new HttpError(422, issue);
    if (current === next) throw new HttpError(422, 'Choose a password different from your current one.');
    db.prepare('UPDATE customer_accounts SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(next), nowIso(), session.accountId);
    db.prepare('DELETE FROM customer_sessions WHERE customer_account_id = ? AND token_hash <> ?').run(session.accountId, session.tokenHash);
    const customer = db.prepare('SELECT id, name FROM customers WHERE id = ?').get(session.customerId);
    auditCustomer(db, customer, 'customer.password_changed', 'Password changed; other sessions revoked.', ctx.ip);
    return { data: { message: 'Password updated.' } };
  });

  router.get('/api/store/account/sessions', (ctx) => {
    const session = requireCustomer(ctx);
    const rows = db.prepare('SELECT token_hash, created_at, expires_at, ip, user_agent FROM customer_sessions WHERE customer_account_id = ? ORDER BY created_at DESC').all(session.accountId);
    return {
      data: rows.map((row) => ({
        id: row.token_hash.slice(0, 12),
        current: row.token_hash === session.tokenHash,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        ip: row.ip,
        device: row.user_agent,
      })),
    };
  });

  router.get('/api/store/account/export', (ctx) => {
    const session = requireCustomer(ctx);
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(session.customerId);
    const preferences = ensureCustomerPreferences(db, session.customerId);
    auditCustomer(db, { id: customer.id, name: customer.name }, 'customer.data_exported', 'Customer downloaded their account data.', ctx.ip);
    return {
      data: {
        exportedAt: nowIso(),
        account: {
          name: customer.name, email: customer.email, phone: customer.phone,
          marketingOptIn: Boolean(customer.marketing_opt_in), createdAt: customer.created_at,
        },
        preferences: {
          orderUpdates: Boolean(preferences.order_updates), deliveryUpdates: Boolean(preferences.delivery_updates),
          offers: Boolean(preferences.offers), inApp: Boolean(preferences.in_app), emailUpdates: Boolean(preferences.email_updates),
        },
        addresses: db.prepare('SELECT label, name, line1, line2, city, state, postal_code, country, phone FROM customer_addresses WHERE customer_id = ?').all(session.customerId),
        orders: db.prepare('SELECT order_number, status, payment_status, total_cents, placed_at, tracking_number, carrier FROM orders WHERE customer_id = ?').all(session.customerId),
        notifications: notificationsFor(db, 'customer', session.customerId, 500).map(serializeNotification),
      },
    };
  });

  router.post('/api/store/account/delete', (ctx) => {
    const session = requireCustomer(ctx);
    const password = String(ctx.body.password ?? '');
    const row = db.prepare('SELECT * FROM customer_accounts WHERE id = ?').get(session.accountId);
    if (!verifyPassword(password, row.password_hash)) throw new HttpError(401, 'Your password is incorrect.');
    const customer = db.prepare('SELECT id, name, email FROM customers WHERE id = ?').get(session.customerId);
    auditCustomer(db, customer, 'customer.account_deleted', 'Customer deleted their account and requested data erasure.', ctx.ip);
    transaction(db, () => {
      const redactedAddress = JSON.stringify({
        name: 'Deleted customer', line1: 'Redacted', line2: '', city: 'Redacted', state: '', postalCode: '', country: 'Qatar', phone: '',
      });
      db.prepare(`
        UPDATE orders SET email = ?, customer_name = 'Deleted customer', phone = '',
          shipping_address = ?, billing_address = ? WHERE customer_id = ?
      `).run(`deleted+${session.customerId}@broadbasket.invalid`, redactedAddress, redactedAddress, session.customerId);
      db.prepare("UPDATE customers SET name = 'Deleted customer', email = ?, phone = '', notes = '', marketing_opt_in = 0, status = 'blocked', updated_at = ? WHERE id = ?")
        .run(`deleted+${session.customerId}@broadbasket.invalid`, nowIso(), session.customerId);
      db.prepare('DELETE FROM customer_addresses WHERE customer_id = ?').run(session.customerId);
      db.prepare('DELETE FROM customer_preferences WHERE customer_id = ?').run(session.customerId);
      db.prepare("DELETE FROM notifications WHERE audience = 'customer' AND customer_id = ?").run(session.customerId);
      db.prepare('DELETE FROM customer_accounts WHERE id = ?').run(session.accountId);
    });
    ctx.res.setHeader('Set-Cookie', expiredCustomerCookie());
    return { data: { message: 'Your account and personal data have been deleted. Order records are retained in anonymised form for accounting.' } };
  });

  router.post('/api/store/account/sessions/revoke-others', (ctx) => {
    const session = requireCustomer(ctx);
    const result = db.prepare('DELETE FROM customer_sessions WHERE customer_account_id = ? AND token_hash <> ?').run(session.accountId, session.tokenHash);
    const customer = db.prepare('SELECT id, name FROM customers WHERE id = ?').get(session.customerId);
    auditCustomer(db, customer, 'customer.sessions_revoked', `${result.changes} other session(s) revoked.`, ctx.ip);
    return { data: { message: 'Other sessions signed out.', revoked: Number(result.changes) } };
  });

  router.patch('/api/store/account/notifications', (ctx) => {
    const session = requireCustomer(ctx);
    ensureCustomerPreferences(db, session.customerId);
    const current = db.prepare('SELECT * FROM customer_preferences WHERE customer_id = ?').get(session.customerId);
    const boolOr = (key, fallback) => (ctx.body[key] === undefined ? fallback : (boolValue(ctx.body[key]) ? 1 : 0));
    db.prepare(`
      UPDATE customer_preferences SET order_updates = ?, delivery_updates = ?, offers = ?, in_app = ?, email_updates = ?, updated_at = ?
      WHERE customer_id = ?
    `).run(
      boolOr('orderUpdates', current.order_updates), boolOr('deliveryUpdates', current.delivery_updates),
      boolOr('offers', current.offers), boolOr('inApp', current.in_app), boolOr('emailUpdates', current.email_updates),
      nowIso(), session.customerId,
    );
    const customer = db.prepare('SELECT id, name FROM customers WHERE id = ?').get(session.customerId);
    auditCustomer(db, customer, 'customer.notifications_updated', 'Notification preferences updated.', ctx.ip);
    return { data: { message: 'Notification preferences saved.' } };
  });

  router.get('/api/store/account/notifications', (ctx) => {
    const session = requireCustomer(ctx);
    return {
      data: {
        notifications: notificationsFor(db, 'customer', session.customerId, 50).map(serializeNotification),
        unread: unreadCount(db, 'customer', session.customerId),
      },
    };
  });

  router.post('/api/store/account/notifications/read', (ctx) => {
    const session = requireCustomer(ctx);
    if (ctx.body.all) {
      db.prepare("UPDATE notifications SET read_at = ? WHERE audience = 'customer' AND customer_id = ? AND read_at IS NULL")
        .run(nowIso(), session.customerId);
    } else {
      const id = Number(ctx.body.id);
      if (!Number.isInteger(id) || id < 1) throw new HttpError(422, 'Notification not found.');
      db.prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND audience = 'customer' AND customer_id = ?")
        .run(nowIso(), id, session.customerId);
    }
    return { data: { unread: unreadCount(db, 'customer', session.customerId) } };
  });

  router.get('/api/store/account/orders/:number', (ctx) => {
    const session = requireCustomer(ctx);
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ? AND customer_id = ?').get(ctx.params.number, session.customerId);
    if (!order) throw new HttpError(404, 'Order not found in your account.');
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(order.id);
    const serialized = serializeOrder(order, items);
    delete serialized.adminNotes;
    serialized.itemCount = items.reduce((sum, item) => sum + item.qty, 0);
    serialized.timeline = db.prepare(`
      SELECT type, message, created_at FROM order_events
      WHERE order_id = ? AND type IN (${[...PUBLIC_EVENT_TYPES].map(() => '?').join(',')})
      ORDER BY created_at ASC, id ASC
    `).all(order.id, ...PUBLIC_EVENT_TYPES).map((event) => ({
      type: event.type, message: event.message, createdAt: event.created_at,
    }));
    auditCustomer(db, { id: session.customerId, name: session.customer.name }, 'customer.order_viewed', `Viewed order ${order.order_number}.`, ctx.ip);
    return { data: serialized };
  });

  router.post('/api/store/account/orders/:number/refresh', (ctx) => {
    const session = requireCustomer(ctx);
    const order = db.prepare('SELECT order_number, status, tracking_number, carrier, tracking_url FROM orders WHERE order_number = ? AND customer_id = ?').get(ctx.params.number, session.customerId);
    if (!order) throw new HttpError(404, 'Order not found in your account.');
    return { data: { number: order.order_number, status: order.status, trackingNumber: order.tracking_number, carrier: order.carrier, trackingUrl: order.tracking_url, checkedAt: nowIso() } };
  });
}
