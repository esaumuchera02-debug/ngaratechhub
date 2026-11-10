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

## Cart
- The `/cart` page is the main cart (Add to Cart navigates there; header cart icon links there); rows come from `src/components/site/CartItems.tsx`, shared with the optional `CartDrawer`; why: one cart layout, and the drawer stays exported for the design system.
