import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { readOrderHistory, reorderItems, useCart, type PastOrder } from "@/lib/cart";
import { pageHead } from "@/lib/seo";
import { TrustBadges } from "@/components/site/TrustBadges";
import { MpesaStkCheckout } from "@/components/site/MpesaStkCheckout";

export const Route = createFileRoute("/cart")({
  head: () => {
    const h = pageHead("/cart", "Checkout | Ngara Tech Hub", "Complete your Ngara Tech Hub order with contact details, delivery or collection, and secure M-PESA payment.");
    return { ...h, meta: h.meta.map((m) => ("name" in m && m.name === "robots" ? { name: "robots", content: "noindex, follow" } : m)) };
  },
  component: CheckoutPage,
});

/** The cart is reviewed and edited in the global drawer; this route is the dedicated checkout flow. */
function CheckoutPage() {
  const { items, ready, setOpen } = useCart();

  return (
    <section className="container-site min-h-[min(720px,75vh)] pb-16 pt-7 md:pt-12">
      <div className="mx-auto max-w-3xl">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Edit cart
        </button>
        <div className="mt-5 border-b pb-5">
          <p className="eyebrow">Ngara Tech Hub · Secure order</p>
          <h1 className="display mt-2 text-4xl md:text-5xl">Checkout</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">Confirm your contact details, choose delivery or collection, then pay securely with M-PESA.</p>
        </div>

        {!ready ? (
          <div className="mt-8 space-y-4" aria-label="Loading checkout" aria-busy="true">
            <div className="h-28 animate-pulse rounded-xl bg-surface" />
            <div className="h-64 animate-pulse rounded-xl bg-surface" />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border bg-card px-6 py-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-4 font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-sm text-muted-foreground">Add a printing service or phone accessory to begin checkout.</p>
            <button type="button" onClick={() => setOpen(true)} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90">Open cart</button>
            <OrderAgain />
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
            <MpesaStkCheckout items={items} />
            <div className="mt-5 border-t pt-5"><TrustBadges compact /></div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Keep browser-local reorder access available when the cart is empty. */
function OrderAgain() {
  const { add } = useCart();
  const [history, setHistory] = useState<PastOrder[]>([]);
  const [added, setAdded] = useState<number | null>(null);
  useEffect(() => setHistory(readOrderHistory()), []);
  if (!history.length) return null;

  return (
    <section className="mx-auto mt-10 max-w-2xl text-left" aria-labelledby="order-again">
      <h3 id="order-again" className="text-lg font-bold">Order again</h3>
      <p className="mt-1 text-sm text-muted-foreground">Orders sent from this browser before. Final prices are confirmed by our team.</p>
      <ul className="mt-4 space-y-3">
        {history.map((o) => (
          <li key={o.at} className="flex items-start justify-between gap-4 rounded-xl border bg-background p-4">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{new Date(o.at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</p>
              <ul className="mt-1 space-y-0.5 text-sm">
                {o.items.slice(0, 3).map((i) => <li key={i.id} className="truncate font-medium">{i.name}{i.qty > 1 ? ` × ${i.qty}` : ""}</li>)}
                {o.items.length > 3 && <li className="text-xs text-muted-foreground">+{o.items.length - 3} more</li>}
              </ul>
            </div>
            <button type="button" onClick={() => { reorderItems(o).forEach(({ qty, ...i }) => add(i, qty)); setAdded(o.at); }}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-foreground/20 px-3 py-2 text-sm font-semibold hover:border-foreground/40">
              <RotateCcw className="h-4 w-4" /> {added === o.at ? "Added" : "Add again"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
