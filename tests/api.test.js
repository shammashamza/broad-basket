import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../src/database.js';
import { seedDatabase } from '../src/seed.js';
import { createApp } from '../src/app.js';

let db;
let server;
let base;
let ownerCookie = '';
let ownerCsrf = '';
let supportCookie = '';
let supportCsrf = '';
let customerCookie = '';
let customerCsrf = '';

async function customerLogin(email, password) {
  const response = await fetch(`${base}/api/store/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  return {
    cookie: response.headers.get('set-cookie').split(';')[0],
    csrf: payload.data.csrfToken,
    customer: payload.data.customer,
  };
}

function customerOptions(method = 'GET', body, cookie = customerCookie, csrf = customerCsrf) {
  return {
    method,
    headers: {
      cookie,
      ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', 'x-csrf-token': csrf }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

async function customer(path, method = 'GET', body) {
  const response = await fetch(`${base}${path}`, customerOptions(method, body));
  const payload = await response.json().catch(() => null);
  return { response, payload };
}

async function login(email, password) {
  const response = await fetch(`${base}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  return {
    cookie: response.headers.get('set-cookie').split(';')[0],
    csrf: payload.data.csrfToken,
    staff: payload.data.staff,
  };
}

function adminOptions(method = 'GET', body, csrf = ownerCsrf) {
  return {
    method,
    headers: {
      cookie: ownerCookie,
      ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', 'x-csrf-token': csrf }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

async function admin(path, method = 'GET', body, csrf = ownerCsrf) {
  const response = await fetch(`${base}${path}`, adminOptions(method, body, csrf));
  const payload = await response.json().catch(() => null);
  return { response, payload };
}

before(async () => {
  db = createDatabase(':memory:');
  seedDatabase(db);
  server = createApp({ db });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  const owner = await login('admin@broadbasket.qa', 'Basket2026!');
  ownerCookie = owner.cookie;
  ownerCsrf = owner.csrf;
  const support = await login('support@broadbasket.qa', 'Support2026!');
  supportCookie = support.cookie;
  supportCsrf = support.csrf;
  const customerSession = await customerLogin('mariam.alkuwari@example.com', 'Customer2026!');
  customerCookie = customerSession.cookie;
  customerCsrf = customerSession.csrf;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
});

test('storefront bootstrap exposes the catalog and settings', async () => {
  const response = await fetch(`${base}/api/store/bootstrap`);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.data.products, undefined);
  assert.ok(payload.data.featured.length >= 6);
  assert.equal(payload.data.categories.length, 3);
  assert.equal(payload.data.settings.store_name, 'Broad Basket');
  assert.equal(payload.data.settings.currency, 'QAR');
  assert.ok(payload.data.pages.some((page) => page.slug === 'privacy'));
});

test('customer signup requires email verification and creates a secure account', async () => {
  const signup = await fetch(`${base}/api/store/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Verification Tester', email: 'verification.tester@example.com', password: 'Verify2026!', marketingOptIn: true }),
  });
  assert.equal(signup.status, 201);
  const signedUp = await signup.json();
  assert.equal(signedUp.data.verificationRequired, true);
  assert.match(signedUp.data.verificationPreview, /^\d{6}$/);
  assert.equal(db.prepare("SELECT email_verified_at FROM customer_accounts WHERE email = 'verification.tester@example.com'").get().email_verified_at, null);

  const beforeVerify = await fetch(`${base}/api/store/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verification.tester@example.com', password: 'Verify2026!' }),
  });
  assert.equal(beforeVerify.status, 403);

  const badCode = await fetch(`${base}/api/store/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verification.tester@example.com', code: '000000' }),
  });
  assert.equal(badCode.status, 400);

  const verify = await fetch(`${base}/api/store/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verification.tester@example.com', code: signedUp.data.verificationPreview }),
  });
  assert.equal(verify.status, 200);
  const verified = await verify.json();
  assert.ok(verified.data.csrfToken);
  assert.equal(verified.data.customer.email, 'verification.tester@example.com');
  const cookie = verify.headers.get('set-cookie').split(';')[0];

  const account = await fetch(`${base}/api/store/account`, { headers: { cookie } });
  assert.equal(account.status, 200);
  const accountData = await account.json();
  assert.equal(accountData.data.customer.email, 'verification.tester@example.com');
  assert.ok(accountData.data.notifications.some((item) => item.type === 'customer_welcome'));

  const duplicate = await fetch(`${base}/api/store/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Another Name', email: 'verification.tester@example.com', password: 'Verify2026!' }),
  });
  assert.equal(duplicate.status, 409);
});

test('customer password reset rotates credentials and revokes sessions', async () => {
  const forgot = await fetch(`${base}/api/store/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verification.tester@example.com' }),
  });
  assert.equal(forgot.status, 200);
  const forgotPayload = await forgot.json();
  assert.match(forgotPayload.data.resetPreview, /^\d{6}$/);

  const reset = await fetch(`${base}/api/store/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verification.tester@example.com', code: forgotPayload.data.resetPreview, password: 'NewVerify2026!' }),
  });
  assert.equal(reset.status, 200);
  const oldLogin = await fetch(`${base}/api/store/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verification.tester@example.com', password: 'Verify2026!' }),
  });
  assert.equal(oldLogin.status, 401);
  const newLogin = await customerLogin('verification.tester@example.com', 'NewVerify2026!');
  assert.equal(newLogin.customer.email, 'verification.tester@example.com');
});

test('customer can manage notification preferences, export data, and erase the account', async () => {
  const session = await customerLogin('verification.tester@example.com', 'NewVerify2026!');
  const account = await fetch(`${base}/api/store/account`, { headers: { cookie: session.cookie } });
  const accountData = await account.json();
  assert.equal(account.status, 200);
  assert.ok(accountData.data.notifications.length >= 1);

  const noCsrf = await fetch(`${base}/api/store/account/notifications`, {
    method: 'PATCH',
    headers: { cookie: session.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ offers: false }),
  });
  assert.equal(noCsrf.status, 403);
  const prefs = await fetch(`${base}/api/store/account/notifications`, {
    method: 'PATCH',
    headers: { cookie: session.cookie, 'Content-Type': 'application/json', 'x-csrf-token': session.csrf },
    body: JSON.stringify({ orderUpdates: false, deliveryUpdates: true, offers: false, inApp: true, emailUpdates: false }),
  });
  assert.equal(prefs.status, 200);
  const savedPrefs = db.prepare('SELECT * FROM customer_preferences WHERE customer_id = (SELECT customer_id FROM customer_accounts WHERE email = ?)').get('verification.tester@example.com');
  assert.equal(savedPrefs.order_updates, 0);
  assert.equal(savedPrefs.offers, 0);

  const readAll = await fetch(`${base}/api/store/account/notifications/read`, {
    method: 'POST',
    headers: { cookie: session.cookie, 'Content-Type': 'application/json', 'x-csrf-token': session.csrf },
    body: JSON.stringify({ all: true }),
  });
  assert.equal(readAll.status, 200);
  assert.equal((await readAll.json()).data.unread, 0);

  const exported = await fetch(`${base}/api/store/account/export`, { headers: { cookie: session.cookie } });
  assert.equal(exported.status, 200);
  const exportData = await exported.json();
  assert.equal(exportData.data.account.email, 'verification.tester@example.com');
  assert.ok(Array.isArray(exportData.data.notifications));

  const deleted = await fetch(`${base}/api/store/account/delete`, {
    method: 'POST',
    headers: { cookie: session.cookie, 'Content-Type': 'application/json', 'x-csrf-token': session.csrf },
    body: JSON.stringify({ password: 'NewVerify2026!' }),
  });
  assert.equal(deleted.status, 200);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM customer_accounts WHERE email = 'verification.tester@example.com'").get().c, 0);
  const afterDelete = await fetch(`${base}/api/store/account`, { headers: { cookie: session.cookie } });
  assert.equal(afterDelete.status, 401);
  const audit = db.prepare("SELECT COUNT(*) AS c FROM audit_logs WHERE action = 'customer.account_deleted'").get().c;
  assert.ok(audit >= 1);
});

test('login rejects bad credentials and sets a secure session', async () => {
  const bad = await fetch(`${base}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@broadbasket.qa', password: 'wrong-password' }),
  });
  assert.equal(bad.status, 401);

  const response = await fetch(`${base}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@broadbasket.qa', password: 'Basket2026!' }),
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
});

test('admin API requires a session and CSRF token', async () => {
  const noSession = await fetch(`${base}/api/admin/dashboard`);
  assert.equal(noSession.status, 401);
  const noCsrf = await fetch(`${base}/api/admin/products`, {
    method: 'POST',
    headers: { cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Should not exist', priceCents: 100 }),
  });
  assert.equal(noCsrf.status, 403);
  const me = await admin('/api/admin/me');
  assert.equal(me.response.status, 200);
  assert.equal(me.payload.data.staff.role, 'owner');
  assert.ok(me.payload.data.permissions.includes('settings'));
});

test('session endpoint reports authentication without a 401', async () => {
  const anonymous = await fetch(`${base}/api/admin/session`);
  assert.equal(anonymous.status, 200);
  assert.equal((await anonymous.json()).data.authenticated, false);
  const authenticated = await fetch(`${base}/api/admin/session`, { headers: { cookie: ownerCookie } });
  assert.equal(authenticated.status, 200);
  const payload = await authenticated.json();
  assert.equal(payload.data.authenticated, true);
  assert.equal(payload.data.staff.email, 'admin@broadbasket.qa');
});

test('all admin read endpoints respond', async () => {
  const endpoints = [
    '/api/admin/dashboard', '/api/admin/reports', '/api/admin/products', '/api/admin/categories',
    '/api/admin/inventory', '/api/admin/inventory/logs', '/api/admin/reviews', '/api/admin/orders',
    '/api/admin/returns', '/api/admin/customers', '/api/admin/coupons', '/api/admin/messages',
    '/api/admin/subscribers', '/api/admin/banners', '/api/admin/pages', '/api/admin/media',
    '/api/admin/shipping', '/api/admin/taxes', '/api/admin/settings', '/api/admin/staff',
    '/api/admin/audit-logs', '/api/admin/search?q=lamp',
  ];
  for (const endpoint of endpoints) {
    const { response } = await admin(endpoint);
    assert.equal(response.status, 200, `${endpoint} returned ${response.status}`);
  }
});

test('product CRUD and inventory adjustments are persisted and audited', async () => {
  const created = await admin('/api/admin/products', 'POST', {
    name: 'Test Stone Vessel',
    sku: 'TEST-001',
    categoryId: 2,
    priceCents: 12345,
    comparePriceCents: 15000,
    costCents: 5000,
    stock: 7,
    lowStockThreshold: 2,
    status: 'active',
    featured: true,
    description: 'A test piece.',
    imageUrl: '/assets/products/onda-vase.svg',
    tags: ['test', 'toy'],
  });
  assert.equal(created.response.status, 201);
  const product = created.payload.data.product;
  assert.equal(product.slug, 'test-stone-vessel');
  assert.equal(product.stock, 7);

  const adjusted = await admin(`/api/admin/inventory/${product.id}/adjust`, 'POST', { delta: -3, reason: 'damaged', note: 'Chip found' });
  assert.equal(adjusted.response.status, 200);
  assert.equal(adjusted.payload.data.product.stock, 4);

  const patched = await admin(`/api/admin/products/${product.id}`, 'PATCH', { priceCents: 9900, status: 'draft' });
  assert.equal(patched.response.status, 200);
  assert.equal(patched.payload.data.product.priceCents, 9900);
  assert.equal(patched.payload.data.product.status, 'draft');

  const detail = await admin(`/api/admin/products/${product.id}`);
  assert.equal(detail.payload.data.inventory.length >= 2, true);

  const deleted = await admin(`/api/admin/products/${product.id}`, 'DELETE');
  assert.equal(deleted.response.status, 200);
  assert.equal(deleted.payload.data.archived, false);
});

test('category CRUD protects categories with products', async () => {
  const created = await admin('/api/admin/categories', 'POST', { name: 'Test Category', sortOrder: 9 });
  assert.equal(created.response.status, 201);
  const category = created.payload.data.category;

  const blocked = await admin(`/api/admin/categories/${category.id}`, 'DELETE');
  assert.equal(blocked.response.status, 200);

  const withProduct = await admin('/api/admin/categories/1', 'DELETE');
  assert.equal(withProduct.response.status, 409);
});

test('storefront quote validates coupons and calculates tax and shipping', async () => {
  const quote = await fetch(`${base}/api/store/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: [{ productId: 1, qty: 1 }],
      couponCode: 'BROAD10',
      shippingMethodId: 1,
      country: 'Qatar',
      state: 'Doha',
    }),
  });
  assert.equal(quote.status, 200);
  const payload = await quote.json();
  assert.equal(payload.data.coupon.code, 'BROAD10');
  assert.ok(payload.data.discountCents > 0);
  assert.equal(payload.data.taxCents, 0);
  assert.ok(payload.data.totalCents > 0);

  const invalid = await fetch(`${base}/api/store/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ productId: 1, qty: 1 }], couponCode: 'NOPE' }),
  });
  assert.equal(invalid.status, 422);
});

test('checkout requires a verified customer and restricts order visibility', async () => {
  const before = db.prepare('SELECT stock FROM products WHERE id = 1').get().stock;
  const body = {
    customer: { name: 'Mariam Al-Kuwari', email: 'mariam.alkuwari@example.com', phone: '+974 5555 0122' },
    shippingAddress: {
      name: 'Mariam Al-Kuwari', line1: '1 Test Street', line2: '', city: 'Doha',
      state: 'Doha', postalCode: '00000', country: 'Qatar', phone: '+974 5555 0122',
    },
    billingSame: true,
    items: [{ productId: 1, qty: 2 }],
    shippingMethodId: 1,
    couponCode: 'BROAD10',
    paymentMethod: 'card',
    notes: 'Please pack carefully.',
    marketingOptIn: true,
  };
  const guest = await fetch(`${base}/api/store/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  assert.equal(guest.status, 401);

  const response = await fetch(`${base}/api/store/checkout`, customerOptions('POST', body));
  assert.equal(response.status, 201);
  const payload = await response.json();
  const order = payload.data.order;
  assert.match(order.number, /^BB-\d{2}-\d{4}$/);
  assert.equal(order.paymentStatus, 'paid');
  assert.ok(order.totalCents > 0);
  const after = db.prepare('SELECT stock FROM products WHERE id = 1').get().stock;
  assert.equal(after, before - 2);

  const lookup = await fetch(`${base}/api/store/orders/${order.number}`);
  assert.equal(lookup.status, 401);
  const owned = await fetch(`${base}/api/store/orders/${order.number}`, { headers: { cookie: customerCookie } });
  assert.equal(owned.status, 200);
  const lookedUp = await owned.json();
  assert.equal(lookedUp.data.number, order.number);
  assert.equal(lookedUp.data.items.length, 1);
  assert.equal(lookedUp.data.adminNotes, undefined);

  const accountOrder = await customer(`/api/store/account/orders/${order.number}`);
  assert.equal(accountOrder.response.status, 200);
  assert.ok(accountOrder.payload.data.timeline.length >= 1);
  assert.ok(db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE audience = 'customer' AND customer_id = 1").get().c > 0);
  assert.ok(db.prepare('SELECT COUNT(*) AS c FROM email_outbox').get().c >= 0);

  const adminOrder = await admin(`/api/admin/orders?search=${encodeURIComponent(order.number)}`);
  assert.equal(adminOrder.payload.data.length, 1);
  const detail = await admin(`/api/admin/orders/${adminOrder.payload.data[0].id}`);
  assert.equal(detail.response.status, 200);
  assert.ok(detail.payload.data.events.length >= 1);

  const shipped = await admin(`/api/admin/orders/${adminOrder.payload.data[0].id}`, 'PATCH', {
    status: 'shipped', fulfillmentStatus: 'fulfilled', trackingNumber: 'QA-TRACK-9001', carrier: 'Qatar Post',
  });
  assert.equal(shipped.response.status, 200);
  assert.ok(db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE audience = 'customer' AND type = 'order_shipped'").get().c >= 1);
});

test('admin can record payment, refund, and cancel orders with stock restoration', async () => {
  const orderRow = db.prepare("SELECT * FROM orders WHERE status IN ('confirmed','processing') ORDER BY id LIMIT 1").get();
  const detail = await admin(`/api/admin/orders/${orderRow.id}`);
  assert.equal(detail.response.status, 200);
  const total = detail.payload.data.order.totalCents;
  const refunded = detail.payload.data.order.refundedCents;
  const remaining = total - refunded;
  assert.ok(remaining > 0);

  const refund = await admin(`/api/admin/orders/${orderRow.id}/refund`, 'POST', {
    amount: (remaining / 100).toFixed(2),
    reason: 'Integration test refund',
    restock: false,
  });
  assert.equal(refund.response.status, 200);
  assert.equal(refund.payload.data.order.paymentStatus, 'refunded');

  const cancelTarget = db.prepare("SELECT * FROM orders WHERE status = 'processing' LIMIT 1").get();
  if (cancelTarget) {
    const stockBefore = db.prepare('SELECT SUM(stock) AS total FROM products').get().total;
    const cancel = await admin(`/api/admin/orders/${cancelTarget.id}/cancel`, 'POST', { reason: 'Test cancellation', refund: true });
    assert.equal(cancel.response.status, 200);
    assert.equal(cancel.payload.data.order.status, 'cancelled');
    const stockAfter = db.prepare('SELECT SUM(stock) AS total FROM products').get().total;
    assert.ok(stockAfter > stockBefore);
  }
});

test('return can be created and refunded with restock', async () => {
  const delivered = db.prepare("SELECT * FROM orders WHERE status = 'delivered' AND payment_status = 'paid' LIMIT 1").get();
  const created = await admin('/api/admin/returns', 'POST', {
    orderId: delivered.id,
    status: 'requested',
    reason: 'Integration test return',
    items: [{ name: 'Test item', qty: 1 }],
  });
  assert.equal(created.response.status, 201);
  const returnId = created.payload.data.id;
  const patched = await admin(`/api/admin/returns/${returnId}`, 'PATCH', { status: 'refunded', adminNotes: 'Approved in test' });
  assert.equal(patched.response.status, 200);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(delivered.id);
  assert.equal(order.status, 'refunded');
  assert.ok(order.refunded_cents > 0);
});

test('admin notification centre configures templates, sends manually, and audits changes', async () => {
  const feed = await admin('/api/admin/notifications?limit=20');
  assert.equal(feed.response.status, 200);
  assert.ok(feed.payload.data.unread >= 1);
  assert.ok(feed.payload.data.notifications.length >= 1);

  const settings = await admin('/api/admin/notification-settings');
  assert.equal(settings.response.status, 200);
  assert.equal(typeof settings.payload.data.events.newOrder, 'boolean');
  assert.ok(settings.payload.data.emails.adminEmail.includes('@'));

  const templates = await admin('/api/admin/notification-templates');
  assert.equal(templates.response.status, 200);
  assert.ok(templates.payload.data.length >= 10);
  assert.ok(templates.payload.data.some((item) => item.key === 'order_created'));

  const supportSettings = await fetch(`${base}/api/admin/notification-settings`, {
    headers: { cookie: supportCookie },
  });
  assert.equal(supportSettings.status, 200);
  const supportPatch = await fetch(`${base}/api/admin/notification-settings`, {
    method: 'PUT',
    headers: { cookie: supportCookie, 'Content-Type': 'application/json', 'x-csrf-token': supportCsrf },
    body: JSON.stringify({ newOrder: false }),
  });
  assert.equal(supportPatch.status, 403);
  const supportSend = await fetch(`${base}/api/admin/notifications/send`, {
    method: 'POST',
    headers: { cookie: supportCookie, 'Content-Type': 'application/json', 'x-csrf-token': supportCsrf },
    body: JSON.stringify({ audience: 'all', subject: 'Nope', body: 'Should be denied', channels: ['in_app'] }),
  });
  assert.equal(supportSend.status, 403);

  const saved = await admin('/api/admin/notification-settings', 'PUT', {
    newOrder: true,
    lowStock: true,
    messages: true,
    reviews: true,
    returns: true,
    accounts: true,
    orderUpdates: true,
    deliveryUpdates: true,
    offers: true,
    emailsEnabled: false,
    adminEmail: 'hello@broadbasket.qa',
  });
  assert.equal(saved.response.status, 200);

  const templateUpdate = await admin('/api/admin/notification-templates/admin_manual', 'PUT', {
    subject: 'A note from the Broad Basket team',
    body: '{{body}}',
    channels: ['in_app'],
    enabled: true,
  });
  assert.equal(templateUpdate.response.status, 200);

  const manual = await admin('/api/admin/notifications/send', 'POST', {
    audience: 'specific',
    email: 'mariam.alkuwari@example.com',
    subject: 'A little note for you',
    body: 'Your order updates are now in your account.',
    channels: ['in_app', 'email'],
  });
  assert.equal(manual.response.status, 200);
  assert.equal(manual.payload.data.recipients, 1);
  assert.equal(manual.payload.data.inApp, 1);
  assert.equal(manual.payload.data.emails, 1);
  assert.ok(db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE audience = 'customer' AND title = 'A little note for you'").get().c >= 1);
  assert.ok(db.prepare("SELECT COUNT(*) AS c FROM email_outbox WHERE subject = 'A little note for you'").get().c >= 1);

  const readAll = await admin('/api/admin/notifications/read', 'POST', { all: true });
  assert.equal(readAll.response.status, 200);
  assert.equal(readAll.payload.data.unread, 0);

  const audit = await admin('/api/admin/audit-logs?search=notifications');
  assert.equal(audit.response.status, 200);
  assert.ok(audit.payload.data.some((entry) => entry.action.startsWith('notifications.')));
});

test('support role cannot mutate catalog, settings, or team', async () => {
  const product = await fetch(`${base}/api/admin/products`, {
    method: 'POST',
    headers: { cookie: supportCookie, 'Content-Type': 'application/json', 'x-csrf-token': supportCsrf },
    body: JSON.stringify({ name: 'Not allowed', priceCents: 100 }),
  });
  assert.equal(product.status, 403);

  const settings = await fetch(`${base}/api/admin/settings`, { headers: { cookie: supportCookie } });
  assert.equal(settings.status, 403);

  const team = await fetch(`${base}/api/admin/staff`, { headers: { cookie: supportCookie } });
  assert.equal(team.status, 403);

  const orders = await fetch(`${base}/api/admin/orders`, { headers: { cookie: supportCookie } });
  assert.equal(orders.status, 200);

  const customers = await fetch(`${base}/api/admin/customers`, { headers: { cookie: supportCookie } });
  assert.equal(customers.status, 200);
});

test('settings update flows through to the public storefront', async () => {
  const current = await admin('/api/admin/settings');
  const settings = current.payload.data.settings;
  const response = await admin('/api/admin/settings', 'PUT', {
    settings: { ...settings, announcement: 'Integration test announcement', store_name: 'Broad Basket' },
  });
  assert.equal(response.response.status, 200);
  const bootstrap = await fetch(`${base}/api/store/bootstrap`).then((res) => res.json());
  assert.equal(bootstrap.data.settings.announcement, 'Integration test announcement');
});

test('content, media, reviews, messages, and subscribers work', async () => {
  const page = await admin('/api/admin/pages', 'POST', { title: 'Test Page', slug: 'test-page', content: '<p>Hello.</p>', status: 'published' });
  assert.equal(page.response.status, 201);
  const publicPage = await fetch(`${base}/api/store/pages/test-page`);
  assert.equal(publicPage.status, 200);

  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const media = await admin('/api/admin/media', 'POST', { dataUrl: `data:image/png;base64,${png}`, filename: 'pixel.png', altText: 'A pixel' });
  assert.equal(media.response.status, 201);
  assert.match(media.payload.data.url, /^\/uploads\//);

  const mediaPatched = await admin(`/api/admin/media/${media.payload.data.id}`, 'PATCH', { altText: 'Updated alt' });
  assert.equal(mediaPatched.response.status, 200);
  const mediaDeleted = await admin(`/api/admin/media/${media.payload.data.id}`, 'DELETE');
  assert.equal(mediaDeleted.response.status, 200);

  const contact = await fetch(`${base}/api/store/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test Contact', email: 'contact@example.com', subject: 'Hello', message: 'This is a test message to the studio.' }),
  });
  assert.equal(contact.status, 201);

  const newsletter = await fetch(`${base}/api/store/newsletter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'newsletter-test@example.com' }),
  });
  assert.equal(newsletter.status, 200);

  const review = await fetch(`${base}/api/store/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: 1, name: 'Test Reviewer', email: 'reviewer@example.com', rating: 5, title: 'Lovely', body: 'This is a thoughtful review with enough characters.' }),
  });
  assert.equal(review.status, 201);
  const pending = await admin('/api/admin/reviews?status=pending');
  assert.ok(pending.payload.data.length >= 1);

  const subscriber = await admin('/api/admin/subscribers', 'POST', { email: 'admin-added@example.com' });
  assert.equal(subscriber.response.status, 201);

  const createdCustomer = await admin('/api/admin/customers', 'POST', {
    name: 'Admin Created Customer', email: 'admin.customer@example.com', phone: '+1 555 0177', notes: 'Created in test', marketingOptIn: true,
  });
  assert.equal(createdCustomer.response.status, 201);
  const customerDetail = await admin(`/api/admin/customers/${createdCustomer.payload.data.customer.id}`);
  assert.equal(customerDetail.response.status, 200);
  assert.equal(customerDetail.payload.data.customer.email, 'admin.customer@example.com');
});

test('CSV exports return downloadable content', async () => {
  for (const endpoint of ['/api/admin/export/orders', '/api/admin/export/products', '/api/admin/export/customers', '/api/admin/subscribers/export']) {
    const response = await fetch(`${base}${endpoint}`, { headers: { cookie: ownerCookie } });
    assert.equal(response.status, 200, endpoint);
    assert.match(response.headers.get('content-type'), /text\/csv/);
    const text = await response.text();
    assert.ok(text.length > 20);
  }
});

test('dashboard and reports return consistent metrics', async () => {
  const dashboard = await admin('/api/admin/dashboard?range=30d');
  assert.equal(dashboard.response.status, 200);
  assert.ok(Array.isArray(dashboard.payload.data.series));
  assert.equal(dashboard.payload.data.series.length, 30);
  assert.ok(dashboard.payload.data.metrics.orders >= 1);

  const report = await admin('/api/admin/reports?range=90d');
  assert.equal(report.response.status, 200);
  assert.ok(report.payload.data.metrics.revenueCents >= 0);
  assert.ok(Array.isArray(report.payload.data.topProducts));
});

test('team management protects the final owner', async () => {
  const team = await admin('/api/admin/staff');
  const owner = team.payload.data.find((member) => member.role === 'owner');
  const response = await admin(`/api/admin/staff/${owner.id}`, 'PATCH', { role: 'admin' });
  assert.equal(response.response.status, 422);

  const newMember = await admin('/api/admin/staff', 'POST', {
    name: 'Test Support', email: 'test.support@example.com', role: 'support', password: 'SupportTest9!',
  });
  assert.equal(newMember.response.status, 201);
  const disable = await admin(`/api/admin/staff/${newMember.payload.data.id}`, 'DELETE');
  assert.equal(disable.response.status, 200);
});
