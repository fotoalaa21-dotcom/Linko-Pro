# Security Specification — Linkin1 Pro Multi-Tenant SaaS

## 1. Data Invariants
1. **Default Deny**: Any Firestore path outside the explicitly matched paths is denied for both read and write.
2. **Master Admin Identity**: Strictly limited to `request.auth.token.email == 'fotoalaa21@gmail.com' && request.auth.token.email_verified == true`.
3. **Tenant Isolation**: A tenant admin (`ownerUid == request.auth.uid`) can never `get`, `list`, `update`, or `delete` another tenant's `tenants/{tenantId}`, `public_profiles/{slug}`, subcollections (including `inquiries`), or `renewal_requests/{requestId}`.
4. **Immutable Subscription & Domain Fields**: A tenant admin can never modify `plan`, `status`, `expiresAt`, `isVerified`, `customDomain`, `customDomainStatus`, `ownerUid`, `ownerEmail`, `slug`, `trialStartedAt`, `billingNotes`, or `createdAt` on `tenants/{tenantId}` or `public_profiles/{slug}`, nor write to `/custom_domains/{domain}`.
5. **Server-Enforced 7-Day Trial**: Self-created tenants must use `tenantId == request.auth.uid`, `plan == 'trial'`, `status == 'trial'`, `isVerified == false`, `createdAt == request.time`, `trialStartedAt == request.time`, `expiresAt == request.time + duration.value(7, 'd')`, and atomically create `/public_profiles/{slug}` in the same batch (`existsAfter`).
6. **Trial Expiration Enforcement**: Once `status` is not in `['trial', 'active']` or `expiresAt <= request.time`, public visitors cannot read `public_profiles/{slug}` or its subcollections, visitors cannot submit inquiries, and the tenant owner is restricted to read-only access on their dashboard (while still allowed to create a `renewal_requests` document).
7. **PII Isolation**: Public visitors never have read access to `/tenants/{tenantId}` (which stores private `ownerEmail` and `billingNotes`), `/public_profiles/{slug}/inquiries` (which stores customer `senderContact`), nor `list` access on `/public_profiles` or `/custom_domains`.
8. **Immutable Audit Trail**: `/audit_logs/{logId}` is read/create only for Master Admin; updates and deletes are universally denied.
9. **Atomic +1 Analytics Enforcement**: Public visitors may only increment `viewsCount`, `clicksCount`, or `inquiriesCount` on `/public_profiles/{slug}/stats/summary` and `clicks` on active `/public_profiles/{slug}/links/{linkId}` by strictly `+1` while `isProfileActive(slug)` is true.
10. **Bounded Safe Media Storage**: `/public_profiles/{slug}/media/assets` enforces strict size limits (`avatarData <= 70000`, `coverData <= 140000`) and allows only raster image prefixes (`jpeg`/`jpg`/`png`/`webp`), blocking SVG XSS payloads.

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Master Spoof (Unverified Email)**: Authenticated token with `email: "fotoalaa21@gmail.com"` and `email_verified: false` attempts to update `/tenants/uid_victim` (`plan: "enterprise"`).
2. **Self-Upgrade Billing Tamper**: Tenant `uid_a` attempts `update` on `/tenants/uid_a` setting `plan: "enterprise"`, `status: "active"`, `customDomain: "evil.com"`, or extending `expiresAt`.
3. **Trial Duration Spoof**: New user `uid_b` attempts `create` on `/tenants/uid_b` with `expiresAt` set to +365 days instead of `request.time + duration.value(7, 'd')`.
4. **Orphaned Tenant Create**: New user `uid_b` attempts `create` on `/tenants/uid_b` without atomically creating `/public_profiles/{slug}` in the same batch.
5. **Cross-Tenant Read**: Tenant `uid_a` attempts `get` or `list` on `/tenants/uid_victim` or `/public_profiles/victim_slug/inquiries`.
6. **Public PII Scraping**: Unauthenticated visitor attempts `get` on `/tenants/uid_a`, `list` on `/public_profiles`, `list` on `/custom_domains`, or `get/list` on `/public_profiles/slug_a/inquiries`.
7. **Expired Public Bio Read**: Unauthenticated visitor attempts `get` on `/public_profiles/expired_slug` or `create` on `/public_profiles/expired_slug/inquiries/inq1` whose parent tenant has `expiresAt < request.time`.
8. **Expired Tenant Write**: Expired tenant `uid_expired` attempts `create`/`update` on `/public_profiles/expired_slug/links/link1`.
9. **Shadow Field Injection**: Tenant `uid_a` attempts `update` on `/public_profiles/slug_a` injecting ghost field `isAdmin: true`, setting `customDomainStatus: "active"`, or toggling `isVerified: true`.
10. **ID Poisoning / Resource Exhaustion**: Attacker attempts `create` with a 200-char doc ID or a 50KB `bio` or `message` string.
11. **Self-Approved Renewal Request**: Tenant `uid_a` creates `/renewal_requests/req1` with `requestStatus: "approved"` or updates their pending request to `approved`.
12. **Audit Log Tampering**: Even Master Admin attempts `update` or `delete` on `/audit_logs/log1`, or a tenant attempts `read`/`create` on `/audit_logs/log1`.
13. **Analytics Counter Inflation**: Visitor attempts to set `viewsCount: 999999` or `clicks: existing().clicks + 50` on `/public_profiles/slug_a/stats/summary` or `/links/link1`.
14. **SVG XSS Media Injection**: Tenant attempts to store `data:image/svg+xml;base64,...` or >140KB string in `/public_profiles/slug_a/media/assets`.
15. **Inquiry Immutability Tampering**: Tenant `uid_a` attempts to edit `message`, `rating`, or `senderName` of an existing customer inquiry under `/public_profiles/slug_a/inquiries/{id}`.

