# Linko Pro — Security, Architecture & DevOps Hardening Walkthrough

> **Official Domain:** `https://linko.alaareklam.com`  
> **Parent Store:** `https://alaareklam.com`  
> **Firebase Project:** `alaa-reklam`  
> **Isolated Firestore Database:** `ai-studio-linkin1pro-v2`  
> **Deployment Note:** Live Firebase deployment (`firebase deploy` / `DeployRules`) and `git push` were **intentionally not executed**, per instructions.

---

# Security Summary

1. **Firebase & Hosting Isolation (`.firebaserc`, `firebase.json`, `vercel.json`)**
   - Bound `.firebaserc` (`default: "alaa-reklam"`) and configured `firebase.json` `firestore.database` explicitly to `"ai-studio-linkin1pro-v2"` so rule deploys never overwrite the parent store's `(default)` database.
   - Ordered `/api/**` -> Cloud Run (`serviceId: "linko-pro"`, `region: "europe-west1"`) ahead of the SPA catch-all rewrite in `firebase.json`, and excluded `api/` and `healthz` from `vercel.json`'s catch-all rewrite.

2. **Firestore Security Rules (`firestore.rules`, `firebase-blueprint.json`)**
   - Blocked `'featureOverrides' in incoming()` during tenant self-creation (`/tenants/{tenantId}`) to prevent privilege escalation into paid features.
   - Enforced plan-level `isTenantHideBrandingAllowed(tenantId)` on `public_profiles/{slug}` creation and owner updates (`hideBranding: true` forbidden on create and restricted on update).
   - Restricted `/cards/{cardId}` `allow get` strictly to Master Admin or the card owner (preventing leakage of `ownerUid`, `tenantId`, `notes`, and `batchLabel`), and required `isTenantActive(incoming().tenantId)` + tenant `ownerUid == request.auth.uid` on claim/update.
   - Migrated all optional-field accesses (`email_verified`, `email`, `ownerUid`, `isPublished`, etc.) to `.get(..., default)` and added `resource != null` checks in `renewal_requests`.
   - Enforced `isVerifiedUser()` + `existing().get('ownerUid', '') == request.auth.uid` on tenant reads/updates to prevent post-transfer access by prior owners.
   - Added `https?://` URL protocol validation across `avatarUrl`, `coverUrl`, `contactWebsite`, `BioLink.url`, and `BioService.actionUrl` to block `javascript:` / `data:` / `vbscript:` injection.
   - Synchronized trial expiration bounds with `platform_settings/global.trialDays` in both `firestore.rules` and `saasService.ts`.
   - Added `/tenants/{tenantId}/private/{docId}` (`billing_profile`) for tax/invoice PII and `/domain_requests/{requestId}` for custom domain binding requests.

3. **Backend Hardening (`server.ts`)**
   - Eliminated `X-Forwarded-Host` host-header injection by validating incoming hosts against an explicit allowlist (`isStaticTrustedSubsiteHost` + cached `isVerifiedCustomDomainHost`) before generating `canonical`, `og:url`, `vCard`, or `/api/public/media/:slug/:kind` URLs.
   - Added `Content-Security-Policy` (no `'unsafe-inline'` in production `script-src`), `Strict-Transport-Security` (production), `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Referrer-Policy`, `Permissions-Policy`, strict CORS allowlist (`https://linko.alaareklam.com`, `https://alaareklam.com`), and sliding-window `createRateLimiter` on `/api/public/*`, `/api/geo`, and authenticated write routes.
   - Restricted `POST /api/subsites/event` and `POST /api/subsites/sync-order` to `requireMasterAdmin`.
   - Added `linko.alaareklam.com` and `.alaareklam.com` to `isAllowedPasskeyHost()` (defaulting to `https://linko.alaareklam.com`), and mitigated account/Passkey email enumeration on `POST /api/auth/passkey/login/options` using deterministic synthetic `allowCredentials`.
   - Fixed `/api/master/backup/json` collection name (`'nfc_cards'` -> `'cards'`, plus `'domain_requests'`), fixed `/api/master/system-health` (`platform_settings/global`), fixed `liveMetrics.activeRequests` leak with idempotent cleanup on `'finish'`/`'close'`, bounded `subscriptionStatusCache` (1,000 entries), and enforced Firestore `ownerUid` verification on `/api/v1/saas/renew-subscription` and `/api/subsites/subscription-status`.
   - Added `GET /api/public/cards/:cardId` (PII-free) and `POST /api/cards/activate` (transactional NFC claim verifying ownership, active subscription, and timing-safe optional `activationCode`).
   - Added `GET /healthz` readiness probe.

4. **Frontend, SSO, PII & Domain Cleanup (`master-admin/`, `src/`, HTML, Docker, CI)**
   - Completed `?sso_code=` sign-in handling and `window.history.replaceState` URL scrubbing in `/master-admin/App.tsx`.
   - Removed tax/invoice PII storage from `localStorage` in `BillingPanel.tsx` and persisted to Firestore `/tenants/{tenantId}/private/billing_profile`.
   - Switched NFC portal lookups/claims (`CardActivationPortal.tsx`, `saasService.ts`) to `/api/public/cards/:cardId` and `/api/cards/activate` with optional `activationCode`.
   - Replaced fake `$0` renewal orders for custom domains with `/domain_requests` queue across `Dashboard.tsx`, `SuperAdmin.tsx`, and `saasService.ts`; excluded `linko.alaareklam.com` and `.alaareklam.com` in `resolveSlugFromCustomDomain()`.
   - Unified all canonical/UI branding strings to `linko.alaareklam.com`, removed inline `onload="this.media='all'"` across all 4 HTML entrypoints for strict CSP compatibility, added `<link rel="canonical">` and `og:url` in `index.html`, and removed dead assets (`public/brand-kit.html`, `.apk`, `public/assets/aistudio/`, `android-nfc-hce-prototype/`).
   - Updated `package.json` (`build` bundles `dist/server.cjs` via `esbuild`; `start` launches `NODE_ENV=production node dist/server.cjs`), and added multi-stage `Dockerfile` and `.github/workflows/ci.yml`.

---

## PoC Verification

All checks below were executed directly in `/app/applet` after the final edits:

### 1. TypeScript, Build & Rules Lint
- **`npx tsc --noEmit` (`lint_applet`)**: Passed with `0` errors.
- **`npm run build` (`compile_applet`)**: Succeeded; produced frontend bundle and `dist/server.cjs` (`332K`).
- **`npx eslint firestore.rules`**: Exited `0` (`ESLINT_OK`).
- **Leftover string audit (`grep -rnIE 'linkinpro\.me|linkin1\.me|aistudio|nfc_cards|onload="this\.media|linkin_tax_invoice_v1' ...`)**: Zero matches for deprecated domains, `aistudio`, inline `onload`, or `localStorage` tax drafts; `nfc_cards` appeared only as a UI tab identifier and CSV export filename in `src/components/SuperAdmin.tsx` (no Firestore collection reference).

### 2. Production Server Smoke Test (`PORT=3199 NODE_ENV=production node dist/server.cjs`)
- **`GET /healthz`**:
  - Status: `HTTP/1.1 200 OK`
  - Response headers included:
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: SAMEORIGIN`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
    - `Cross-Origin-Opener-Policy: same-origin-allow-popups`
    - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
    - `Content-Security-Policy` with `script-src 'self' https://apis.google.com https://www.gstatic.com` (no `'unsafe-inline'`)
- **`GET /api/health`**:
  - Status: `HTTP_CODE:200`
  - Body: `{"ok":true,"appName":"Linko pro","brand":"Alaa Reklam","subsiteId":"linkin-pro","mainSiteConfigured":false,"syncKeyConfigured":false}`
- **`GET /api/public/cards/nonexistent-card-id`**:
  - Status: `HTTP_CODE:404`
  - Body: `{"ok":false,"error":"Card not found."}`
- **`X-Forwarded-Host: evil.example` on `GET /`**:
  - Confirmed `NO_EVIL_HOST_REFLECTION` (injected host did not appear in rendered HTML).
