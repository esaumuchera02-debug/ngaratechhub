/**
 * Online printing promotion: 10% off eligible retail marketing print services,
 * capped at KES 500 per order. Bulk/document production rates remain unchanged.
 * This is a display helper only; the server independently applies the same allowlist.
 */
export const ONLINE_PRINTING_DISCOUNT_RATE = 0.10;
export const ONLINE_PRINTING_DISCOUNT_CAP_KES = 500;

export const ONLINE_PRINTING_ELIGIBLE_SERVICES = new Set([
  "Business Cards",
  "Posters & Flyers",
  "Stickers & Product Labels",
  "Water Bottle Labels",
  "Banners",
  "Certificates",
  "Letterheads",
]);

export function isOnlinePrintingDiscountEligible(serviceKey: string | null | undefined): boolean {
  return !!serviceKey && ONLINE_PRINTING_ELIGIBLE_SERVICES.has(serviceKey);
}

export function onlinePrintingDiscountForAmount(serviceKey: string | null | undefined, amountKes: number): number {
  if (!isOnlinePrintingDiscountEligible(serviceKey) || !Number.isFinite(amountKes) || amountKes <= 0) return 0;
  return Math.min(ONLINE_PRINTING_DISCOUNT_CAP_KES, Math.round(amountKes * ONLINE_PRINTING_DISCOUNT_RATE));
}

export function onlinePrintingDiscountForCart(items: Array<{ price: number | null; qty: number; printOrder?: { serviceKey: string } | undefined }>): number {
  const eligibleSubtotal = items.reduce((sum, item) => {
    if (!item.printOrder || item.price == null) return sum;
    return sum + (isOnlinePrintingDiscountEligible(item.printOrder.serviceKey) ? item.price * item.qty : 0);
  }, 0);
  return Math.min(ONLINE_PRINTING_DISCOUNT_CAP_KES, Math.round(eligibleSubtotal * ONLINE_PRINTING_DISCOUNT_RATE));
}

export function OnlinePrintingOffer({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact
      ? "rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200"
      : "rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-900 dark:text-emerald-100"}>
      <p className="font-extrabold">First-time online print order? Enjoy 10% off (up to KES 500) when you pay via M-PESA.</p>
      <p className="mt-1 text-xs opacity-80">Available once per customer after email verification, matched against the M-PESA phone number and verified email. Applies to eligible retail marketing prints; bulk printing keeps its existing volume rates.</p>
    </div>
  );
}
