import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerAuthRoutes } from './auth-routes.js';
import { registerStoreRoutes } from './store-routes.js';
import { registerCustomerRoutes } from './customer-routes.js';
import { registerAdminRoutes } from './admin/routes.js';
import { getSession } from './auth.js';
import { RateLimiter, Router, readJson, sendError, sendJson, serveStatic, setSecurityHeaders } from './http.js';
import { HttpError } from './utils.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function requestIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const forwarding = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (forwarding) return forwarding;
  }
  return req.socket.remoteAddress ?? '';
}

export function createApp({
  db,
  publicDir = path.join(ROOT, 'public'),
  uploadsDir = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(ROOT, 'uploads'),
} = {}) {
  const router = new Router();
  const limiter = new RateLimiter();
  const dependencies = { db, limiter, uploadsDir, publicDir };

  registerAuthRoutes(router, db, dependencies);
  registerStoreRoutes(router, db, dependencies);
  registerCustomerRoutes(router, db, dependencies);
  registerAdminRoutes(router, db, dependencies);

  const cleanupTimer = setInterval(() => limiter.cleanup(), 10 * 60 * 1000);
  cleanupTimer.unref();

  const server = http.createServer(async (req, res) => {
    setSecurityHeaders(res);
    const startedAt = Date.now();
    let pathname = '/';
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      pathname = url.pathname;
      req.query = url.searchParams;

      if (pathname === '/health' && req.method === 'GET') {
        return sendJson(res, 200, { status: 'ok', time: new Date().toISOString(), uptime: process.uptime() });
      }

      const match = router.match(req.method ?? 'GET', pathname);
      if (!match) {
        if (serveStatic(req, res, { publicDir, uploadsDir, pathname })) return;
        if (pathname.startsWith('/api/')) {
          return sendError(res, 404, 'Endpoint not found.');
        }
        return sendError(res, 404, 'Not found.');
      }

      const { route, params } = match;
      const isAdminApi = pathname.startsWith('/api/admin');
      let session = null;
      if (isAdminApi && route.options.auth !== false) {
        session = getSession(db, req);
        if (!session) {
          res.setHeader('Set-Cookie', 'll_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
          return sendError(res, 401, 'Your session has expired. Please sign in again.');
        }
        if (route.options.roles && !route.options.roles.includes(session.staff.role)) {
          return sendError(res, 403, 'You do not have permission to perform this action.');
        }
        if (!['GET', 'HEAD'].includes(req.method) && req.headers['x-csrf-token'] !== session.csrf) {
          return sendError(res, 403, 'Security token mismatch. Refresh the page and try again.');
        }
      }

      let body = {};
      if (!['GET', 'HEAD'].includes(req.method)) {
        body = await readJson(req, route.options.bodyLimit ?? 1024 * 1024);
      }
      const query = Object.fromEntries(url.searchParams.entries());
      const ctx = {
        req,
        res,
        url,
        params,
        query,
        body,
        db,
        session,
        staff: session?.staff ?? null,
        ip: requestIp(req),
        uploadsDir,
        limiter,
      };
      const result = await route.handler(ctx);
      if (res.writableEnded) return;
      if (result === undefined || result === null) {
        res.writeHead(204);
        return res.end();
      }
      let status = 200;
      let payload = result;
      if (Number.isInteger(result.status) && result.status >= 100 && result.data !== undefined) {
        status = result.status;
        payload = { data: result.data };
      }
      sendJson(res, status, payload);
    } catch (error) {
      if (!(error instanceof HttpError)) {
        console.error(`[${new Date().toISOString()}] ${req.method} ${pathname} failed in ${Date.now() - startedAt}ms`);
        console.error(error);
      }
      if (res.writableEnded) return;
      if (error instanceof HttpError) {
        return sendError(res, error.status, error.message, error.details);
      }
      sendError(res, 500, 'Something went wrong on our end. Please try again.');
    }
  });

  server.on('close', () => clearInterval(cleanupTimer));
  return server;
}
