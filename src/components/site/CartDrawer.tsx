import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { TrustBadges } from "./TrustBadges";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { CartItemList } from "./CartItems";
import { FreeDeliveryProgress } from "./FreeDeliveryProgress";
import { CartRecommendations } from "./CartRecommendations";
import { onlinePrintingDiscountForCart } from "@/lib/online-printing-offer";

/** Slide-out cart (the main cart lives on the /cart page). */
export function CartDrawer() {
  const { items, open, setOpen, total, clear, lastAddedId } = useCart();
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
  const toShop = !!lastAddedId && !lastAddedId.startsWith("svc-");
  const printingDiscount = onlinePrintingDiscountForCart(items);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="flex h-[92dvh] max-h-[92dvh] w-full flex-col rounded-t-[1.75rem] border-border/80 px-0 shadow-2xl sm:inset-y-0 sm:bottom-auto sm:left-auto sm:right-0 sm:h-full sm:max-h-full sm:w-full sm:max-w-lg sm:rounded-l-2xl sm:rounded-tr-none sm:border-l sm:border-t-0 sm:data-[state=open]:slide-in-from-right sm:data-[state=closed]:slide-out-to-right">
        <SheetHeader>
          <SheetTitle>Your cart{itemCount > 0 ? ` (${itemCount} ${itemCount === 1 ? "item" : "items"})` : ""}</SheetTitle>
        </SheetHeader>
        <div className="px-4 pt-3"><FreeDeliveryProgress items={items} compact showBoosters={false} /></div>
        {items.length === 0 ? (
          <div className="mt-10 px-6 text-center">
            <p className="text-sm text-muted-foreground">Your cart is empty.</p>
            <div className="mt-4 grid gap-2">
              <Link to="/shop" onClick={() => setOpen(false)} className="rounded-md bg-primary py-3 text-sm font-extrabold text-primary-foreground">Shop accessories</Link>
              <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="rounded-md border py-3 text-sm font-semibold">Order printing</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 pb-4">
              <CartItemList items={items} highlightId={lastAddedId} />
              <CartRecommendations />
            </div>
            <div className="space-y-3 border-t border-border bg-background px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-muted-foreground">Subtotal</span>
                <span className="text-xl font-black tabular-nums">{formatKES(total)}</span>
              </div>
              {printingDiscount > 0 && <p className="text-xs text-muted-foreground">Eligible first online print orders can claim 10% off (up to KES 500) at checkout.</p>}
              <div className="grid grid-cols-2 gap-2">
                {toShop ? (
                  <Link to="/shop" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-center text-xs font-semibold text-foreground hover:bg-muted">Continue shopping</Link>
                ) : (
                  <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-center text-xs font-semibold text-foreground hover:bg-muted">Continue shopping</Link>
                )}
                <Link to="/cart" onClick={() => setOpen(false)} className="btn-lift inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground hover:bg-primary/90"><ShoppingBag className="h-4 w-4" /> Checkout</Link>
              </div>
              <p className="text-center text-[11px] text-muted-foreground">Secure checkout with M-PESA</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
