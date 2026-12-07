import { setting } from '../database.js';
import { serializeCategory, serializeProduct, serializeReview } from '../serializers.js';
import { HttpError, boolValue, intValue, nowIso, optionalString, paginationMeta, parsePagination, requiredString } from '../utils.js';
import { audit } from '../auth.js';
import { ALL_ROLES, MANAGERS, assetUrl, parseId, safeSort, searchTerm, stringList, uniqueSku, uniqueSlug } from './helpers.js';

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug,
    (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS review_count
  FROM products p LEFT JOIN categories c ON c.id = p.category_id
`;

const PRODUCT_SORTS = {
  newest: 'p.created_at DESC',
  oldest: 'p.created_at ASC',
  name: 'p.name ASC',
  'price-asc': 'p.price_cents ASC',
  'price-desc': 'p.price_cents DESC',
  stock: 'p.stock ASC',
  featured: 'p.featured DESC, p.created_at DESC',
};

function validateCategoryId(db, value) {
  if (value === null || value === undefined || value === '') return null;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(422, 'Choose a valid category.');
  if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(id)) throw new HttpError(422, 'That category no longer exists.');
  return id;
}

function productInput(db, body, existing = null) {
  const name = existing && body.name === undefined ? existing.name : requiredString(body.name, 'Product name', { max: 160 });
  const slug = uniqueSlug(db, 'products', body.slug ?? existing?.slug, name, existing?.id ?? null);
  const skuFallback = `${setting(db, 'order_prefix', 'LL')}-${slug.slice(0, 12).toUpperCase()}`;
  const sku = uniqueSku(db, body.sku ?? existing?.sku, skuFallback, existing?.id ?? null);
  const priceCents = intValue(body.priceCents ?? existing?.price_cents, 'Price', { min: 0, max: 100000000 });
  const comparePriceCents = intValue(body.comparePriceCents ?? existing?.compare_price_cents ?? 0, 'Compare-at price', { min: 0, max: 100000000 });
  const costCents = intValue(body.costCents ?? existing?.cost_cents ?? 0, 'Cost', { min: 0, max: 100000000 });
  const stock = intValue(body.stock ?? existing?.stock ?? 0, 'Stock', { min: 0, max: 10000000 });
  const lowStockThreshold = intValue(
    body.lowStockThreshold ?? existing?.low_stock_threshold ?? setting(db, 'low_stock_threshold', '5'),
    'Low stock threshold', { min: 0, max: 100000 },
  );
  const status = String(body.status ?? existing?.status ?? 'draft');
  if (!['draft', 'active', 'archived'].includes(status)) throw new HttpError(422, 'Choose a valid product status.');
  const categoryId = validateCategoryId(db, body.categoryId !== undefined ? body.categoryId : existing?.category_id);
  const gallery = body.gallery !== undefined
    ? stringList(body.gallery, 8).map((url) => assetUrl(url, 'Gallery image'))
    : JSON.parse(existing?.gallery ?? '[]');
  const tags = body.tags !== undefined ? stringList(body.tags, 20) : JSON.parse(existing?.tags ?? '[]');
  return {
    name,
    slug,
    sku,
    categoryId,
    description: optionalString(body.description ?? existing?.description, 8000),
    details: optionalString(body.details ?? existing?.details, 12000),
    priceCents,
    comparePriceCents,
    costCents,
    stock,
    lowStockThreshold,
    status,
    featured: body.featured !== undefined ? (boolValue(body.featured) ? 1 : 0) : (existing?.featured ?? 0),
    imageUrl: assetUrl(body.imageUrl ?? existing?.image_url ?? '', 'Product image'),
    gallery: JSON.stringify(gallery),
    tags: JSON.stringify(tags),
    badge: optionalString(body.badge ?? existing?.badge, 40),
    weightGrams: intValue(body.weightGrams ?? existing?.weight_grams ?? 0, 'Weight', { min: 0, max: 1000000 }),
    seoTitle: optionalString(body.seoTitle ?? existing?.seo_title, 180),
    seoDescription: optionalString(body.seoDescription ?? existing?.seo_description, 300),
  };
}

export function registerCatalogRoutes(router, db, deps) {
  router.get('/api/admin/products', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 20, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.tags LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term);
    }
    if (ctx.query.status && ['draft', 'active', 'archived'].includes(ctx.query.status)) {
      where.push('p.status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.category) {
      where.push('p.category_id = ?');
      params.push(Number(ctx.query.category));
    }
    if (ctx.query.featured === '1') where.push('p.featured = 1');
    if (ctx.query.stock === 'low') where.push('p.stock > 0 AND p.stock <= p.low_stock_threshold');
    if (ctx.query.stock === 'out') where.push('p.stock = 0');
    const whereSql = where.join(' AND ');
    const sort = safeSort(ctx.query.sort, PRODUCT_SORTS, PRODUCT_SORTS.newest);
    const total = db.prepare(`SELECT COUNT(*) AS count FROM products p WHERE ${whereSql}`).get(...params).count;
    const rows = db.prepare(`${PRODUCT_SELECT} WHERE ${whereSql} ORDER BY ${sort} LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const counts = db.prepare("SELECT status, COUNT(*) AS count FROM products GROUP BY status").all();
    return {
      data: rows.map((row) => serializeProduct(row, { admin: true })),
      pagination: paginationMeta(total, page, limit),
      summary: Object.fromEntries(counts.map((row) => [row.status, row.count])),
    };
  });

  router.get('/api/admin/products/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id);
    if (!row) throw new HttpError(404, 'Product not found.');
    const inventory = db.prepare(`
      SELECT l.*, s.name AS staff_name FROM inventory_logs l
      LEFT JOIN staff s ON s.id = l.staff_id WHERE l.product_id = ?
      ORDER BY l.created_at DESC, l.id DESC LIMIT 12
    `).all(id).map((log) => ({
      id: log.id,
      delta: log.delta,
      stockAfter: log.stock_after,
      reason: log.reason,
      note: log.note,
      staffName: log.staff_name,
      createdAt: log.created_at,
    }));
    const sales = db.prepare(`
      SELECT COALESCE(SUM(oi.qty), 0) AS units, COALESCE(SUM(oi.total_cents), 0) AS revenue
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.product_id = ? AND o.status NOT IN ('cancelled', 'refunded')
    `).get(id);
    return { data: { product: serializeProduct(row, { admin: true }), inventory, sales } };
  });

  router.post('/api/admin/products', (ctx) => {
    const input = productInput(db, ctx.body);
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO products (name, slug, sku, category_id, description, details, price_cents, compare_price_cents,
        cost_cents, stock, low_stock_threshold, status, featured, image_url, gallery, tags, badge, weight_grams,
        seo_title, seo_description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.name, input.slug, input.sku, input.categoryId, input.description, input.details, input.priceCents,
      input.comparePriceCents, input.costCents, input.stock, input.lowStockThreshold, input.status, input.featured,
      input.imageUrl, input.gallery, input.tags, input.badge, input.weightGrams, input.seoTitle, input.seoDescription,
      now, now,
    );
    const id = Number(result.lastInsertRowid);
    if (input.stock > 0) {
      db.prepare(`
        INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, staff_id, created_at)
        VALUES (?, ?, ?, 'opening_stock', 'Product created with opening stock', ?, ?)
      `).run(id, input.stock, input.stock, ctx.staff.id, now);
    }
    audit(db, ctx.staff, 'product.created', 'product', id, `Created ${input.name}.`, ctx.ip);
    return { status: 201, data: { product: serializeProduct(db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id), { admin: true }) } };
  });

  router.patch('/api/admin/products/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Product not found.');
    const input = productInput(db, ctx.body, existing);
    const now = nowIso();
    db.prepare(`
      UPDATE products SET name = ?, slug = ?, sku = ?, category_id = ?, description = ?, details = ?,
        price_cents = ?, compare_price_cents = ?, cost_cents = ?, stock = ?, low_stock_threshold = ?,
        status = ?, featured = ?, image_url = ?, gallery = ?, tags = ?, badge = ?, weight_grams = ?,
        seo_title = ?, seo_description = ?, updated_at = ? WHERE id = ?
    `).run(
      input.name, input.slug, input.sku, input.categoryId, input.description, input.details, input.priceCents,
      input.comparePriceCents, input.costCents, input.stock, input.lowStockThreshold, input.status, input.featured,
      input.imageUrl, input.gallery, input.tags, input.badge, input.weightGrams, input.seoTitle, input.seoDescription,
      now, id,
    );
    const delta = input.stock - existing.stock;
    if (delta !== 0) {
      db.prepare(`
        INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, staff_id, created_at)
        VALUES (?, ?, ?, 'product_edit', 'Stock updated while editing product', ?, ?)
      `).run(id, delta, input.stock, ctx.staff.id, now);
    }
    audit(db, ctx.staff, 'product.updated', 'product', id, `Updated ${input.name}.`, ctx.ip);
    return { data: { product: serializeProduct(db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id), { admin: true }) } };
  });

  router.delete('/api/admin/products/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Product not found.');
    const ordered = db.prepare('SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?').get(id).count;
    if (ordered > 0) {
      db.prepare("UPDATE products SET status = 'archived', updated_at = ? WHERE id = ?").run(nowIso(), id);
      audit(db, ctx.staff, 'product.archived', 'product', id, `Archived ${existing.name} (referenced by orders).`, ctx.ip);
      return { data: { archived: true, message: 'Product archived because it appears in existing orders.' } };
    }
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    audit(db, ctx.staff, 'product.deleted', 'product', id, `Deleted ${existing.name}.`, ctx.ip);
    return { data: { archived: false, message: 'Product deleted.' } };
  });

  router.get('/api/admin/categories', () => {
    const rows = db.prepare(`
      SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
      FROM categories c ORDER BY c.sort_order, c.name
    `).all();
    return { data: rows.map(serializeCategory) };
  });

  router.post('/api/admin/categories', (ctx) => {
    const name = requiredString(ctx.body.name, 'Category name', { max: 100 });
    const slug = uniqueSlug(db, 'categories', ctx.body.slug, name);
    const status = ctx.body.status === 'hidden' ? 'hidden' : 'active';
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO categories (name, slug, description, image_url, sort_order, status, seo_title, seo_description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name, slug, optionalString(ctx.body.description, 1000), assetUrl(ctx.body.imageUrl, 'Category image'),
      intValue(ctx.body.sortOrder ?? 0, 'Sort order', { min: 0, max: 10000 }), status,
      optionalString(ctx.body.seoTitle, 180), optionalString(ctx.body.seoDescription, 300), now, now,
    );
    audit(db, ctx.staff, 'category.created', 'category', result.lastInsertRowid, `Created ${name}.`, ctx.ip);
    return { status: 201, data: { category: serializeCategory(db.prepare('SELECT *, 0 AS product_count FROM categories WHERE id = ?').get(result.lastInsertRowid)) } };
  });

  router.patch('/api/admin/categories/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Category not found.');
    const name = ctx.body.name !== undefined ? requiredString(ctx.body.name, 'Category name', { max: 100 }) : existing.name;
    const slug = uniqueSlug(db, 'categories', ctx.body.slug ?? existing.slug, name, id);
    const status = ctx.body.status !== undefined ? (ctx.body.status === 'hidden' ? 'hidden' : 'active') : existing.status;
    db.prepare(`
      UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?, status = ?,
        seo_title = ?, seo_description = ?, updated_at = ? WHERE id = ?
    `).run(
      name, slug,
      ctx.body.description !== undefined ? optionalString(ctx.body.description, 1000) : existing.description,
      ctx.body.imageUrl !== undefined ? assetUrl(ctx.body.imageUrl, 'Category image') : existing.image_url,
      ctx.body.sortOrder !== undefined ? intValue(ctx.body.sortOrder, 'Sort order', { min: 0, max: 10000 }) : existing.sort_order,
      status,
      ctx.body.seoTitle !== undefined ? optionalString(ctx.body.seoTitle, 180) : existing.seo_title,
      ctx.body.seoDescription !== undefined ? optionalString(ctx.body.seoDescription, 300) : existing.seo_description,
      nowIso(), id,
    );
    audit(db, ctx.staff, 'category.updated', 'category', id, `Updated ${name}.`, ctx.ip);
    return { data: { category: serializeCategory(db.prepare('SELECT *, (SELECT COUNT(*) FROM products p WHERE p.category_id = categories.id) AS product_count FROM categories WHERE id = ?').get(id)) } };
  });

  router.delete('/api/admin/categories/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Category not found.');
    const products = db.prepare('SELECT COUNT(*) AS count FROM products WHERE category_id = ?').get(id).count;
    if (products > 0) throw new HttpError(409, `Move or delete the ${products} product${products === 1 ? '' : 's'} in this category first.`);
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    audit(db, ctx.staff, 'category.deleted', 'category', id, `Deleted ${existing.name}.`, ctx.ip);
    return { data: { message: 'Category deleted.' } };
  });

  router.get('/api/admin/inventory', (ctx) => {
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(p.name LIKE ? OR p.sku LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term);
    }
    if (ctx.query.filter === 'low') where.push('p.stock > 0 AND p.stock <= p.low_stock_threshold');
    if (ctx.query.filter === 'out') where.push('p.stock = 0');
    if (ctx.query.category) {
      where.push('p.category_id = ?');
      params.push(Number(ctx.query.category));
    }
    const rows = db.prepare(`
      SELECT p.*, c.name AS category_name,
        (p.cost_cents * p.stock) AS inventory_value_cents,
        (p.price_cents * p.stock) AS retail_value_cents
      FROM products p LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(' AND ')} AND p.status <> 'archived'
      ORDER BY CASE WHEN p.stock = 0 THEN 0 WHEN p.stock <= p.low_stock_threshold THEN 1 ELSE 2 END, p.stock ASC, p.name
    `).all(...params);
    const summary = db.prepare(`
      SELECT COUNT(*) AS sku_count, COALESCE(SUM(stock), 0) AS units,
        COALESCE(SUM(stock * cost_cents), 0) AS cost_value,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) AS out_of_stock,
        SUM(CASE WHEN stock > 0 AND stock <= low_stock_threshold THEN 1 ELSE 0 END) AS low_stock
      FROM products WHERE status <> 'archived'
    `).get();
    return {
      data: rows.map((row) => ({
        ...serializeProduct(row, { admin: true }),
        inventoryValueCents: row.inventory_value_cents,
        retailValueCents: row.retail_value_cents,
      })),
      summary: {
        skuCount: summary.sku_count,
        units: summary.units,
        costValueCents: summary.cost_value,
        outOfStock: summary.out_of_stock,
        lowStock: summary.low_stock,
      },
    };
  });

  router.get('/api/admin/inventory/logs', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 25, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.productId) {
      where.push('l.product_id = ?');
      params.push(Number(ctx.query.productId));
    }
    if (ctx.query.reason) {
      where.push('l.reason = ?');
      params.push(ctx.query.reason);
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM inventory_logs l WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`
      SELECT l.*, p.name AS product_name, p.sku, s.name AS staff_name
      FROM inventory_logs l JOIN products p ON p.id = l.product_id
      LEFT JOIN staff s ON s.id = l.staff_id
      WHERE ${where.join(' AND ')} ORDER BY l.created_at DESC, l.id DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset);
    return {
      data: rows.map((row) => ({
        id: row.id,
        productId: row.product_id,
        productName: row.product_name,
        sku: row.sku,
        delta: row.delta,
        stockAfter: row.stock_after,
        reason: row.reason,
        note: row.note,
        staffName: row.staff_name,
        createdAt: row.created_at,
      })),
      pagination: paginationMeta(total, page, limit),
    };
  });

  router.post('/api/admin/inventory/:productId/adjust', (ctx) => {
    const productId = parseId(ctx.params.productId);
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    if (!product) throw new HttpError(404, 'Product not found.');
    const delta = intValue(ctx.body.delta, 'Adjustment', { min: -1000000, max: 1000000 });
    if (delta === 0) throw new HttpError(422, 'Adjustment cannot be zero.');
    const after = product.stock + delta;
    if (after < 0) throw new HttpError(422, `Only ${product.stock} units are available. Stock cannot go negative.`);
    const reason = ['adjustment', 'received', 'damaged', 'theft', 'return', 'recount', 'other'].includes(ctx.body.reason)
      ? ctx.body.reason : 'adjustment';
    const note = optionalString(ctx.body.note, 500);
    const now = nowIso();
    db.prepare('UPDATE products SET stock = ?, updated_at = ? WHERE id = ?').run(after, now, productId);
    const log = db.prepare(`
      INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, staff_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(productId, delta, after, reason, note, ctx.staff.id, now);
    audit(db, ctx.staff, 'inventory.adjusted', 'product', productId, `${delta > 0 ? '+' : ''}${delta} units (${reason}). New stock: ${after}.`, ctx.ip);
    return {
      data: {
        product: serializeProduct(db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(productId), { admin: true }),
        log: { id: Number(log.lastInsertRowid), delta, stockAfter: after, reason, note, createdAt: now },
      },
    };
  });

  router.get('/api/admin/reviews', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 20, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.status && ['pending', 'approved', 'rejected'].includes(ctx.query.status)) {
      where.push('r.status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.rating) {
      where.push('r.rating = ?');
      params.push(Number(ctx.query.rating));
    }
    if (ctx.query.search) {
      where.push('(r.name LIKE ? OR r.title LIKE ? OR r.body LIKE ? OR p.name LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term, term);
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM reviews r JOIN products p ON p.id = r.product_id WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`
      SELECT r.*, p.name AS product_name, p.image_url AS product_image
      FROM reviews r JOIN products p ON p.id = r.product_id
      WHERE ${where.join(' AND ')} ORDER BY r.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset);
    const counts = db.prepare("SELECT status, COUNT(*) AS count FROM reviews GROUP BY status").all();
    return {
      data: rows.map(serializeReview),
      pagination: paginationMeta(total, page, limit),
      summary: Object.fromEntries(counts.map((row) => [row.status, row.count])),
    };
  });

  router.patch('/api/admin/reviews/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
    if (!review) throw new HttpError(404, 'Review not found.');
    const status = ctx.body.status !== undefined ? ctx.body.status : review.status;
    if (!['pending', 'approved', 'rejected'].includes(status)) throw new HttpError(422, 'Invalid review status.');
    const reply = ctx.body.adminReply !== undefined ? optionalString(ctx.body.adminReply, 2000) : review.admin_reply;
    db.prepare('UPDATE reviews SET status = ?, admin_reply = ?, updated_at = ? WHERE id = ?').run(status, reply, nowIso(), id);
    audit(db, ctx.staff, 'review.moderated', 'review', id, `Review ${status}.`, ctx.ip);
    const row = db.prepare(`
      SELECT r.*, p.name AS product_name, p.image_url AS product_image
      FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.id = ?
    `).get(id);
    return { data: { review: serializeReview(row) } };
  });

  router.delete('/api/admin/reviews/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    if (!db.prepare('SELECT id FROM reviews WHERE id = ?').get(id)) throw new HttpError(404, 'Review not found.');
    db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
    audit(db, ctx.staff, 'review.deleted', 'review', id, 'Deleted a review.', ctx.ip);
    return { data: { message: 'Review deleted.' } };
  });
}

export { PRODUCT_SELECT };
