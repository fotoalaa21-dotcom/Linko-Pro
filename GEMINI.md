# Linko Pro — Permanent Security, Performance & UX Standards

1. **Language & Direction (RTL / LTR)**
   - Respect manual user language choice stored in `localStorage` (`ar` -> RTL, `tr` -> LTR, `en` -> LTR).
   - Detect device language (`navigator.languages` / `navigator.language`) on first visit only.
   - Use CSS logical utilities exclusively (`start-*`, `end-*`, `ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start`, `text-end`).
   - Keep explicit end-aligned chevron indicator inside every native `<select>` (`pe-8`).

2. **Numbers, Currency, Units & Timezone**
   - Strictly Latin digits (`0-9`) everywhere (`toLatinDigits`, `u-nu-latn`, `font-variant-numeric: lining-nums tabular-nums`).
   - Currency symbols always placed **after** the number (`50 $`, `900 ₺`) via `formatAlaaPrice`.
   - Wrap Latin measurements/units/prices inside Arabic copy with `<bdi dir="ltr">`.
   - Strip hidden Unicode BiDi marks via `stripBidiMarks` before persisting to Firestore.
   - Use unified timezone `Europe/Istanbul` for dates, analytics keys, and order/subscription timestamps.

3. **Analytics & Bot Protection**
   - Filter known bots/crawlers/headless browsers (`isLikelyBotVisitor`) before recording Firestore analytics.
   - Deduplicate views and NFC taps within a **30-minute window** via cookie + TTL fallback (`hasRecentAnalyticsSession` / `markAnalyticsSession`) so refreshes do not inflate metrics.
   - Minimize Firestore reads: avoid extra `onSnapshot` listeners or unbounded collection reads.

4. **Mobile, Modals & Accessibility**
   - Keep `MobileKeyboardBar` (`md:hidden`) mounted with Prev / Next / Done controls and field counter, plus automatic `inputMode` / `enterKeyHint`.
   - Keep mobile input font-size `>= 16px` to prevent iOS Safari auto-zoom.
   - Keep `GlobalModalController` mounted for `Escape`, mobile Back button (`popstate`), background scroll lock, and broken image fallback.
   - Support `overflow-x: clip`, `100dvh`, `safe-area-inset-*`, `scroll-padding-top`, `focus-visible`, `prefers-reduced-motion`, and skip-to-main-content link.
   - Apply `loading="lazy"` + `decoding="async"` on below-the-fold images only.

5. **Forms, Toasts & Security**
   - Never persist secrets, API keys, passwords, tokens, card numbers, emails, phones, or national IDs in `sessionStorage` drafts (`saveSafeFormDraft`).
   - Never expose private API keys in frontend bundles; keep `.env.example` limited to `MAIN_SITE_URL=` and `ALAA_SYNC_API_KEY=`.
   - Treat `POST /api/v1/saas/renew-subscription` `HTTP 202` (`status: "pending"`) as awaiting admin approval with zero local auto-activation.
   - Keep `POST /api/subsites/test-ping` honest: success only when `res.ok && json.success === true`.
   - Keep `reportCompressedSize: false` in `vite.config.ts`.

6. **Engineering Workflow & Quality Gates**
   - **Plan sensitive changes first**: Before modifying `firestore.rules`, `server.ts`, billing/subscription flows, auth/passkeys, or multi-tenant data schemas, review the change against `security_spec.md` (default-deny, tenant isolation, immutable billing fields, no PII leakage) and outline the plan clearly.
   - **Simplicity ladder (YAGNI)**: Before adding code or installing a package, check in order: (1) is it needed at all, (2) does it already exist in the codebase, (3) do standard JS/TS, HTML/CSS, or already-installed dependencies cover it—then write the smallest clear change.
   - **Root cause before patching**: Reproduce or trace the exact source of a bug (matching file, line, and data contract) before changing code; avoid speculative workarounds.
   - **Evidence-based security audits**: Report vulnerabilities only with bounded evidence (exact file/line and code path), separate severity from certainty, align findings with Linko Pro's threat model (`security_spec.md` + `server.ts`), and propose minimal fixes.
   - **Minimal, targeted edits**: Make small, focused changes to existing working files instead of rewriting unrelated modules; keep `ARCHITECTURE.md` updated when structural routes, collections, or locked decisions change.
   - **Verify before handoff**: Run typecheck/build verification after meaningful code changes and double-check compliance with RTL/LTR logical CSS, Latin digits (`0-9`), and `Europe/Istanbul` timestamps.
   - **Acceptance gates for large tasks**: For large, multi-file, or high-risk work, split along real boundaries (components, routes, verification), define clear acceptance criteria upfront, and never declare completion until each criterion is proven with an actual check (build, typecheck, test, or direct inspection). Skip this overhead for simple, single-step edits.

7. **UI Polish Checklist (Ordered Passes)**
   - When designing or refining a screen, audit and polish in this order while preserving Linko Pro's brand identity and RTL/LTR rules:
     1. **Spacing**: Consistent rhythm, safe-area padding, and mobile breathing room.
     2. **Color**: Clear visual hierarchy and contrast; avoid generic neon/purple-gradient clutter.
     3. **Icons**: Uniform stroke/style (Lucide), crisp alignment with logical `ms-*`/`me-*`.
     4. **Copy**: Concise, clear AR/TR/EN strings with Latin digits and `<bdi dir="ltr">` around units/prices.
     5. **Typography**: Strong heading-to-body contrast and readable mobile sizing (`>= 16px` on inputs).
     6. **Layout**: Clean mobile-first flow, logical CSS only, zero horizontal overflow (`overflow-x: clip`).
     7. **Details**: Consistent borders, focus-visible rings, select chevrons (`pe-8`), and broken-image fallbacks.
     8. **Motion**: Subtle, purposeful transitions respecting `prefers-reduced-motion`.

