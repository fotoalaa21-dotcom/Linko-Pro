# Linkin Pro — Alaa Reklam Deployment & Portability Guide

This guide documents how to run, connect, and migrate **Linkin Pro (Alaa Reklam)** across environments (AI Studio, Cloud Run, VPS, or custom Node.js hosting) without modifying application code.

---

## 1. Required Server Secrets (Main Site Integration)

Configure these two variables in your server environment (or AI Studio Secrets). They are read **exclusively on the server (`server.ts`)** and are never exposed to the browser:

| Variable | Required | Description |
| --- | --- | --- |
| `MAIN_SITE_URL` | Yes (for sync) | Public HTTPS origin of the main Alaa Reklam site (e.g. `https://alaareklam.com`). Only external `https://` origins are accepted; private/loopback IPs and redirects are blocked. |
| `ALAA_SYNC_API_KEY` | Yes (for sync) | Shared secret sent exclusively via the `x-sync-api-key` HTTP header on server-to-server requests. |

### Main Site Endpoints Used by Server Proxy
All requests originate from `server.ts` using the `x-sync-api-key` header (the Main Site identifies this subsite automatically from the key):
- `POST /api/subsites/test-ping` — Master Admin connectivity test (`{ testOrigin?: "<SUBSITE_URL>" }`)
- `POST /api/subsites/heartbeat` — Master Admin health check (`{ serverOk: boolean, dbOk?: boolean, operationsOk?: boolean }`)
- `POST /api/subsites/event` — Operational event dispatch (`{ type, eventId, title, message }`, zero PII)
- `POST /api/subsites/sync-order` — Order synchronization (`{ subsiteOrderId, subsiteOrigin, subsiteName, currency, notes, customer, items }`)
- `POST /api/v1/saas/renew-subscription` — Submits renewal request (`{ restaurantId, tenantId, ownerUid, plan: "monthly" | "yearly", paymentReference, amount, email }`, returns HTTP `202` pending approval; never auto-activates)
- `GET /api/subsites/subscription-status` — Fetches live subscription approval status (`?tenantId=...`), 5-minute cached, and updates Firestore via Admin SDK when `approved`
- `POST /api/subsites/sso/verify` (exposed to browser as `POST /api/auth/sso-exchange`) — Rate-limited SSO code verification (`{ code, slug?, targetOrigin? }`) returning a signed Firebase custom token

### Subsite Public Catalog & Live Preview Endpoints (Used by Main Site Gallery)
- `GET /api/public/templates` — Public read-only niche templates feed (`id`, `slug`, `name`, `category`, `categoryKey`, `description`, `languages`, `previewUrl: "/site/{slug}"`, `startUrl: "/?template={slug}&action=register"`), optional `?category=` filter.
- `GET /api/public/templates/:slug` — Single niche template lookup.
- `GET /site/:slug` — Clean live template (or tenant) preview page suitable for full-tab viewing and 16:10 iframe scaling.

---

## 2. Optional Environment Variables for Future Migration

By default, the app loads its Firebase configuration from `firebase-applet-config.json`. When migrating to another Firebase project or external hosting, you can override any value via environment variables without editing source files:

### Frontend (Vite build-time / runtime overrides)
```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_DATABASE_ID=
VITE_MASTER_ADMIN_EMAIL=
```

### Backend (Node.js / Express server overrides)
```env
PORT=3000
NODE_ENV=production
APP_URL=
ALAA_SUBSITE_RESTAURANT_ID=
FIREBASE_PROJECT_ID=
FIREBASE_DATABASE_ID=
MASTER_ADMIN_EMAIL=
```

---

## 3. Build & Production Start

```bash
npm install
npm run build
NODE_ENV=production npm start
```

> The server listens on `0.0.0.0:${PORT}` (default `3000`) and serves all multi-page entry points (`/`, `/dashboard/`, `/master-admin/`, `/public-view/`) alongside `/api/*`.

---

## 4. Firestore Security Rules & Backup

1. **Security Rules**: The complete hardened rule set is maintained in `firestore.rules` (synchronized with `firebase-blueprint.json`). Validate locally before deploying:
   ```bash
   npx eslint firestore.rules
   ```
   Deploy only when explicitly ready via Firebase CLI (`firebase deploy --only firestore:rules`) or the AI Studio deployment flow.
2. **JSON Backup & Restore**: Open **Master Admin (`/master-admin/`) -> النسخ الاحتياطي (Backup)** and click **نسخة كاملة JSON (Full JSON Backup)** to download a complete snapshot of settings, templates, subscribers, NFC cards, invoices, and audit logs before any migration.
