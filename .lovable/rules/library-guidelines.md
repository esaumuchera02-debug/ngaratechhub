# Ngaratechhub — Guidelines

## Components

The design system exports these components — import them from `@ws-c360bc7623dc4448977d/6b1d19c8-b7df-4b2b-af4e-b1f160853321` and compose them before building anything from scratch:

`AccordionContent`, `AccordionItem`, `AccordionTrigger`, `Accordion`, `AnnouncementBar`, `AudienceGrid`, `Button`, `CartDrawer`, `CartItemList`, `CartProvider`, `Constants`, `CookieConsent`, `DialogClose`, `DialogContent`, `DialogDescription`, `DialogFooter`, `DialogHeader`, `DialogOverlay`, `DialogPortal`, `DialogTitle`, `DialogTrigger`, `Dialog`, `EnquiryForm`, `FaqSection`, `FeatureList`, `FindUsStrip`, `GoogleAdsTag`, `HowItWorks`, `Input`, `Label`, `Logo`, `MobileActionBar`, `OpenStatus`, `PrintHelper`, `PrintJobBuilder`, `RealWorkGallery`, `ServiceDetailDialog`, `ServiceOrderPage`, `SheetClose`, `SheetContent`, `SheetDescription`, `SheetFooter`, `SheetHeader`, `SheetOverlay`, `SheetPortal`, `SheetTitle`, `SheetTrigger`, `Sheet`, `SiteFooter`, `SiteHeader`, `Textarea`, `ThemeToggle`, `TrustBadges`, `WhatsAppIcon`

Per-component details (import stanzas, props, variants, examples) live in `.lovable/rules/libraries/{slug}/components.md` — on disk, not auto-loaded. Read that file or the component source when the name alone isn't enough.

## Theme Files

The design system's theme is delivered through the following files. The author's original source files carry the full wiring the design system needs — variable declarations, framework-specific directives, provider objects, etc. — and are the canonical import target.

- `@ws-c360bc7623dc4448977d/6b1d19c8-b7df-4b2b-af4e-b1f160853321/styles.css` (source — preferred import)
- `@ws-c360bc7623dc4448977d/6b1d19c8-b7df-4b2b-af4e-b1f160853321/dist/tokens.css` (auto-generated flat list of CSS custom properties — a raw-values fallback only; does NOT carry framework-specific wiring that the source files above provide)

