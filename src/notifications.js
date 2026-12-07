import { setting } from './database.js';
import { queueEmail } from './mailer.js';
import { nowIso, optionalString } from './utils.js';

export const ADMIN_EVENT_SETTINGS = {
  admin_new_order: 'notify_admin_new_order',
  admin_low_stock: 'notify_admin_low_stock',
  admin_message: 'notify_admin_messages',
  admin_review: 'notify_admin_reviews',
  admin_return: 'notify_admin_returns',
  admin_account: 'notify_admin_accounts',
  admin_manual: '',
};

export const CUSTOMER_EVENT_SETTINGS = {
  order_created: 'notify_customer_order_updates',
  order_status_changed: 'notify_customer_order_updates',
  order_shipped: 'notify_customer_delivery',
  order_delivered: 'notify_customer_delivery',
  order_cancelled: 'notify_customer_order_updates',
  order_refunded: 'notify_customer_order_updates',
  return_status: 'notify_customer_order_updates',
  customer_welcome: 'notify_customer_offers',
  manual_customer: '',
};

export const CUSTOMER_PREFERENCE = {
  order_created: 'order_updates',
  order_status_changed: 'order_updates',
  order_cancelled: 'order_updates',
  order_refunded: 'order_updates',
  return_status: 'order_updates',
  order_shipped: 'delivery_updates',
  order_delivered: 'delivery_updates',
  customer_welcome: 'offers',
};

export const NOTIFICATION_SETTING_KEYS = [
  'notify_admin_new_order', 'notify_admin_low_stock', 'notify_admin_messages',
  'notify_admin_reviews', 'notify_admin_returns', 'notify_admin_accounts',
  'notify_customer_order_updates', 'notify_customer_delivery', 'notify_customer_offers',
  'notify_email_enabled', 'notification_admin_email',
];

export const TEMPLATE_DEFAULTS = [
  {
    key: 'order_created', name: 'Order received', audience: 'customer',
    subject: 'We have your Broad Basket order {{order_number}}',
    body: 'Hi {{customer_name}}, thank you for your order. We are preparing {{order_number}} and will let you know as soon as it is on its way. Your total is {{order_total}}.',
    channels: 'in_app,email',
  },
  {
    key: 'order_status_changed', name: 'Order status changed', audience: 'customer',
    subject: 'Order {{order_number}} is now {{status}}',
    body: 'Hi {{customer_name}}, your order {{order_number}} has moved to {{status}}. You can follow every update in your Broad Basket account.',
    channels: 'in_app,email',
  },
  {
    key: 'order_shipped', name: 'Order shipped', audience: 'customer',
    subject: 'Your Broad Basket order is on its way',
    body: 'Hi {{customer_name}}, order {{order_number}} has left our Doha studio. {{tracking_line}} You can follow the journey in your account.',
    channels: 'in_app,email',
  },
  {
    key: 'order_delivered', name: 'Order delivered', audience: 'customer',
    subject: 'Your Broad Basket order has arrived',
    body: 'Hi {{customer_name}}, order {{order_number}} is marked as delivered. We hope every little thing brings joy.',
    channels: 'in_app,email',
  },
  {
    key: 'order_cancelled', name: 'Order cancelled', audience: 'customer',
    subject: 'Order {{order_number}} was cancelled',
    body: 'Hi {{customer_name}}, order {{order_number}} has been cancelled. If this was unexpected, please contact our Doha team.',
    channels: 'in_app,email',
  },
  {
    key: 'order_refunded', name: 'Order refunded', audience: 'customer',
    subject: 'A refund is on its way for {{order_number}}',
    body: 'Hi {{customer_name}}, we have refunded {{refund_amount}} for order {{order_number}}. Bank processing times can vary.',
    channels: 'in_app,email',
  },
  {
    key: 'return_status', name: 'Return status changed', audience: 'customer',
    subject: 'Return update for {{order_number}}',
    body: 'Hi {{customer_name}}, your return for order {{order_number}} is now {{status}}.',
    channels: 'in_app,email',
  },
  {
    key: 'customer_welcome', name: 'Welcome to Broad Basket', audience: 'customer',
    subject: 'Welcome to Broad Basket, {{customer_name}}',
    body: 'Your account is ready. Track every order, save your details, and enjoy 10% off your first order with {{coupon_code}}.',
    channels: 'in_app,email',
  },
  {
    key: 'admin_new_order', name: 'Admin — new order', audience: 'admin',
    subject: 'New order {{order_number}} · {{order_total}}',
    body: '{{customer_name}} placed order {{order_number}} with {{item_count}} item(s). Open the order to review payment and fulfilment.',
    channels: 'in_app,email',
  },
  {
    key: 'admin_low_stock', name: 'Admin — low stock', audience: 'admin',
    subject: 'Low stock: {{product_name}}',
    body: '{{product_name}} is down to {{stock}} units (threshold {{threshold}}). Restock before it sells out.',
    channels: 'in_app,email',
  },
  {
    key: 'admin_message', name: 'Admin — new message', audience: 'admin',
    subject: 'New customer message from {{customer_name}}',
    body: '{{message_excerpt}}',
    channels: 'in_app,email',
  },
  {
    key: 'admin_review', name: 'Admin — new review', audience: 'admin',
    subject: 'New review for {{product_name}}',
    body: '{{customer_name}} left a {{rating}}-star review: “{{review_excerpt}}”.',
    channels: 'in_app',
  },
  {
    key: 'admin_return', name: 'Admin — return request', audience: 'admin',
    subject: 'Return requested for {{order_number}}',
    body: '{{customer_name}} requested a return. Reason: {{reason}}.',
    channels: 'in_app,email',
  },
  {
    key: 'admin_account', name: 'Admin — new account', audience: 'admin',
    subject: 'New customer account: {{customer_name}}',
    body: '{{customer_name}} ({{customer_email}}) just verified a Broad Basket account.',
    channels: 'in_app',
  },
  {
    key: 'admin_manual', name: 'Admin — manual notice', audience: 'admin',
    subject: '{{subject}}',
    body: '{{body}}',
    channels: 'in_app',
  },
  {
    key: 'email_verification', name: 'Email verification', audience: 'customer',
    subject: 'Your Broad Basket verification code',
    body: 'Hi {{customer_name}}, your verification code is {{code}}. It expires in 15 minutes. If you did not create an account, you can ignore this email.',
    channels: 'email',
  },
  {
    key: 'password_reset', name: 'Password reset', audience: 'customer',
    subject: 'Reset your Broad Basket password',
    body: 'Hi {{customer_name}}, use code {{code}} to reset your password. It expires in 30 minutes. If you did not request this, ignore this email.',
    channels: 'email',
  },
  {
    key: 'manual_customer', name: 'Manual customer notice', audience: 'customer',
    subject: '{{subject}}',
    body: '{{body}}',
    channels: 'in_app,email',
  },
];

export function ensureCustomerPreferences(db, customerId) {
  const existing = db.prepare('SELECT * FROM customer_preferences WHERE customer_id = ?').get(customerId);
  if (existing) return existing;
  db.prepare(`
    INSERT INTO customer_preferences (customer_id, order_updates, delivery_updates, offers, in_app, email_updates, updated_at)
    VALUES (?, 1, 1, 1, 1, 1, ?)
  `).run(customerId, nowIso());
  return db.prepare('SELECT * FROM customer_preferences WHERE customer_id = ?').get(customerId);
}

export function renderTemplate(text, variables = {}) {
  return String(text ?? '').replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (match, key) => (
    variables[key] === undefined || variables[key] === null ? '' : String(variables[key])
  ));
}

export function getTemplate(db, key) {
  return db.prepare('SELECT * FROM notification_templates WHERE template_key = ?').get(key);
}

export function createNotification(db, { audience, customerId = null, type, title, body = '', link = '' }) {
  const result = db.prepare(`
    INSERT INTO notifications (audience, customer_id, type, title, body, link, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(audience, customerId, type, optionalString(title, 180), optionalString(body, 4000), optionalString(link, 500), nowIso());
  return Number(result.lastInsertRowid);
}

function queueFromTemplate(db, template, rendered, { to, emailEnabled, templateKey }) {
  if (!emailEnabled || !to || !rendered.channels.includes('email')) return null;
  return queueEmail(db, { to, subject: rendered.subject, body: rendered.body, templateKey });
}

export function notifyAdmin(db, { templateKey, variables = {}, link = '', email = null }) {
  const settingKey = ADMIN_EVENT_SETTINGS[templateKey];
  if (settingKey && setting(db, settingKey, '1') !== '1') return null;
  const template = getTemplate(db, templateKey);
  if (!template || !template.enabled) return null;
  const rendered = {
    subject: renderTemplate(template.subject, variables),
    body: renderTemplate(template.body, variables),
    channels: String(template.channels || '').split(',').map((value) => value.trim()).filter(Boolean),
  };
  let notificationId = null;
  if (rendered.channels.includes('in_app')) {
    notificationId = createNotification(db, {
      audience: 'admin', type: templateKey, title: rendered.subject, body: rendered.body, link,
    });
  }
  const recipient = email || setting(db, 'notification_admin_email', setting(db, 'store_email', 'hello@broadbasket.qa'));
  queueFromTemplate(db, template, rendered, {
    to: recipient,
    emailEnabled: setting(db, 'notify_email_enabled', '0') === '1',
    templateKey,
  });
  return notificationId;
}

export function notifyCustomer(db, customerId, { templateKey, variables = {}, link = '', email = null }) {
  if (!customerId) return null;
  const account = db.prepare(`
    SELECT ca.*, c.name AS customer_name FROM customer_accounts ca
    JOIN customers c ON c.id = ca.customer_id
    WHERE ca.customer_id = ? AND ca.status = 'active' AND ca.email_verified_at IS NOT NULL
  `).get(customerId);
  if (!account) return null;
  const preferences = ensureCustomerPreferences(db, customerId);
  if (!preferences.in_app && !preferences.email_updates) return null;
  const preferenceKey = CUSTOMER_PREFERENCE[templateKey];
  if (preferenceKey && !preferences[preferenceKey]) return null;
  const settingKey = CUSTOMER_EVENT_SETTINGS[templateKey];
  if (settingKey && setting(db, settingKey, '1') !== '1') return null;
  const template = getTemplate(db, templateKey);
  if (!template || !template.enabled) return null;
  const variablesWithName = { customer_name: account.customer_name, ...variables };
  const rendered = {
    subject: renderTemplate(template.subject, variablesWithName),
    body: renderTemplate(template.body, variablesWithName),
    channels: String(template.channels || '').split(',').map((value) => value.trim()).filter(Boolean),
  };
  let notificationId = null;
  if (preferences.in_app && rendered.channels.includes('in_app')) {
    notificationId = createNotification(db, {
      audience: 'customer', customerId, type: templateKey, title: rendered.subject, body: rendered.body, link,
    });
  }
  queueFromTemplate(db, template, rendered, {
    to: email || account.email,
    emailEnabled: Boolean(preferences.email_updates) && setting(db, 'notify_email_enabled', '0') === '1',
    templateKey,
  });
  return notificationId;
}

export function unreadCount(db, audience, customerId = null) {
  if (audience === 'customer') {
    return db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE audience = 'customer' AND customer_id = ? AND read_at IS NULL").get(customerId).count;
  }
  return db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE audience = 'admin' AND read_at IS NULL").get().count;
}

export function notificationsFor(db, audience, customerId = null, limit = 20) {
  if (audience === 'customer') {
    return db.prepare(`
      SELECT * FROM notifications WHERE audience = 'customer' AND customer_id = ?
      ORDER BY created_at DESC, id DESC LIMIT ?
    `).all(customerId, limit);
  }
  return db.prepare(`
    SELECT * FROM notifications WHERE audience = 'admin' ORDER BY created_at DESC, id DESC LIMIT ?
  `).all(limit);
}

export function serializeNotification(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    link: row.link,
    isRead: Boolean(row.read_at),
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export function serializeTemplate(row) {
  return {
    id: row.id,
    key: row.template_key,
    name: row.name,
    audience: row.audience,
    subject: row.subject,
    body: row.body,
    channels: row.channels.split(',').map((value) => value.trim()).filter(Boolean),
    enabled: Boolean(row.enabled),
    updatedAt: row.updated_at,
  };
}
