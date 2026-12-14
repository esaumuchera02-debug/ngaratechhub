# Ngara Tech Hub — dark-patterns audit

**Audit date:** 14 December 2026  
**Scope:** Source-code review of the public cookie-consent panel, cart, M-PESA checkout, bundle presentation, and customer account preferences. This is a source review, not a completed live usability or legal audit.

## Review results

### Cookie consent — no obvious coercive choice found

- The first-layer panel presents “Reject non-essential” and “Accept all” as adjacent buttons with comparable visual treatment.
- Marketing is off by default and is only enabled when the visitor accepts it or explicitly selects it in preferences.
- Analytics remains off; the customization panel explains that no separate analytics service is currently enabled.
- Essential storage is described as always on and tied to core functionality.
- Visitors can reopen cookie settings through the site's settings control.
- Closing the panel dismisses it for the current page view but does not save a consent preference. The advertising tag remains denied unless marketing consent is granted.

**Follow-up:** Confirm these behaviours in a live browser and ensure the cookie settings link is easy to find on every page.

### Cart and recommendations — no forced add-ons found

- Cart recommendations are presented separately from the customer's selected items.
- Product bundles are presented as optional offers; the bundle component links to the products and invites customers to ask about the bundle.
- The reviewed cart and bundle components do not automatically add recommended products to the cart.

### First-order offer and rewards — opt-in design found

- The 5% first-order discount is labelled optional.
- Email verification is requested only when the customer opts into the discount or chooses to redeem loyalty points.
- Loyalty redemption is a separate unchecked choice.
- The server checks first-order eligibility and available rewards before applying them.

### Delivery charges — disclosed, but checkout summary needs clarity

- Shop pickup is labelled free.
- Delivery is labelled as a separately confirmed fee.
- Before submitting the order, the customer sees that the M-PESA prompt covers products only, that the delivery fee is agreed separately before dispatch, and that the fee is paid to the rider only after agreement.
- A separate acknowledgement checkbox is required for delivery.

**Finding to address:** When a customer selects the first-order discount or loyalty redemption, the pre-payment “Amount to pay now” and the M-PESA button label still use the merchandise subtotal. The server applies the first-order discount and/or validated loyalty redemption to the actual STK amount. This can make the displayed amount misleading even though the server calculation is authoritative.

**Recommended correction:** Show the verified first-order discount in the pre-payment breakdown and calculate the estimated amount accordingly. When loyalty points are selected, label the amount as pending server validation (or clearly identify it as an estimate) until the server returns the exact STK amount. Do not imply the merchandise subtotal is the final payable amount when a discount is being applied.

### Account and marketing choices

- WhatsApp marketing consent is managed separately from transactional order communication.
- The account settings flow allows the customer to review and change their WhatsApp marketing preference.
- The source review did not establish a marketing-email subscription workflow. Do not add an unsubscribe claim unless an actual marketing email programme exists.

## Status

**Partially reviewed — not yet closed.**

No evidence of forced marketing consent, preselected optional add-ons, or hidden delivery fees was found in the reviewed source paths. The pre-payment amount display issue is a concrete transparency defect and should be corrected before this checklist item is marked complete.

## Live verification still required

1. Test cookie consent on a clean browser profile, including reject, accept, customize, close, and reopen.
2. Test checkout with no discount, eligible first-order discount, ineligible first-order discount, loyalty points, and delivery.
3. Confirm recommended products and bundles are never added without an explicit customer action.
4. Review the live site on mobile and desktop for visual prominence, legibility, and equivalent access to reject and accept choices.
