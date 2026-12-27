# Roadmap

## Shop loading recovery

- [x] Confirm Cloud status and stop failed catalogue reads appearing as an empty shop
- [x] Verify catalogue failure and retry in the preview and run focused checks (11 tests and build checks passed)
- [ ] Restore real product loading — wake-up authorized and attempted, blocked until workspace Cloud credits are added

## Selected security fixes

- [x] Isolate checkout email request allowances by checkout session instead of recipient email
- [x] Restrict verification emails to an authenticated, verified customer address — tested and selected finding resolved
- [x] Restrict counter receipt emails to the saved sale address — tested and selected finding resolved
- [x] Run focused security tests and checkout browser checks; resolve only the two selected findings

## Current bug-fix pass

- [ ] Fix the admin privacy deletion-preview type error and verify the production typecheck
- [x] Confirm pending walk-in invoices can be paid from Admin → Orders (action already present)
- [ ] Use the verified shop directions link in customer emails and account actions
- [x] Hide the mobile product cart counter when the cart is empty (guard already present)
- [ ] Restrict internal signup and loyalty trigger functions from public API execution

- [x] Fix customer login controls blocked by cookie/floating navigation, restore portal order loading, and verify mobile/desktop sign-in and sign-out

- [ ] M-PESA Daraja sandbox checkout: apply existing order/payment schema, public verified callback, automatic status polling and tests
- [ ] M-PESA sandbox payment test: waiting for Daraja consumer key, consumer secret and passkey; publish callback before testing

- [ ] Match the recording’s moving service-card row, remove the homepage trust strip and What we do section, add selective Popular service badges, and check mobile/desktop themes

- [x] Homepage: confirmed-price shortcuts, local trust details, popular service links, four stocked accessories, cleaner section order
- [x] Homepage: verify shopping, service links, map and mobile/desktop light/dark layouts

- [ ] Recreate the four-step Bulk Printing calculator with configurable KES 3 / double-sided KES 2.50 rates and combined 200-page validation
- [ ] Add consistent selective Popular badges to services and stocked shop products; preserve card layouts and themes
- [ ] Test calculator steps, editing, price examples, cart/WhatsApp and mobile/desktop light/dark modes

- [x] Add a Bulk Scanning service card with its own order page, real scanner photo, sitemap and schema entries (price confirmed on WhatsApp)

- [x] Apply confirmed regular rates to bulk calculators and verify estimates through cart and WhatsApp

- [x] Correct redirecting canonical targets and verify all 26 public pages and custom-domain sitemap
- [x] Publish canonical corrections and verify live custom-domain canonicals, sitemap and robots discovery
- [ ] Submit the live custom-domain sitemap to Google (submission approval declined)

- [x] SEO audit: verify public-page crawlability, metadata, canonical URLs and HTTP status codes
- [x] SEO audit: validate sitemap coverage and crawler rules, improve Shop content and business schema
- [x] SEO audit: run regression checks and report fixes and publishing requirement

- [x] Scroll entrance animations play only once per page visit (items stay visible when scrolling back up)
- [x] Make the homepage "Quality Products / Affordable Pricing / Fast Service / Customer Satisfaction" cards lively
- [x] Use the real shopfront photo on the About Us page (replaced the AI shop-interior strip)
- [x] New prices (B&W 10, docs 10/20), bolder card prices, full ordering window (turnaround, delivery, artwork, design help, tape binding, live summary, Add to Cart)
- [x] Hide Bulk Printing card price, rename Colour Printing → Photo Printing (KES 100), Add to Cart goes to a cart page, Continue Shopping button
- [ ] Owner to supply: designing fee per service, tape binding fee, delivery zone fees
- [x] Replace every AI picture with real photography (Pexels stock + owner's shop photos); hero has phone and computer crops

- [x] Recommend UI/UX improvements (sent; waiting for owner to pick which to build)
- [x] UI round: hide bottom menu on service order pages
- [x] UI round: price list table on Services page
- [x] UI round: "Laminate it too" add-on on printing pages
- [x] UI round: WhatsApp file option first
- [x] UI round: slim cookie notice on phones
- [x] UI round: grouped swipe rows for service cards on phones
- [x] UI round: "Order again" in cart
- [x] SEO: fix homepage/contact/services headings, add link-preview images (verified in browser)
- [ ] Help owner find a custom domain (search availability, present options)
- [x] Clickable shop products with their own pages
- [x] Admin: photo upload, search/filter, overview numbers, WhatsApp reply to enquiries
- [x] Bulk printing/photocopying: per-document pages × copies, 200-page minimum

- [ ] UI: mobile cart badge, added-to-cart feedback and persistent service totals
- [x] UI: finish bulk documents calculator and test the 200-page minimum
- [ ] UI: printing option explanations and student print shortcuts
- [ ] UI: product stock/connector labels, category breadcrumbs and related products
- [ ] UI: real shopfront and interactive location map
- [ ] UI: M-PESA Till 3393370 tap-to-copy helper
