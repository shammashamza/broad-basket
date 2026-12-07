import { getSettings, setSettings, setting } from '../database.js';
import { audit } from '../auth.js';
import { deliverEmail, queueEmail } from '../mailer.js';
import {
  NOTIFICATION_SETTING_KEYS, createNotification, getTemplate, notificationsFor,
  serializeNotification, serializeTemplate, unreadCount,
} from '../notifications.js';
import { HttpError, boolValue, email as parseEmail, nowIso, optionalString, requiredString } from '../utils.js';
import { parseId } from './helpers.js';

function settingsPayload(db) {
  const values = getSettings(db, NOTIFICATION_SETTING_KEYS);
  return {
    emails: {
      enabled: values.notify_email_enabled === '1',
      adminEmail: values.notification_admin_email || setting(db, 'store_email', 'hello@broadbasket.qa'),
      providerConfigured: Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM),
    },
    events: {
      newOrder: values.notify_admin_new_order === '1',
      lowStock: values.notify_admin_low_stock === '1',
      messages: values.notify_admin_messages === '1',
      reviews: values.notify_admin_reviews === '1',
      returns: values.notify_admin_returns === '1',
      accounts: values.notify_admin_accounts === '1',
    },
    customerEvents: {
      orderUpdates: values.notify_customer_order_updates === '1',
      deliveryUpdates: values.notify_customer_delivery === '1',
      offers: values.notify_customer_offers === '1',
    },
  };
}

export function registerNotificationAdminRoutes(router, db) {
  router.get('/api/admin/notifications', (ctx) => {
    const limit = Math.min(100, Math.max(1, Number(ctx.query.limit) || 30));
    const rows = notificationsFor(db, 'admin', null, limit)
      .filter((row) => (ctx.query.unread === '1' ? !row.read_at : true));
    return {
      data: {
        notifications: rows.map(serializeNotification),
        unread: unreadCount(db, 'admin'),
        stats: {
          total: db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE audience = 'admin'").get().count,
          emailsQueued: db.prepare("SELECT COUNT(*) AS count FROM email_outbox WHERE status = 'queued'").get().count,
          emailsSent: db.prepare("SELECT COUNT(*) AS count FROM email_outbox WHERE status = 'sent'").get().count,
          customers: db.prepare("SELECT COUNT(*) AS count FROM customer_accounts WHERE email_verified_at IS NOT NULL").get().count,
        },
      },
    };
  });

  router.post('/api/admin/notifications/read', (ctx) => {
    if (ctx.body.all) {
      db.prepare("UPDATE notifications SET read_at = ? WHERE audience = 'admin' AND read_at IS NULL").run(nowIso());
    } else {
      const id = parseId(ctx.body.id);
      const result = db.prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND audience = 'admin'").run(nowIso(), id);
      if (!result.changes) throw new HttpError(404, 'Notification not found.');
    }
    return { data: { unread: unreadCount(db, 'admin') } };
  });

  router.get('/api/admin/notification-settings', (ctx) => ({ data: settingsPayload(db) }));

  router.put('/api/admin/notification-settings', (ctx) => {
    const values = {};
    const mapping = {
      newOrder: 'notify_admin_new_order', lowStock: 'notify_admin_low_stock', messages: 'notify_admin_messages',
      reviews: 'notify_admin_reviews', returns: 'notify_admin_returns', accounts: 'notify_admin_accounts',
    };
    for (const [key, settingKey] of Object.entries(mapping)) {
      if (ctx.body[key] !== undefined) values[settingKey] = boolValue(ctx.body[key]) ? '1' : '0';
    }
    const customerMapping = {
      orderUpdates: 'notify_customer_order_updates', deliveryUpdates: 'notify_customer_delivery', offers: 'notify_customer_offers',
    };
    for (const [key, settingKey] of Object.entries(customerMapping)) {
      if (ctx.body[key] !== undefined) values[settingKey] = boolValue(ctx.body[key]) ? '1' : '0';
    }
    if (ctx.body.emailsEnabled !== undefined) values.notify_email_enabled = boolValue(ctx.body.emailsEnabled) ? '1' : '0';
    if (ctx.body.adminEmail !== undefined) values.notification_admin_email = optionalString(ctx.body.adminEmail, 200) || setting(db, 'store_email', 'hello@broadbasket.qa');
    setSettings(db, values);
    audit(db, ctx.staff, 'notifications.settings_updated', 'settings', '', 'Notification triggers and delivery channels updated.', ctx.ip);
    return { data: settingsPayload(db) };
  });

  router.get('/api/admin/notification-templates', (ctx) => ({
    data: db.prepare('SELECT * FROM notification_templates ORDER BY audience, name').all().map(serializeTemplate),
  }));

  router.put('/api/admin/notification-templates/:key', (ctx) => {
    const template = getTemplate(db, ctx.params.key);
    if (!template) throw new HttpError(404, 'Template not found.');
    const subject = ctx.body.subject !== undefined ? requiredString(ctx.body.subject, 'Subject', { max: 220 }) : template.subject;
    const body = ctx.body.body !== undefined ? requiredString(ctx.body.body, 'Body', { min: 5, max: 6000 }) : template.body;
    const channels = ctx.body.channels !== undefined
      ? (Array.isArray(ctx.body.channels) ? ctx.body.channels : String(ctx.body.channels).split(','))
        .map((value) => String(value).trim()).filter((value) => ['in_app', 'email'].includes(value))
      : template.channels.split(',');
    if (!channels.length) throw new HttpError(422, 'Choose at least one delivery channel.');
    db.prepare(`
      UPDATE notification_templates SET subject = ?, body = ?, channels = ?, enabled = ?, updated_at = ? WHERE id = ?
    `).run(subject, body, [...new Set(channels)].join(','), (ctx.body.enabled === undefined ? Boolean(template.enabled) : boolValue(ctx.body.enabled)) ? 1 : 0, nowIso(), template.id);
    audit(db, ctx.staff, 'notifications.template_updated', 'notification_template', template.id, `Updated template ${template.template_key}.`, ctx.ip);
    return { data: serializeTemplate(getTemplate(db, ctx.params.key)) };
  });

  router.get('/api/admin/email-outbox', (ctx) => {
    const rows = db.prepare(`
      SELECT id, to_email, subject, template_key, status, provider, error, created_at, sent_at
      FROM email_outbox ORDER BY id DESC LIMIT 40
    `).all();
    return {
      data: rows.map((row) => ({
        id: row.id, to: row.to_email, subject: row.subject, templateKey: row.template_key,
        status: row.status, provider: row.provider, error: row.error, createdAt: row.created_at, sentAt: row.sent_at,
      })),
    };
  });

  router.post('/api/admin/email-outbox/:id/retry', async (ctx) => {
    const id = parseId(ctx.params.id);
    const row = db.prepare('SELECT * FROM email_outbox WHERE id = ?').get(id);
    if (!row) throw new HttpError(404, 'Email not found.');
    const sent = await deliverEmail(db, id);
    audit(db, ctx.staff, 'notifications.email_retried', 'email', id, sent ? 'Email delivered.' : 'Email delivery attempted; see outbox for status.', ctx.ip);
    return { data: { sent, status: db.prepare('SELECT status, error FROM email_outbox WHERE id = ?').get(id) } };
  });

  router.post('/api/admin/notifications/send', (ctx) => {
    const audience = ['all', 'subscribed', 'specific'].includes(ctx.body.audience) ? ctx.body.audience : 'all';
    const subject = requiredString(ctx.body.subject, 'Subject', { max: 220 });
    const message = requiredString(ctx.body.body, 'Message', { min: 5, max: 4000 });
    const channels = (Array.isArray(ctx.body.channels) ? ctx.body.channels : String(ctx.body.channels ?? 'in_app').split(','))
      .map((value) => String(value).trim()).filter((value) => ['in_app', 'email'].includes(value));
    if (!channels.length) throw new HttpError(422, 'Choose at least one delivery channel.');
    let recipients = [];
    if (audience === 'specific') {
      const mail = parseEmail(ctx.body.email);
      const account = db.prepare(`
        SELECT ca.customer_id, c.name, ca.email FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
        WHERE ca.email = ? COLLATE NOCASE AND ca.status = 'active' AND ca.email_verified_at IS NOT NULL AND c.status = 'active'
      `).get(mail);
      recipients = account ? [account] : [{ customer_id: null, name: mail.split('@')[0], email: mail }];
    } else {
      recipients = db.prepare(`
        SELECT ca.customer_id, c.name, ca.email
        FROM customer_accounts ca JOIN customers c ON c.id = ca.customer_id
        WHERE ca.status = 'active' AND ca.email_verified_at IS NOT NULL AND c.status = 'active'
        ${audience === 'subscribed' ? 'AND c.marketing_opt_in = 1' : ''}
      `).all();
    }
    let inApp = 0;
    let emails = 0;
    for (const recipient of recipients) {
      const prefs = recipient.customer_id
        ? db.prepare('SELECT in_app, email_updates FROM customer_preferences WHERE customer_id = ?').get(recipient.customer_id)
        : null;
      if (recipient.customer_id && channels.includes('in_app') && (!prefs || prefs.in_app)) {
        createNotification(db, {
          audience: 'customer', customerId: recipient.customer_id, type: 'manual_customer',
          title: subject, body: message, link: '',
        });
        inApp += 1;
      }
      if (channels.includes('email') && (!prefs || prefs.email_updates)) {
        queueEmail(db, { to: recipient.email, subject, body: message, templateKey: 'manual_customer' });
        emails += 1;
      }
    }
    audit(db, ctx.staff, 'notifications.manual_sent', 'notification', '', `Manual notice sent to ${recipients.length} recipient(s).`, ctx.ip);
    return { data: { recipients: recipients.length, inApp, emails, message: 'Notification queued.' } };
  });
}
