# Ngara Tech Hub — Site-wide UX modernisation

## Purpose

Improve the complete customer and staff experience across the existing Ngara Tech Hub website. This is an evolutionary upgrade, not a rebuild. Work in small, reviewable phases and preserve the existing TanStack Start/React, Supabase, Lovable Cloud, M-PESA Daraja, SEO and order-management architecture.

## Non-negotiable business and technical constraints

- Preserve the actual Ngara Tech Hub brand palette and existing design tokens. Do not invent or substitute brand colours. Use semantic tokens such as background, foreground, card, primary, brand, muted, border and their foreground counterparts.
- Preserve the existing logo and authentic photography rules. Do not replace owner/shop photography with generated or cartoon imagery. Do not put a logo in the admin interface.
- Preserve dark mode on every public, account, checkout and admin surface. Every button, input, badge, loading state and dialog must maintain readable contrast in both themes.
- Preserve existing routes, canonical URLs, sitemap coverage, metadata, structured data and public indexing rules.
- Preserve database schemas, customer/order records, Supabase policies, M-PESA callback verification, payment polling, payment retry/timeout handling, and checkout security. No schema or payment changes as part of visual-only work.
- Keep printing's two distinct order methods: **Order Online** and **Order via WhatsApp**. Do not show WhatsApp ordering on ordinary shop product cards.
- Keep all displayed printing prices sourced from the existing service pricing source and quoteOrder() calculation. Do not hardcode prices in UI components or invent unconfirmed fees.
- Bulk B&W tiers and other confirmed prices must remain exactly as currently configured in the canonical pricing source. Do not reintroduce removed sticker/A4 copy explanations or obsolete rates.
- Maintain accessible labels, keyboard operation, visible focus, reduced-motion support and useful error/empty/loading states.
- Do not merge directly to main. Use feature branches and PRs; never rewrite published history.

## Existing implementation discovered

- Framework: React 19, TanStack Start/Router, Vite, TypeScript, Tailwind, shadcn/Radix components.
- Shared shell: src/routes/__root.tsx, src/components/site/SiteHeader.tsx and SiteFooter.tsx.
- Homepage: src/routes/index.tsx and shared homepage components.
- Shop: src/routes/shop.tsx, src/routes/shop_.$productId.tsx, ProductCard.tsx, cart state in src/lib/cart.tsx.
- Cart/checkout: src/routes/cart.tsx, CartItems.tsx and MpesaStkCheckout.tsx.
- Printing/services: src/routes/services*.tsx, ServiceDetailDialog.tsx, BulkCalculator.tsx, BulkDocumentEditor.tsx, PrintJobBuilder.tsx, PrintOptionHelp.tsx, service-details.ts and bulk-prices.ts.
- Customer account: src/routes/account.tsx and customer portal functions.
- Admin: authenticated admin routes and Admin* panels.
- Existing motion/reveal and accessibility helpers include reveal-once.ts and haptics.ts.
- AGENTS.md contains project-specific architecture rules. Read and follow it before touching related features.

## Phase 0 — Baseline and audit (no functional changes)

1. Inspect all public routes, account/auth routes and admin sections.
2. Inspect shared header/footer, mobile navigation, theme handling, typography, spacing, card patterns, form controls, buttons, dialogs and status indicators.
3. Review the latest open PRs and avoid duplicating work already in flight.
4. Reproduce current critical journeys in desktop and mobile layouts:
   - Homepage → Shop → product detail → add to cart → cart.
   - Printing service → configure options → live quote → Order Online.
   - Printing service → configure options → Order via WhatsApp.
   - Cart → M-PESA STK request → pending/success/failure/timeout feedback.
   - Sign in/out → customer account → order status, invoices and rewards.
   - Admin → orders, print jobs, POS, enquiries and privacy requests.
5. Record issues with route, viewport, reproduction steps, severity and proposed fix.
6. Establish baseline lint, tests and production build status. Do not claim a check passed unless it was actually run.

## Phase 1 — Shared design system and navigation

- Standardise page containers, spacing scale, heading hierarchy, card surfaces, button sizes, form spacing, border radii and icon alignment using existing semantic tokens.
- Audit shared header/footer, desktop navigation, mobile menu, search, account and cart access.
- Ensure sticky elements do not cover page content, inputs, cookie notices or primary actions.
- Add clear breadcrumbs where they improve orientation on product/service detail pages.
- Make theme switching consistent and verify all semantic foreground/background pairs.
- Respect prefers-reduced-motion and keep transitions short and purposeful.

## Phase 2 — Homepage and service discovery

- Improve the visual hierarchy between Shop and Printing entry points.
- Keep hero content concise and use existing authentic, approved photography.
- Improve service cards, category grouping, service price visibility and calls to action.
- Ensure homepage content that affects layout is loaded in the route loader to avoid layout shift.
- Keep location, opening information, WhatsApp contact and local trust information accurate.
- Do not add promotional claims, ratings or service promises that are not supported by current data.

## Phase 3 — Shop and product discovery

- Improve category navigation, search, sorting and filters where supported by real catalogue data.
- Make product variants/model choices and colour swatches clear and accessible.
- Ensure selecting a variant updates the correct image, price, availability and cart payload.
- Improve product image gallery, zoom/swipe interaction and specification hierarchy.
- Add related/recently viewed items only where data is available and performance remains acceptable.
- Provide immediate add-to-cart feedback and accurate cart count updates.
- Keep shop product cards free of WhatsApp order buttons.

## Phase 4 — Printing and service ordering

- Make the print configuration steps easy to understand on mobile and desktop.
- Keep live calculations derived from quoteOrder() and the canonical service details.
- Make paper size, colour mode, sides, quantity, copies and finishing choices explicit when relevant to a service.
- Keep the document preview useful and responsive without obscuring the form or totals.
- Explain when a specification genuinely requires confirmation; do not block checkout for a service whose required price/specification is already configured.
- Keep Order Online and Order via WhatsApp distinct and preserve the full configured job details in both flows.
- Keep bulk minimums, tier pricing, page × copy calculations and turnaround logic consistent between calculator, cart and WhatsApp summary.
- Add accessible editing and clear validation feedback.

## Phase 5 — Cart, checkout and payment feedback

- Improve cart editing, quantity controls, remove/undo feedback, subtotal and order summary hierarchy.
- Show print specifications in a readable compact summary.
- Make delivery/collection choice and fees clear before payment.
- Clearly distinguish eligible online-checkout items from items that require confirmation, with a useful next action and preserved cart.
- Improve M-PESA progress states: initiating, awaiting phone approval, checking status, paid, cancelled, timed out, failed and still processing.
- Never display a payment as successful until the verified backend status confirms it.
- Preserve idempotency, server-side price validation, callback verification and retry protections.
- Add regression tests for cart totals, print line items and checkout eligibility.

## Phase 6 — Customer account, sign-in and loyalty

- Improve sign-in and sign-out visual consistency, including the approved photographic background in both states.
- Make account sections easy to navigate on mobile.
- Improve order and print-job progress timelines without guessing unknown statuses.
- Improve invoice/receipt access, rewards ledger clarity, referral link actions and phone verification feedback.
- Keep points and referral amounts sourced from the existing business logic; do not invent or alter reward values.
- Keep privacy export and data-request actions clear and accessible.
- Do not expose another customer's orders, payment status, documents or rewards.

## Phase 7 — Admin workspace

- Improve dashboard hierarchy and operational scanability without adding decorative clutter.
- Make order and print-job status, customer details, payment state and next action clear.
- Improve POS layout and responsive behaviour.
- Improve search/filter/table empty states and loading feedback.
- Keep admin-only controls private and never show an Admin label in public navigation.
- Do not change permissions, database policies or payment logic as part of a visual pass.

## Phase 8 — Quality, accessibility and performance

- Test narrow mobile, common phone, tablet and desktop widths.
- Check keyboard navigation, focus order, accessible names, contrast and form errors.
- Verify reduced-motion behaviour and avoid unnecessary animation.
- Check image dimensions/loading, layout shift, route transitions and console errors.
- Run relevant unit tests, lint and production build for each implementation PR.
- Verify canonical URLs, sitemap and metadata are unchanged unless a separately reviewed SEO change is required.
- Run manual regression on the critical customer journeys listed in Phase 0.

## Delivery sequence

Deliver small PRs in this order:
1. Baseline audit and critical checkout/printing blockers.
2. Shared shell, tokens, navigation and responsive foundations.
3. Homepage and service discovery.
4. Shop and product details.
5. Printing order configuration.
6. Cart and checkout feedback.
7. Account, rewards and authentication polish.
8. Admin usability.
9. Accessibility/performance regression and final visual consistency pass.

Each PR must state exactly what changed, what did not change, tests actually run, known limitations and any manual Lovable preview/deployment checks still required. Do not claim that production has been updated until deployment is confirmed.
