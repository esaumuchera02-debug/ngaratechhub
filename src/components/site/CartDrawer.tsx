import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { TrustBadges } from "./TrustBadges";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cartWhatsAppMessage, useCart } from "@/lib/cart";
import { formatKES, waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { CartItemList } from "./CartItems";

/** Slide-out cart (the main cart lives on the /cart page). */
export function CartDrawer() {
  const { items, open, setOpen, total, clear, lastAddedId } = useCart();
  const toShop = !!lastAddedId && !lastAddedId.startsWith("svc-");
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Your cart</SheetTitle>
        </SheetHeader>
        {items.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">Your cart is empty.</p>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4">
              <CartItemList items={items} />
            </div>
            <div className="space-y-3 border-t p-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Estimated total</span>
                <span className="font-bold">{formatKES(total)}</span>
              </div>
              <div className="grid gap-2">
                {toShop ? (
                  <Link to="/shop" onClick={() => setOpen(false)} className="btn-lift inline-flex items-center justify-center gap-1.5 rounded-md border border-foreground/20 bg-card py-3 text-sm font-semibold">
                    <ArrowLeft className="h-4 w-4" /> Continue Shopping
                  </Link>
                ) : (
                  <Link to="/services" hash="printing" onClick={() => setOpen(false)} className="btn-lift inline-flex items-center justify-center gap-1.5 rounded-md border border-foreground/20 bg-card py-3 text-sm font-semibold">
                    <ArrowLeft className="h-4 w-4" /> Continue Shopping
                  </Link>
                )}
                <Link to="/cart" onClick={() => setOpen(false)} className="btn-lift inline-flex items-center justify-center gap-2 rounded-md bg-primary py-3 text-sm font-semibold text-primary-foreground"><ShoppingBag className="h-4 w-4" /> View cart & checkout</Link>
                <a href={waLink(cartWhatsAppMessage(items))} target="_blank" rel="noreferrer"
                  className="btn-lift flex items-center justify-center gap-2 rounded-md bg-whatsapp py-3 text-sm font-semibold text-whatsapp-foreground hover:opacity-95">
                  <WhatsAppIcon /> Order via WhatsApp
                </a>
              </div>
              <TrustBadges compact />
              <button onClick={clear} className="w-full text-xs text-muted-foreground hover:text-foreground">Clear cart</button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
