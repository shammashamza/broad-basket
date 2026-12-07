import { getSettings, setSettings, setting } from '../database.js';
import { hashPassword, passwordIssue } from '../security.js';
import { serializeOrder, serializeProduct } from '../serializers.js';
import { HttpError, boolValue, dateRange, email as parseEmail, intValue, nowIso, optionalString, paginationMeta, parsePagination, requiredString, toCsv } from '../utils.js';
import { audit } from '../auth.js';
import { ALL_ROLES, MANAGERS, OWNER, parseDate, parseId, searchTerm } from './helpers.js';
import { sendCsv } from '../http.js';

function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function metrics(db, start, end) {
  const row = db.prepare(`
    SELECT COUNT(*) AS orders,
      COALESCE(SUM(total_cents - refunded_cents), 0) AS revenue,
      COALESCE(SUM(total_cents), 0) AS gross,
      COALESCE(SUM(refunded_cents), 0) AS refunds,
      COALESCE(SUM(discount_cents), 0) AS discounts,
      COALESCE(SUM(tax_cents), 0) AS tax,
      COALESCE(SUM(shipping_cents), 0) AS shipping,
      COALESCE(AVG(total_cents), 0) AS aov,
      COUNT(DISTINCT customer_id) AS customers
    FROM orders WHERE placed_at >= ? AND placed_at <= ? AND status NOT IN ('cancelled')
  `).get(start, end);
  const units = db.prepare(`
    SELECT COALESCE(SUM(oi.qty), 0) AS units FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.placed_at >= ? AND o.placed_at <= ? AND o.status NOT IN ('cancelled')
  `).get(start, end).units;
  const newCustomers = db.prepare('SELECT COUNT(*) AS count FROM customers WHERE created_at >= ? AND created_at <= ?').get(start, end).count;
  return {
    orders: row.orders,
    revenueCents: row.revenue,
    grossCents: row.gross,
    refundsCents: row.refunds,
    discountsCents: row.discounts,
    taxCents: row.tax,
    shippingCents: row.shipping,
    aovCents: Math.round(row.aov),
    customers: row.customers,
    newCustomers,
    units,
  };
}

function series(db, start, end) {
  const rows = db.prepare(`
    SELECT substr(placed_at, 1, 10) AS day, COUNT(*) AS orders,
      COALESCE(SUM(total_cents - refunded_cents), 0) AS revenue
    FROM orders WHERE placed_at >= ? AND placed_at <= ? AND status NOT IN ('cancelled')
    GROUP BY day ORDER BY day
  `).all(start, end);
  const lookup = new Map(rows.map((row) => [row.day, row]));
  const startDate = new Date(start);
  startDate.setUTCHours(0, 0, 0, 0);
  const endDate = new Date(end);
  const days = [];
  for (let cursor = new Date(startDate); cursor <= endDate && days.length < 400; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const key = cursor.toISOString().slice(0, 10);
    const row = lookup.get(key);
    days.push({ date: key, orders: row?.orders ?? 0, revenueCents: row?.revenue ?? 0 });
  }
  return days;
}

function topProducts(db, start, end, limit = 8) {
  return db.prepare(`
    SELECT oi.product_id, oi.name, oi.image_url, SUM(oi.qty) AS qty, SUM(oi.total_cents) AS revenue
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE o.placed_at >= ? AND o.placed_at <= ? AND o.status NOT IN ('cancelled')
    GROUP BY oi.product_id, oi.name, oi.image_url
    ORDER BY revenue DESC LIMIT ?
  `).all(start, end, limit).map((row) => ({
    productId: row.product_id,
    name: row.name,
    imageUrl: row.image_url,
    qty: row.qty,
    revenueCents: row.revenue,
  }));
}

export function registerSystemRoutes(router, db) {
  router.get('/api/admin/dashboard', (ctx) => {
    const { start, end } = dateRange(ctx.query.range ?? '30d');
    const current = metrics(db, start, end);
    const span = new Date(end).getTime() - new Date(start).getTime();
    const previousStart = new Date(new Date(start).getTime() - span).toISOString();
    const previousEnd = new Date(new Date(start).getTime() - 1).toISOString();
    const previous = metrics(db, previousStart, previousEnd);
    const lowStock = db.prepare(`
      SELECT p.id, p.name, p.sku, p.stock, p.low_stock_threshold, p.image_url
      FROM products p WHERE p.status <> 'archived' AND p.stock <= p.low_stock_threshold
      ORDER BY p.stock ASC, p.name LIMIT 6
    `).all().map((row) => ({
      id: row.id,
      name: row.name,
      sku: row.sku,
      stock: row.stock,
      lowStockThreshold: row.low_stock_threshold,
      imageUrl: row.image_url,
    }));
    const recent = db.prepare(`
      SELECT o.*, (SELECT COALESCE(SUM(qty), 0) FROM order_items WHERE order_id = o.id) AS item_count
      FROM orders o ORDER BY o.placed_at DESC LIMIT 6
    `).all().map((row) => serializeOrder(row));
    const activity = db.prepare(`
      SELECT e.*, o.order_number, s.name AS staff_name FROM order_events e
      JOIN orders o ON o.id = e.order_id LEFT JOIN staff s ON s.id = e.staff_id
      ORDER BY e.created_at DESC, e.id DESC LIMIT 8
    `).all().map((event) => ({
      id: event.id,
      orderNumber: event.order_number,
      orderId: event.order_id,
      type: event.type,
      message: event.message,
      staffName: event.staff_name,
      createdAt: event.created_at,
    }));
    const tasks = {
      pendingReviews: db.prepare("SELECT COUNT(*) AS count FROM reviews WHERE status = 'pending'").get().count,
      newMessages: db.prepare("SELECT COUNT(*) AS count FROM messages WHERE status = 'new'").get().count,
      requestedReturns: db.prepare("SELECT COUNT(*) AS count FROM returns WHERE status = 'requested'").get().count,
      unfulfilled: db.prepare("SELECT COUNT(*) AS count FROM orders WHERE fulfillment_status <> 'fulfilled' AND status IN ('pending','confirmed','processing')").get().count,
      lowStock: db.prepare("SELECT COUNT(*) AS count FROM products WHERE status <> 'archived' AND stock <= low_stock_threshold").get().count,
    };
    const statusSplit = db.prepare(`
      SELECT status, COUNT(*) AS count FROM orders WHERE placed_at >= ? AND placed_at <= ? GROUP BY status
    `).all(start, end);
    const topCategories = db.prepare(`
      SELECT c.name, c.id, COALESCE(SUM(oi.total_cents), 0) AS revenue, COALESCE(SUM(oi.qty), 0) AS units
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id JOIN categories c ON c.id = p.category_id
      WHERE o.placed_at >= ? AND o.placed_at <= ? AND o.status NOT IN ('cancelled')
      GROUP BY c.id ORDER BY revenue DESC LIMIT 5
    `).all(start, end).map((row) => ({ id: row.id, name: row.name, revenueCents: row.revenue, units: row.units }));
    return {
      data: {
        range: { start, end },
        metrics: {
          revenueCents: current.revenueCents,
          orders: current.orders,
          customers: current.customers,
          newCustomers: current.newCustomers,
          aovCents: current.aovCents,
          refundsCents: current.refundsCents,
          units: current.units,
          changes: {
            revenue: pctChange(current.revenueCents, previous.revenueCents),
            orders: pctChange(current.orders, previous.orders),
            customers: pctChange(current.customers, previous.customers),
            aov: pctChange(current.aovCents, previous.aovCents),
          },
        },
        series: series(db, start, end),
        topProducts: topProducts(db, start, end, 5),
        topCategories,
        recentOrders: recent,
        lowStock,
        activity,
        tasks,
        statusSplit: Object.fromEntries(statusSplit.map((row) => [row.status, row.count])),
      },
    };
  });

  router.get('/api/admin/reports', (ctx) => {
    const { start, end } = dateRange(ctx.query.range ?? '30d', ctx.query.from, ctx.query.to);
    const current = metrics(db, start, end);
    const span = new Date(end).getTime() - new Date(start).getTime();
    const previous = metrics(db, new Date(new Date(start).getTime() - span).toISOString(), new Date(new Date(start).getTime() - 1).toISOString());
    const paymentMethods = db.prepare(`
      SELECT payment_method, COUNT(*) AS orders, COALESCE(SUM(total_cents - refunded_cents), 0) AS revenue
      FROM orders WHERE placed_at >= ? AND placed_at <= ? AND status NOT IN ('cancelled')
      GROUP BY payment_method ORDER BY revenue DESC
    `).all(start, end).map((row) => ({ method: row.payment_method, orders: row.orders, revenueCents: row.revenue }));
    const topCustomers = db.prepare(`
      SELECT o.customer_id, o.customer_name, o.email, COUNT(*) AS orders,
        COALESCE(SUM(o.total_cents - o.refunded_cents), 0) AS revenue
      FROM orders o WHERE o.placed_at >= ? AND o.placed_at <= ? AND o.status NOT IN ('cancelled')
      GROUP BY o.customer_id, o.customer_name, o.email ORDER BY revenue DESC LIMIT 8
    `).all(start, end).map((row) => ({
      customerId: row.customer_id,
      name: row.customer_name,
      email: row.email,
      orders: row.orders,
      revenueCents: row.revenue,
    }));
    const statusSplit = db.prepare('SELECT status, COUNT(*) AS count FROM orders WHERE placed_at >= ? AND placed_at <= ? GROUP BY status').all(start, end);
    const inventory = db.prepare(`
      SELECT COUNT(*) AS skus, COALESCE(SUM(stock), 0) AS units,
        COALESCE(SUM(stock * cost_cents), 0) AS cost_value,
        COALESCE(SUM(stock * price_cents), 0) AS retail_value,
        SUM(CASE WHEN stock <= low_stock_threshold THEN 1 ELSE 0 END) AS low_stock
      FROM products WHERE status <> 'archived'
    `).get();
    return {
      data: {
        range: { start, end },
        metrics: current,
        previous,
        changes: {
          revenue: pctChange(current.revenueCents, previous.revenueCents),
          orders: pctChange(current.orders, previous.orders),
          aov: pctChange(current.aovCents, previous.aovCents),
          units: pctChange(current.units, previous.units),
          refunds: pctChange(current.refundsCents, previous.refundsCents),
          customers: pctChange(current.customers, previous.customers),
        },
        series: series(db, start, end),
        topProducts: topProducts(db, start, end, 10),
        paymentMethods,
        topCustomers,
        statusSplit: Object.fromEntries(statusSplit.map((row) => [row.status, row.count])),
        inventory: {
          skus: inventory.skus,
          units: inventory.units,
          costValueCents: inventory.cost_value,
          retailValueCents: inventory.retail_value,
          lowStock: inventory.low_stock,
        },
      },
    };
  });

  router.get('/api/admin/settings', () => ({ data: { settings: getSettings(db) } }));

  router.put('/api/admin/settings', (ctx) => {
    const values = ctx.body.settings ?? ctx.body;
    if (!values || typeof values !== 'object' || Array.isArray(values)) throw new HttpError(422, 'Settings must be an object.');
    const entries = Object.entries(values);
    if (entries.length > 120) throw new HttpError(422, 'Too many settings in one request.');
    const clean = {};
    for (const [key, raw] of entries) {
      if (!/^[a-z][a-z0-9_]{1,60}$/.test(key)) throw new HttpError(422, `Invalid setting key: ${key}`);
      if (raw !== null && typeof raw === 'object') throw new HttpError(422, `Setting ${key} must be a string, number, or boolean.`);
      let value = String(raw ?? '');
      if (value.length > 20000) throw new HttpError(422, `Setting ${key} is too long.`);
      if (key === 'currency') {
        value = value.toUpperCase();
        if (!/^[A-Z]{3}$/.test(value)) throw new HttpError(422, 'Currency must be a three-letter ISO code.');
      }
      if (key === 'store_name' && !value.trim()) throw new HttpError(422, 'Store name cannot be empty.');
      if (key === 'tax_rate_bps' && (Number(value) < 0 || Number(value) > 10000)) throw new HttpError(422, 'Tax rate must be between 0% and 100%.');
      if (key === 'currency_symbol' && value.length > 4) throw new HttpError(422, 'Currency symbol is too long.');
      if (/(^|_)(url|image)$/.test(key) && value && !/^(https?:\/\/|\/(?!\/))/i.test(value)) {
        throw new HttpError(422, `${key} must be a local path or an http(s) URL.`);
      }
      clean[key] = value;
    }
    setSettings(db, clean);
    audit(db, ctx.staff, 'settings.updated', 'settings', '', `Updated settings: ${Object.keys(clean).join(', ')}.`, ctx.ip);
    return { data: { settings: getSettings(db), message: 'Settings saved.' } };
  });

  router.get('/api/admin/shipping', () => {
    const rows = db.prepare('SELECT * FROM shipping_methods ORDER BY sort_order, id').all().map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      rateCents: row.rate_cents,
      freeOverCents: row.free_over_cents,
      minOrderCents: row.min_order_cents,
      eta: row.eta,
      countries: row.countries,
      enabled: Boolean(row.enabled),
      sortOrder: row.sort_order,
    }));
    return { data: rows };
  });

  router.post('/api/admin/shipping', (ctx) => {
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO shipping_methods (name, description, rate_cents, free_over_cents, min_order_cents, eta, countries, enabled, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      requiredString(ctx.body.name, 'Method name', { max: 120 }), optionalString(ctx.body.description, 400),
      intValue(ctx.body.rateCents ?? 0, 'Rate', { min: 0, max: 10000000 }),
      intValue(ctx.body.freeOverCents ?? 0, 'Free shipping threshold', { min: 0, max: 100000000 }),
      intValue(ctx.body.minOrderCents ?? 0, 'Minimum order', { min: 0, max: 100000000 }),
      optionalString(ctx.body.eta, 100), optionalString(ctx.body.countries, 300) || '*',
      boolValue(ctx.body.enabled) ? 1 : 0, intValue(ctx.body.sortOrder ?? 0, 'Sort order', { min: 0, max: 10000 }), now, now,
    );
    audit(db, ctx.staff, 'shipping.created', 'shipping', result.lastInsertRowid, 'Created a shipping method.', ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid) } };
  });

  router.patch('/api/admin/shipping/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const row = db.prepare('SELECT * FROM shipping_methods WHERE id = ?').get(id);
    if (!row) throw new HttpError(404, 'Shipping method not found.');
    db.prepare(`
      UPDATE shipping_methods SET name = ?, description = ?, rate_cents = ?, free_over_cents = ?, min_order_cents = ?,
        eta = ?, countries = ?, enabled = ?, sort_order = ?, updated_at = ? WHERE id = ?
    `).run(
      ctx.body.name !== undefined ? requiredString(ctx.body.name, 'Method name', { max: 120 }) : row.name,
      ctx.body.description !== undefined ? optionalString(ctx.body.description, 400) : row.description,
      ctx.body.rateCents !== undefined ? intValue(ctx.body.rateCents, 'Rate', { min: 0, max: 10000000 }) : row.rate_cents,
      ctx.body.freeOverCents !== undefined ? intValue(ctx.body.freeOverCents, 'Free shipping threshold', { min: 0, max: 100000000 }) : row.free_over_cents,
      ctx.body.minOrderCents !== undefined ? intValue(ctx.body.minOrderCents, 'Minimum order', { min: 0, max: 100000000 }) : row.min_order_cents,
      ctx.body.eta !== undefined ? optionalString(ctx.body.eta, 100) : row.eta,
      ctx.body.countries !== undefined ? (optionalString(ctx.body.countries, 300) || '*') : row.countries,
      ctx.body.enabled !== undefined ? (boolValue(ctx.body.enabled) ? 1 : 0) : row.enabled,
      ctx.body.sortOrder !== undefined ? intValue(ctx.body.sortOrder, 'Sort order', { min: 0, max: 10000 }) : row.sort_order,
      nowIso(), id,
    );
    audit(db, ctx.staff, 'shipping.updated', 'shipping', id, 'Updated a shipping method.', ctx.ip);
    return { data: { message: 'Shipping method updated.' } };
  });

  router.delete('/api/admin/shipping/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const result = db.prepare('DELETE FROM shipping_methods WHERE id = ?').run(id);
    if (!result.changes) throw new HttpError(404, 'Shipping method not found.');
    audit(db, ctx.staff, 'shipping.deleted', 'shipping', id, 'Deleted a shipping method.', ctx.ip);
    return { data: { message: 'Shipping method deleted.' } };
  });

  router.get('/api/admin/taxes', () => {
    const rows = db.prepare('SELECT * FROM tax_rates ORDER BY country, state, id').all().map((row) => ({
      id: row.id,
      name: row.name,
      country: row.country,
      state: row.state,
      rateBps: row.rate_bps,
      enabled: Boolean(row.enabled),
    }));
    return { data: rows };
  });

  router.post('/api/admin/taxes', (ctx) => {
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO tax_rates (name, country, state, rate_bps, enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      requiredString(ctx.body.name, 'Tax name', { max: 120 }), optionalString(ctx.body.country, 120) || '*',
      optionalString(ctx.body.state, 120), intValue(ctx.body.rateBps ?? 0, 'Tax rate', { min: 0, max: 10000 }),
      boolValue(ctx.body.enabled) ? 1 : 0, now, now,
    );
    audit(db, ctx.staff, 'tax.created', 'tax', result.lastInsertRowid, 'Created a tax rate.', ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid) } };
  });

  router.patch('/api/admin/taxes/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const row = db.prepare('SELECT * FROM tax_rates WHERE id = ?').get(id);
    if (!row) throw new HttpError(404, 'Tax rate not found.');
    db.prepare(`
      UPDATE tax_rates SET name = ?, country = ?, state = ?, rate_bps = ?, enabled = ?, updated_at = ? WHERE id = ?
    `).run(
      ctx.body.name !== undefined ? requiredString(ctx.body.name, 'Tax name', { max: 120 }) : row.name,
      ctx.body.country !== undefined ? (optionalString(ctx.body.country, 120) || '*') : row.country,
      ctx.body.state !== undefined ? optionalString(ctx.body.state, 120) : row.state,
      ctx.body.rateBps !== undefined ? intValue(ctx.body.rateBps, 'Tax rate', { min: 0, max: 10000 }) : row.rate_bps,
      ctx.body.enabled !== undefined ? (boolValue(ctx.body.enabled) ? 1 : 0) : row.enabled,
      nowIso(), id,
    );
    audit(db, ctx.staff, 'tax.updated', 'tax', id, 'Updated a tax rate.', ctx.ip);
    return { data: { message: 'Tax rate updated.' } };
  });

  router.delete('/api/admin/taxes/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const result = db.prepare('DELETE FROM tax_rates WHERE id = ?').run(id);
    if (!result.changes) throw new HttpError(404, 'Tax rate not found.');
    audit(db, ctx.staff, 'tax.deleted', 'tax', id, 'Deleted a tax rate.', ctx.ip);
    return { data: { message: 'Tax rate deleted.' } };
  });

  router.get('/api/admin/staff', () => {
    const rows = db.prepare(`
      SELECT id, name, email, role, status, last_login_at, created_at FROM staff ORDER BY
        CASE role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, name
    `).all().map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      status: row.status,
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
    }));
    return { data: rows };
  });

  router.post('/api/admin/staff', (ctx) => {
    const name = requiredString(ctx.body.name, 'Name', { max: 120 });
    const mail = parseEmail(ctx.body.email);
    const role = ['owner', 'admin', 'support'].includes(ctx.body.role) ? ctx.body.role : 'support';
    const password = String(ctx.body.password ?? '');
    const issue = passwordIssue(password);
    if (issue) throw new HttpError(422, issue);
    if (db.prepare('SELECT id FROM staff WHERE email = ? COLLATE NOCASE').get(mail)) {
      throw new HttpError(409, 'A team member with that email already exists.');
    }
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO staff (name, email, password_hash, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'active', ?, ?)
    `).run(name, mail, hashPassword(password), role, now, now);
    audit(db, ctx.staff, 'staff.created', 'staff', result.lastInsertRowid, `Added ${name} as ${role}.`, ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid) } };
  });

  router.patch('/api/admin/staff/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const staff = db.prepare('SELECT * FROM staff WHERE id = ?').get(id);
    if (!staff) throw new HttpError(404, 'Team member not found.');
    const role = ctx.body.role !== undefined ? ctx.body.role : staff.role;
    if (!['owner', 'admin', 'support'].includes(role)) throw new HttpError(422, 'Invalid role.');
    const status = ctx.body.status !== undefined ? (ctx.body.status === 'disabled' ? 'disabled' : 'active') : staff.status;
    if (id === ctx.staff.id && (role !== staff.role || status !== 'active')) {
      throw new HttpError(422, 'You cannot change your own role or disable your own account.');
    }
    if (staff.role === 'owner' && (role !== 'owner' || status !== 'active')) {
      const otherOwners = db.prepare("SELECT COUNT(*) AS count FROM staff WHERE role = 'owner' AND status = 'active' AND id <> ?").get(id).count;
      if (otherOwners === 0) throw new HttpError(422, 'The store must always have at least one active owner.');
    }
    const name = ctx.body.name !== undefined ? requiredString(ctx.body.name, 'Name', { max: 120 }) : staff.name;
    const mail = ctx.body.email !== undefined ? parseEmail(ctx.body.email) : staff.email;
    if (db.prepare('SELECT id FROM staff WHERE email = ? COLLATE NOCASE AND id <> ?').get(mail, id)) {
      throw new HttpError(409, 'Another team member uses that email address.');
    }
    let passwordHash = staff.password_hash;
    if (ctx.body.password !== undefined && ctx.body.password !== '') {
      const issue = passwordIssue(String(ctx.body.password));
      if (issue) throw new HttpError(422, issue);
      passwordHash = hashPassword(String(ctx.body.password));
    }
    db.prepare(`
      UPDATE staff SET name = ?, email = ?, role = ?, status = ?, password_hash = ?, updated_at = ? WHERE id = ?
    `).run(name, mail, role, status, passwordHash, nowIso(), id);
    if (status === 'disabled' || ctx.body.password) db.prepare('DELETE FROM sessions WHERE staff_id = ?').run(id);
    audit(db, ctx.staff, 'staff.updated', 'staff', id, `Updated ${name} (${role}, ${status}).`, ctx.ip);
    return { data: { message: 'Team member updated.' } };
  });

  router.delete('/api/admin/staff/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    if (id === ctx.staff.id) throw new HttpError(422, 'You cannot remove your own account.');
    const staff = db.prepare('SELECT * FROM staff WHERE id = ?').get(id);
    if (!staff) throw new HttpError(404, 'Team member not found.');
    if (staff.role === 'owner') {
      const otherOwners = db.prepare("SELECT COUNT(*) AS count FROM staff WHERE role = 'owner' AND status = 'active' AND id <> ?").get(id).count;
      if (otherOwners === 0) throw new HttpError(422, 'The store must always have at least one active owner.');
    }
    db.prepare("UPDATE staff SET status = 'disabled', updated_at = ? WHERE id = ?").run(nowIso(), id);
    db.prepare('DELETE FROM sessions WHERE staff_id = ?').run(id);
    audit(db, ctx.staff, 'staff.disabled', 'staff', id, `Disabled ${staff.name}.`, ctx.ip);
    return { data: { message: 'Team member disabled.' } };
  });

  router.get('/api/admin/audit-logs', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 30, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(action LIKE ? OR staff_name LIKE ? OR details LIKE ? OR entity_type LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term, term);
    }
    if (ctx.query.action) {
      where.push('action LIKE ?');
      params.push(`%${ctx.query.action}%`);
    }
    if (ctx.query.from) {
      where.push('created_at >= ?');
      params.push(parseDate(ctx.query.from));
    }
    if (ctx.query.to) {
      where.push('created_at <= ?');
      params.push(parseDate(ctx.query.to, { endOfDay: true }));
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM audit_logs WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`SELECT * FROM audit_logs WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    return {
      data: rows.map((row) => ({
        id: row.id,
        staffId: row.staff_id,
        staffName: row.staff_name,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        details: row.details,
        ip: row.ip,
        createdAt: row.created_at,
      })),
      pagination: paginationMeta(total, page, limit),
    };
  });

  router.get('/api/admin/search', (ctx) => {
    const term = String(ctx.query.q ?? '').trim();
    if (term.length < 2) return { data: { products: [], orders: [], customers: [], pages: [] } };
    const like = `%${term}%`;
    const products = db.prepare('SELECT id, name, sku, image_url FROM products WHERE name LIKE ? OR sku LIKE ? ORDER BY name LIMIT 5').all(like, like)
      .map((row) => ({ id: row.id, title: row.name, subtitle: row.sku, image: row.image_url, href: `#/products?search=${encodeURIComponent(row.sku)}` }));
    const orders = db.prepare('SELECT id, order_number, customer_name, total_cents FROM orders WHERE order_number LIKE ? OR email LIKE ? OR customer_name LIKE ? ORDER BY placed_at DESC LIMIT 5').all(like, like, like)
      .map((row) => ({ id: row.id, title: row.order_number, subtitle: `${row.customer_name} · $${(row.total_cents / 100).toFixed(2)}`, href: `#/orders/${row.id}` }));
    const customers = db.prepare('SELECT id, name, email FROM customers WHERE name LIKE ? OR email LIKE ? ORDER BY name LIMIT 5').all(like, like)
      .map((row) => ({ id: row.id, title: row.name, subtitle: row.email, href: `#/customers/${row.id}` }));
    const pages = db.prepare('SELECT id, title, slug FROM pages WHERE title LIKE ? OR slug LIKE ? LIMIT 5').all(like, like)
      .map((row) => ({ id: row.id, title: row.title, subtitle: `/${row.slug}`, href: `#/pages` }));
    return { data: { products, orders, customers, pages } };
  });

  router.get('/api/admin/export/orders', (ctx) => {
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.status) {
      where.push('o.status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.from) {
      where.push('o.placed_at >= ?');
      params.push(parseDate(ctx.query.from));
    }
    if (ctx.query.to) {
      where.push('o.placed_at <= ?');
      params.push(parseDate(ctx.query.to, { endOfDay: true }));
    }
    const rows = db.prepare(`
      SELECT o.order_number, o.placed_at, o.customer_name, o.email, o.phone, o.status, o.payment_status,
        o.fulfillment_status, o.total_cents, o.refunded_cents, o.payment_method, o.shipping_method,
        o.tracking_number, o.coupon_code, o.shipping_address,
        (SELECT GROUP_CONCAT(oi.name || ' ×' || oi.qty, '; ') FROM order_items oi WHERE oi.order_id = o.id) AS items
      FROM orders o WHERE ${where.join(' AND ')} ORDER BY o.placed_at DESC
    `).all(...params);
    const csv = toCsv(
      ['Order', 'Date', 'Customer', 'Email', 'Phone', 'Status', 'Payment', 'Fulfillment', 'Total', 'Refunded', 'Payment method', 'Shipping', 'Tracking', 'Coupon', 'Items', 'City', 'Country'],
      rows.map((row) => {
        const address = (() => { try { return JSON.parse(row.shipping_address); } catch { return {}; } })();
        return [row.order_number, row.placed_at, row.customer_name, row.email, row.phone, row.status, row.payment_status,
          row.fulfillment_status, (row.total_cents / 100).toFixed(2), (row.refunded_cents / 100).toFixed(2),
          row.payment_method, row.shipping_method, row.tracking_number, row.coupon_code, row.items, address.city, address.country];
      }),
    );
    sendCsv(ctx.res, 'lumen-loom-orders.csv', csv);
    return null;
  });

  router.get('/api/admin/export/products', (ctx) => {
    const rows = db.prepare(`
      SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.name
    `).all();
    const csv = toCsv(
      ['Name', 'SKU', 'Slug', 'Category', 'Status', 'Price', 'Compare at', 'Cost', 'Stock', 'Low stock threshold', 'Featured', 'Tags', 'Created'],
      rows.map((row) => [row.name, row.sku, row.slug, row.category_name, row.status, (row.price_cents / 100).toFixed(2),
        (row.compare_price_cents / 100).toFixed(2), (row.cost_cents / 100).toFixed(2), row.stock, row.low_stock_threshold,
        row.featured ? 'yes' : 'no', row.tags, row.created_at]),
    );
    sendCsv(ctx.res, 'lumen-loom-products.csv', csv);
    return null;
  });

  router.get('/api/admin/export/customers', (ctx) => {
    const rows = db.prepare('SELECT * FROM customers ORDER BY created_at DESC').all();
    const csv = toCsv(
      ['Name', 'Email', 'Phone', 'Status', 'Marketing opt-in', 'Orders', 'Total spent', 'Last order', 'Created', 'Notes'],
      rows.map((row) => [row.name, row.email, row.phone, row.status, row.marketing_opt_in ? 'yes' : 'no', row.order_count,
        (row.total_spent_cents / 100).toFixed(2), row.last_order_at, row.created_at, row.notes]),
    );
    sendCsv(ctx.res, 'lumen-loom-customers.csv', csv);
    return null;
  });
}
