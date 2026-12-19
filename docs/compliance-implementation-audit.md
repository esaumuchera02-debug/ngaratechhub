# Ngara Tech Hub — compliance implementation audit

**Snapshot:** 20 December 2026  
**Repository:** `esaumuchera02-debug/ngaratechhub`  
**Working branch:** `main`  
**Status:** Engineering work substantially advanced; not a legal certification or production sign-off.

## Remaining seven areas — current result

| # | Area | Work completed in this branch | What still prevents a full sign-off |
|---:|---|---|---|
| 1 | Secure data deletion request form and admin workflow | Added authenticated account data-rights form for access, correction, deletion, restriction, objection, portability and consent withdrawal. Added a restricted admin queue with identity-verification status, processing status and internal action notes. Table has RLS enabled and no direct client grants; server functions check the signed-in user or admin role. Access/portability exports now include phone-linked orders, print enquiries, loyalty and referral records, abandoned carts and customer preferences; recovery-token hashes are excluded. Phone-linked referral identifiers are included in the anonymisation RPC. | Apply migrations `0043_privacy_requests.sql` through `0047_privacy_anonymisation_action.sql`, plus `0052_phone_first_privacy_referrals.sql`, after checking the live migration history. Phone-only loyalty, abandoned-cart and preference records remain fail-closed for manual identity review. Identity verification and actual deletion/anonymisation remain controlled admin duties; no automated erasure job or third-party deletion orchestration is claimed. Test with customer and non-admin accounts. |
| 2 | Third-party SDK and data-retention audit | Added `docs/third-party-and-asset-register.md` and `docs/privacy-data-retention-schedule.md`. Inventory includes Supabase/Lovable Cloud, managed email, Lovable AI Gateway/OpenAI, Safaricom Daraja, Google Ads, Google Fonts, Google Maps, Google Routes, WhatsApp and stock-image sources. Privacy notice now discloses admin-triggered AI drafting of enquiry replies. | Provider DPAs, data-region evidence, subprocessor lists, AI retention/training settings, international transfer safeguards and production HAR/network inspection require account/provider access. Proposed retention periods need owner/accountant approval and cleanup jobs. |
| 3 | WCAG contrast, alt text and keyboard audit | Scanned 73 route/component TSX files for native `<img>` tags: 39 image elements had an `alt` attribute; no missing-alt native image was found. Two empty-alt account logos are decorative next to visible brand text. Added product names as alt text in shop search suggestions. Added global `:focus-visible` outlines. Fixed high-contrast text on active admin blue and WhatsApp green controls. | This is not a complete WCAG 2.2 AA audit. CSS background images, SVG accessible names, all custom controls, focus order, zoom/reflow, screen-reader output and reduced-motion behavior need automated and manual testing. |
| 4 | Marketing claims and review authenticity | Removed or softened unsubstantiated claims about fastest response, affordable/fair prices, guaranteed/quick turnaround, reliability, and secure checkout in the homepage, About, bulk-printing, photocopying, shop and product SEO copy. Review submissions now pass through a server function with an email-based rate limit; the verified-buyer flag is set only through the paid-order matching database function. Public direct INSERT privilege is revoked in migration `0044_product_review_server_intake.sql`; public display remains approved-only. | Copy scan covered the principal public sales pages and selected components, not every possible runtime string. Verify the review-verification RPC and approved-review dataset against live paid orders; test moderation and abuse controls after applying migration 0044. |
| 5 | Children's data safeguards | Added adult/parent/guardian declarations to account registration, online M-PESA checkout, enquiries, print requests, product reviews and welcome-offer capture. Minimal timestamps are recorded in account metadata and database columns; no date of birth or identity document is collected. Privacy notice explains the parent/guardian submission approach. | The declaration is self-attested. It does not independently verify the adult's age or parent/guardian relationship. ODPC guidance expects reasonable age/parental-consent verification appropriate to risk. A Kenyan privacy adviser must approve the verification approach and any higher-risk cases. Apply migration `0045_minor_guardian_attestation.sql`. |
| 6 | Business details | Legal pages identify the trading name Ngara Tech Hub and use the configured shop location, phone and email. | No verified registered legal entity name, registration number, business registration certificate or ODPC registration certificate is present in the repository. Do not invent or publish these. Owner must supply the actual documents and confirm whether ODPC registration is required or an exemption applies. |
| 7 | Font/image licences | Added a 31-entry Pexels source-ID/creator register and flagged five local artwork/photo assets whose ownership evidence is not in the repository. Checked the current Pexels licence terms and recorded its restrictions. Verified Manrope is licensed under SIL Open Font License 1.1; Google Fonts is disclosed as externally loaded. | Match each downloaded stock file to its actual Pexels source page and keep licence evidence; confirm the five local assets are business-owned or permissioned; retain the font licence or self-host the font. |

## Other compliance work in this branch

- Privacy, Terms, Refunds and Cookie pages added/updated.
- Cookie banner offers Reject non-essential and Allow marketing, plus a custom Marketing choice and persistent Cookie Settings access. No separate analytics SDK/tag was found in the inspected source; analytics is kept off. Google Ads loads only after Marketing opt-in.
- Google Maps on the Contact page is now click-to-load.
- Delivery checkout states that the delivery fee is excluded from the M-PESA amount and requires acknowledgement that the fee will be agreed before dispatch.
- Enquiry, account, print, checkout and welcome-offer forms link to the privacy information or show purpose-specific notices.
- Access/portability exports search verified email and phone for phone-first records, include abandoned carts and customer preferences, and omit recovery-token hashes. Phone-only print enquiries are also counted in deletion previews but remain outside automated anonymisation.
- Current email templates are transactional/authentication messages; no email-marketing campaign or newsletter was found. Do not add unsubscribe to essential transactional mail. If marketing email is introduced, add one-click unsubscribe and suppression before sending.
- Public native image scan: 73 TSX route/component files; 39 `<img>` elements; 0 missing `alt` attributes; 2 intentionally decorative empty-alt account logos.

## Contrast spot-check (computed from current theme tokens)

| Pair | Approx. contrast |
|---|---:|
| Light theme muted text on light background | 6.44:1 |
| Dark theme muted text on dark background | 7.84:1 |
| Light theme accent text on light background | 10.69:1 |
| Dark theme accent text on dark background | 12.48:1 |
| White text on dark primary (light theme) | 19.40:1 |
| Dark text on light primary (dark theme) | 16.78:1 |
| Dark text on WhatsApp green | 5.15:1 |
| Dark text on admin active blue | 7.68:1 |
| Light focus ring on white | 7.10:1 |
| Dark focus ring on dark background | 8.12:1 |
| White text on dark destructive (updated) | 4.76:1 |
| Light sidebar focus ring on white | 7.10:1 |
| Dark sidebar focus ring on dark background | 8.12:1 |

These are token-level spot checks, not proof that every rendered state meets WCAG. Check custom inline colours, disabled states, overlays, badges, charts, images and hover states in the browser.

## Database migrations that must be applied before deploying these features

Apply in order using the project's approved Supabase migration process / SQL editor, after checking the live migration history so no migration is applied twice:

1. `drizzle/migrations/0043_privacy_requests.sql` — creates the restricted data-subject request table and indexes.
2. `drizzle/migrations/0044_product_review_server_intake.sql` — removes direct public INSERT rights on product reviews; review submissions must use the server-side rate-limit and purchase-verification path.
3. `drizzle/migrations/0045_minor_guardian_attestation.sql` — adds minimal guardian-attestation timestamps to enquiries, orders, reviews and welcome-offer signups.
4. `drizzle/migrations/0046_privacy_data_exports.sql` — adds private export metadata and the non-public `privacy-data-exports` storage bucket.
5. `drizzle/migrations/0047_privacy_anonymisation_action.sql` — creates the restricted anonymisation audit table and the admin-only anonymisation RPC.
6. `drizzle/migrations/0052_phone_first_privacy_referrals.sql` — replaces the email-only anonymisation RPC with a verified-phone-aware version for referral attribution.

Migrations 0046 and 0047 are required for the secure customer data-download and deletion-anonymisation workflows described above. Do not deploy those corresponding UI/server functions until the matching migrations are confirmed in the production database. The repository files alone do not prove that any migration has been applied.

## Owner / legal evidence still required

- Verified legal entity and business registration particulars, plus the exact public-facing business address.
- Annual turnover and employee count, and whether the business is mainly engaged in direct marketing or another non-exempt category, to determine ODPC registration status under the current regulations.
- Actual provider DPAs, processing regions, subprocessors, retention and AI model settings.
- Approved retention periods, with accounting advice on tax and payment records.
- Written confirmation that local images/artwork are owned or licensed.
- Legal review of Terms, Refunds, Privacy, child-data safeguards and the age/guardian verification approach. Section 33 of the Data Protection Act requires parent/guardian consent and appropriate age-verification mechanisms for child data; section 32 places the burden of proving consent on the controller/processor. See https://new.kenyalaw.org/akn/ke/act/2019/24/eng%402022-12-31/source.pdf and ODPC registration guidance at https://www.odpc.go.ke/faqs/.

## Final validation gate

- CI must pass lint, unit tests and production build.
- Apply migrations 0043–0047 and 0052, then verify RLS/privileges in the production Supabase project.
- Test privacy requests as customer, admin and non-admin; confirm customers cannot read admin notes or other users' requests.
- Test review submission, rate limits, paid-order matching, public approval and verified-buyer display.
- Test age/guardian declarations on each form and confirm timestamps are stored.
- Capture production network traffic before consent, after Marketing opt-in, and after withdrawal.
- Run axe/WCAG automated checks plus keyboard-only, screen-reader, 200% zoom/reflow and manual contrast tests.
- Test checkout, M-PESA, delivery fee, account, printing uploads, rewards and admin after deployment.

**Do not merge or describe this as fully compliant until CI, migrations, production tests, provider evidence, owner details and legal review are complete.**
