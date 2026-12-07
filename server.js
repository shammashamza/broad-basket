import { createDatabase } from './src/database.js';
import { seedDatabase } from './src/seed.js';
import { createApp } from './src/app.js';
import { startMailer } from './src/mailer.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const dbPath = process.env.DB_PATH || 'data/store.db';

const db = createDatabase(dbPath);
const seeded = seedDatabase(db);
const server = createApp({ db });
const mailer = startMailer(db);

server.listen(port, host, () => {
  const url = `http://${host}:${port}`;
  console.log('');
  console.log('  Broad Basket');
  console.log(`  Storefront:  ${url}`);
  console.log(`  Admin:       ${url}/admin`);
  console.log('');
  if (seeded) {
    console.log('  Demo owner login');
    console.log('    Email:     admin@broadbasket.qa');
    console.log('    Password:  Basket2026!');
    console.log('');
  }
  console.log('  Press Ctrl+C to stop.');
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Start with a different port, e.g. PORT=3001 npm start.`);
    process.exit(1);
  }
  throw error;
});

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log(`\n${signal} received — shutting down.`);
  if (mailer) clearInterval(mailer);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
