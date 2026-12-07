import fs from 'node:fs';
import { createDatabase, transaction } from '../src/database.js';

if (process.env.CONFIRM_LIVE_PREP !== '1') {
  console.error('');
  console.error('This removes all demo orders, customers, reviews, messages, subscribers, coupons, and audit history.');
  console.error('Run it only on a database you intend to use for launch, then change the seeded staff passwords.');
  console.error('');
  console.error('  CONFIRM_LIVE_PREP=1 npm run prepare:live');
  console.error('');
  process.exit(1);
}

const dbPath = process.env.DB_PATH || 'data/store.db';
if (!fs.existsSync(dbPath)) {
  console.error(`Database not found: ${dbPath}`);
  process.exit(1);
}

const db = createDatabase(dbPath);
const anyStaff = db.prepare('SELECT COUNT(*) AS count FROM staff').get().count;
if (!anyStaff) {
  console.error('No staff account found. Boot the app once or run npm run seed first.');
  process.exit(1);
}

const before = {
  orders: db.prepare('SELECT COUNT(*) AS count FROM orders').get().count,
  customers: db.prepare('SELECT COUNT(*) AS count FROM customers').get().count,
  reviews: db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count,
};

transaction(db, () => {
  for (const table of [
    'returns', 'refunds', 'payments', 'order_items', 'order_events', 'orders',
    'customer_sessions', 'customer_preferences', 'customer_accounts', 'customer_addresses', 'customers',
    'notifications', 'email_outbox', 'reviews', 'messages', 'subscribers', 'audit_logs', 'inventory_logs', 'sessions',
  ]) {
    db.prepare(`DELETE FROM ${table}`).run();
  }
  db.prepare('DELETE FROM coupons').run();
  const now = new Date().toISOString();
  const insertInventory = db.prepare(`
    INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, staff_id, created_at)
    VALUES (?, ?, ?, 'opening_stock', 'Live launch stock', 1, ?)
  `);
  for (const product of db.prepare('SELECT id, stock FROM products ORDER BY id').all()) {
    insertInventory.run(product.id, product.stock, product.stock, now);
  }
});

db.exec('VACUUM');

const after = {
  orders: db.prepare('SELECT COUNT(*) AS count FROM orders').get().count,
  customers: db.prepare('SELECT COUNT(*) AS count FROM customers').get().count,
  products: db.prepare('SELECT COUNT(*) AS count FROM products').get().count,
  staff: db.prepare('SELECT COUNT(*) AS count FROM staff').get().count,
  templates: db.prepare('SELECT COUNT(*) AS count FROM notification_templates').get().count,
};

console.log('');
console.log('Broad Basket is ready for live catalogue entry.');
console.log(`Database: ${dbPath}`);
console.log(`Removed: ${before.orders} demo orders, ${before.customers} demo customers, ${before.reviews} demo reviews.`);
console.log(`Kept: ${after.products} products, ${after.staff} staff accounts, ${after.templates} notification templates.`);
console.log('');
console.log('Next: sign in to /admin and change all seeded staff passwords before sharing the store URL.');
console.log('');
db.close();
