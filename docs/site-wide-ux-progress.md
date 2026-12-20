# Ngara Tech Hub — Site-wide UX implementation tracker

This tracker is the working record for the site-wide UX modernisation requested by the owner. Update it as each implementation batch is completed. Do not mark a task complete based on a plan or a source edit alone: record the PR, CI result and any required visual/production verification.

## Guardrails

- Evolve the existing site; do not rebuild it.
- Preserve the approved Ngara Tech Hub brand identity and semantic theme tokens.
- Preserve dark-mode contrast, authentic photography, routes, SEO, Supabase data and policies, M-PESA security, canonical pricing and order rules.
- Printing must retain **Order Online** and **Order via WhatsApp**. Ordinary shop product cards must not gain WhatsApp order buttons.
- Do not deploy or claim production completion until the owner-approved merge/deployment and browser verification are complete.

## Implementation record

| Area | Work / PR | Current status |
|---|---|---|
| Project plan | [PR #294](https://github.com/esaumuchera02-debug/ngaratechhub/pull/294) | Merged — documentation only |
| Shared navigation/accessibility | [PR #295](https://github.com/esaumuchera02-debug/ngaratechhub/pull/295) | Code submitted; CI passed |
| Saved printing cart quotes | [PR #296](https://github.com/esaumuchera02-debug/ngaratechhub/pull/296) | Code + regression tests submitted; CI passed |
| Shop filters | [PR #297](https://github.com/esaumuchera02-debug/ngaratechhub/pull/297) | Code submitted; CI passed |
| Customer sign-in photography | [PR #298](https://github.com/esaumuchera02-debug/ngaratechhub/pull/298) | Code submitted; CI passed; visual preview still required |
| Printing order method labels | [PR #299](https://github.com/esaumuchera02-debug/ngaratechhub/pull/299) | Code submitted; CI passed |
| Customer account mobile tabs | [PR #300](https://github.com/esaumuchera02-debug/ngaratechhub/pull/300) | Code submitted; CI passed; visual preview still required |
| Product quick-view accessibility | [PR #301](https://github.com/esaumuchera02-debug/ngaratechhub/pull/301) | Code submitted; CI passed |\n| Customer account phone-format lookups | [PR #307](https://github.com/esaumuchera02-debug/ngaratechhub/pull/307) | Code submitted; CI lint, tests and production build passed; real account verification still required |\n| Referral code retry safety | [PR #313](https://github.com/esaumuchera02-debug/ngaratechhub/pull/313) | Code submitted; CI lint, tests and production build passed; real referral redemption still requires account verification |
| WhatsApp cart total clarity | [PR #303](https://github.com/esaumuchera02-debug/ngaratechhub/pull/303) | Code submitted; CI lint, tests and production build passed |
| Homepage payment-method accuracy | [PR #304](https://github.com/esaumuchera02-debug/ngaratechhub/pull/304) | Code submitted; CI lint, tests and production build passed |\n| Cart pending-price subtotal clarity | [PR #320](https://github.com/esaumuchera02-debug/ngaratechhub/pull/320) | Code submitted; CI lint, tests and production build passed |\n| Admin print-order theme consistency | [PR #324](https://github.com/esaumuchera02-debug/ngaratechhub/pull/324) | Open; CI running; manual light/dark browser check still required |\n| Checkout step numbering | [PR #321](https://github.com/esaumuchera02-debug/ngaratechhub/pull/321) | Merged; CI failed on whitespace-sensitive assertion. Current test source uses stage-scoped assertions; passing CI confirmation still required |

## Phases and remaining work

### Phase 0 — Baseline audit
- [x] Inspect repository instructions, framework, shared shell, route tree, service pricing source and cart/checkout implementation.
- [x] Identify existing functionality to avoid duplicating: product search suggestions, filters, phone-model finder, product comparison, recently viewed products, quick view, bulk calculator, customer order milestones and admin workspace.
- [ ] Complete browser-based customer journey audit at mobile, tablet and desktop widths.
- [ ] Record any additional critical issues found in the preview.

### Phase 1 — Shared design system and navigation
- [x] Improve accessible cart count announcement and SPA navigation from quick links.
- [x] Refine mobile navigation interaction states using existing tokens.
- [ ] Complete full visual consistency audit across all shared controls, dialogs and forms.
- [ ] Verify light and dark mode visually on all major routes.

### Phase 2 — Homepage and service discovery
- [x] Inspect existing hero, pricing estimator, student shortcut, popular services, featured products, trust highlights and real-work gallery.
- [ ] Review section hierarchy and CTA consistency on mobile and desktop.
- [x] Correct the homepage payment-method claim to match M-PESA online and Cash/Till in-store (PR #304).
- [ ] Check photography, loading/layout shift and service-card pricing against canonical data.

### Phase 3 — Shop and product details
- [x] Improve conflicting phone filter behaviour and invalid price-range feedback.
- [x] Replace custom quick-view overlay with accessible dialog primitives.
- [x] Confirm existing product detail supports model/colour variants, image gallery, zoom, reviews, related products and mobile purchase bar.
- [ ] Verify variant images and cart selections against real catalogue entries in preview.
- [ ] Verify compare dialog and quick-view keyboard behaviour manually.

### Phase 4 — Printing and service ordering
- [x] Refresh old saved configured-print quotes using canonical `quoteOrder()` data; preserve genuine pending fees and dedicated bulk quotes.
- [x] Add A3 saved-cart regression coverage.
- [x] Clarify the printing action as **Order Online** and explain the separate WhatsApp path.
- [ ] Verify all service configurations against canonical prices, including A3, document printing, photocopying, stickers and bulk tiers.
- [ ] Manually reproduce the customer's A3 one-page checkout journey in preview.
- [ ] Verify the full configured specification survives both cart and WhatsApp flows.

### Phase 5 — Cart, checkout and payment feedback
- [x] Refresh stale saved print quotes when the cart is restored.
- [x] Clarify WhatsApp cart subtotal when any item price/specification is pending (PR #303).
- [ ] Audit mixed-cart handling, pending specifications, item editing and order summary.\n- [x] Make the priced-only subtotal explicit when cart lines await confirmation (PR #320; CI passed).\n- [x] Align the three checkout section labels with the progress indicator and add regression coverage (PR #321; initial CI test exposed a whitespace-sensitive assertion; test corrected in commit `42beef2`, awaiting rerun).
- [ ] Verify M-PESA initiating, pending, success, cancellation, failure, timeout and retry feedback.
- [ ] Verify delivery/collection, discount and loyalty breakdown without changing payment rules.

### Phase 6 — Customer account, sign-in and loyalty
- [x] Restore the approved colour sign-in photograph by correcting the opacity/grayscale/overlay styles.
- [x] Move sticky mobile account tabs below the global sticky header.
- [ ] Verify logged-in and logged-out sign-in states on desktop and mobile.
- [ ] Verify order/print progress, invoices, rewards, referral, phone verification and privacy export.\n- [x] Extend loyalty and shop-order phone lookup to common Kenyan number formats to match older records (PR #307; CI passed).\n- [x] Preserve a pending referral code when the application request throws so transient failures do not discard it (PR #313; CI passed).
- [ ] Verify dark-mode contrast throughout the portal.

### Phase 7 — Admin workspace
- [x] Inspect the admin shell, navigation, analytics, notifications, orders, print jobs, POS and privacy panels.
- [ ] Complete mobile/tablet usability review of POS, order management and print-job management.\n- [x] Replace non-brand hardcoded coral/blue print-order accents with existing semantic theme tokens (PR #324; CI pending).
- [ ] Check empty/loading/error states and ensure no admin-only controls appear publicly.
- [ ] Preserve the existing no-logo admin design preference and all role checks.

### Phase 8 — Final quality and regression
- [x] CI lint, tests and production build passed for PRs #295–#300.
- [x] PR #301 CI lint, tests and production build passed.\n- [x] PR #303, #304, #307, #313 and #320 CI lint, tests and production build passed.\n- [ ] PR #321 is merged, but its initial CI run failed on the whitespace-sensitive assertion; verify the updated assertion with a passing CI run.\n- [ ] PR #324 CI and manual admin light/dark visual checks.
- [ ] Run visual browser checks for desktop, tablet and mobile.
- [ ] Run full customer journey regression after the reviewed PRs are integrated.
- [ ] Confirm SEO routes, metadata, sitemap, payment security and admin privacy remain intact.
- [ ] Record the actual deployment result; do not infer it from a merged PR.

## Completion rule

The project is not complete when the PRs are merely opened or CI passes. It is complete only after all planned work is implemented, CI passes, manual responsive/accessibility and checkout checks pass, the approved changes are integrated, and the deployed website is verified.
