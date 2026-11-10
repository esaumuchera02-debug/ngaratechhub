import { TrustBadges } from "./TrustBadges";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cartWhatsAppMessage, useCart } from "@/lib/cart";
import { formatKES, waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove, total, clear } = useCart();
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
            <ul className="flex-1 divide-y overflow-y-auto px-4">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.name}</p>
                    <p className="text-xs text-muted-foreground">{i.price == null && i.details ? "Price confirmed on WhatsApp" : formatKES(i.price)}</p>
                    {i.details && i.details.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-[11px] leading-snug text-muted-foreground">
                        {i.details.map((d) => <li key={d} className="truncate">{d}</li>)}
                        {i.pending && i.pending.length > 0 && <li className="truncate text-foreground/70">To confirm: {i.pending.join(", ")}</li>}
                      </ul>
                    )}
                  </div>
                  <div className="flex items-center rounded-md border">
                    <button className="rounded-l-md p-1.5 transition-colors duration-200 hover:bg-secondary active:scale-90" onClick={() => setQty(i.id, i.qty - 1)} aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-6 text-center text-sm">{i.qty}</span>
                    <button className="rounded-r-md p-1.5 transition-colors duration-200 hover:bg-secondary active:scale-90" onClick={() => setQty(i.id, i.qty + 1)} aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <button onClick={() => remove(i.id)} aria-label="Remove" className="rounded-md p-1.5 text-muted-foreground transition-all duration-200 hover:bg-secondary hover:text-destructive active:scale-90">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t p-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Estimated total</span>
                <span className="font-bold">{formatKES(total)}</span>
              </div>
              <a
                href={waLink(cartWhatsAppMessage(items))}
                target="_blank"
                rel="noreferrer"
                className="btn-lift flex w-full items-center justify-center gap-2 rounded-md bg-whatsapp py-3 text-sm font-semibold text-whatsapp-foreground hover:opacity-95"
              >
                <WhatsAppIcon /> Order via WhatsApp
              </a>
              <TrustBadges compact />
              <button onClick={clear} className="w-full text-xs text-muted-foreground hover:text-foreground">Clear cart</button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
