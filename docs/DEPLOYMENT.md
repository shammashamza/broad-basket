# Broad Basket — Live Deployment

Broad Basket is a **single Node.js process with a SQLite database and local uploads directory**. Live hosting therefore needs:

1. Node.js **24+**
2. A **persistent disk** mounted into the service
3. One long-running instance — not a serverless/ephemeral filesystem
4. HTTPS in front of the app (`COOKIE_SECURE=1`)

> **Vercel is not suitable as-is.** Vercel functions do not provide this app's long-lived local SQLite/upload storage. Deploying there requires migrating the database to PostgreSQL and uploads to object storage, which is a separate architecture change.

Recommended paths:

- **Render Starter + persistent disk** — easiest managed deployment.
- **Ubuntu VPS + Docker Compose + Caddy** — lowest monthly cost and full control.
- **Railway/Fly.io** — use the included Dockerfile with a volume mounted at `/app/data` and `/app/uploads`.

---

## Option A — Render, step by step

### 1. Push the project to GitHub

From this project folder:

```bash
git init
git add .
git commit -m "Broad Basket production release"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/broad-basket.git
git push -u origin main
```

`data/`, `uploads/`, and screenshots are ignored by `.gitignore`; the deployed app will create its own database and uploads on the render disk.

### 2. Create the Blueprint

1. Sign in to Render.
2. **New → Blueprint**.
3. Connect the GitHub repository.
4. Render reads [`render.yaml`](../render.yaml) and creates:
   - Web service `broad-basket`
   - Starter plan (required for a persistent disk)
   - 1 GB disk at `/var/data`
   - Health check `/health`
5. Choose the **Frankfurt** region if it is closest to Qatar.
6. Apply the Blueprint and wait for the first deploy.

The first boot seeds the full demo store. That is expected; you will clean it in step 4.

### 3. Add production environment variables

In Render → service → **Environment**, set:

| Variable | Value |
| --- | --- |
| `NODE_VERSION` | `24.11.0` |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `DB_PATH` | `/var/data/store.db` |
| `UPLOADS_DIR` | `/var/data/uploads` |
| `COOKIE_SECURE` | `1` |
| `TRUST_PROXY` | `1` |
| `CUSTOMER_TOKEN_PEPPER` | long random secret (Render can generate it) |
| `RESEND_API_KEY` | from Resend (see step 6) |
| `MAIL_FROM` | `Broad Basket <hello@your-domain.com>` |

Do not set `PORT`; Render injects it.

Redeploy after saving variables.

### 4. Remove demo orders/customers before launch

Open the Render **Shell** for the service and run:

```bash
CONFIRM_LIVE_PREP=1 npm run prepare:live
```

This keeps the 15 products, settings, pages, staff accounts, and notification templates. It removes:

- Demo orders, payments, refunds, returns, order events
- Demo customers and customer accounts
- Demo reviews, messages, subscribers, coupons
- Demo notifications, email outbox, audit history
- Demo inventory movements (replaced with a clean opening-stock record)

If you want to keep demo data in a staging environment, skip this step there.

### 5. Secure the staff accounts

Open:

```text
https://your-service.onrender.com/admin
```

Sign in as the owner:

```text
admin@broadbasket.qa
Basket2026!
```

Then:

1. **Team & access** → change the owner password first.
2. Change or disable the `manager@broadbasket.qa` and `support@broadbasket.qa` demo accounts.
3. Create a real owner/admin account with your own email.
4. Never leave `Basket2026!` or `Customer2026!` active on a public store.

The demo customer account is removed by `prepare:live`.

### 6. Configure real email (required for customer signup)

Without an email provider, production signup cannot complete verification. The app intentionally suppresses local verification-code previews when `NODE_ENV=production`.

1. Create a [Resend](https://resend.com) account.
2. Add and verify your sending domain.
3. Add the SPF and DKIM DNS records Resend gives you.
4. Create an API key.
5. In Render, set:
   - `RESEND_API_KEY`
   - `MAIL_FROM` — must use the verified domain, e.g. `Broad Basket <hello@broadbasket.qa>`
6. Redeploy.
7. In **Admin → Notifications → Delivery settings**:
   - Set the admin notification email.
   - Enable **Email channel** if you want admin notification emails.
8. Test:
   - Customer signup → real verification email arrives.
   - Forgot password → reset email arrives.
   - Admin → email outbox shows `sent`.

Every email attempt is recorded in the admin outbox, including failures.

### 7. Custom domain and HTTPS

1. Render → service → **Settings → Custom Domains → Add**.
2. Enter e.g. `shop.your-domain.com`.
3. Create the DNS `CNAME` record Render shows.
4. Wait for Render to issue the TLS certificate.
5. Verify `https://shop.your-domain.com` and `https://shop.your-domain.com/admin`.
6. Keep `COOKIE_SECURE=1` and `TRUST_PROXY=1`.

Optional: redirect the root domain to `shop.` at your DNS provider.

### 8. Payments

**The included card checkout is simulated.** It creates orders and payments for the demo workflow, but it does not charge cards. Before accepting real money you must integrate a payment gateway (Stripe, Tap Payments, QPay, etc.) and handle webhooks, refunds, and 3-D Secure. Cash-on-delivery orders can be managed now, but are still not a card-processing integration.

### 9. Backups

Render persistent disks need an explicit backup strategy. Before launch:

- Enable the backup/snapshot option available on your Render plan, or schedule a cron job that copies the SQLite file and uploads directory to external storage.
- Test a restore into a separate service.
- Keep at least daily backups outside the hosting account.

For SQLite, use the `sqlite3 .backup` command rather than copying a live WAL database file while the app is writing.

### 10. Launch validation

Run through this list:

- [ ] `https://your-domain.com` loads over HTTPS
- [ ] `http://` redirects to `https://`
- [ ] `/health` returns `200`
- [ ] `/admin` loads and owner password is changed
- [ ] Demo customer/order data is removed
- [ ] Products, prices, stock, images, and categories are correct
- [ ] Shipping rates, delivery countries, and returns policy are correct
- [ ] Customer signup sends a real verification email
- [ ] Reset password sends a real email
- [ ] Customer login shows only that customer's orders
- [ ] Checkout is blocked for signed-out users
- [ ] A test order appears in admin
- [ ] Admin status/tracking change reaches the customer timeline/notifications
- [ ] Admin notification bell and manual send work
- [ ] Backups are configured and restore-tested

---

## Option B — Ubuntu VPS with Docker + Caddy

Use this if you want a fixed monthly VPS (Hetzner, DigitalOcean, Vultr, etc.).

### 1. Server prerequisites

- Ubuntu 24.04
- 2 GB RAM minimum
- Docker Engine + Compose plugin
- DNS `A` record for `shop.your-domain.com` → server IP
- Ports **80** and **443** open

### 2. Upload the project

```bash
git clone https://github.com/YOUR_ACCOUNT/broad-basket.git
cd broad-basket
cp .env.example .env
```

Edit `.env`:

```dotenv
DOMAIN=shop.your-domain.com
DB_PATH=/app/data/store.db
UPLOADS_DIR=/app/uploads
HOST=0.0.0.0
COOKIE_SECURE=1
TRUST_PROXY=1
NODE_ENV=production
CUSTOMER_TOKEN_PEPPER=<long-random-value>
RESEND_API_KEY=<key>
MAIL_FROM=Broad Basket <hello@your-domain.com>
```

Generate a secret:

```bash
openssl rand -base64 48
```

### 3. Start

```bash
docker compose up -d --build
docker compose logs -f app
```

Caddy obtains the HTTPS certificate automatically. The app is not published on port 3000; only Caddy exposes 80/443.

### 4. Clean demo data and secure accounts

```bash
docker compose exec app sh -lc 'CONFIRM_LIVE_PREP=1 npm run prepare:live'
```

Then open `https://shop.your-domain.com/admin` and change all seeded staff passwords.

### 5. Backups

```bash
mkdir -p backups
docker compose exec -T app sqlite3 /app/data/store.db ".backup '/tmp/store.db'"
docker compose cp app:/tmp/store.db "backups/store-$(date +%F-%H%M).db"
docker compose exec -T app sh -lc 'rm -f /tmp/store.db'
```

Back up uploads separately:

```bash
mkdir -p "backups/uploads-$(date +%F)"
docker compose cp app:/app/uploads/. "backups/uploads-$(date +%F)/"
tar czf "backups/uploads-$(date +%F).tgz" -C "backups/uploads-$(date +%F)" .
rm -rf "backups/uploads-$(date +%F)"
```

Store backups off the VPS. Test restoring into a staging instance before relying on them.

### 6. Updates

```bash
git pull
docker compose up -d --build
```

SQLite migrations run automatically on startup. Take a backup first.

---

## Environment reference

| Variable | Production value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Suppresses local verification-code previews |
| `HOST` | `0.0.0.0` | Required inside containers/Render |
| `PORT` | provider default | Render/Railway inject this |
| `DB_PATH` | `/var/data/store.db` or `/app/data/store.db` | Must be on persistent disk |
| `UPLOADS_DIR` | `/var/data/uploads` or `/app/uploads` | Must be on persistent disk |
| `COOKIE_SECURE` | `1` | Requires HTTPS |
| `TRUST_PROXY` | `1` | Behind Render/Caddy |
| `CUSTOMER_TOKEN_PEPPER` | random secret | Change from demo value |
| `RESEND_API_KEY` | secret | Real email delivery |
| `MAIL_FROM` | verified sender | Domain must be verified at Resend |

## Why a persistent disk is mandatory

A Broad Basket store contains:

- `data/store.db` — customers, orders, products, notifications
- `uploads/` — media uploaded from the admin portal

If either is on ephemeral storage, a deploy or restart can erase live customer accounts and orders. Both paths are configurable specifically so Render/Railway/Fly volumes and VPS volumes can hold them.

## Scaling and long-term architecture

This release is intentionally a single-instance SQLite app:

- Do **not** run multiple replicas against the same SQLite file.
- Do **not** use a serverless filesystem.
- Do **not** put the database behind a load-balanced service.

When order volume outgrows one instance, migrate to PostgreSQL and object storage (S3/R2), then the app can run multiple replicas. The customer/notification APIs are already separated from the persistence layer, which makes that migration manageable.
