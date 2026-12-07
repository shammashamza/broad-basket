# Broad Basket

A complete ecommerce storefront and admin portal for a Doha concept store selling **kids’ toys, clothing, and fancy jewellery**. Prices are in **Qatari riyal (QAR)**.

Built as a zero-dependency Node.js application using the built-in `node:http` server and `node:sqlite` driver — no build step, no package install, and no external service required.

## Run it

Requires Node.js **24+** (Node 26 recommended; this project was built and tested on Node 26).

```bash
npm start
```

Then open:

- Storefront: http://127.0.0.1:3000
- Admin portal: http://127.0.0.1:3000/admin

The first start creates `data/store.db` and seeds a complete demo store with **15 products across 3 categories**, 14 orders, customers, reviews, coupons, pages, and messages.

### Demo accounts

| Role | Email | Password | Access |
| --- | --- | --- | --- |
| Owner | `admin@broadbasket.qa` | `Basket2026!` | Everything, including team and settings |
| Admin | `manager@broadbasket.qa` | `Manager2026!` | Everything except team management |
| Support | `support@broadbasket.qa` | `Support2026!` | Orders, customers, returns, reviews, messages, reports |
| Customer | `mariam.alkuwari@example.com` | `Customer2026!` | Order history, tracking, notifications, preferences |

Change or disable these accounts before using the app anywhere real.

New customers sign up with email verification. Verification and password-reset emails are queued in the admin outbox; without `RESEND_API_KEY` the code is previewed locally so the flow remains testable.

## The storefront

- Warm, animated editorial home page with a new hero, category worlds, product edit, promo banners, studio story, reviews, gift concierge, and newsletter.
- **Kids’ Toys**, **Clothing**, and **Fancy Jewellery** collections with their own filters, counts, and product artwork.
- Product pages with image galleries, QAR pricing, stock state, quantity selection, care/shipping accordions, and reviews.
- Persistent basket drawer with complimentary-delivery progress.
- Sticky mobile dock for Home, Shop, Search, Account, and Basket.
- Animated ticker, floating hero cards, scroll reveals, hover states, flying add-to-basket feedback, and reduced-motion support.
- Email-verified customer accounts, secure login, password reset, session revocation, and a signed-in account badge.
- Customer dashboard with order history, live status, tracking timeline, notification inbox, preferences, data export, and account deletion.
- Qatar-first checkout for signed-in customers, with Doha standard/express delivery, GCC and worldwide options, `BROAD10` / `LITTLES50` / `FREESHIP` demo coupons, and cash on delivery.
- Transactional in-app/email notifications for order creation, status changes, dispatch, delivery, cancellation, and refunds.
- Contact form, newsletter signup, CMS pages, and responsive navigation.

## What the admin can manage

- **Dashboard** — net revenue in QAR, orders, customers, average order, sales chart, top products, low stock, recent activity, and tasks.
- **Catalog** — create/edit/archive toys, clothing, and jewellery; pricing, cost, sale price, stock, categories, imagery, tags, SEO, featured status, and performance.
- **Inventory** — stock overview, low/out-of-stock filters, cost value, manual adjustments with reasons, and a complete movement log.
- **Orders** — search/filter, full detail, status/payment/fulfilment changes, tracking, internal notes and timeline, printable invoices, payments, partial/full refunds with optional restock, and cancellation.
- **Returns** — create returns on behalf of customers, approve/reject/receive, and process a refund with automatic restock.
- **Customers** — create customers, profiles, lifetime value, order history, notes, marketing consent, block/unblock, and address book management.
- **Coupons** — percentage, fixed amount, or free-delivery promotions with minimums, usage limits, and scheduling.
- **Content** — storefront banners, CMS pages, and a media library with image uploads.
- **Notifications** — alert inbox, unread bell, trigger and channel settings, editable templates, recipient email, manual in-app/email sends, email outbox, and retry controls.
- **Messages & reviews** — contact inbox, replies stored with the message, review moderation, and studio replies.
- **Marketing** — newsletter subscriber list, status management, and CSV export.
- **Settings** — store identity, QAR currency, checkout toggles, payment methods, announcement bar, hero and story copy, social links, and returns window.
- **Shipping & tax** — delivery methods, country availability, rates, free-delivery thresholds, ETAs, and tax rates.
- **Team & security** — owner/admin/support roles, account creation, password resets, disable accounts, session revocation, and audit logs.
- **Reports & exports** — sales trends, top products/customers, payment mix, status breakdown, inventory valuation, and CSV exports.

## Architecture

```
server.js                 HTTP server bootstrap + graceful shutdown
src/
  app.js                  Request pipeline, auth/CSRF guard, static serving
  database.js             Schema and SQLite setup
  seed.js                 Broad Basket catalogue, orders, customers, and content
  commerce.js             Cart validation, coupons, tax, shipping, order creation
  customer-auth.js        Customer sessions and cookies
  customer-routes.js      Signup, verification, reset, account, order tracking, GDPR
  notifications.js        Templates, customer/admin notifications, preferences
  mailer.js               Resend delivery and email outbox queue
  auth.js                 Sessions, CSRF, roles, audit helper
  auth-routes.js          Login/logout/profile/password
  store-routes.js         Public storefront API
  serializers.js          API response shaping
  admin/                  Admin API modules (catalog, sales, marketing, system)
  http.js                 Router, JSON parsing, static files, rate limiting
  security.js             scrypt password hashing, tokens
  utils.js                Validation and formatting helpers
public/
  index.html              Storefront shell
  store.js                Storefront SPA and animations
  styles.css              Broad Basket design system
  admin/                  Admin portal shell, JS, CSS
  assets/products/        15 generated product illustrations
  assets/editorial/       Hero, story, and promo artwork
tests/                    Node test-runner integration tests
docs/                     API reference, security controls, and UAT validation
```

## Security notes

- Passwords use Node's `scrypt` with a unique salt; session tokens and CSRF tokens are random, and only token hashes are stored.
- Customer accounts require email verification; verification and reset codes are stored as hashes with short expiries.
- Customer and admin sessions are separate HttpOnly, SameSite=Lax cookies. Every mutation requires a per-session CSRF token.
- Order visibility is restricted to the authenticated owner; the old email-only lookup is removed. Checkout requires a verified account.
- Role-based access control is enforced server-side. Support staff cannot change catalog, settings, notification templates, marketing, or team data.
- All SQL uses prepared statements; all product/order/customer text is escaped in the UI before rendering.
- Login, checkout, contact, review, and account endpoints are rate-limited.
- Uploads accept PNG/JPEG/WebP/GIF only, are size-limited, and are served from a dedicated `/uploads` route.
- Prices, stock, discounts, delivery, and tax are recalculated on the server at checkout; the client cannot set totals.
- Account data can be exported and deleted from the customer portal; deletion anonymises retained order records.
- This is a **demo store**: card payments are simulated and no real payment processor is connected.

See [API documentation](docs/API.md), [security & privacy controls](docs/SECURITY.md), [UAT validation](docs/UAT.md), and the [live deployment guide](docs/DEPLOYMENT.md).

## Reset the demo data

```bash
npm run seed
```

This deletes and recreates `data/store.db` with the Broad Basket catalogue.

## Tests

```bash
npm test
```

The integration suite starts the app on an ephemeral port with an in-memory database and exercises customer signup/email verification, password reset, secured checkout, order access, notification generation, admin notification settings/templates/manual sends, RBAC, CSRF, catalog CRUD, coupons, returns, and reporting.

Current result: **21/21 tests passing**.

## Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address. Use `0.0.0.0` to expose on your network |
| `DB_PATH` | `data/store.db` | SQLite database path |
| `TRUST_PROXY` | unset | Set to `1` to trust `X-Forwarded-For` |
| `COOKIE_SECURE` | unset | Set to `1` when serving over HTTPS |
| `RESEND_API_KEY` | unset | Enables real email delivery through Resend |
| `MAIL_FROM` | unset | Verified sender address |
| `NODE_ENV` | unset | Set `production` to suppress local verification-code previews |
| `CUSTOMER_TOKEN_PEPPER` | demo value | Change for production verification/reset hashing |

## Deploying

The app is a single Node process with a local SQLite file and uploads directory. It needs a persistent disk, one long-running instance, HTTPS, `COOKIE_SECURE=1`, `TRUST_PROXY=1`, changed seeded passwords, and backups of `data/` and `uploads/`.

- Render Blueprint: [`render.yaml`](render.yaml)
- Docker/VPS: [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml), [`Caddyfile`](Caddyfile)
- Environment template: [`.env.example`](.env.example)
- Full launch checklist: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

**Vercel/serverless is not compatible as-is** because SQLite and uploads require persistent local storage. PostgreSQL + object storage would be required first.

Before sharing a public URL, remove demo transactions and accounts:

```bash
CONFIRM_LIVE_PREP=1 npm run prepare:live
```

Then change every seeded staff password and configure Resend if customer signup should work in production.
