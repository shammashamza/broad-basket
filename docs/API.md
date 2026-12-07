# Broad Basket API

The API is a JSON API served by the zero-dependency Node.js application. All customer and admin mutations are same-origin and cookie-based.

## Conventions

- Base URL: `http://127.0.0.1:3000`
- JSON request/response bodies.
- Successful responses: `{ "data": ... }`.
- Errors: `{ "error": { "message": "...", "details": null | { ... } } }`.
- Customer session cookie: `bb_customer_session` (HttpOnly, SameSite=Lax, 30 days).
- Admin session cookie: `bb_session` (HttpOnly, SameSite=Lax).
- Customer mutations require header `x-csrf-token` matching the token returned by signup, login, verify, or `GET /api/store/auth/session`.
- Admin mutations require the same header with the admin CSRF token.
- Rate-limited endpoints return `429` with a retry message.

## Customer authentication

### `POST /api/store/auth/signup`

Creates an unverified account and sends a six-digit verification code.

```json
{
  "name": "Aisha Rahman",
  "email": "aisha@example.com",
  "password": "Aisha2026!",
  "marketingOptIn": true
}
```

Response `201`:

```json
{
  "data": {
    "verificationRequired": true,
    "email": "aisha@example.com",
    "message": "Check your inbox for a six-digit verification code.",
    "verificationPreview": "123456"
  }
}
```

`verificationPreview` is only returned when no email provider is configured and `NODE_ENV` is not `production`. In production, configure Resend and the code is emailed only.

### `POST /api/store/auth/verify-email`

```json
{ "email": "aisha@example.com", "code": "123456" }
```

Verifies the code, sets `bb_customer_session`, and returns the authenticated customer, CSRF token, preferences, and unread notification count. The customer is signed in immediately.

### `POST /api/store/auth/resend-verification`

`{ "email": "aisha@example.com" }`. Rate-limited; returns a new code preview in local demo mode.

### `POST /api/store/auth/login`

`{ "email": "aisha@example.com", "password": "Aisha2026!" }`.

Returns `403` with `error.details.verificationRequired` when the password is correct but the email is unverified. Verified customers receive a session cookie.

### `POST /api/store/auth/logout`

Requires a session and `x-csrf-token`. Clears the customer cookie and revokes the session.

### `GET /api/store/auth/session`

Always returns `200`. `{ "data": { "authenticated": false } }` when anonymous; otherwise returns customer, CSRF, preferences, and unread notifications.

### `POST /api/store/auth/forgot-password`

`{ "email": "aisha@example.com" }`. Always returns a generic message to avoid account enumeration. In local demo mode `resetPreview` is included when an eligible account exists.

### `POST /api/store/auth/reset-password`

```json
{ "email": "aisha@example.com", "code": "123456", "password": "NewAisha2026!" }
```

Verifies the 30-minute reset code, replaces the password hash, marks the email verified, and revokes every customer session.

## Customer account

All routes below require a valid customer session. `PATCH`/`POST` routes also require `x-csrf-token`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/store/account` | Profile, addresses, order history, stats, notifications, preferences |
| `PATCH` | `/api/store/account` | Update name, phone, marketing consent |
| `POST` | `/api/store/account/password` | Change password; revokes other sessions |
| `GET` | `/api/store/account/sessions` | List active session metadata |
| `POST` | `/api/store/account/sessions/revoke-others` | Revoke all other sessions |
| `PATCH` | `/api/store/account/notifications` | Save order/delivery/offers/in-app/email preferences |
| `GET` | `/api/store/account/notifications` | Latest 50 notifications and unread count |
| `POST` | `/api/store/account/notifications/read` | Mark one read (`{id}`) or all (`{all:true}`) |
| `GET` | `/api/store/account/orders/:number` | Own order, items, and public timeline |
| `POST` | `/api/store/account/orders/:number/refresh` | Poll current order/tracking status |
| `GET` | `/api/store/account/export` | Download profile, addresses, orders, preferences, notifications |
| `POST` | `/api/store/account/delete` | Password-confirmed erasure; orders are anonymised |

Order visibility is enforced with `orders.customer_id = session.customer_id`. There is no email-only public order lookup.

## Storefront and checkout

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/store/bootstrap` | Catalogue, categories, settings, approved reviews |
| `GET` | `/api/store/products/:slug` | Product, reviews, related products |
| `POST` | `/api/store/quote` | Cart totals, coupon, shipping options |
| `POST` | `/api/store/checkout` | **Requires a customer session**; order is attached to the account |
| `GET` | `/api/store/orders/:number` | **Requires a customer session**; own orders only |
| `POST` | `/api/store/contact` | Creates a message and an admin notification |
| `POST` | `/api/store/newsletter` | Subscribe/unsubscribe |
| `POST` | `/api/store/reviews` | Pending review + admin notification |

Checkout uses the account name, email, and phone server-side; delivery address remains editable. Card payments are simulated.

## Admin notification API

Admin routes require an admin session. Mutating routes require the admin CSRF token.

| Method | Path | Roles | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/notifications?limit=30&unread=1` | All | Feed, unread count, delivery stats |
| `POST` | `/api/admin/notifications/read` | All | Mark one (`{id}`) or all (`{all:true}`) |
| `GET` | `/api/admin/notification-settings` | All | Trigger, channel, and recipient settings |
| `PUT` | `/api/admin/notification-settings` | Owner/admin | Save triggers, customer global toggles, email channel, admin email |
| `GET` | `/api/admin/notification-templates` | All | List templates |
| `PUT` | `/api/admin/notification-templates/:key` | Owner/admin | Edit subject, body, channels, enabled |
| `GET` | `/api/admin/email-outbox` | All | Last 40 email delivery attempts |
| `POST` | `/api/admin/email-outbox/:id/retry` | Owner/admin | Attempt delivery through the configured provider |
| `POST` | `/api/admin/notifications/send` | Owner/admin | Manual in-app/email notification |

Manual send body:

```json
{
  "audience": "all",
  "email": "",
  "subject": "A little note from Broad Basket",
  "body": "New pieces have landed in the basket.",
  "channels": ["in_app", "email"]
}
```

`audience` is `all`, `subscribed`, or `specific` (then `email` is required). Customer in-app and email preferences are respected.

## Notification events

| Trigger | Audience | Default channels |
| --- | --- | --- |
| `order_created` | Customer | In-app + email |
| `order_status_changed` | Customer | In-app + email |
| `order_shipped` | Customer | In-app + email |
| `order_delivered` | Customer | In-app + email |
| `order_cancelled` | Customer | In-app + email |
| `order_refunded` | Customer | In-app + email |
| `return_status` | Customer | In-app + email |
| `customer_welcome` | Customer | In-app + email |
| `admin_new_order` | Admin | In-app + email |
| `admin_low_stock` | Admin | In-app + email |
| `admin_message` | Admin | In-app + email |
| `admin_review` | Admin | In-app |
| `admin_return` | Admin | In-app + email |
| `admin_account` | Admin | In-app |
| `email_verification` | Customer | Email |
| `password_reset` | Customer | Email |
| `manual_customer` | Customer | Selected by admin |

Placeholders use `{{variable}}`, for example `{{customer_name}}`, `{{order_number}}`, `{{status}}`, `{{tracking_line}}`, `{{order_total}}`, `{{refund_amount}}`, `{{product_name}}`, `{{stock}}`, `{{code}}`.

## Email delivery

- With `RESEND_API_KEY` and `MAIL_FROM`, queued emails are delivered through Resend by the background dispatcher and can be retried from the admin outbox.
- Without a provider, emails are still recorded in `email_outbox` as `queued`; verification/reset codes are shown in the local UI only for demo use.
- Nothing is silently discarded: every attempted email has an outbox record and audit trail.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address |
| `DB_PATH` | `data/store.db` | SQLite file |
| `COOKIE_SECURE` | unset | Set `1` behind HTTPS |
| `TRUST_PROXY` | unset | Set `1` behind a trusted reverse proxy |
| `RESEND_API_KEY` | unset | Enables real email delivery |
| `MAIL_FROM` | unset | Verified sender, e.g. `Broad Basket <hello@broadbasket.qa>` |
| `NODE_ENV` | unset | Set `production` to suppress local code previews |
| `CUSTOMER_TOKEN_PEPPER` | built-in demo value | Change in production for verification/reset token hashing |
