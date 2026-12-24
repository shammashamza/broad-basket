import { setting, getSettings } from './database.js';
import { calculateTotals, createOrder, getShippingMethods } from './commerce.js';
import { getCustomerSession } from './customer-auth.js';
import { notifyAdmin } from './notifications.js';
import { HttpError, email as parseEmail, intValue, optionalString, parsePagination, paginationMeta, requiredString } from './utils.js';
import { serializeProduct, serializeCategory, serializeOrder, serializeReview } from './serializers.js';

const PUBLIC_SETTING_KEYS = [
  'store_name', 'tagline', 'support_email', 'support_phone', 'store_address', 'currency', 'currency_symbol',
  'locale', 'free_shipping_threshold_cents', 'announcement', 'announcement_enabled', 'hero_kicker',
  'hero_title', 'hero_subtitle', 'hero_image', 'hero_cta', 'story_title', 'story_body', 'story_image',
  'instagram_url', 'pinterest_url', 'footer_note', 'meta_description', 'tax_rate_bps', 'checkout_enabled',
  'returns_window_days', 'payment_card', 'payment_cod', 'payment_bank', 'bank_instructions',
  'order_timeline_enabled',
];

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug,
    (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS review_count
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;

function publicProduct(row) {
  const product = serializeProduct(row);
  delete product.costCents;
  return product;
}

function getOrderItems(db, orderId) {
  return db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(orderId);
}

export function registerStoreRoutes(router, db, { limiter }) {
  router.get('/api/store/bootstrap', () => {
    const publicSettings = getSettings(db, PUBLIC_SETTING_KEYS);
    const categories = db.prepare(`
      SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') AS product_count
      FROM categories c WHERE c.status = 'active' ORDER BY c.sort_order, c.name
    `).all().map(serializeCategory);
    const featured = db.prepare(`${PRODUCT_SELECT} WHERE p.status = 'active' AND p.featured = 1 ORDER BY p.created_at DESC LIMIT 8`).all().map(publicProduct);
    const newest = db.prepare(`${PRODUCT_SELECT} WHERE p.status = 'active' ORDER BY p.created_at DESC LIMIT 6`).all().map(publicProduct);
    const banners = db.prepare('SELECT * FROM banners WHERE enabled = 1 ORDER BY sort_order, id').all().map((banner) => ({
      id: banner.id,
      title: banner.title,
      subtitle: banner.subtitle,
      imageUrl: banner.image_url,
      linkUrl: banner.link_url,
      placement: banner.placement,
    }));
    const reviews = db.prepare(`
      SELECT r.*, p.name AS product_name, p.image_url AS product_image
      FROM reviews r JOIN products p ON p.id = r.product_id
      WHERE r.status = 'approved' ORDER BY r.created_at DESC LIMIT 6
    `).all().map((row) => {
      const review = serializeReview(row);
      delete review.email;
      return review;
    });
    const pages = db.prepare("SELECT id, title, slug FROM pages WHERE status = 'published' ORDER BY title").all();
    const shipping = getShippingMethods(db, 0);
    const freeShippingThresholds = shipping.map((method) => method.freeOverCents).filter((amount) => amount > 0);
    if (freeShippingThresholds.length) {
      publicSettings.free_shipping_threshold_cents = String(Math.min(...freeShippingThresholds));
    }
    return {
      data: {
        settings: publicSettings,
        categories,
        featured,
        newest,
        banners,
        reviews,
        pages,
        shippingMethods: shipping,
        storeStatus: {
          checkoutEnabled: publicSettings.checkout_enabled === '1',
          maintenance: setting(db, 'maintenance_mode', '0') === '1',
        },
      },
    };
  });

  router.get('/api/store/products', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 12, 48);
    const where = ["p.status = 'active'"];
    const params = [];
    if (ctx.query.category) {
      where.push('c.slug = ?');
      params.push(ctx.query.category);
    }
    if (ctx.query.search) {
      where.push('(p.name LIKE ? OR p.description LIKE ? OR p.tags LIKE ? OR p.sku LIKE ?)');
      const term = `%${String(ctx.query.search).slice(0, 80)}%`;
      params.push(term, term, term, term);
    }
    if (ctx.query.featured === '1') where.push('p.featured = 1');
    if (ctx.query.minPrice) {
      where.push('p.price_cents >= ?');
      params.push(Math.round(Number(ctx.query.minPrice) * 100) || 0);
    }
    if (ctx.query.maxPrice) {
      where.push('p.price_cents <= ?');
      params.push(Math.round(Number(ctx.query.maxPrice) * 100) || 0);
    }
    const sortMap = {
      newest: 'p.created_at DESC',
      'price-asc': 'p.price_cents ASC',
      'price-desc': 'p.price_cents DESC',
      featured: 'p.featured DESC, p.created_at DESC',
      name: 'p.name ASC',
    };
    const order = sortMap[ctx.query.sort] ?? sortMap.featured;
    const whereSql = where.join(' AND ');
    const total = db.prepare(`SELECT COUNT(*) AS count FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE ${whereSql}`).get(...params).count;
    const rows = db.prepare(`${PRODUCT_SELECT} WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...params, limit, offset);
    return {
      data: rows.map(publicProduct),
      pagination: paginationMeta(total, page, limit),
    };
  });

  router.get('/api/store/products/:slug', (ctx) => {
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.status = 'active'`).get(ctx.params.slug);
    if (!row) throw new HttpError(404, 'Product not found.');
    const product = publicProduct(row);
    const reviews = db.prepare(`
      SELECT r.*, p.name AS product_name, p.image_url AS product_image
      FROM reviews r JOIN products p ON p.id = r.product_id
      WHERE r.product_id = ? AND r.status = 'approved'
      ORDER BY r.created_at DESC LIMIT 12
    `).all(row.id).map((reviewRow) => {
      const review = serializeReview(reviewRow);
      delete review.email;
      return review;
    });
    const distribution = db.prepare(`
      SELECT rating, COUNT(*) AS count FROM reviews
      WHERE product_id = ? AND status = 'approved' GROUP BY rating
    `).all(row.id);
    const related = row.category_id
      ? db.prepare(`${PRODUCT_SELECT} WHERE p.status = 'active' AND p.category_id = ? AND p.id <> ? ORDER BY p.featured DESC, p.created_at DESC LIMIT 4`).all(row.category_id, row.id).map(publicProduct)
      : [];
    return { data: { product, reviews, distribution, related } };
  });

  router.get('/api/store/categories', () => {
    const categories = db.prepare(`
      SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') AS product_count
      FROM categories c WHERE c.status = 'active' ORDER BY c.sort_order, c.name
    `).all().map(serializeCategory);
    return { data: categories };
  });

  router.get('/api/store/pages/:slug', (ctx) => {
    const page = db.prepare("SELECT id, title, slug, content, seo_title, seo_description, updated_at FROM pages WHERE slug = ? AND status = 'published'").get(ctx.params.slug);
    if (!page) throw new HttpError(404, 'Page not found.');
    return {
      data: {
        id: page.id,
        title: page.title,
        slug: page.slug,
        content: page.content,
        seoTitle: page.seo_title,
        seoDescription: page.seo_description,
        updatedAt: page.updated_at,
      },
    };
  });

  router.post('/api/store/quote', (ctx) => {
    const country = optionalString(ctx.body.country, 120);
    const state = optionalString(ctx.body.state, 120);
    const totals = calculateTotals(db, {
      items: ctx.body.items,
      shippingMethodId: ctx.body.shippingMethodId,
      couponCode: optionalString(ctx.body.couponCode, 50),
      country,
      state,
    });
    return { data: totals };
  });

  router.post('/api/store/validate-coupon', (ctx) => {
    const items = Array.isArray(ctx.body.items) ? ctx.body.items : [];
    const subtotal = items.reduce((sum, item) => sum + (Number(item.priceCents) || 0) * (Number(item.qty) || 0), 0);
    const totals = calculateTotals(db, {
      items,
      couponCode: optionalString(ctx.body.code, 50),
      shippingMethodId: ctx.body.shippingMethodId,
    });
    return {
      data: {
        code: totals.coupon?.code ?? '',
        discountCents: totals.discountCents,
        freeShipping: totals.coupon?.freeShipping ?? false,
        description: totals.coupon?.description ?? '',
        subtotalCents: subtotal,
      },
    };
  });

  router.post('/api/store/checkout', (ctx) => {
    if (!limiter.check(`checkout:${ctx.ip}`, 20, 10 * 60 * 1000)) {
      throw new HttpError(429, 'Too many checkout attempts. Please wait a few minutes and try again.');
    }
    const session = getCustomerSession(db, ctx.req);
    if (!session) throw new HttpError(401, 'Please sign in or create an account before checking out.');
    const order = createOrder(db, ctx.body, { ip: ctx.ip, customerAccount: session.customer });
    return {
      status: 201,
      data: {
        order,
        message: 'Order placed successfully.',
      },
    };
  });

  router.get('/api/store/orders/:number', (ctx) => {
    if (!limiter.check(`lookup:${ctx.ip}`, 30, 10 * 60 * 1000)) {
      throw new HttpError(429, 'Too many lookups. Please wait a moment.');
    }
    const session = getCustomerSession(db, ctx.req);
    if (!session) throw new HttpError(401, 'Sign in to view your orders.');
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ? AND customer_id = ?').get(ctx.params.number, session.customerId);
    if (!order) throw new HttpError(404, 'Order not found in your account.');
    const items = getOrderItems(db, order.id);
    const serialized = serializeOrder(order, items);
    serialized.itemCount = items.reduce((sum, item) => sum + item.qty, 0);
    delete serialized.adminNotes;
    return { data: serialized };
  });

  router.post('/api/store/contact', (ctx) => {
    if (!limiter.check(`contact:${ctx.ip}`, 8, 60 * 60 * 1000)) {
      throw new HttpError(429, 'Too many messages sent. Please try again later.');
    }
    const name = requiredString(ctx.body.name, 'Name', { max: 120 });
    const mail = parseEmail(ctx.body.email);
    const subject = requiredString(ctx.body.subject, 'Subject', { max: 180 });
    const message = requiredString(ctx.body.message, 'Message', { min: 10, max: 4000 });
    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO messages (name, email, subject, message, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'new', ?, ?)
    `).run(name, mail, subject, message, now, now);
    notifyAdmin(db, {
      templateKey: 'admin_message',
      variables: { customer_name: name, message_excerpt: message.slice(0, 220) },
      link: `#/messages/${result.lastInsertRowid}`,
    });
    return { status: 201, data: { message: 'Thank you — we will be in touch within two business days.' } };
  });

  router.post('/api/store/newsletter', (ctx) => {
    if (!limiter.check(`newsletter:${ctx.ip}`, 10, 60 * 60 * 1000)) {
      throw new HttpError(429, 'Too many requests. Please try again later.');
    }
    const mail = parseEmail(ctx.body.email);
    const existing = db.prepare('SELECT id FROM subscribers WHERE email = ? COLLATE NOCASE').get(mail);
    if (existing) {
      db.prepare("UPDATE subscribers SET status = 'subscribed' WHERE id = ?").run(existing.id);
    } else {
      db.prepare("INSERT INTO subscribers (email, status, source, created_at) VALUES (?, 'subscribed', 'storefront', ?)").run(mail, new Date().toISOString());
    }
    return { data: { message: 'You are on the list. Welcome to Broad Basket.' } };
  });

  router.post('/api/store/reviews', (ctx) => {
    if (!limiter.check(`review:${ctx.ip}`, 6, 60 * 60 * 1000)) {
      throw new HttpError(429, 'Too many reviews submitted. Please try again later.');
    }
    const productId = intValue(ctx.body.productId, 'Product', { min: 1 });
    const product = db.prepare("SELECT id, name FROM products WHERE id = ? AND status = 'active'").get(productId);
    if (!product) throw new HttpError(404, 'Product not found.');
    const name = requiredString(ctx.body.name, 'Name', { max: 80 });
    const mail = parseEmail(ctx.body.email);
    const rating = intValue(ctx.body.rating, 'Rating', { min: 1, max: 5 });
    const title = optionalString(ctx.body.title, 140);
    const body = requiredString(ctx.body.body, 'Review', { min: 10, max: 3000 });
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO reviews (product_id, name, email, rating, title, body, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(productId, name, mail, rating, title, body, now, now);
    notifyAdmin(db, {
      templateKey: 'admin_review',
      variables: { customer_name: name, product_name: product.name, rating, review_excerpt: body.slice(0, 200) },
      link: '#/reviews',
    });
    return { status: 201, data: { message: 'Thank you. Your review is awaiting moderation.' } };
  });
}
