import fs from 'node:fs';
import path from 'node:path';
import { serializeCoupon } from '../serializers.js';
import { newId } from '../security.js';
import { HttpError, boolValue, email as parseEmail, intValue, moneyToCents, nowIso, optionalString, paginationMeta, parsePagination, requiredString, toCsv } from '../utils.js';
import { audit } from '../auth.js';
import { ALL_ROLES, MANAGERS, assetUrl, parseDate, parseId, safeSort, searchTerm, uniqueSlug } from './helpers.js';
import { sendCsv } from '../http.js';

function linkUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^#\/[^\s]*$/.test(raw) || /^\/(?!\/)[^\s]*$/.test(raw) || /^https?:\/\/[^\s]+$/i.test(raw)) return raw;
  throw new HttpError(422, 'Link must be a storefront hash link, local path, or http(s) URL.');
}

function couponState(row) {
  if (row.status === 'disabled') return 'disabled';
  const now = Date.now();
  if (row.starts_at && new Date(row.starts_at).getTime() > now) return 'scheduled';
  if (row.ends_at && new Date(row.ends_at).getTime() < now) return 'expired';
  if (row.usage_limit > 0 && row.used_count >= row.usage_limit) return 'exhausted';
  return 'active';
}

function couponInput(body, existing = null) {
  const code = String(body.code ?? existing?.code ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new HttpError(422, 'Coupon code must be 3–30 letters, numbers, hyphens, or underscores.');
  const type = body.type ?? existing?.type ?? 'percentage';
  if (!['percentage', 'fixed', 'free_shipping'].includes(type)) throw new HttpError(422, 'Choose a valid coupon type.');
  let value = 0;
  if (type === 'percentage') {
    value = intValue(body.value ?? (existing?.type === 'percentage' ? existing.value : 10), 'Percentage', { min: 1, max: 100 });
  } else if (type === 'fixed') {
    value = body.valueCents !== undefined
      ? intValue(body.valueCents, 'Discount amount', { min: 1, max: 100000000 })
      : (existing?.type === 'fixed' ? existing.value : moneyToCents(body.value ?? 0, 'Discount amount'));
  }
  const minOrderCents = intValue(body.minOrderCents ?? existing?.min_order_cents ?? 0, 'Minimum order', { min: 0, max: 100000000 });
  const usageLimit = intValue(body.usageLimit ?? existing?.usage_limit ?? 0, 'Usage limit', { min: 0, max: 10000000 });
  const startsAt = body.startsAt !== undefined ? parseDate(body.startsAt) : existing?.starts_at ?? null;
  const endsAt = body.endsAt !== undefined ? parseDate(body.endsAt, { endOfDay: true }) : existing?.ends_at ?? null;
  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) throw new HttpError(422, 'End date must be after the start date.');
  return {
    code,
    description: optionalString(body.description ?? existing?.description, 300),
    type,
    value,
    minOrderCents,
    usageLimit,
    startsAt,
    endsAt,
    status: (body.status ?? existing?.status ?? 'active') === 'disabled' ? 'disabled' : 'active',
  };
}

export function registerMarketingRoutes(router, db, { uploadsDir }) {
  router.get('/api/admin/coupons', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 50, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(code LIKE ? OR description LIKE ?)');
      params.push(searchTerm(ctx.query.search), searchTerm(ctx.query.search));
    }
    if (ctx.query.status) {
      where.push('status = ?');
      params.push(ctx.query.status === 'disabled' ? 'disabled' : 'active');
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM coupons WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`SELECT * FROM coupons WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const summary = db.prepare(`
      SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
        COALESCE(SUM(used_count), 0) AS redemptions FROM coupons
    `).get();
    return {
      data: rows.map((row) => ({ ...serializeCoupon(row), state: couponState(row) })),
      pagination: paginationMeta(total, page, limit),
      summary: { total: summary.total, active: summary.active, redemptions: summary.redemptions },
    };
  });

  router.post('/api/admin/coupons', (ctx) => {
    const input = couponInput(ctx.body);
    if (db.prepare('SELECT id FROM coupons WHERE code = ? COLLATE NOCASE').get(input.code)) {
      throw new HttpError(409, 'A coupon with that code already exists.');
    }
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO coupons (code, description, type, value, min_order_cents, usage_limit, used_count, starts_at, ends_at, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
    `).run(input.code, input.description, input.type, input.value, input.minOrderCents, input.usageLimit, input.startsAt, input.endsAt, input.status, now, now);
    audit(db, ctx.staff, 'coupon.created', 'coupon', result.lastInsertRowid, `Created coupon ${input.code}.`, ctx.ip);
    const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(result.lastInsertRowid);
    return { status: 201, data: { coupon: { ...serializeCoupon(row), state: couponState(row) } } };
  });

  router.patch('/api/admin/coupons/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Coupon not found.');
    const input = couponInput(ctx.body, existing);
    if (db.prepare('SELECT id FROM coupons WHERE code = ? COLLATE NOCASE AND id <> ?').get(input.code, id)) {
      throw new HttpError(409, 'Another coupon already uses that code.');
    }
    db.prepare(`
      UPDATE coupons SET code = ?, description = ?, type = ?, value = ?, min_order_cents = ?, usage_limit = ?,
        starts_at = ?, ends_at = ?, status = ?, updated_at = ? WHERE id = ?
    `).run(input.code, input.description, input.type, input.value, input.minOrderCents, input.usageLimit, input.startsAt, input.endsAt, input.status, nowIso(), id);
    audit(db, ctx.staff, 'coupon.updated', 'coupon', id, `Updated coupon ${input.code}.`, ctx.ip);
    const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
    return { data: { coupon: { ...serializeCoupon(row), state: couponState(row) } } };
  });

  router.delete('/api/admin/coupons/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
    if (!coupon) throw new HttpError(404, 'Coupon not found.');
    db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
    audit(db, ctx.staff, 'coupon.deleted', 'coupon', id, `Deleted coupon ${coupon.code}.`, ctx.ip);
    return { data: { message: 'Coupon deleted.' } };
  });

  router.get('/api/admin/banners', () => {
    const rows = db.prepare('SELECT * FROM banners ORDER BY sort_order, id').all().map((row) => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      imageUrl: row.image_url,
      linkUrl: row.link_url,
      placement: row.placement,
      sortOrder: row.sort_order,
      enabled: Boolean(row.enabled),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    return { data: rows };
  });

  router.post('/api/admin/banners', (ctx) => {
    const title = requiredString(ctx.body.title, 'Title', { max: 160 });
    const placement = ['home', 'shop', 'announcement'].includes(ctx.body.placement) ? ctx.body.placement : 'home';
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO banners (title, subtitle, image_url, link_url, placement, sort_order, enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, optionalString(ctx.body.subtitle, 300), assetUrl(ctx.body.imageUrl, 'Banner image'), linkUrl(ctx.body.linkUrl),
      placement, intValue(ctx.body.sortOrder ?? 0, 'Sort order', { min: 0, max: 10000 }), boolValue(ctx.body.enabled) ? 1 : 0, now, now);
    audit(db, ctx.staff, 'banner.created', 'banner', result.lastInsertRowid, `Created banner ${title}.`, ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid) } };
  });

  router.patch('/api/admin/banners/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Banner not found.');
    db.prepare(`
      UPDATE banners SET title = ?, subtitle = ?, image_url = ?, link_url = ?, placement = ?, sort_order = ?, enabled = ?, updated_at = ?
      WHERE id = ?
    `).run(
      ctx.body.title !== undefined ? requiredString(ctx.body.title, 'Title', { max: 160 }) : existing.title,
      ctx.body.subtitle !== undefined ? optionalString(ctx.body.subtitle, 300) : existing.subtitle,
      ctx.body.imageUrl !== undefined ? assetUrl(ctx.body.imageUrl, 'Banner image') : existing.image_url,
      ctx.body.linkUrl !== undefined ? linkUrl(ctx.body.linkUrl) : existing.link_url,
      ctx.body.placement !== undefined ? (['home', 'shop', 'announcement'].includes(ctx.body.placement) ? ctx.body.placement : existing.placement) : existing.placement,
      ctx.body.sortOrder !== undefined ? intValue(ctx.body.sortOrder, 'Sort order', { min: 0, max: 10000 }) : existing.sort_order,
      ctx.body.enabled !== undefined ? (boolValue(ctx.body.enabled) ? 1 : 0) : existing.enabled,
      nowIso(), id,
    );
    audit(db, ctx.staff, 'banner.updated', 'banner', id, 'Updated a banner.', ctx.ip);
    return { data: { message: 'Banner updated.' } };
  });

  router.delete('/api/admin/banners/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const result = db.prepare('DELETE FROM banners WHERE id = ?').run(id);
    if (!result.changes) throw new HttpError(404, 'Banner not found.');
    audit(db, ctx.staff, 'banner.deleted', 'banner', id, 'Deleted a banner.', ctx.ip);
    return { data: { message: 'Banner deleted.' } };
  });

  router.get('/api/admin/pages', (ctx) => {
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(title LIKE ? OR slug LIKE ?)');
      params.push(searchTerm(ctx.query.search), searchTerm(ctx.query.search));
    }
    const rows = db.prepare(`SELECT * FROM pages WHERE ${where.join(' AND ')} ORDER BY title`).all(...params).map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      content: row.content,
      status: row.status,
      seoTitle: row.seo_title,
      seoDescription: row.seo_description,
      updatedAt: row.updated_at,
      createdAt: row.created_at,
    }));
    return { data: rows };
  });

  router.post('/api/admin/pages', (ctx) => {
    const title = requiredString(ctx.body.title, 'Title', { max: 160 });
    const slug = uniqueSlug(db, 'pages', ctx.body.slug, title);
    const status = ctx.body.status === 'draft' ? 'draft' : 'published';
    const now = nowIso();
    const result = db.prepare(`
      INSERT INTO pages (title, slug, content, status, seo_title, seo_description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, slug, optionalString(ctx.body.content, 60000), status, optionalString(ctx.body.seoTitle, 180), optionalString(ctx.body.seoDescription, 300), now, now);
    audit(db, ctx.staff, 'page.created', 'page', result.lastInsertRowid, `Created page ${title}.`, ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid), slug } };
  });

  router.patch('/api/admin/pages/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Page not found.');
    const title = ctx.body.title !== undefined ? requiredString(ctx.body.title, 'Title', { max: 160 }) : existing.title;
    const slug = uniqueSlug(db, 'pages', ctx.body.slug ?? existing.slug, title, id);
    const status = ctx.body.status !== undefined ? (ctx.body.status === 'draft' ? 'draft' : 'published') : existing.status;
    db.prepare(`
      UPDATE pages SET title = ?, slug = ?, content = ?, status = ?, seo_title = ?, seo_description = ?, updated_at = ? WHERE id = ?
    `).run(
      title, slug,
      ctx.body.content !== undefined ? optionalString(ctx.body.content, 60000) : existing.content,
      status,
      ctx.body.seoTitle !== undefined ? optionalString(ctx.body.seoTitle, 180) : existing.seo_title,
      ctx.body.seoDescription !== undefined ? optionalString(ctx.body.seoDescription, 300) : existing.seo_description,
      nowIso(), id,
    );
    audit(db, ctx.staff, 'page.updated', 'page', id, `Updated page ${title}.`, ctx.ip);
    return { data: { message: 'Page updated.' } };
  });

  router.delete('/api/admin/pages/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
    if (!page) throw new HttpError(404, 'Page not found.');
    if (['about', 'shipping-returns', 'care-guide'].includes(page.slug)) {
      throw new HttpError(409, 'This is a core store page. You can edit it, but not delete it.');
    }
    db.prepare('DELETE FROM pages WHERE id = ?').run(id);
    audit(db, ctx.staff, 'page.deleted', 'page', id, `Deleted page ${page.title}.`, ctx.ip);
    return { data: { message: 'Page deleted.' } };
  });

  router.get('/api/admin/messages', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 25, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.status && ['new', 'open', 'closed'].includes(ctx.query.status)) {
      where.push('status = ?');
      params.push(ctx.query.status);
    }
    if (ctx.query.search) {
      where.push('(name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)');
      const term = searchTerm(ctx.query.search);
      params.push(term, term, term, term);
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM messages WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`SELECT * FROM messages WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset).map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      subject: row.subject,
      message: row.message,
      status: row.status,
      adminReply: row.admin_reply,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    const counts = db.prepare('SELECT status, COUNT(*) AS count FROM messages GROUP BY status').all();
    return {
      data: rows,
      pagination: paginationMeta(total, page, limit),
      summary: Object.fromEntries(counts.map((row) => [row.status, row.count])),
    };
  });

  router.patch('/api/admin/messages/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const existing = db.prepare('SELECT * FROM messages WHERE id = ?').get(id);
    if (!existing) throw new HttpError(404, 'Message not found.');
    const status = ctx.body.status !== undefined ? ctx.body.status : existing.status;
    if (!['new', 'open', 'closed'].includes(status)) throw new HttpError(422, 'Invalid message status.');
    const reply = ctx.body.adminReply !== undefined ? optionalString(ctx.body.adminReply, 5000) : existing.admin_reply;
    db.prepare('UPDATE messages SET status = ?, admin_reply = ?, updated_at = ? WHERE id = ?').run(status, reply, nowIso(), id);
    audit(db, ctx.staff, 'message.updated', 'message', id, `Message marked ${status}.`, ctx.ip);
    return { data: { message: 'Message updated.' } };
  });

  router.delete('/api/admin/messages/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const result = db.prepare('DELETE FROM messages WHERE id = ?').run(id);
    if (!result.changes) throw new HttpError(404, 'Message not found.');
    audit(db, ctx.staff, 'message.deleted', 'message', id, 'Deleted a message.', ctx.ip);
    return { data: { message: 'Message deleted.' } };
  });

  router.get('/api/admin/media', (ctx) => {
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('(filename LIKE ? OR alt_text LIKE ?)');
      params.push(searchTerm(ctx.query.search), searchTerm(ctx.query.search));
    }
    const rows = db.prepare(`SELECT * FROM media WHERE ${where.join(' AND ')} ORDER BY created_at DESC`).all(...params).map((row) => ({
      id: row.id,
      filename: row.filename,
      url: row.url,
      mime: row.mime,
      sizeBytes: row.size_bytes,
      altText: row.alt_text,
      createdAt: row.created_at,
    }));
    return { data: rows };
  });

  router.post('/api/admin/media', (ctx) => {

    const dataUrl = String(ctx.body.dataUrl ?? '');
    const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) throw new HttpError(422, 'Upload a PNG, JPEG, WebP, or GIF image.');
    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) throw new HttpError(413, 'Images must be 5MB or smaller.');
    if (buffer.length < 20) throw new HttpError(422, 'That image appears to be empty.');
    const extensions = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
    const id = newId();
    const filename = `${id}.${extensions[mime]}`;
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    const url = `/uploads/${filename}`;
    const alt = optionalString(ctx.body.altText, 250);
    const result = db.prepare(`
      INSERT INTO media (filename, url, mime, size_bytes, alt_text, uploaded_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(optionalString(ctx.body.filename, 200) || filename, url, mime, buffer.length, alt, ctx.staff.id, nowIso());
    audit(db, ctx.staff, 'media.uploaded', 'media', result.lastInsertRowid, `Uploaded ${filename}.`, ctx.ip);
    return { status: 201, data: { id: Number(result.lastInsertRowid), url, filename } };
  }, { bodyLimit: 8 * 1024 * 1024 });

  router.patch('/api/admin/media/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const media = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
    if (!media) throw new HttpError(404, 'Media not found.');
    db.prepare('UPDATE media SET alt_text = ?, filename = ? WHERE id = ?').run(
      ctx.body.altText !== undefined ? optionalString(ctx.body.altText, 250) : media.alt_text,
      ctx.body.filename !== undefined ? optionalString(ctx.body.filename, 200) : media.filename,
      id,
    );
    audit(db, ctx.staff, 'media.updated', 'media', id, `Updated ${media.filename}.`, ctx.ip);
    return { data: { message: 'Media updated.' } };
  });

  router.delete('/api/admin/media/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const media = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
    if (!media) throw new HttpError(404, 'Media not found.');
    if (media.url.startsWith('/uploads/')) {
      const file = path.join(uploadsDir, path.basename(media.url));
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch (error) {
        console.warn('Could not delete media file:', error.message);
      }
    }
    db.prepare('DELETE FROM media WHERE id = ?').run(id);
    audit(db, ctx.staff, 'media.deleted', 'media', id, `Deleted ${media.filename}.`, ctx.ip);
    return { data: { message: 'Media deleted.' } };
  });

  router.get('/api/admin/subscribers', (ctx) => {
    const { page, limit, offset } = parsePagination(ctx.query, 50, 100);
    const where = ['1 = 1'];
    const params = [];
    if (ctx.query.search) {
      where.push('email LIKE ?');
      params.push(searchTerm(ctx.query.search));
    }
    if (ctx.query.status && ['subscribed', 'unsubscribed'].includes(ctx.query.status)) {
      where.push('status = ?');
      params.push(ctx.query.status);
    }
    const total = db.prepare(`SELECT COUNT(*) AS count FROM subscribers WHERE ${where.join(' AND ')}`).get(...params).count;
    const rows = db.prepare(`SELECT * FROM subscribers WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset).map((row) => ({
      id: row.id,
      email: row.email,
      status: row.status,
      source: row.source,
      createdAt: row.created_at,
    }));
    return { data: rows, pagination: paginationMeta(total, page, limit) };
  });

  router.post('/api/admin/subscribers', (ctx) => {
    const mail = parseEmail(ctx.body.email);
    const existing = db.prepare('SELECT * FROM subscribers WHERE email = ? COLLATE NOCASE').get(mail);
    if (existing) {
      db.prepare("UPDATE subscribers SET status = 'subscribed' WHERE id = ?").run(existing.id);
      return { data: { message: 'Subscriber reactivated.' } };
    }
    const result = db.prepare("INSERT INTO subscribers (email, status, source, created_at) VALUES (?, 'subscribed', 'admin', ?)").run(mail, nowIso());
    audit(db, ctx.staff, 'subscriber.created', 'subscriber', result.lastInsertRowid, `Added ${mail}.`, ctx.ip);
    return { status: 201, data: { message: 'Subscriber added.' } };
  });

  router.patch('/api/admin/subscribers/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    if (!db.prepare('SELECT id FROM subscribers WHERE id = ?').get(id)) throw new HttpError(404, 'Subscriber not found.');
    const status = ctx.body.status === 'unsubscribed' ? 'unsubscribed' : 'subscribed';
    db.prepare('UPDATE subscribers SET status = ? WHERE id = ?').run(status, id);
    return { data: { message: 'Subscriber updated.' } };
  });

  router.delete('/api/admin/subscribers/:id', (ctx) => {
    const id = parseId(ctx.params.id);
    const result = db.prepare('DELETE FROM subscribers WHERE id = ?').run(id);
    if (!result.changes) throw new HttpError(404, 'Subscriber not found.');
    return { data: { message: 'Subscriber removed.' } };
  });

  router.get('/api/admin/subscribers/export', (ctx) => {
    const rows = db.prepare('SELECT email, status, source, created_at FROM subscribers ORDER BY created_at DESC').all();
    const csv = toCsv(['Email', 'Status', 'Source', 'Joined'], rows.map((row) => [row.email, row.status, row.source, row.created_at]));
    sendCsv(ctx.res, 'lumen-loom-subscribers.csv', csv);
    return null;
  });
}
