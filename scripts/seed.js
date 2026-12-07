import fs from 'node:fs';
import path from 'node:path';
import { createDatabase } from '../src/database.js';
import { seedDatabase } from '../src/seed.js';

const dbPath = process.env.DB_PATH || path.resolve('data/store.db');
for (const suffix of ['', '-wal', '-shm']) {
  const file = `${dbPath}${suffix}`;
  if (fs.existsSync(file)) fs.unlinkSync(file);
}
fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
const db = createDatabase(dbPath);
seedDatabase(db);
const counts = {
  products: db.prepare('SELECT COUNT(*) AS count FROM products').get().count,
  orders: db.prepare('SELECT COUNT(*) AS count FROM orders').get().count,
  customers: db.prepare('SELECT COUNT(*) AS count FROM customers').get().count,
};
db.close();
console.log(`Database reset at ${dbPath}`);
console.log(counts);
console.log('Owner login: admin@broadbasket.qa / Basket2026!');
