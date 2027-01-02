import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { pageHead } from "@/lib/seo";
import { MpesaStkCheckout } from "@/components/site/MpesaStkCheckout";

export const Route = createFileRoute("/cart")({
  head: () => {
    const h = pageHead("/cart", "Checkout | Ngara Tech Hub", "Complete your Ngara Tech Hub order with contact details, delivery or collection, and secure M-PESA payment.");
    return { ...h, meta: h.meta.map((m) => ("name" in m && m.name === "robots" ? { name: "robots", content: "noindex, follow" } : m)) };
  },
  component: CheckoutPage,
});

/** The global slide-out drawer is the only cart-review interface; /cart is checkout only. */
function CheckoutPage() {
  const { items, ready, setOpen, total, count } = useCart();
  const estimatedRewards = Math.floor(total / 100);

  return (
    <section className="container-site min-h-[min(720px,75vh)] pb-16 pt-7 md:pt-12">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Ngara Tech Hub · Secure order</p>
            <h1 className="display mt-2 text-4xl md:text-5xl">Checkout</h1>
          </div>
          {ready && items.length > 0 && (
            <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
              <ShoppingBag className="h-4 w-4" /> Edit cart
            </button>
          )}
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">Confirm your contact details, choose delivery or collection, then pay securely with M-PESA.</p>

        {!ready ? (
          <div className="mt-8 space-y-4" aria-label="Loading checkout" aria-busy="true">
            <div className="h-24 animate-pulse rounded-xl bg-surface" />
            <div className="h-64 animate-pulse rounded-xl bg-surface" />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-sm text-muted-foreground">Choose a phone accessory or printing service to get started.</p>
            <div className="mx-auto mt-6 grid max-w-sm gap-2 sm:grid-cols-2">
              <Link to="/shop" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Shop accessories</Link>
              <Link to="/services" hash="printing" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted">Order printing</Link>
            </div>
          </div>
        ) : (
          <>
            <section data-tour="checkout-summary" aria-label="Order summary" className="mt-7 rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Order summary</h2>
                <span className="text-xs font-medium text-muted-foreground">{count} {count === 1 ? "item" : "items"}</span>
              </div>
              <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-xs text-muted-foreground">Items subtotal</dt>
                  <dd className="mt-1 text-base font-bold tabular-nums">{formatKES(total)}</dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-xs text-muted-foreground">Delivery</dt>
                  <dd className="mt-1 text-sm font-semibold">Confirmed at checkout</dd>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Free eligible Nairobi delivery within 10 km on orders of KES 3,000 or more.</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-xs text-muted-foreground">Estimated rewards</dt>
                  <dd className="mt-1 text-base font-bold tabular-nums">{estimatedRewards.toLocaleString("en-KE")} points</dd>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Estimate based on subtotal; points are confirmed after payment.</p>
                </div>
              </dl>
            </section>
            <section data-tour="cart-checkout" className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <MpesaStkCheckout items={items} />
            </section>
          </>
        )}
      </div>
    </section>
  );
}
