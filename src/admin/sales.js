import { setting, transaction } from '../database.js';
import { FULFILLMENT_STATUSES, ORDER_STATUSES, PAYMENT_STATUSES, restoreStockForOrder } from '../commerce.js';
import { serializeCustomer, serializeOrder } from '../serializers.js';
import { HttpError, boolValue, email as parseEmail, intValue, moneyToCents, nowIso, optionalString, paginationMeta, parsePagination, parseJson, requiredString } from '../utils.js';
import { audit } from '../auth.js';
import { notifyAdmin, notifyCustomer } from '../notifications.js';
import { ALL_ROLES, MANAGERS, pageData, parseDate, parseId, safeSort, searchTerm } from './helpers.js';

function moneyText(db, cents) {
  return new Intl.NumberFormat('en-QA', { style: 'currency', currency: setting(db, 'currency', 'QAR') }).format((Number(cents) || 0) / 100);
}

const ORDER_LIST_SELECT = `
  SELECT o.*, (SELECT COALESCE(SUM(qty), 0) FROM order_items WHERE order_id = o.id) AS item_count,
    (SELECT COUNT(*) FROM returns r WHERE r.order_id = o.id) AS return_count
  FROM orders o
`;

function orderItems(db, id) {
  return db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(id);
}

function orderDetail(db, id) {
  const row = db.prepare(ORDER_LIST_SELECT + ' WHERE o.id = ?').get(id);
  if (!row) throw new HttpError(404, 'Order not found.');
  const events = db.prepare(`
    SELECT e.*, s.name AS staff_name FROM order_events e
    LEFT JOIN staff s ON s.id = e.staff_id WHERE e.order_id = ? ORDER BY e.created_at DESC, e.id DESC
  `).all(id).map((event) => ({
    id: event.id,
    type: event.type,
    message: event.message,
    staffName: event.staff_name,
    createdAt: event.created_at,
  }));
  const payments = db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC').all(id).map((payment) => ({
    id: payment.id,
    provider: payment.provider,
    reference: payment.reference,
    amountCents: payment.amount_cents,
    status: payment.status,
    createdAt: payment.created_at,
  }));
  const refunds = db.prepare('SELECT * FROM refunds WHERE order_id = ? ORDER BY created_at DESC').all(id).map((refund) => ({
    id: refund.id,
    amountCents: refund.amount_cents,
    reason: refund.reason,
    status: refund.status,
    createdAt: refund.created_at,
  }));
  const returns = db.prepare('SELECT * FROM returns WHERE order_id = ? ORDER BY created_at DESC').all(id).map((entry) => ({
    id: entry.id,
    status: entry.status,
    reason: entry.reason,
    items: parseJson(entry.items, []),
    adminNotes: entry.admin_notes,
    createdAt: entry.created_at,
    updatedAt: entry.updated_at,
  }));
  const customer = row.customer_id ? db.prepare('SELECT * FROM customers WHERE id = ?').get(row.customer_id) : null;
  const paidCents = db.prepare("SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payments WHERE order_id = ? AND status = 'paid'").get(id).total;
  const order = serializeOrder(row, orderItems(db, id));
  return {
    order,
    customer: customer ? serializeCustomer(customer, { admin: true }) : null,
    events,
    payments,
    refunds,
    returns,
    balanceDueCents: Math.max(0, order.totalCents - order.refundedCents - paidCents),
    paidCents,
  };
}

function updateCustomerTotals(db, customerId) {
  if (!customerId) return;
  db.prepare(`
    UPDATE customers SET
      order_count = (SELECT COUNT(*) FROM orders WHERE customer_id = ?),
      total_spent_cents = (SELECT COALESCE(SUM(total_cents - refunded_cents), 0) FROM orders WHERE customer_id = ? AND status NOT IN ('cancelled')),
      last_order_at = (SELECT MAX(placed_at) FROM orders WHERE customer_id = ?),
      updated_at = ?
    WHERE id = ?
  `).run(customerId, customerId, customerId, nowIso(), customerId);
}

function addEvent(db, orderId, staffId, type, message) {
  db.prepare(`
    INSERT INTO order_events (order_id, staff_id, type, message, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(orderId, staffId, type, message, nowIso());
}

function applyRefund(db, order, amountCents, reason, staffId, { restock = false, preserveStatus = false } = {}) {
  const remaining = order.total_cents - order.refunded_cents;
  if (amountCents < 1) throw new HttpError(422, 'Refund amount must be greater than zero.');
  if (amountCents > remaining) throw new HttpError(422, `The maximum refundable amount is ${(remaining / 100).toFixed(2)}.`);
  const now = nowIso();
  const refund = db.prepare(`
    INSERT INTO refunds (order_id, amount_cents, reason, status, staff_id, created_at)
    VALUES (?, ?, ?, 'completed', ?, ?)
  `).run(order.id, amountCents, optionalString(reason, 500), staffId, now);
  const refundedTotal = order.refunded_cents + amountCents;
  const full = refundedTotal >= order.total_cents;
  db.prepare(`
    UPDATE orders SET refunded_cents = ?, payment_status = ?,
      status = CASE WHEN ? AND ? = 0 THEN 'refunded' ELSE status END, updated_at = ?
    WHERE id = ?
  `).run(refundedTotal, full ? 'refunded' : 'partially_refunded', full ? 1 : 0, preserveStatus ? 1 : 0, now, order.id);
  if (full) db.prepare("UPDATE payments SET status = 'refunded' WHERE order_id = ?").run(order.id);
  if (restock) restoreStockForOrder(db, order.id, `Refund issued for order ${order.order_number}`);
  addEvent(db, order.id, staffId, 'refunded', `Refund of ${(amountCents / 100).toFixed(2)} issued. ${reason ? `Reason: ${reason}` : ''}`.trim());
  if (order.customer_id) {
    notifyCustomer(db, order.customer_id, {
      templateKey: 'order_refunded',
      variables: { order_number: order.order_number, refund_amount: moneyText(db, amountCents) },
      link: `#/order/${order.order_number}`,
    });
  }
  updateCustomerTotals(db, order.customer_id);
  return { refundId: Number(refund.lastInsertRowid), full, refundedTotal };
}

export function registerSalesRoutes(router, db) {
  router.get('/api/admin/orders', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 20, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.status && ORDER_STATUSES.includes(ctx.query.status)) {
      where.push('o.status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.paymentStatus && PAYMENT_STATUSES.includes(ctx.query.paymentStatus)) {
      where.push('o.payment_status = ?');
      params.push(ctx.query.paymentStatus);
    }
    if (ctx.query.fulfillmentStatus && FULFILLMENT_STATUSES.includes(ctx.query.fulfillmentStatus)) {
      where.push('o.fulfillment_status = ?');
      params.push(ctx.query.fulfillmentStatus);
    }
    if (ctx.query.search) {
      where.push('(o.order_number LIKE ? OR o.email LIKE ? OR o.customer_name LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term);
    }
    if (ctx.query.from) {
      where.push('o.placed_at >= ?');
      params.push(parseDate(ctx.query.from));
    }
    if (ctx.query.to) {
      where.push('o.placed_at <= ?');
      params.push(parseDate(ctx.query.to, { endOfDay: true }));
    }
    if (ctx.query.flag === 'needs_attention') where.push("o.status IN ('pending', 'confirmed')");
    const sort = safeSort(ctx.query.sort, {
      newest: 'o.placed_at DESC',
      oldest: 'o.placed_at ASC',
      total: 'o.total_cents DESC',
      'total-asc': 'o.total_cents ASC',
    }, 'o.placed_at DESC');
    const whereSql = where.join(' AND ');
    const total = db.prepare(`SELECT COUNT(*) AS count FROM orders o WHERE ${whereSql}`).get(...params).count;
    const rows = db.prepare(`${ORDER_LIST_SELECT} WHERE ${whereSql} ORDER BY ${sort} LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const counts = db.prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status').all();
    return {
      data: rows.map((row) => serializeOrder(row)),
      pagination: paginationMeta(total, page, limit),
      summary: Object.fromEntries(counts.map((row) => [row.status, row.count])),
    };
  });

  router.get('/api/admin/orders/:id', (ctx) => ({ data: orderDetail(db, parseId(ctx.params.id)) }));

  router.patch('/api/admin/orders/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new HttpError(404, 'Order not found.');
    const status = ctx.body.status ?? order.status;
    const paymentStatus = ctx.body.paymentStatus ?? order.payment_status;
    const fulfillmentStatus = ctx.body.fulfillmentStatus ?? order.fulfillment_status;
    if (!ORDER_STATUSES.includes(status)) throw new HttpError(422, 'Invalid order status.');
    if (!PAYMENT_STATUSES.includes(paymentStatus)) throw new HttpError(422, 'Invalid payment status.');
    if (!FULFILLMENT_STATUSES.includes(fulfillmentStatus)) throw new HttpError(422, 'Invalid fulfillment status.');
    if (order.status === 'cancelled' && status !== 'cancelled') {
      throw new HttpError(409, 'A cancelled order cannot be reopened. Create a new order instead.');
    }
    const tracking = ctx.body.trackingNumber !== undefined ? optionalString(ctx.body.trackingNumber, 120) : order.tracking_number;
    const trackingUrl = ctx.body.trackingUrl !== undefined ? optionalString(ctx.body.trackingUrl, 1000) : order.tracking_url;
    if (trackingUrl && !/^https?:\/\//i.test(trackingUrl)) throw new HttpError(422, 'Tracking URL must start with http:// or https://.');
    const carrier = ctx.body.carrier !== undefined ? optionalString(ctx.body.carrier, 80) : order.carrier;
    const adminNotes = ctx.body.adminNotes !== undefined ? optionalString(ctx.body.adminNotes, 4000) : order.admin_notes;
    const messages = [];
    if (status !== order.status) messages.push(`Status changed from ${order.status} to ${status}.`);
    if (paymentStatus !== order.payment_status) messages.push(`Payment status changed from ${order.payment_status} to ${paymentStatus}.`);
    if (fulfillmentStatus !== order.fulfillment_status) messages.push(`Fulfillment changed from ${order.fulfillment_status} to ${fulfillmentStatus}.`);
    if (tracking !== order.tracking_number && tracking) messages.push(`Tracking number added: ${tracking}.`);
    transaction(db, () => {
      db.prepare(`
        UPDATE orders SET status = ?, payment_status = ?, fulfillment_status = ?, tracking_number = ?,
          tracking_url = ?, carrier = ?, admin_notes = ?, updated_at = ? WHERE id = ?
      `).run(status, paymentStatus, fulfillmentStatus, tracking, trackingUrl, carrier, adminNotes, nowIso(), id);
      if (status === 'cancelled' && order.status !== 'cancelled') {
        restoreStockForOrder(db, id, `Order ${order.order_number} cancelled`);
        messages.push('Reserved inventory returned to stock.');
      }
      if (messages.length) addEvent(db, id, ctx.staff.id, 'status_changed', messages.join(' '));
      updateCustomerTotals(db, order.customer_id);
    });
    if (order.customer_id && (status !== order.status || (tracking && tracking !== order.tracking_number))) {
      const templateKey = status === 'shipped' ? 'order_shipped'
        : status === 'delivered' ? 'order_delivered'
          : status === 'cancelled' ? 'order_cancelled'
            : 'order_status_changed';
      const trackingLine = tracking
        ? `Tracking ${tracking}${carrier ? ` with ${carrier}` : ''}${trackingUrl ? `: ${trackingUrl}` : ''}.`
        : 'Tracking details are not available yet.';
      notifyCustomer(db, order.customer_id, {
        templateKey,
        variables: { order_number: order.order_number, status, tracking_line: trackingLine },
        link: `#/order/${order.order_number}`,
      });
    }
    audit(db, ctx.staff, 'order.updated', 'order', id, messages.join(' ') || 'Order details updated.', ctx.ip);
    return { data: orderDetail(db, id) };
  });

  router.post('/api/admin/orders/:id/notes', (ctx) => {
    const id = parseId(ctx.params.id);
    if (!db.prepare('SELECT id FROM orders WHERE id = ?').get(id)) throw new HttpError(404, 'Order not found.');
    const message = requiredString(ctx.body.message, 'Note', { min: 2, max: 2000 });
    addEvent(db, id, ctx.staff.id, 'note', message);
    db.prepare('UPDATE orders SET updated_at = ? WHERE id = ?').run(nowIso(), id);
    audit(db, ctx.staff, 'order.note_added', 'order', id, message, ctx.ip);
    return { data: orderDetail(db, id) };
  });

  router.post('/api/admin/orders/:id/payments', (ctx) => {
    const id = parseId(ctx.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new HttpError(404, 'Order not found.');
    const amountCents = moneyToCents(ctx.body.amount, 'Payment amount');
    if (amountCents < 1) throw new HttpError(422, 'Payment amount must be greater than zero.');
    const paid = db.prepare("SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payments WHERE order_id = ? AND status = 'paid'").get(id).total;
    if (paid + amountCents > order.total_cents - order.refunded_cents) {
      throw new HttpError(422, 'That payment exceeds the outstanding balance.');
    }
    const provider = ['manual', 'card', 'cash', 'bank', 'other'].includes(ctx.body.provider) ? ctx.body.provider : 'manual';
    const reference = optionalString(ctx.body.reference, 200);
    const now = nowIso();
    db.prepare(`
      INSERT INTO payments (order_id, provider, reference, amount_cents, status, created_at)
      VALUES (?, ?, ?, ?, 'paid', ?)
    `).run(id, provider, reference, amountCents, now);
    const newPaid = paid + amountCents;
    if (newPaid >= order.total_cents - order.refunded_cents) {
      db.prepare("UPDATE orders SET payment_status = 'paid', updated_at = ? WHERE id = ?").run(now, id);
    }
    addEvent(db, id, ctx.staff.id, 'payment', `Payment of ${(amountCents / 100).toFixed(2)} recorded via ${provider}.`);
    audit(db, ctx.staff, 'order.payment_recorded', 'order', id, `Recorded ${(amountCents / 100).toFixed(2)} payment.`, ctx.ip);
    return { data: orderDetail(db, id) };
  });

  router.post('/api/admin/orders/:id/refund', (ctx) => {
    const id = parseId(ctx.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new HttpError(404, 'Order not found.');
    const amountCents = moneyToCents(ctx.body.amount, 'Refund amount');
    const reason = optionalString(ctx.body.reason, 500);
    const restock = boolValue(ctx.body.restock);
    transaction(db, () => applyRefund(db, order, amountCents, reason, ctx.staff.id, { restock }));
    audit(db, ctx.staff, 'order.refunded', 'order', id, `Refunded ${(amountCents / 100).toFixed(2)}.`, ctx.ip);
    return { data: orderDetail(db, id) };
  });

  router.post('/api/admin/orders/:id/cancel', (ctx) => {
    const id = parseId(ctx.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new HttpError(404, 'Order not found.');
    if (order.status === 'cancelled') throw new HttpError(409, 'This order is already cancelled.');
    if (order.status === 'refunded') throw new HttpError(409, 'This order has already been refunded.');
    const reason = optionalString(ctx.body.reason, 500) || 'Cancelled by store team';
    const refund = ctx.body.refund === undefined ? order.payment_status === 'paid' : boolValue(ctx.body.refund);
    transaction(db, () => {
      db.prepare("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?").run(nowIso(), id);
      restoreStockForOrder(db, id, `Order ${order.order_number} cancelled`);
      if (refund && order.payment_status === 'paid') {
        const remaining = order.total_cents - order.refunded_cents;
        if (remaining > 0) applyRefund(db, order, remaining, reason, ctx.staff.id, { restock: false, preserveStatus: true });
      }
      addEvent(db, id, ctx.staff.id, 'status_changed', `Order cancelled. Reason: ${reason}`);
      updateCustomerTotals(db, order.customer_id);
    });
    if (order.customer_id) {
      notifyCustomer(db, order.customer_id, {
        templateKey: 'order_cancelled',
        variables: { order_number: order.order_number },
        link: `#/order/${order.order_number}`,
      });
    }
    audit(db, ctx.staff, 'order.cancelled', 'order', id, `Cancelled order. ${refund ? 'Payment refunded.' : 'No refund issued.'}`, ctx.ip);
    return { data: orderDetail(db, id) };
  });

  router.get('/api/admin/returns', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 20, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.status && ['requested', 'approved', 'rejected', 'received', 'refunded'].includes(ctx.query.status)) {
      where.push('r.status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.search) {
      where.push('(o.order_number LIKE ? OR o.email LIKE ? OR o.customer_name LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term);
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM returns r JOIN orders o ON o.id = r.order_id WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`
      SELECT r.*, o.order_number, o.email, o.customer_name, o.total_cents
      FROM returns r JOIN orders o ON o.id = r.order_id
      WHERE ${where.join(' AND ')} ORDER BY r.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset);
    const counts = db.prepare('SELECT status, COUNT(*) AS count FROM returns GROUP BY status').all();
    return {
      data: rows.map((row) => ({
        id: row.id,
        orderId: row.order_id,
        orderNumber: row.order_number,
        email: row.email,
        customerName: row.customer_name,
        orderTotalCents: row.total_cents,
        status: row.status,
        reason: row.reason,
        items: parseJson(row.items, []),
        adminNotes: row.admin_notes,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
      pagination: paginationMeta(total, page, limit),
      summary: Object.fromEntries(counts.map((row) => [row.status, row.count])),
    };
  });

  router.post('/api/admin/returns', (ctx) => {
    const orderId = intValue(ctx.body.orderId, 'Order', { min: 1 });
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) throw new HttpError(404, 'Order not found.');
    if (order.status === 'cancelled') throw new HttpError(422, 'Returns cannot be created for cancelled orders.');
    const status = ['requested', 'approved', 'received'].includes(ctx.body.status) ? ctx.body.status : 'requested';
    const reason = requiredString(ctx.body.reason, 'Reason', { max: 1000 });
    const items = Array.isArray(ctx.body.items) ? ctx.body.items.slice(0, 30).map((item) => ({
      name: optionalString(item.name, 180),
      qty: intValue(item.qty ?? 1, 'Quantity', { min: 1, max: 100 }),
    })) : [];
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO returns (order_id, status, reason, items, admin_notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(orderId, status, reason, JSON.stringify(items), optionalString(ctx.body.adminNotes, 2000), now, now);
    addEvent(db, orderId, ctx.staff.id, 'return_created', `Return #${result.lastInsertRowid} created.`);
    notifyAdmin(db, {
      templateKey: 'admin_return',
      variables: { order_number: order.order_number, customer_name: order.customer_name, reason },
      link: `#/returns`,
    });
    audit(db, ctx.staff, 'return.created', 'return', result.lastInsertRowid, `Return created for order ${order.order_number}.`, ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid) } };
  });

  router.patch('/api/admin/returns/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const entry = db.prepare('SELECT * FROM returns WHERE id = ?').get(id);
    if (!entry) throw new HttpError(404, 'Return not found.');
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(entry.order_id);
    const status = ctx.body.status !== undefined ? ctx.body.status : entry.status;
    if (!['requested', 'approved', 'rejected', 'received', 'refunded'].includes(status)) throw new HttpError(422, 'Invalid return status.');
    const notes = ctx.body.adminNotes !== undefined ? optionalString(ctx.body.adminNotes, 2000) : entry.admin_notes;
    if (status === 'refunded' && entry.status !== 'refunded') {
      if (order.status === 'cancelled') throw new HttpError(409, 'Cancelled orders cannot be refunded through returns.');
      const remaining = order.total_cents - order.refunded_cents;
      transaction(db, () => {
        db.prepare('UPDATE returns SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?').run(status, notes, nowIso(), id);
        if (remaining > 0) applyRefund(db, order, remaining, `Return #${id}: ${entry.reason}`, ctx.staff.id, { restock: true });
        addEvent(db, entry.order_id, ctx.staff.id, 'return_refunded', `Return #${id} refunded and inventory restocked.`);
      });
    } else {
      db.prepare('UPDATE returns SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?').run(status, notes, nowIso(), id);
      if (status !== entry.status) addEvent(db, entry.order_id, ctx.staff.id, 'return_updated', `Return #${id} marked ${status}.`);
    }
    if (order.customer_id) {
      notifyCustomer(db, order.customer_id, {
        templateKey: 'return_status',
        variables: { order_number: order.order_number, status },
        link: `#/order/${order.order_number}`,
      });
    }
    audit(db, ctx.staff, 'return.updated', 'return', id, `Return marked ${status}.`, ctx.ip);
    return { data: { message: 'Return updated.' } };
  });

  router.get('/api/admin/customers', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 20, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term);
    }
    if (ctx.query.status && ['active', 'blocked'].includes(ctx.query.status)) {
      where.push('c.status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.marketing === '1') where.push('c.marketing_opt_in = 1');
    const sort = safeSort(ctx.query.sort, {
      newest: 'c.created_at DESC',
      spent: 'c.total_spent_cents DESC',
      orders: 'c.order_count DESC',
      name: 'c.name ASC',
      'last-order': 'c.last_order_at DESC',
    }, 'c.created_at DESC');
    const total = db.prepare(`SELECT COUNT(*) AS count FROM customers c WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`SELECT c.* FROM customers c WHERE ${where.join(' AND ')} ORDER BY ${sort} LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const summary = db.prepare(`
      SELECT COUNT(*) AS total,
        SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new_customers,
        SUM(CASE WHEN order_count > 1 THEN 1 ELSE 0 END) AS repeat_customers,
        SUM(CASE WHEN marketing_opt_in = 1 THEN 1 ELSE 0 END) AS subscribers
      FROM customers
    `).get(new Date(Date.now() - 30 * 86400000).toISOString());
    return {
      data: rows.map((row) => serializeCustomer(row, { admin: true })),
      pagination: paginationMeta(total, page, limit),
      summary: {
        total: summary.total,
        newCustomers: summary.new_customers,
        repeatCustomers: summary.repeat_customers,
        subscribers: summary.subscribers,
      },
    };
  });

  router.post('/api/admin/customers', (ctx) => {
    const name = requiredString(ctx.body.name, 'Name', { max: 120 });
    const mail = parseEmail(ctx.body.email);
    if (db.prepare('SELECT id FROM customers WHERE email = ? COLLATE NOCASE').get(mail)) {
      throw new HttpError(409, 'A customer with that email already exists.');
    }
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO customers (name, email, phone, status, marketing_opt_in, notes, created_at, updated_at)
      VALUES (?, ?, ?, 'active', ?, ?, ?, ?)
    `).run(
      name, mail, optionalString(ctx.body.phone, 60), boolValue(ctx.body.marketingOptIn) ? 1 : 0,
      optionalString(ctx.body.notes, 4000), now, now,
    );
    audit(db, ctx.staff, 'customer.created', 'customer', result.lastInsertRowid, `Created ${name}.`, ctx.ip);
    return { status: 201, data: { customer: serializeCustomer(db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid), { admin: true }) } };
  });

  router.get('/api/admin/customers/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    if (!customer) throw new HttpError(404, 'Customer not found.');
    const addresses = db.prepare('SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id').all(id).map((address) => ({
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
    const orders = db.prepare(`${ORDER_LIST_SELECT} WHERE o.customer_id = ? ORDER BY o.placed_at DESC LIMIT 50`).all(id).map((row) => serializeOrder(row));
    const stats = db.prepare(`
      SELECT COALESCE(AVG(total_cents), 0) AS aov, MIN(placed_at) AS first_order, MAX(placed_at) AS last_order,
        COALESCE(SUM(refunded_cents), 0) AS refunded
      FROM orders WHERE customer_id = ? AND status <> 'cancelled'
    `).get(id);
    return {
      data: {
        customer: serializeCustomer(customer, { admin: true }),
        addresses,
        orders,
        stats: {
          averageOrderCents: Math.round(stats.aov),
          firstOrderAt: stats.first_order,
          lastOrderAt: stats.last_order,
          refundedCents: stats.refunded,
        },
      },
    };
  });

  router.patch('/api/admin/customers/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    if (!customer) throw new HttpError(404, 'Customer not found.');
    const name = ctx.body.name !== undefined ? requiredString(ctx.body.name, 'Name', { max: 120 }) : customer.name;
    const mail = ctx.body.email !== undefined ? parseEmail(ctx.body.email) : customer.email;
    const duplicate = db.prepare('SELECT id FROM customers WHERE email = ? COLLATE NOCASE AND id <> ?').get(mail, id);
    if (duplicate) throw new HttpError(409, 'Another customer already uses that email address.');
    const status = ctx.body.status !== undefined ? (ctx.body.status === 'blocked' ? 'blocked' : 'active') : customer.status;
    db.prepare(`
      UPDATE customers SET name = ?, email = ?, phone = ?, status = ?, marketing_opt_in = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name, mail,
      ctx.body.phone !== undefined ? optionalString(ctx.body.phone, 60) : customer.phone,
      status,
      ctx.body.marketingOptIn !== undefined ? (boolValue(ctx.body.marketingOptIn) ? 1 : 0) : customer.marketing_opt_in,
      ctx.body.notes !== undefined ? optionalString(ctx.body.notes, 4000) : customer.notes,
      nowIso(), id,
    );
    audit(db, ctx.staff, 'customer.updated', 'customer', id, `Updated ${name}.`, ctx.ip);
    return { data: { customer: serializeCustomer(db.prepare('SELECT * FROM customers WHERE id = ?').get(id), { admin: true }) } };
  });

  router.post('/api/admin/customers/:id/addresses', (ctx) => {
    const id = parseId(ctx.params.id);
    if (!db.prepare('SELECT id FROM customers WHERE id = ?').get(id)) throw new HttpError(404, 'Customer not found.');
    const now = nowIso();
    const isDefault = boolValue(ctx.body.isDefault);
    if (isDefault) db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?').run(id);
    const result = db.prepare(`
      INSERT INTO customer_addresses (customer_id, label, name, line1, line2, city, state, postal_code, country, phone, is_default, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, optionalString(ctx.body.label, 50) || 'Home', requiredString(ctx.body.name, 'Name', { max: 120 }),
      requiredString(ctx.body.line1, 'Street', { max: 200 }), optionalString(ctx.body.line2, 200),
      requiredString(ctx.body.city, 'City', { max: 120 }), optionalString(ctx.body.state, 120),
      requiredString(ctx.body.postalCode, 'Postal code', { max: 32 }), requiredString(ctx.body.country, 'Country', { max: 120 }),
      optionalString(ctx.body.phone, 60), isDefault ? 1 : 0, now,
    );
    audit(db, ctx.staff, 'customer.address_added', 'customer', id, 'Added an address.', ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid) } };
  });

  router.patch('/api/admin/customers/:id/addresses/:addressId', (ctx) => {
    const id = parseId(ctx.params.id);
    const addressId = parseId(ctx.params.addressId);
    const address = db.prepare('SELECT * FROM customer_addresses WHERE id = ? AND customer_id = ?').get(addressId, id);
    if (!address) throw new HttpError(404, 'Address not found.');
    const isDefault = ctx.body.isDefault !== undefined ? boolValue(ctx.body.isDefault) : Boolean(address.is_default);
    if (isDefault) db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?').run(id);
    db.prepare(`
      UPDATE customer_addresses SET label = ?, name = ?, line1 = ?, line2 = ?, city = ?, state = ?,
        postal_code = ?, country = ?, phone = ?, is_default = ? WHERE id = ?
    `).run(
      ctx.body.label !== undefined ? optionalString(ctx.body.label, 50) : address.label,
      ctx.body.name !== undefined ? requiredString(ctx.body.name, 'Name', { max: 120 }) : address.name,
      ctx.body.line1 !== undefined ? requiredString(ctx.body.line1, 'Street', { max: 200 }) : address.line1,
      ctx.body.line2 !== undefined ? optionalString(ctx.body.line2, 200) : address.line2,
      ctx.body.city !== undefined ? requiredString(ctx.body.city, 'City', { max: 120 }) : address.city,
      ctx.body.state !== undefined ? optionalString(ctx.body.state, 120) : address.state,
      ctx.body.postalCode !== undefined ? requiredString(ctx.body.postalCode, 'Postal code', { max: 32 }) : address.postal_code,
      ctx.body.country !== undefined ? requiredString(ctx.body.country, 'Country', { max: 120 }) : address.country,
      ctx.body.phone !== undefined ? optionalString(ctx.body.phone, 60) : address.phone,
      isDefault ? 1 : 0, addressId,
    );
    return { data: { message: 'Address updated.' } };
  });

  router.delete('/api/admin/customers/:id/addresses/:addressId', (ctx) => {
    const id = parseId(ctx.params.id);
    const addressId = parseId(ctx.params.addressId);
    const result = db.prepare('DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?').run(addressId, id);
    if (!result.changes) throw new HttpError(404, 'Address not found.');
    return { data: { message: 'Address removed.' } };
  });
}
