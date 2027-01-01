# Linko Pro — Architecture & Reference Map

Compact structural map for Linko Pro (`linko-pro` / `Linkin1 Pro`), complementing `GEMINI.md` (permanent rules) and `security_spec.md` (Firestore security invariants).

## 1. Tech Stack & Runtime
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS 4 (`@tailwindcss/vite`).
- **Backend**: Express 5 (`server.ts`, port `3000`, `npm run dev` via `tsx server.ts`, `npm run start` via `node server.ts`).
- **Database & Auth**: Firebase Auth + Cloud Firestore (`ai-studio-linkin1pro-v2`) with `firebase-admin` on the server and Web SDK in the client.
- **Passkeys**: `@simplewebauthn/browser` + `@simplewebauthn/server`.
- **Media / QR**: `qrcode`, Cloudinary uploads (`src/utils/cloudinaryUpload.ts`), client-side compression (`src/utils/mediaCompression.ts`).
- **Build Optimization**: `vite.config.ts` splits vendor chunks (`vendor-firebase`, `vendor-icons`, `vendor-qr`, `vendor-react`), keeps `reportCompressedSize: false`, and precompresses `dist/assets/*.{js,css}` to `.br` and `.gz`.

## 2. Multi-Page Entry Points (Vite Rollup Inputs)
| Route / Entry | Folder | Purpose |
| --- | --- | --- |
| `/` | `index.html` + `src/` | Landing page, onboarding, auth portal, shared components & utilities |
| `/dashboard/` | `dashboard/` | Tenant admin dashboard (links, services, NFC/QR studio, analytics, billing, inbox) |
| `/public-view/` | `public-view/` | Public smart bio / digital business card renderer |
| `/master-admin/` | `master-admin/` | Master Admin console (tenants, templates, domains, NFC batches, invoices, health) |
| Android prototype | `android-nfc-hce-prototype/` | Standalone Gradle/Kotlin NFC Host Card Emulation prototype |

## 3. Core Source Structure (`src/`)
- **`src/firebase/`**: `config.ts`, `authContext.tsx`, `saasService.ts`.
- **`src/components/`**: Dashboards (`Dashboard.tsx`, `SuperAdmin.tsx`, `PublicProfile.tsx`), onboarding/auth (`LoginPortal.tsx`, `FastOnboardingWizard.tsx`, `TenantOnboarding.tsx`, `PasskeySettingsCard.tsx`), NFC/QR (`NfcStudioPanel.tsx`, `CardActivationPortal.tsx`, `WebNfcConnectButton.tsx`, `SmartShareSection.tsx`), UX controllers (`MobileKeyboardBar.tsx`, `GlobalModalController.tsx`, `ErrorBoundary.tsx`).
- **`src/utils/`**: `i18n.ts`, `uxStandards.ts`, `urlSecurity.ts`, `analyticsGeo.ts`, `mainSiteSync.ts`, `passkeyAuth.ts`, `templatePreview.ts`, `cloudinaryUpload.ts`, `mediaCompression.ts`, `mobileIntegrations.ts`, `pageSettingsStorage.ts`, `smartNav.ts`, `brandName.ts`, `geminiDesignImporter.ts`.

## 4. Firestore Collections & Security Overview
Canonical definitions live in `firebase-blueprint.json` and `firestore.rules` (default deny on unmatched paths).

- **Global / Admin**:
  - `/platform_settings/{settingId}` — get-only public settings & plans; Master Admin write.
  - `/platform_templates/{templateId}` — published templates publicly readable; Master Admin CRUD.
  - `/custom_domains/{domain}` — hostname → slug lookup; Master Admin CRUD.
  - `/audit_logs/{logId}` — append-only immutable trail; Master Admin read/create.
- **Multi-Tenant & Billing**:
  - `/tenants/{tenantId}` — private subscription record isolated by `ownerUid` (immutable billing/domain fields for tenants).
  - `/renewal_requests/{requestId}` — tenant upgrade/renewal requests reviewed by Master Admin (never auto-approved).
  - `/invoices/{invoiceId}` — private billing invoices; Master Admin write, owner/Master read.
  - `/cards/{cardId}` — PII-free pre-printed NFC card registry for batch provisioning and activation.
- **Public Profiles & Subcollections**:
  - `/public_profiles/{slug}` — public bio page (active/unexpired tenant only, zero private billing PII).
  - `links/{linkId}` — smart links (`+1` atomic click increments).
  - `services/{serviceId}` — services & products catalog.
  - `inquiries/{inquiryId}` — customer messages, orders, and reviews (owner/Master read only).
  - `stats/{statId}` — summary counters (`viewsCount`, `clicksCount`, `inquiriesCount`, `vcardCount`, `nfcTapsCount`).
  - `analytics_daily/{dateKey}`, `analytics_sources/{sourceKey}`, `analytics_countries/{countryCode}` — owner/Master read, `+1` visitor increments.
  - `media/{mediaId}` — bounded compressed raster assets (`avatarData <= 70000`, `coverData <= 140000`, no SVG).

## 5. Server API Routes (`server.ts`)
- **Public / Read-only**:
  - `GET /api/health`
  - `GET /api/geo`
  - `GET /api/public/templates` & `GET /api/public/templates/:slug` (+ `OPTIONS`)
  - `GET /api/public/profile/:slug`
  - `GET /api/public/media/:slug/:kind`
  - `GET /api/public/vcard/:slug`
- **WebAuthn Passkeys**:
  - `GET /api/auth/passkey/mine`, `DELETE /api/auth/passkey/mine` (`requireVerifiedUser`)
  - `POST /api/auth/passkey/register/options`, `POST /api/auth/passkey/register/verify` (`requireVerifiedUser`)
  - `POST /api/auth/passkey/login/options`, `POST /api/auth/passkey/login/verify`
- **Alaa Reklam Main Site Sync** (env: `MAIN_SITE_URL`, `ALAA_SYNC_API_KEY`; SSRF & redirect guarded):
  - `GET /api/subsites/status`, `GET /api/master/system-health` (`requireMasterAdmin`)
  - `POST /api/subsites/test-ping`, `POST /api/subsites/heartbeat` (`requireMasterAdmin`)
  - `POST /api/subsites/event`, `POST /api/subsites/sync-order` (`requireVerifiedUser`)
  - `POST /api/v1/saas/renew-subscription` (`requireVerifiedUser` — `HTTP 202` pending approval only)
  - `GET /api/subsites/subscription-status` (`requireVerifiedUser` — 5-minute cached status sync & server-verified auto-activation via Admin SDK)
  - `POST /api/auth/sso-exchange` (rate-limited SSO code verification via Main Site `POST /api/subsites/sso/verify` + Firebase custom token issuance)

## 6. Key Locked Decisions
- **Master Admin identity**: Verified email matching `MASTER_ADMIN_EMAIL` (default `fotoalaa21@gmail.com`) or trusted admin custom claim.
- **Languages & locale**: `ar` (RTL), `tr` (LTR), `en` (LTR); strictly Latin digits (`0-9`); currency after number; timezone `Europe/Istanbul`.
- **Secrets**: Never expose private API keys in frontend bundles; `.env.example` stays limited to `MAIN_SITE_URL=` and `ALAA_SYNC_API_KEY=`.
- **Renewals & ping**: Zero local auto-activation on `HTTP 202`; `test-ping` succeeds only on `res.ok && json.success === true`.
- **No unnecessary external agent frameworks/plugins**: Keep project guidance concise in `GEMINI.md`, `security_spec.md`, and this file.
