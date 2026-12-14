# Ngara Tech Hub — third-party and asset register

**Snapshot:** 14 December 2026  
**Scope:** Repository source and dependency inspection on `compliance/privacy-trust-accessibility`. This is an engineering inventory, not a substitute for provider contracts, a browser network capture, or proof of title.

## Third-party services and data flows

| Provider / service | Observed implementation | Information that may be disclosed | Consent / control | Verification still needed |
|---|---|---|---|---|
| Supabase / Lovable Cloud | Supabase JS client, Auth, database and Storage; app hosting and asset delivery through Lovable Cloud | Account identifiers, customer contact details, orders, payment references, enquiry and print-job data, uploaded files, logs | Necessary to provide accounts, orders and printing; access controlled by server functions and RLS | Confirm project region, subprocessors, DPA, backups, support access, log retention and cross-border safeguards |
| Lovable managed email | `@lovable.dev/email-js` in `src/lib/email-templates/send-email.ts` | Recipient email, template fields such as customer name, order reference, receipt/payment details and service notifications | Transactional messages only in current template calls | Confirm processing region, retention, DPA, subprocessors and suppression handling |
| Lovable AI Gateway / configured OpenAI model | `src/lib/enquiry-reply.functions.ts` calls the AI gateway only when an admin asks for an enquiry reply draft | Customer name, printing service and enquiry message | Staff-triggered, not automatic; staff must review draft and send it themselves | Confirm gateway/model retention and training settings, DPA and cross-border safeguards; consider redacting customer names before prompt submission |
| Safaricom Daraja / M-PESA | STK Push, payment callback and transaction status verification in `src/lib/mpesa.functions.ts` and `src/routes/api.public.mpesa.callback.ts` | Customer phone, amount, merchant/checkout identifiers and payment result/receipt metadata | Necessary when customer chooses M-PESA | Confirm current Safaricom terms, data location, callback security and retention |
| Google Ads | Google tag `AW-18465702854` in `src/lib/google-tag.ts` | Browser/device identifiers and advertising interaction data | Script is gated on explicit Marketing preference; consent defaults denied | Test browser network requests and cookies in production; confirm Google Ads account settings and tag configuration |
| Google Fonts | Manrope stylesheet loaded from `fonts.googleapis.com` in `src/routes/__root.tsx` | Browser IP and request metadata | Loads as part of page rendering; not controlled by the current cookie toggle | Self-host font files or document the necessary resource basis and provider terms |
| Google Maps | Contact-page map embed from `BUSINESS.mapEmbed` | Browser IP and map request metadata | Now click-to-load; no map iframe request before the visitor selects the control | Verify network requests and Google Maps terms |
| Google Routes API | Server-side delivery route/distance calculation | Delivery origin/destination/address data and route request metadata | Used when delivery quote/distance is requested | Confirm Google Cloud project, API data handling, retention and region |
| WhatsApp | User-selected `wa.me` support and optional WhatsApp marketing links | Phone number and any message text placed in the link | User-initiated support; marketing opt-in is separate and optional | Verify account type, provider terms, marketing opt-out handling and message retention |
| Pexels | Stock photo source IDs and creator names recorded in `src/lib/photos.ts`; media is served through the app asset pipeline | No customer data is intentionally sent to Pexels by the photo references themselves | Stock content licence, not a user consent control | Match every stored image file to its source page and retain download/licence evidence |
| Lovable asset storage / CDN | Asset pointer JSON files in `src/assets/` and `src/assets/stock/` | Asset requests and browser technical metadata | Required for page images | Confirm storage/CDN processor, location, caching and retention |

### Dependency review

Direct dependencies that indicate service integrations include:

- `@supabase/supabase-js`: Supabase database, authentication and storage.
- `@lovable.dev/email-js`: managed transactional email.
- `@lovable.dev/ai-gateway`, `@ai-sdk/openai`, `ai`: admin-triggered AI enquiry drafting.
- `@lovable.dev/webhooks-js`: present in package dependencies; active runtime usage should be confirmed by dependency tracing.
- Google integrations are loaded by URL/API rather than a dedicated Google analytics SDK.

The inspected package manifest did not show dedicated Sentry, PostHog, Microsoft Clarity or Google Analytics SDK dependencies. This is not proof that no tag or provider can be injected by hosting, extensions, tag-manager configuration or production environment settings. Complete the browser network scan against the live site.

## Asset licence register

The repository records stock-photo identifiers and creator names in `src/lib/photos.ts`. The Pexels licence permits free commercial use without attribution, subject to restrictions including no implied endorsement, no resale/redistribution of unaltered files, and no use as a trademark. The licence does not replace verification that the downloaded file actually matches the recorded Pexels source.

| Asset key | Pexels photo ID | Creator recorded in repository |
|---|---:|---|
| heroDesktop | 9550363 | Criiv India |
| heroMobile | 9550363 | Criiv India |
| bulk | 357514 | Pixabay |
| bulkCopy | 9301904 | Mikhail Nilov |
| photocopy | 9301887 | Mikhail Nilov |
| documents | 9052597 | SHVETS production |
| photoPrints | 9219065 | PNW Production |
| envelopes | 190295 | Lum3n |
| certificates | 37012315 | Nacho Gomez |
| letterheads | 8970679 | Leeloo The First |
| posters | 10897656 | Mathilde Langevin |
| brochures | 7648514 | RDNE Stock project |
| campaign | 15904364 | Miguel González |
| corporate | 7598009 | Leeloo The First |
| campaignPosters | 40241484 | Yara Solis Fuentes |
| campaignFlyers | 6565761 | cottonbro studio |
| campaignStickers | 2783837 | Javon Swaby |
| campaignPromo | 9566142 | Ethan Strunk |
| audPrintStudents | 6238045 | Monstera Production |
| audPrintOffice | 3861077 | Andrea Piacquadio |
| audPrintCorporate | 7841477 | RDNE Stock project |
| audPrintPublic | 8475161 | Kampus Production |
| audCopyStudents | 9158721 | Mikhail Nilov |
| audCopyOffice | 3791246 | Andrea Piacquadio |
| audCopyCorporate | 9429549 | Monstera Production |
| audCopyPublic | 7964541 | Felicity Tai |
| bulkReports | 6693647 | Tima Miroshnichenko |
| copyPages | 8512133 | Artem Podrez |
| a3Printing | 9574509 | Not recorded |
| lamination | 8761297 | Not recorded |
| bulkScanning | 9301891 | Mikhail Nilov |

**Owner-supplied / local assets requiring provenance confirmation:** `bottle-label.png`, `branded-merch.png`, `business-cards.png`, `phone-accessories.jpg`, and `shopfront.jpg`. The repository contains asset pointers but no signed ownership/licence release. Confirm these are original business photos/artwork or retain permission from the rights holder.

**Fonts:** Manrope is loaded from Google Fonts and is listed in the official Google Fonts catalogue under the SIL Open Font License 1.1 (Copyright 2018 The Manrope Project Authors). This permits embedding and use with software subject to the OFL conditions; the site does not bundle font files in this repository. If the font is self-hosted or redistributed later, include the full OFL notice with the font files. Official licence: https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt.

## Official reference links

- Pexels licence: https://www.pexels.com/legal-pages/license/
- Google Fonts FAQ: https://developers.google.com/fonts/faq
- Google Ads consent mode: https://developers.google.com/tag-platform/security/guides/consent
- Supabase legal / DPA: https://supabase.com/legal
- Lovable terms and privacy: https://lovable.dev/terms and https://lovable.dev/privacy

## Required sign-off evidence

1. Export a production browser HAR with a clean profile and no consent; repeat after Marketing opt-in and after withdrawal.
2. Obtain processor DPAs, data-region and subprocessors from Supabase/Lovable, Safaricom, Google and any other configured provider.
3. Match all 31 stock assets to source pages and save a licence/source record; confirm provenance for the five local assets.
4. Confirm the configured email provider and the AI Gateway/model retention and training configuration.
5. Approve cross-border transfer safeguards and any required notices.
