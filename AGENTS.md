<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Services
- Service detail content, the only allowed printing prices, and order fees (turnaround, delivery zones, binding, per-service design fee) live in `src/lib/service-details.ts` (keyed by `SHOWCASE` names); unsupplied fees stay `undefined` and render "confirmed on WhatsApp"; `quoteOrder()` is the single pricing calculator; why: one source for cards, the ordering dialog, cart, WhatsApp messages and tests in `src/test/service-details.test.ts`.
- Bulk document editors receive the unit price and pages subtotal from `quoteOrder()`, and turnaround uses `orderQuantity()`; why: document totals and pricing remain consistent across the calculator, cart and WhatsApp.

## Cart
- Reuse `ProductCard` for homepage accessories and the Shop, loading both through `productsQuery`; why: stock, prices and cart actions stay consistent with the public catalogue.
- The `/cart` page is the main cart (Add to Cart navigates there; header cart icon links there); rows come from `src/components/site/CartItems.tsx`, shared with the optional `CartDrawer`; why: one cart layout, and the drawer stays exported for the design system.

## Service pages
- Service cards share `ServicePopularBadge` for selective labels; the homepage service row uses Embla Auto Scroll with pause, touch, focus and reduced-motion support, so motion stays controllable and labels stay consistent.
- Each service card links to `/services/printing/$slug` (slugs in `SERVICE_SLUGS`, `src/lib/services.ts`), which renders the ordering view from `ServiceDetailDialog.tsx` in page mode; why: shareable, SEO-indexable links. New services need a slug and a sitemap entry.

## Legal & consent
- The cookie notice (`src/components/site/CookieConsent.tsx`, mounted in `src/routes/__root.tsx`) reads and writes the visitor's answer only through `src/lib/consent.ts` (localStorage key `nth-cookie-consent`); it links to the `/privacy` and `/cookies` routes, which are also footer links and sitemap entries; why: one consent record, and the policy pages stay discoverable.

## Photos
- Stock photos are CDN asset pointers in `src/assets/stock/` exposed only through `PHOTOS` (with source IDs in `PHOTO_CREDITS`) in `src/lib/photos.ts`; the owner's own shop photos stay as separate pointers in `src/assets/` and are used wherever a page claims to show the shop itself; why: one place to swap images, and stock photos are never presented as the shop.

## Search indexing
- Canonicals, social page URLs, business schema and sitemap entries derive from the primary custom-domain origin in `SITE_URL`; keep robots sitemap discovery aligned with it, because hosting aliases redirect and must not be canonical targets.
- Keep the static public sitemap aligned with content routes and service slugs, omit utility/admin URLs and non-authoritative lastmod dates, and validate coverage in SEO tests; why: all discoverable pages must be represented without misleading freshness claims.
- Public Shop products load through the existing query in the route loader and useSuspenseQuery; why: initial HTML must include the actual public catalogue rather than loading placeholders.
- Use pageHead for public pages and privatePageHead for administration, reusing one business entity ID across LocalBusiness/Organization and Service schema; why: canonical URLs, indexing policy and business identity remain consistent without duplicate entities.

## Ads tag
- The Google Ads tag is in every page head via `src/lib/google-tag.ts` with Consent Mode v2 defaults denied, granted only after cookie consent is "accepted"; why: Google can detect the tag while no ad cookies are set before the visitor agrees.

## Homepage layout stability
- Sections on `/` whose content comes from the database (featured products, reviews) are loaded in the route loader, never only after mount, and public review reads avoid joins anonymous visitors can't access; why: late pop-in pushed the page and caused poor CLS.
