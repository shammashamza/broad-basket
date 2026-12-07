import { registerCatalogRoutes } from './catalog.js';
import { registerSalesRoutes } from './sales.js';
import { registerMarketingRoutes } from './marketing.js';
import { registerSystemRoutes } from './system.js';
import { registerNotificationAdminRoutes } from './notifications.js';
import { ALL_ROLES, MANAGERS, OWNER } from './helpers.js';

/**
 * Registers every admin endpoint, then applies role boundaries centrally.
 * Owners and admins can operate the entire back office; support is limited to
 * order, customer, return, review, and message workflows.
 */
export function registerAdminRoutes(router, db, deps) {
  const firstRouteIndex = router.routes.length;
  registerCatalogRoutes(router, db, deps);
  registerSalesRoutes(router, db, deps);
  registerMarketingRoutes(router, db, deps);
  registerNotificationAdminRoutes(router, db, deps);
  registerSystemRoutes(router, db, deps);

  const routes = router.routes.slice(firstRouteIndex);
  for (const route of routes) {
    const pattern = route.pattern;
    const isRead = route.method === 'GET';
    if (/^\/api\/admin\/staff/.test(pattern)) {
      route.options.roles = isRead ? MANAGERS : OWNER;
    } else if (/^\/api\/admin\/(notification-settings|notification-templates)/.test(pattern)) {
      route.options.roles = isRead ? ALL_ROLES : MANAGERS;
    } else if (/^\/api\/admin\/notifications\/send/.test(pattern)) {
      route.options.roles = MANAGERS;
    } else if (/^\/api\/admin\/email-outbox/.test(pattern)) {
      route.options.roles = isRead ? ALL_ROLES : MANAGERS;
    } else if (/^\/api\/admin\/notifications/.test(pattern)) {
      route.options.roles = ALL_ROLES;
    } else if (/^\/api\/admin\/(settings|shipping|taxes|subscribers|export|audit-logs)/.test(pattern)) {
      route.options.roles = MANAGERS;
    } else if (/^\/api\/admin\/(coupons|banners|pages|media)/.test(pattern)) {
      route.options.roles = isRead ? ALL_ROLES : MANAGERS;
    } else if (/^\/api\/admin\/(products|categories|inventory)/.test(pattern)) {
      route.options.roles = isRead ? ALL_ROLES : MANAGERS;
    } else {
      route.options.roles = ALL_ROLES;
    }
  }
}
