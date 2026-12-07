# Security & Privacy Controls

## Authentication

- Customer passwords use Node's `scrypt` with a unique 16-byte salt and constant-time comparison.
- Customer accounts cannot sign in until the email address is verified with a six-digit, 15-minute code.
- Verification and reset tokens are stored only as SHA-256 hashes. Raw codes are never stored.
- Password reset codes expire after 30 minutes; completing a reset revokes every customer session.
- Customer sessions are 30-day, HttpOnly, SameSite=Lax cookies. Only a SHA-256 hash of the session token is stored.
- Admin sessions remain separate (`bb_session`) from customer sessions (`bb_customer_session`).
- Login, signup, verification, resend, reset, checkout, contact, review, and order-refresh endpoints are rate-limited by IP.

## Authorization

### Customer

- Account, order, notification, export, and deletion routes require a valid customer session.
- Every order query includes `customer_id = session.customer_id`.
- Public email-based order lookup has been removed; unauthenticated order retrieval returns `401`.
- Checkout requires a verified customer account, so every new order is trackable.

### Admin RBAC

| Role | Notifications | Templates/settings/manual send | Email retry | Catalogue/settings/team |
| --- | --- | --- | --- | --- |
| Owner | Read + mark read | Yes | Yes | Yes |
| Admin | Read + mark read | Yes | Yes | Yes |
| Support | Read + mark read | No | No | No |

Admin route boundaries are applied centrally in `src/admin/routes.js`, not only in the UI. Support can view and mark notifications read but cannot edit triggers, templates, recipients, or send manual notifications.

## CSRF and session protection

- Every customer mutation requires `x-csrf-token`; every admin mutation requires the admin CSRF token.
- Cookies are HttpOnly, SameSite=Lax and optionally `Secure` with `COOKIE_SECURE=1`.
- Password changes and resets revoke other/current sessions.
- The account page can revoke all other customer sessions.
- Authentication responses do not expose password hashes or session token hashes.

## Audit trail

`audit_logs` records:

- Admin sign-in, profile changes, order changes, refunds/cancellations, returns, catalogue and settings changes.
- Customer signup, email verification, login, logout, password reset, profile update, notification-preference update, order view, data export, account deletion, and session revocation.
- Admin notification settings, template changes, manual sends, and email retries.
- Order events are separately recorded in `order_events` and exposed to the owning customer as a public timeline.

## Email and notification security

- Notification templates support only `in_app` and `email` channels.
- No provider credentials are stored in the database. Resend is configured through environment variables.
- Without a provider, email records remain `queued` in `email_outbox`; nothing is silently dropped.
- Local verification/reset code previews are suppressed when `NODE_ENV=production` or a provider is configured.
- Customer notification preferences are enforced server-side for order, delivery, offers, in-app, and email channels.

## GDPR / data rights

- **Access:** `GET /api/store/account/export` downloads profile, addresses, orders, preferences, and notifications as JSON.
- **Rectification:** Profile page and `PATCH /api/store/account`.
- **Restriction/consent:** Marketing opt-in and per-channel notification preferences.
- **Erasure:** `POST /api/store/account/delete` requires the current password, deletes the account, sessions, preferences, addresses, and customer notifications, and anonymises retained order records for accounting.
- **Portability:** JSON export uses a portable structure.
- Privacy notice is a CMS page (`#/page/privacy`) and the account page links to it.

## Data minimisation and retention

- Only the name, email, phone, address, order, and preference data needed to run the store is stored.
- Payment card data is never collected; payments are simulated.
- Demo customer/account data can be removed with `npm run seed`.
- Production retention periods should be added to the privacy policy and enforced by a scheduled deletion job.

## Known limitations

- This is a demonstration store; payments are simulated.
- No real email provider is configured by default. Verification codes are previewed only in local/demo mode.
- SQLite is a single-process store; production deployments need a reverse proxy, backups, and ideally PostgreSQL.
- A production deployment should add email-change verification, MFA for staff, CSP nonces, and a documented retention schedule.
