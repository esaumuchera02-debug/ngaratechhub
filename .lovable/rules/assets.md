---
description: "Brand assets shipped by the Ngaratechhub design system (logos, icons, illustrations, photography, fonts, videos) with exact import paths. Read before adding any logo, icon, illustration, image, video, or font to the app: use these real assets instead of placeholders, stock photos, or generated images."
---

# Ngaratechhub — Assets

These files are copied into `src/design-system/{slug}/assets/` in this project — never generate, placeholder, or substitute an asset that exists here.

Raw files import directly, e.g. `import logo from "@/design-system/{slug}/assets/logos/logo.svg"`.
R2 pointer files (`.asset.json`) are imported as JSON — use the `url` property, e.g. `import hero from "@/design-system/{slug}/assets/hero.png.asset.json"` then `<img src={hero.url} />`.
The full machine-readable catalog lives in this library's `design-system.json` (`assets` array).

## Images

- `@/design-system/{slug}/assets/accessories.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-copy-corporate.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-copy-office.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-copy-public.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-copy-students.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-print-corporate.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-print-office.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-print-public.jpg` (jpg)
- `@/design-system/{slug}/assets/aud-print-students.jpg` (jpg)
- `@/design-system/{slug}/assets/bottle-label.png.asset.json` (png, R2 pointer)
- `@/design-system/{slug}/assets/branded-merch.png.asset.json` (png, R2 pointer)
- `@/design-system/{slug}/assets/business-cards.png.asset.json` (png, R2 pointer)
- `@/design-system/{slug}/assets/hero.jpg` (jpg)
- `@/design-system/{slug}/assets/phone-accessories.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/printing.jpg` (jpg)
- `@/design-system/{slug}/assets/shop.jpg` (jpg)
- `@/design-system/{slug}/assets/shopfront.jpg.asset.json` (jpg, R2 pointer)
- `@/design-system/{slug}/assets/svc-brochures.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-bulk.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-campaign-flyers.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-campaign-posters.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-campaign-promo.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-campaign-stickers.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-campaign.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-cards.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-colour.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-corporate.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-document.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-photocopy.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-posters.jpg` (jpg)
- `@/design-system/{slug}/assets/svc-stickers.jpg` (jpg)

