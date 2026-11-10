import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { cartWhatsAppMessage, useCart } from "@/lib/cart";
import { formatKES, waLink } from "@/lib/business";
import { pageHead } from "@/lib/seo";
import { CartItemList } from "@/components/site/CartItems";
import { TrustBadges } from "@/components/site/TrustBadges";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export const Route = createFileRoute("/cart")({
  head: () => {
    const h = pageHead("/cart", "Your Cart | Ngara Tech Hub", "Review your printing orders and phone accessories, then send your order to Ngara Tech Hub on WhatsApp.");
    return { ...h, meta: h.meta.map((m) => ("name" in m && m.name === "robots" ? { name: "robots", content: "noindex, follow" } : m)) };
  },
  component: CartPage,
});

/** Back to where the customer was shopping: the shop for accessories, otherwise printing services. */
function ContinueShopping({ toShop = false }: { toShop?: boolean }) {
  const cls = "btn-lift inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border border-foreground/20 bg-card px-3 py-3 text-sm font-semibold text-foreground hover:border-foreground/40";
  const body = <><ArrowLeft className="h-4 w-4" /> Continue Shopping</>;
  return toShop ? <Link to="/shop" className={cls}>{body}</Link> : <Link to="/services" hash="printing" className={cls}>{body}</Link>;
}

function CartPage() {
  const { items, total, clear, lastAddedId, ready } = useCart();
  const toShop = !!lastAddedId && !lastAddedId.startsWith("svc-");
  const pending = items.some((i) => i.price == null || i.pending?.length);

  return (
    <section className="container-site pb-16 pt-10 md:pt-16">
      <p className="eyebrow">Cart</p>
      <h1 className="display mt-2 text-4xl md:text-5xl">Your cart</h1>

      {!ready ? (
        <div className="mt-10 h-40 animate-pulse rounded-xl bg-surface" aria-label="Loading cart" />
      ) : items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-xl border bg-card px-6 py-14 text-center">
          <ShoppingBag className="h-10 w-10 text-muted-foreground" />
          <p className="mt-4 font-semibold">Your cart is empty.</p>
          <p className="mt-1 text-sm text-muted-foreground">Pick a printing service or a phone accessory to get started.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ContinueShopping />
            <Link to="/shop" className="btn-lift inline-flex items-center justify-center rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Browse accessories</Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_420px] lg:items-start">
          <CartItemList items={items} highlightId={lastAddedId} roomy />

          <aside className="rounded-xl border bg-card p-5 lg:sticky lg:top-24" aria-label="Cart summary">
            <h2 className="text-sm font-semibold">Summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Items</dt>
                <dd className="font-medium">{items.length}</dd>
              </div>
            </dl>
            <div className="mt-3 flex items-end justify-between gap-3 rounded-lg bg-surface px-4 py-3">
              <div>
                <p className="font-semibold">{pending ? "Estimated total" : "Total"}</p>
                <p className="text-xs text-muted-foreground">{pending ? "Some prices confirmed on WhatsApp" : "Final price confirmed before we print"}</p>
              </div>
              <p className="whitespace-nowrap text-2xl font-extrabold tracking-tight">{formatKES(total)}</p>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <ContinueShopping toShop={toShop} />
              <a href={waLink(cartWhatsAppMessage(items))} target="_blank" rel="noreferrer"
                className="btn-lift order-first inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-whatsapp px-3 py-3 text-sm font-semibold text-whatsapp-foreground hover:opacity-95 sm:order-none">
                <WhatsAppIcon className="h-4 w-4" /> Order via WhatsApp
              </a>
            </div>
            <div className="mt-4"><TrustBadges compact /></div>
            <button onClick={clear} className="mt-3 w-full text-xs text-muted-foreground hover:text-foreground">Clear cart</button>
          </aside>
        </div>
      )}
    </section>
  );
}
