import { transaction, setting } from './database.js';
import { notifyAdmin, notifyCustomer } from './notifications.js';
import { HttpError, email as parseEmail, intValue, nowIso, optionalString, requiredString } from './utils.js';

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'partially_refunded', 'refunded'];
export const FULFILLMENT_STATUSES = ['unfulfilled', 'partially_fulfilled', 'fulfilled'];

export function normalizeAddress(input, label = 'Shipping address') {
  if (!input || typeof input !== 'object') throw new HttpError(422, `${label} is required.`);
  return {
    name: requiredString(input.name, `${label} name`, { max: 120 }),
    line1: requiredString(input.line1, `${label} street`, { max: 200 }),
    line2: optionalString(input.line2, 200),
    city: requiredString(input.city, `${label} city`, { max: 120 }),
    state: optionalString(input.state, 120),
    postalCode: requiredString(input.postalCode, `${label} postal code`, { max: 32 }),
    country: requiredString(input.country, `${label} country`, { max: 120 }),
    phone: optionalString(input.phone, 60),
  };
}

export function validateCoupon(db, code, subtotalCents) {
  const cleaned = String(code ?? '').trim().toUpperCase();
  if (!cleaned) return { coupon: null, discountCents: 0, freeShipping: false };
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? COLLATE NOCASE').get(cleaned);
  if (!coupon) throw new HttpError(422, 'That coupon code is not valid.');
  if (coupon.status !== 'active') throw new HttpError(422, 'That coupon is no longer active.');
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) throw new HttpError(422, 'That coupon is not active yet.');
  if (coupon.ends_at && new Date(coupon.ends_at).getTime() < now) throw new HttpError(422, 'That coupon has expired.');
  if (coupon.usage_limit > 0 && coupon.used_count >= coupon.usage_limit) throw new HttpError(422, 'That coupon has reached its usage limit.');
  if (subtotalCents < coupon.min_order_cents) {
    throw new HttpError(422, `This coupon requires a minimum order of ${(coupon.min_order_cents / 100).toFixed(2)}.`);
  }
  let discountCents = 0;
  let freeShipping = false;
  if (coupon.type === 'percentage') {
    discountCents = Math.round(subtotalCents * Math.min(100, Math.max(0, coupon.value)) / 100);
  } else if (coupon.type === 'fixed') {
    discountCents = Math.min(subtotalCents, coupon.value);
  } else if (coupon.type === 'free_shipping') {
    freeShipping = true;
  }
  return { coupon, discountCents, freeShipping };
}

export function calculateCart(db, input) {
  const items = Array.isArray(input.items) ? input.items : [];
  if (!items.length) throw new HttpError(422, 'Your cart is empty.');
  if (items.length > 50) throw new HttpError(422, 'Too many distinct items in the cart.');
  const normalized = [];
  const seen = new Set();
  for (const item of items) {
    const productId = intValue(item.productId, 'Product', { min: 1 });
    if (seen.has(productId)) throw new HttpError(422, 'Duplicate products in cart.');
    seen.add(productId);
    const qty = intValue(item.qty, 'Quantity', { min: 1, max: 25 });
    const product = db.prepare(`
      SELECT p.*, c.name AS category_name FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id = ? AND p.status = 'active'
    `).get(productId);
    if (!product) throw new HttpError(422, 'One of the products is no longer available.');
    if (product.stock < qty) {
      throw new HttpError(409, `${product.name} only has ${product.stock} left in stock.`);
    }
    normalized.push({
      productId,
      name: product.name,
      sku: product.sku,
      imageUrl: product.image_url,
      unitPriceCents: product.price_cents,
      qty,
      totalCents: product.price_cents * qty,
      stock: product.stock,
    });
  }
  const subtotalCents = normalized.reduce((sum, item) => sum + item.totalCents, 0);
  return { items: normalized, subtotalCents };
}

export function getShippingMethods(db, subtotalCents, country = '') {
  const methods = db.prepare('SELECT * FROM shipping_methods WHERE enabled = 1 ORDER BY sort_order, id').all()
    .filter((method) => {
      if (!country || !method.countries || method.countries.trim() === '*') return true;
      const countries = method.countries.split(',').map((entry) => entry.trim().toLowerCase()).filter(Boolean);
      return countries.includes(String(country).trim().toLowerCase());
    });
  return methods.map((method) => {
    let rateCents = method.rate_cents;
    if (method.free_over_cents > 0 && subtotalCents >= method.free_over_cents) rateCents = 0;
    return {
      id: method.id,
      name: method.name,
      description: method.description,
      rateCents,
      baseRateCents: method.rate_cents,
      freeOverCents: method.free_over_cents,
      minOrderCents: method.min_order_cents,
      eta: method.eta,
      countries: method.countries,
      available: subtotalCents >= method.min_order_cents,
    };
  });
}

function findTaxRate(db, country, state) {
  const rates = db.prepare('SELECT * FROM tax_rates WHERE enabled = 1 ORDER BY id').all();
  const countryKey = String(country ?? '').trim().toLowerCase();
  const stateKey = String(state ?? '').trim().toLowerCase();
  const matches = rates.filter((rate) => {
    const countryMatch = rate.country === '*' || rate.country.trim().toLowerCase() === countryKey;
    const stateMatch = !rate.state || rate.state.trim().toLowerCase() === stateKey;
    return countryMatch && stateMatch;
  });
  matches.sort((a, b) => {
    const specificity = (rate) => (rate.country === '*' ? 0 : 1) + (rate.state ? 1 : 0);
    return specificity(b) - specificity(a);
  });
  return matches[0] ?? null;
}

export function calculateTotals(db, {
  items,
  shippingMethodId = null,
  couponCode = '',
  country = '',
  state = '',
}) {
  const cart = calculateCart(db, { items });
  const couponResult = validateCoupon(db, couponCode, cart.subtotalCents);
  const methods = getShippingMethods(db, cart.subtotalCents, country);
  let shippingMethod = null;
  if (shippingMethodId !== null && shippingMethodId !== undefined && shippingMethodId !== '') {
    shippingMethod = methods.find((method) => method.id === Number(shippingMethodId));
    if (!shippingMethod) throw new HttpError(422, 'Please choose a valid shipping method.');
  } else {
    shippingMethod = methods.find((method) => method.available) ?? methods[0];
  }
  if (!shippingMethod) throw new HttpError(422, 'Shipping is not configured for this store yet.');
  if (!shippingMethod.available) throw new HttpError(422, 'That shipping method is not available for this order.');
  let shippingCents = shippingMethod.rateCents;
  if (couponResult.freeShipping) shippingCents = 0;
  const discountCents = couponResult.discountCents;
  const taxableCents = Math.max(0, cart.subtotalCents - discountCents) + shippingCents;
  const taxRate = findTaxRate(db, country, state);
  const rateBps = taxRate?.rate_bps ?? 0;
  const taxInclusive = setting(db, 'tax_inclusive', '0') === '1';
  let taxCents = 0;
  let totalCents;
  if (taxInclusive) {
    taxCents = Math.round(taxableCents * rateBps / (10000 + rateBps));
    totalCents = taxableCents;
  } else {
    taxCents = Math.round(taxableCents * rateBps / 10000);
    totalCents = taxableCents + taxCents;
  }
  return {
    items: cart.items,
    subtotalCents: cart.subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
    coupon: couponResult.coupon ? {
      code: couponResult.coupon.code,
      type: couponResult.coupon.type,
      value: couponResult.coupon.value,
      description: couponResult.coupon.description,
      freeShipping: couponResult.freeShipping,
    } : null,
    shippingMethod,
    shippingMethods: methods,
    taxRate: taxRate ? { name: taxRate.name, rateBps } : null,
    taxInclusive,
  };
}

export function nextOrderNumber(db) {
  const prefix = setting(db, 'order_prefix', 'LL');
  const year = String(new Date().getUTCFullYear()).slice(-2);
  const max = db.prepare("SELECT COUNT(*) AS count FROM orders").get().count;
  let sequence = 1001 + max;
  while (db.prepare('SELECT 1 FROM orders WHERE order_number = ?').get(`${prefix}-${year}-${sequence}`)) {
    sequence += 1;
  }
  return `${prefix}-${year}-${sequence}`;
}

export function createOrder(db, payload, { ip = '', customerAccount = null } = {}) {
  const accountCustomer = customerAccount
    ? db.prepare('SELECT * FROM customers WHERE id = ?').get(customerAccount.id)
    : null;
  if (customerAccount && (!accountCustomer || accountCustomer.status !== 'active')) {
    throw new HttpError(403, 'This customer account cannot place orders. Please contact support.');
  }
  const customerName = accountCustomer?.name || requiredString(payload.customer?.name, 'Full name', { max: 120 });
  const customerEmail = accountCustomer?.email || parseEmail(payload.customer?.email);
  const phone = accountCustomer?.phone || optionalString(payload.customer?.phone, 60);
  const shippingAddress = normalizeAddress(payload.shippingAddress, 'Shipping address');
  const billingAddress = payload.billingSame === false
    ? normalizeAddress(payload.billingAddress, 'Billing address')
    : shippingAddress;
  const paymentMethod = ['card', 'cod', 'bank'].includes(payload.paymentMethod) ? payload.paymentMethod : 'card';
  if (paymentMethod === 'card' && setting(db, 'payment_card', '1') !== '1') throw new HttpError(422, 'Card payments are unavailable.');
  if (paymentMethod === 'cod' && setting(db, 'payment_cod', '1') !== '1') throw new HttpError(422, 'Cash on delivery is unavailable.');
  if (paymentMethod === 'bank' && setting(db, 'payment_bank', '0') !== '1') throw new HttpError(422, 'Bank transfer is unavailable.');
  if (setting(db, 'checkout_enabled', '1') !== '1') throw new HttpError(503, 'Checkout is temporarily paused.');
  const notes = optionalString(payload.notes, 1000);
  const couponCode = optionalString(payload.couponCode, 50).toUpperCase();

  return transaction(db, () => {
    const existingCustomer = db.prepare('SELECT * FROM customers WHERE email = ? COLLATE NOCASE').get(customerEmail);
    if (existingCustomer?.status === 'blocked') {
      throw new HttpError(403, 'This account is unable to place orders. Please contact support.');
    }
    const totals = calculateTotals(db, {
      items: payload.items,
      shippingMethodId: payload.shippingMethodId,
      couponCode,
      country: shippingAddress.country,
      state: shippingAddress.state,
    });
    if (!totals.items.length) throw new HttpError(422, 'Your cart is empty.');
    for (const item of totals.items) {
      const freshStock = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.productId)?.stock ?? 0;
      if (freshStock < item.qty) throw new HttpError(409, `${item.name} is no longer available in that quantity.`);
    }

    let customerId;
    if (existingCustomer) {
      customerId = existingCustomer.id;
      db.prepare(`
        UPDATE customers SET name = ?, phone = CASE WHEN ? <> '' THEN ? ELSE phone END,
          marketing_opt_in = CASE WHEN ? = 1 THEN 1 ELSE marketing_opt_in END, updated_at = ?
        WHERE id = ?
      `).run(customerName, phone, phone, payload.marketingOptIn ? 1 : 0, nowIso(), customerId);
    } else {
      const result = db.prepare(`
        INSERT INTO customers (name, email, phone, marketing_opt_in, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(customerName, customerEmail, phone, payload.marketingOptIn ? 1 : 0, nowIso(), nowIso());
      customerId = Number(result.lastInsertRowid);
    }

    const now = nowIso();
    const orderNumber = nextOrderNumber(db);
    const orderStatus = paymentMethod === 'cod' || paymentMethod === 'bank' ? 'pending' : 'confirmed';
    const paymentStatus = paymentMethod === 'card' ? 'paid' : 'pending';
    const orderResult = db.prepare(`
      INSERT INTO orders (order_number, customer_id, email, customer_name, phone, status, payment_status,
        fulfillment_status, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, currency,
        coupon_code, shipping_method, shipping_address, billing_address, payment_method, notes, placed_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'unfulfilled', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderNumber, customerId, customerEmail, customerName, phone, orderStatus, paymentStatus,
      totals.subtotalCents, totals.discountCents, totals.shippingCents, totals.taxCents, totals.totalCents,
      setting(db, 'currency', 'QAR'), totals.coupon?.code ?? '', totals.shippingMethod.name,
      JSON.stringify(shippingAddress), JSON.stringify(billingAddress), paymentMethod, notes, now, now,
    );
    const orderId = Number(orderResult.lastInsertRowid);

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, name, sku, image_url, unit_price_cents, qty, total_cents)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const updateStock = db.prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ?');
    const logStock = db.prepare(`
      INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, created_at)
      VALUES (?, ?, ?, 'order', ?, ?)
    `);
    for (const item of totals.items) {
      insertItem.run(orderId, item.productId, item.name, item.sku, item.imageUrl, item.unitPriceCents, item.qty, item.totalCents);
      updateStock.run(item.qty, now, item.productId);
      const after = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.productId).stock;
      logStock.run(item.productId, -item.qty, after, `Order ${orderNumber}`, now);
    }

    if (totals.coupon) {
      db.prepare('UPDATE coupons SET used_count = used_count + 1, updated_at = ? WHERE id = ?').run(now, totals.coupon.id);
    }

    db.prepare(`
      INSERT INTO order_events (order_id, staff_id, type, message, created_at)
      VALUES (?, NULL, 'order_placed', ?, ?)
    `).run(orderId, `Order ${orderNumber} placed via the storefront.`, now);

    if (paymentStatus === 'paid') {
      db.prepare(`
        INSERT INTO payments (order_id, provider, reference, amount_cents, status, created_at)
        VALUES (?, 'demo_card', ?, ?, 'paid', ?)
      `).run(orderId, `DEMO-${orderNumber}`, totals.totalCents, now);
    }

    db.prepare(`
      UPDATE customers SET
        order_count = (SELECT COUNT(*) FROM orders WHERE customer_id = ?),
        total_spent_cents = (SELECT COALESCE(SUM(total_cents - refunded_cents), 0) FROM orders WHERE customer_id = ? AND status NOT IN ('cancelled')),
        last_order_at = ?,
        updated_at = ?
      WHERE id = ?
    `).run(customerId, customerId, now, now, customerId);

    const currency = setting(db, 'currency', 'QAR');
    const totalText = new Intl.NumberFormat('en-QA', { style: 'currency', currency }).format(totals.totalCents / 100);
    notifyAdmin(db, {
      templateKey: 'admin_new_order',
      variables: {
        order_number: orderNumber, order_total: totalText, customer_name: customerName,
        item_count: totals.items.reduce((sum, item) => sum + item.qty, 0),
      },
      link: `#/orders/${orderId}`,
    });
    if (customerAccount) {
      notifyCustomer(db, customerId, {
        templateKey: 'order_created',
        variables: { order_number: orderNumber, order_total: totalText },
        link: `#/order/${orderNumber}`,
      });
    }
    for (const item of totals.items) {
      const product = db.prepare('SELECT name, stock, low_stock_threshold FROM products WHERE id = ?').get(item.productId);
      if (product && product.stock <= product.low_stock_threshold) {
        notifyAdmin(db, {
          templateKey: 'admin_low_stock',
          variables: { product_name: product.name, stock: product.stock, threshold: product.low_stock_threshold },
          link: `#/products/${item.productId}`,
        });
      }
    }

    return {
      id: orderId,
      number: orderNumber,
      status: orderStatus,
      paymentStatus,
      email: customerEmail,
      totalCents: totals.totalCents,
      items: totals.items,
      shippingMethod: totals.shippingMethod.name,
      shippingAddress,
    };
  });
}

export function restoreStockForOrder(db, orderId, reason = 'Order cancelled') {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order || order.stock_restored) return false;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  const now = nowIso();
  for (const item of items) {
    if (!item.product_id) continue;
    db.prepare('UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?').run(item.qty, now, item.product_id);
    const after = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.product_id)?.stock;
    if (after !== undefined) {
      db.prepare(`
        INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, created_at)
        VALUES (?, ?, ?, 'restock', ?, ?)
      `).run(item.product_id, item.qty, after, reason, now);
    }
  }
  db.prepare('UPDATE orders SET stock_restored = 1, updated_at = ? WHERE id = ?').run(now, orderId);
  return true;
}
