import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShoppingBag } from "lucide-react";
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
  const [confirmClear, setConfirmClear] = useState(false);
  const printingDiscount = onlinePrintingDiscountForCart(items);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="flex h-[92dvh] max-h-[92dvh] w-full flex-col rounded-t-[1.75rem] border-border/80 px-0 shadow-2xl sm:inset-y-0 sm:bottom-auto sm:left-auto sm:right-0 sm:h-full sm:max-h-full sm:w-full sm:max-w-lg sm:rounded-l-2xl sm:rounded-tr-none sm:border-l sm:border-t-0 sm:data-[state=open]:slide-in-from-right sm:data-[state=closed]:slide-out-to-right">
        <SheetHeader>
          <SheetTitle>Your cart{itemCount > 0 ? ` (${itemCount} ${itemCount === 1 ? "item" : "items"})` : ""}</SheetTitle>
        </SheetHeader>
        <div className="px-4 pt-3"><FreeDeliveryProgress items={items} /></div>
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
            <div className="space-y-3 border-t bg-background px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
              <div className="space-y-2 text-sm">
                {printingDiscount > 0 && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">First online print order? You could save {formatKES(printingDiscount)} after verifying your email at checkout.</p>}
                <div className="flex justify-between"><span className="font-bold">Estimated total before delivery</span><span className="text-lg font-black tabular-nums">{formatKES(total)}</span></div>
              </div>
              <div className="grid gap-2">
                <Link to="/cart" onClick={() => setOpen(false)} className="btn-lift inline-flex items-center justify-center gap-2 rounded-md bg-primary py-3 text-sm font-extrabold text-primary-foreground hover:bg-primary/90"><ShoppingBag className="h-4 w-4" /> Checkout · {formatKES(total)}</Link>
                {toShop ? (
                  <Link to="/shop" onClick={() => setOpen(false)} className="btn-lift inline-flex items-center justify-center gap-1.5 rounded-md border-border bg-secondary py-3 text-sm font-semibold text-secondary-foreground hover:bg-secondary/80">
                    <ArrowLeft className="h-4 w-4" /> Continue Shopping
                  </Link>
                ) : (
                  <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="btn-lift inline-flex items-center justify-center gap-1.5 rounded-md border border-foreground/20 bg-card py-3 text-sm font-semibold">
                    <ArrowLeft className="h-4 w-4" /> Continue Shopping
                  </Link>
                )}
              </div>
              <TrustBadges compact />
              <button type="button" onClick={() => { if (confirmClear) { clear(); setConfirmClear(false); } else setConfirmClear(true); }} onBlur={() => setConfirmClear(false)} className={`min-h-9 w-full text-xs hover:text-foreground ${confirmClear ? "font-bold text-destructive" : "text-muted-foreground"}`}>{confirmClear ? "Tap again to clear your cart" : "Clear cart"}</button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
