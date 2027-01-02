import { Link } from "@tanstack/react-router";
import { MapPin, Plus, ShoppingBag } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { formatKES, waLink } from "@/lib/business";
import { CartItemList } from "./CartItems";
import { FreeDeliveryProgress } from "./FreeDeliveryProgress";
import { CartRecommendations } from "./CartRecommendations";
import { onlinePrintingDiscountForCart } from "@/lib/online-printing-offer";

/** Primary cart-review interface; checkout continues on the dedicated /cart checkout route. */
export function CartDrawer() {
  const { items, open, setOpen, total, lastAddedId } = useCart();
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
  const toShop = !!lastAddedId && !lastAddedId.startsWith("svc-");
  const printingDiscount = onlinePrintingDiscountForCart(items);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="flex h-[92dvh] max-h-[92dvh] w-full flex-col rounded-t-[1.75rem] border-border/80 px-0 shadow-2xl sm:inset-y-0 sm:bottom-auto sm:left-auto sm:right-0 sm:h-full sm:max-h-full sm:w-full sm:max-w-lg sm:rounded-l-2xl sm:rounded-tr-none sm:border-l sm:border-t-0 sm:data-[state=open]:slide-in-from-right sm:data-[state=closed]:slide-out-to-right">
        <SheetHeader>
          <SheetTitle className="text-left">Cart <span className="ml-1 text-sm font-normal text-muted-foreground">({itemCount} {itemCount === 1 ? "item" : "items"})</span></SheetTitle>
        </SheetHeader>
        <div className="px-4 pt-3"><FreeDeliveryProgress items={items} compact showBoosters={false} /></div>
        {items.length === 0 ? (
          <div className="mt-10 px-6 text-center">
            <p className="text-sm text-muted-foreground">Your cart is empty.</p>
            <div className="mt-4 grid gap-2">
              <Link to="/shop" onClick={() => setOpen(false)} className="rounded-md bg-primary py-3 text-sm font-extrabold text-primary-foreground">Shop accessories</Link>
              <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="rounded-md border border-border bg-card py-3 text-sm font-semibold text-foreground">Order printing</Link>
            </div>
            <div className="mt-7 text-left">
              <p className="text-xs font-semibold text-foreground">Popular printing</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                <Link to="/services/bulk-printing-ngara" onClick={() => setOpen(false)} className="font-medium text-primary underline underline-offset-2">Bulk printing</Link>
                <Link to="/services/photocopying-ngara" onClick={() => setOpen(false)} className="font-medium text-primary underline underline-offset-2">Photocopying</Link>
                <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="font-medium text-primary underline underline-offset-2">Printing services</Link>
              </div>
            </div>
            <CartRecommendations />
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 pb-4">
              <CartItemList items={items} highlightId={lastAddedId} />
              <div className="mt-4 rounded-xl border border-border bg-muted/40 p-3">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 space-y-1 text-xs">
                    <p className="font-semibold text-foreground">Free pickup at Highlands Plaza, Ngara</p>
                    <p className="text-muted-foreground">Delivery fee confirmed at checkout · free Nairobi delivery within 10 km on orders of KES 3,000 or more.</p>
                    <p className="text-muted-foreground">Open daily 9:00 AM – 7:00 PM · small print jobs done while you wait.</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <details className="group min-w-0 rounded-xl border border-border bg-card p-3">
                  <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-1 text-xs font-semibold [&::-webkit-details-marker]:hidden">
                    <span>Special instructions?</span><Plus className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Need a special arrangement or delivery instruction? Send it to our team before checkout.</p>
                  <a href={waLink("Hello Ngara Tech Hub, I have a special instruction for my order. Please assist.")} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="mt-2 inline-flex text-xs font-semibold text-primary underline underline-offset-2">Ask on WhatsApp</a>
                </details>
                <details className="group min-w-0 rounded-xl border border-border bg-card p-3">
                  <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-1 text-xs font-semibold [&::-webkit-details-marker]:hidden">
                    <span>Discounts / Rewards</span><Plus className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Eligible first online shop orders can claim 5% off. Eligible first online print orders can claim 10% off, up to KES 500. Ngara Rewards can be selected at checkout.</p>
                  <p className="mt-2 text-xs text-muted-foreground">Offers are checked at checkout; no discount is applied here.</p>
                </details>
              </div>
              <CartRecommendations />
            </div>
            <div className="space-y-3 border-t border-border bg-background px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-muted-foreground">Subtotal</span>
                <span className="text-xl font-black tabular-nums">{formatKES(total)}</span>
              </div>
              {total > 0 && <p className="text-xs text-muted-foreground">Est. <strong className="font-semibold text-foreground">{Math.floor(total / 100)} Ngara Rewards points</strong> on payment.</p>}
              {printingDiscount > 0 && <p className="text-xs text-muted-foreground">Eligible first online print orders can claim 10% off (up to KES 500) at checkout.</p>}
              <div className="grid grid-cols-2 gap-2">
                {toShop ? (
                  <Link to="/shop" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-center text-xs font-semibold text-foreground hover:bg-muted">Continue shopping</Link>
                ) : (
                  <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-center text-xs font-semibold text-foreground hover:bg-muted">Continue shopping</Link>
                )}
                <Link to="/cart" onClick={() => setOpen(false)} className="btn-lift inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground hover:bg-primary/90"><ShoppingBag className="h-4 w-4" /> Checkout</Link>
              </div>
              <div className="space-y-1 text-center">
                <p className="text-[11px] text-muted-foreground">Secure checkout with M-PESA</p>
                <a href={waLink("Hello Ngara Tech Hub, I need help with my order.")} target="_blank" rel="noreferrer" className="text-[11px] text-muted-foreground underline decoration-border underline-offset-2 hover:text-foreground">Need help with this order? <span className="font-semibold">Ask on WhatsApp</span></a>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
