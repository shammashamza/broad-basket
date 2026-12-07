import { nowIso } from './utils.js';

export function emailDeliveryConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export function queueEmail(db, { to, subject, body, templateKey = '' }) {
  const result = db.prepare(`
    INSERT INTO email_outbox (to_email, subject, body, template_key, status, provider, created_at)
    VALUES (?, ?, ?, ?, 'queued', ?, ?)
  `).run(to, subject, body, templateKey, emailDeliveryConfigured() ? 'resend' : 'outbox', nowIso());
  return Number(result.lastInsertRowid);
}

export async function deliverEmail(db, id) {
  const row = db.prepare('SELECT * FROM email_outbox WHERE id = ?').get(id);
  if (!row || row.status === 'sent') return Boolean(row);
  if (!emailDeliveryConfigured()) return false;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [row.to_email],
        subject: row.subject,
        text: row.body,
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Resend ${response.status}: ${detail.slice(0, 300)}`);
    }
    db.prepare("UPDATE email_outbox SET status = 'sent', provider = 'resend', sent_at = ?, error = '' WHERE id = ?").run(nowIso(), id);
    return true;
  } catch (error) {
    db.prepare("UPDATE email_outbox SET status = 'failed', error = ? WHERE id = ?").run(String(error.message).slice(0, 500), id);
    return false;
  }
}

export async function deliverQueued(db, limit = 10) {
  if (!emailDeliveryConfigured()) return 0;
  const rows = db.prepare("SELECT id FROM email_outbox WHERE status = 'queued' ORDER BY id LIMIT ?").all(limit);
  for (const row of rows) await deliverEmail(db, row.id);
  return rows.length;
}

export function startMailer(db) {
  if (!emailDeliveryConfigured()) return null;
  const timer = setInterval(() => {
    deliverQueued(db).catch((error) => console.error('Email delivery error:', error.message));
  }, 30000);
  timer.unref?.();
  return timer;
}
