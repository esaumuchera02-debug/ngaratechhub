# Ngara Tech Hub — compliance implementation audit

**Audit snapshot:** 14 December 2026  
**Repository:** `esaumuchera02-debug/ngaratechhub`  
**Branch:** `compliance/privacy-trust-accessibility`

This is an implementation record, not a legal certification. Statuses distinguish code changes from items that still require live testing, business-owner facts or qualified Kenyan legal review.

## Twenty-point status

| # | Requirement | Current finding / implementation | Status |
|---:|---|---|---|
| 1 | Privacy policy | Rewritten to describe customer accounts, orders, M-PESA references, printing files, rewards, providers, lawful grounds, retention and data rights. Retention schedule and provider contracts still need owner verification. | Partial |
| 2 | Terms of service | Added `/terms`, including orders, payments, printing, fulfilment, reviews, cancellations and Kenyan governing law. Legal review required. | Added; review |
| 3 | Refund policy | Added `/refunds`, preserving statutory remedies and explaining faulty goods, customised printing and M-PESA refund handling. Actual operational timelines still need owner confirmation. | Added; review |
| 4 | Cookie policy | Updated to describe essential browser storage, Google Ads marketing consent and observed external resources. Full browser/network scan remains outstanding. | Partial |
| 5 | Cookie consent banner | Added separate essential, analytics and marketing preferences, Reject Non-Essential, Accept All, Save choices and persistent Cookie Settings access. Google Ads tag now loads only after marketing opt-in. | Implemented; test |
| 6 | Form consents/notices | Added privacy notices to enquiry, account registration and welcome-offer capture. WhatsApp marketing opt-in is optional and unchecked by default; transactional messages are separate. Audit every remaining form before sign-off. | Partial |
| 7 | Data minimisation | Privacy notice now documents the data categories seen in the app. Full table-by-table and field-by-field minimisation and retention review remains outstanding. | Pending audit |
| 8 | Third-party SDKs | Initial inventory below. Unused package audit, processor contracts, international transfer assessment and complete network scan remain outstanding. | Partial |
| 9 | Dark patterns | Cookie accept/reject options are explicit; discount eligibility is described as optional. Full review of all promotions, cancellation and checkout flows remains outstanding. | Partial |
| 10 | Hidden fees | Delivery is explicitly shown as excluded from the M-PESA product amount. Delivery customers must acknowledge the separate fee and that it will be agreed before dispatch. Test all totals and edge cases. | Implemented; test |
| 11 | Fake reviews | Public review component reads only approved customer review records. The underlying review data and purchase-verification claims have not been independently audited. | Partial |
| 12 | Unsupported claims | No full marketing-copy claim audit has been completed. | Pending audit |
| 13 | Image alt text | Existing components include descriptive alt text in inspected areas; a complete image-by-image audit is outstanding. | Pending audit |
| 14 | Colour contrast | No complete WCAG 2.2 AA automated and manual contrast audit has been run. | Pending audit |
| 15 | Keyboard navigation | New cookie controls have semantic buttons, labels and visible focus styling. Whole-site keyboard and focus-management audit remains outstanding. | Partial |
| 16 | Business details | Verified website contact details, location, phone, email and hours are drawn from the existing business configuration. Legal entity and registration details are not present in the repository and must not be invented. | Partial |
| 17 | Children's data | Privacy notice explains child-data safeguards. No age gate or parental-consent flow has been added because the site does not currently request date of birth or target children. Confirm service audience and legal requirements with counsel. | Review required |
| 18 | Email unsubscribe | Code review found transactional/authentication email templates and a separate optional WhatsApp marketing opt-in, but no email newsletter or marketing email campaign. Do not add unsubscribe links to essential transactional notices. If email marketing is introduced, implement one-click unsubscribe and suppression before sending. | Not applicable to current email flows |
| 19 | Font/image licences | `src/lib/photos.ts` records Pexels source IDs and describes Pexels-licensed stock photography. Google Fonts is externally loaded. Verify current licence terms, font usage and every other asset source. | Partial |
| 20 | Data deletion requests | Privacy notice explains how to contact the business and request rights. A secure structured request intake, verification, admin workflow and audit trail have not yet been implemented. | Outstanding |

## Initial third-party inventory

This list records integrations found in the inspected source files; it is not yet a complete software-bill-of-materials or processor assessment.

| Provider / service | Observed purpose | Source locations | Follow-up |
|---|---|---|---|
| Supabase / Lovable Cloud | Authentication, application database, customer and order records, protected file handling | `src/integrations/supabase/`, server functions | Confirm processor terms, region, backups, retention and access controls |
| Safaricom Daraja / M-PESA | STK Push, payment callbacks and transaction reconciliation | `src/components/site/MpesaStkCheckout.tsx`, `src/routes/api.public.mpesa.callback.ts` | Confirm payment data fields and retention |
| Configured transactional email service | Authentication, order and service emails | `src/lib/email-templates/`, `src/lib/email-templates/send-email.ts` | Confirm provider, region, retention and contractual safeguards |
| Google Ads | Advertising measurement | `src/lib/google-tag.ts` | Tag is now gated on marketing preference; verify with browser network inspection |
| Google Fonts | Typography stylesheet and font files | `src/routes/__root.tsx` | Consider self-hosting to reduce third-party requests |
| Google Maps | Embedded map on contact page | `src/lib/business.ts`, `src/routes/contact.tsx` | Consider click-to-load consent-aware map |
| WhatsApp | Customer-initiated support links and separately opted-in marketing messages | `src/lib/business.ts`, `src/lib/customer-whatsapp-consent.functions.ts` | Verify opt-out and provider terms |
| Pexels CDN | Stock photography | `src/lib/photos.ts`, `src/assets/stock/` | Verify licence records for every asset |
| Google Routes API | Delivery route/distance calculation, where enabled | Delivery server integration | Confirm request fields, billing and retention |

## Items requiring owner confirmation

- Registered legal entity name and any business registration details that should be published.
- Whether Ngara Tech Hub is required to register with ODPC for the actual processing activities and any applicable exemption.
- Actual retention periods for order, tax, payment, customer-account, printing-file and enquiry records.
- Confirmed refund processing expectations and return logistics.
- Current email provider and data-processing agreement.
- Whether any analytics provider other than the Google Ads tag is enabled in production.
- Whether children are likely to use any service that collects personal data.

## Validation still required

- Run lint, tests and production build in CI.
- Verify route generation for `/terms` and `/refunds`.
- Test fresh visitor, legacy accepted/declined consent, reject, accept, custom preferences, withdrawal and browser storage failure.
- Inspect network requests before and after marketing consent.
- Verify delivery acknowledgement and final amount in M-PESA STK.
- Complete WCAG 2.2 AA automated and manual checks.
- Test the live checkout, customer account, printing order, rewards and admin workflows after deployment.

**Do not mark this audit complete until the outstanding rows have been implemented or formally documented as not applicable, and the required tests have passed.**
