---
description: "Brand assets shipped by the Ngaratechhub design system (logos, icons, illustrations, photography, fonts, videos) with exact import paths. Read before adding any logo, icon, illustration, image, video, or font to the app: use these real assets instead of placeholders, stock photos, or generated images."
---

# Ngaratechhub — Assets

These files are copied into `src/design-system/{slug}/assets/` in this project — never generate, placeholder, or substitute an asset that exists here.

Raw files import directly, e.g. `import logo from "@/design-system/{slug}/assets/logos/logo.svg"`.
R2 pointer files (`.asset.json`) are imported as JSON — use the `url` property, e.g. `import hero from "@/design-system/{slug}/assets/hero.png.asset.json"` then `<img src={hero.url} />`.
The full machine-readable catalog lives in this library's `design-system.json` (`assets` array).

## Images

- `@/design-system/{slug}/assets/bottle-label.png.asset.json` (png, R2 pointer)
- `@/design-system/{slug}/assets/branded-merch.png.asset.json` (png, R2 pointer)
- `@/design-system/{slug}/assets/business-cards.png.asset.json` (png, R2 pointer)
- `@/design-system/{slug}/assets/phone-accessories.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/shopfront.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-copy-corporate.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-copy-office.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-copy-public.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-copy-students.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-print-corporate.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-print-office.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-print-public.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/aud-print-students.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/bulk-printed-reports.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/campaign-flyers.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/campaign-posters-press.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/campaign-promo-rally.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/campaign-stickers.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/copy-printed-pages.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/hero-desktop.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/hero-mobile.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-a3-printing.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-brochures.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-bulk-copy.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-bulk.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-campaign.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-certificates.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-corporate.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-document.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-envelopes.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-lamination.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-letterheads.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-photo-prints.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-photocopy.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/stock/svc-posters.jpg.asset.json` (jpg, R2 pointer)

