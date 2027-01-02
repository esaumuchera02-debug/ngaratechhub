import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw, ShoppingBag, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { readOrderHistory, reorderItems, useCart, type PastOrder } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { pageHead } from "@/lib/seo";
import { CartItemList } from "@/components/site/CartItems";
import { TrustBadges } from "@/components/site/TrustBadges";
import { MpesaStkCheckout } from "@/components/site/MpesaStkCheckout";
import { CartRecommendations } from "@/components/site/CartRecommendations";
import { FreeDeliveryProgress } from "@/components/site/FreeDeliveryProgress";
import { onlinePrintingDiscountForCart } from "@/lib/online-printing-offer";

export const Route = createFileRoute("/cart")({
  head: () => {
    const h = pageHead("/cart", "Your Cart | Ngara Tech Hub", "Review your printing orders and phone accessories, then check out securely online.");
    return { ...h, meta: h.meta.map((m) => ("name" in m && m.name === "robots" ? { name: "robots", content: "noindex, follow" } : m)) };
  },
  component: CartPage,
});

/** Back to where the customer was shopping: the shop for accessories, otherwise printing services. */
function ContinueShopping({ toShop = false }: { toShop?: boolean }) {
  const cls = "btn-lift inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border-border bg-secondary px-3 py-3 text-sm font-semibold text-secondary-foreground hover:bg-secondary/80";
  const body = <><ArrowLeft className="h-4 w-4" /> Continue Shopping</>;
  return toShop ? <Link to="/shop" className={cls}>{body}</Link> : <Link to="/services" hash="printing" className={cls}>{body}</Link>;
}

function CartPage() {
  const { items, total, clear, add, lastAddedId, ready } = useCart();
  const toShop = !!lastAddedId && !lastAddedId.startsWith("svc-");
  const pending = items.some((i) => i.price == null || i.pending?.length);
  const printingDiscount = onlinePrintingDiscountForCart(items);
  const hasPrinting = items.some((item) => !!item.printOrder || item.id.startsWith("svc-"));
  const eligibleOrderSubtotal = items.reduce((sum, item) => sum + (item.price ?? 0) * item.qty, 0);
  const estimatedRewardSpend = Math.max(0, eligibleOrderSubtotal - printingDiscount);
  const rewardPointsOnPayment = Math.floor(estimatedRewardSpend / 100);
  const nextRewardMilestone = (Math.floor(estimatedRewardSpend / 100) + 1) * 100;
  const checkoutRef = useRef<HTMLDivElement>(null);
  const [checkoutVisible, setCheckoutVisible] = useState(false);

  const clearCartWithUndo = () => {
    if (!items.length) return;
    const snapshot = items.map((item) => ({ ...item }));
    clear();
    toast("Cart cleared", {
      action: {
        label: "Undo",
        onClick: () => snapshot.forEach(({ qty, ...item }) => add(item, qty)),
      },
      duration: 7000,
    });
  };

  useEffect(() => {
    const target = checkoutRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setCheckoutVisible(entry?.isIntersecting ?? false);
    }, { threshold: 0.12 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [items.length]);

  return (
    <section className="container-site min-h-[min(720px,75vh)] pb-32 pt-7 md:pb-16 md:pt-16">
      <div className="flex flex-col gap-5 border-b pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Your order</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="display text-4xl md:text-5xl">Your cart</h1>
            {ready && items.length > 0 && <span className="rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">{items.reduce((sum, item) => sum + item.qty, 0)} {items.reduce((sum, item) => sum + item.qty, 0) === 1 ? "item" : "items"}</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1"><p className="text-sm text-muted-foreground">Review your items before checkout.</p><Link to="/track-order" className="text-xs font-semibold text-primary underline-offset-4 hover:underline">Track an order</Link></div>
        </div>
        {items.length > 0 && <ContinueShopping toShop={toShop} />}
      </div>

      {!ready ? (
        <div className="mt-8 grid min-h-[min(560px,65vh)] gap-6 lg:grid-cols-[1fr_420px] lg:items-start" aria-label="Loading cart" aria-busy="true"><div className="space-y-4"><div className="h-7 w-40 animate-pulse rounded bg-surface" /><div className="h-28 animate-pulse rounded-xl bg-surface" /><div className="h-28 animate-pulse rounded-xl bg-surface" /></div><div className="h-[min(560px,65vh)] animate-pulse rounded-xl bg-surface" /></div>
      ) : items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-xl border bg-card px-6 py-14 text-center">
          <ShoppingBag className="h-10 w-10 text-muted-foreground" />
          <p className="mt-4 font-semibold">Your cart is empty.</p>
          <p className="mt-1 text-sm text-muted-foreground">Pick a printing service or a phone accessory to get started.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ContinueShopping />
            <Link to="/shop" className="btn-lift inline-flex items-center justify-center rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">Browse accessories</Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-8 lg:items-start">
          <div className="min-w-0 space-y-5">
            <div className="rounded-2xl border bg-card p-3 shadow-sm sm:p-4"><FreeDeliveryProgress items={items} /></div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Items in your cart</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">Make any changes before checkout.</p>
              </div>
              <button type="button" onClick={clearCartWithUndo} className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive motion-reduce:transition-none lg:inline-flex">Clear cart</button>
            </div>
            <CartItemList items={items} highlightId={lastAddedId} roomy />
            <CartRecommendations />
          </div>

          <aside className="rounded-2xl border bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.05)] sm:p-6 lg:sticky lg:top-24 lg:self-start" aria-label="Order summary">
            <h2 className="text-lg font-bold tracking-tight">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Items subtotal</dt>
                <dd className="font-semibold tabular-nums">{formatKES(total)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="font-medium">Confirmed at checkout</dd>
              </div>
            </dl>
            <div className="mt-4 rounded-xl bg-surface px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">{pending ? "Estimated total" : "Total"}</p>
                <p key={total} className="cart-total-flash whitespace-nowrap text-2xl font-black tracking-tight tabular-nums">{formatKES(total)}</p>
              </div>
              {pending && <p className="mt-1 text-xs text-muted-foreground">Items awaiting price confirmation are excluded. Final total confirmed by our team.</p>}
            </div>
            {!hasPrinting && <p className="mt-3 text-xs text-muted-foreground">First eligible shop order? Verify your email at checkout to claim 5% off.</p>}
            {printingDiscount > 0 && <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">Your first eligible online print order could save {formatKES(printingDiscount)} after email verification.</p>}
            {eligibleOrderSubtotal > 0 && <p className="mt-2 text-xs font-medium text-muted-foreground">You'll earn <span className="font-bold text-foreground">{rewardPointsOnPayment} Ngara Rewards points</span> on payment.</p>}
            <a href="#online-checkout" className="btn-lift mt-5 hidden min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 sm:inline-flex"><ArrowRight className="h-4 w-4" /> Proceed to checkout</a>
          </aside>
          <div className="lg:col-span-2"><div id="online-checkout" ref={checkoutRef} className="mt-6 scroll-mt-24 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
              <MpesaStkCheckout items={items} />
              <div className="mt-4 border-t pt-4"><TrustBadges compact /></div>
            </div></div>
          {!checkoutVisible && <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl sm:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Items subtotal</p>
                <p key={total} className="cart-total-flash truncate text-lg font-extrabold tabular-nums">{formatKES(total)}</p>
                <p className="text-[10px] text-muted-foreground">{pending ? "Priced items only · TBC items excluded" : "Delivery added if selected"}</p>
              </div>
              <a href="#online-checkout" className="btn-lift inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"><ArrowRight className="h-4 w-4" /> Proceed to Checkout</a>
            </div>
          </div>}
        </div>
      )}

      {ready && items.length === 0 && <OrderAgain />}
    </section>
  );
}

/** Orders sent from this browser before, with one tap to put them back in the cart. */
function OrderAgain() {
  const { add } = useCart();
  const [history, setHistory] = useState<PastOrder[]>([]);
  const [added, setAdded] = useState<number | null>(null);
  useEffect(() => setHistory(readOrderHistory()), []);
  return (
    <div className="mt-12 min-h-48">
      {history.length > 0 && <section aria-labelledby="order-again">
      <h2 id="order-again" className="text-xl font-bold">Order again</h2>
      <p className="mt-1 text-sm text-muted-foreground">Orders you sent from this phone or computer. Prices shown are from when you first ordered; we confirm the final price on WhatsApp.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {history.map((o) => (
          <li key={o.at} className="flex items-start justify-between gap-4 rounded-xl border bg-card p-4">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{new Date(o.at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</p>
              <ul className="mt-1 space-y-0.5 text-sm">
                {o.items.slice(0, 3).map((i) => <li key={i.id} className="truncate font-medium">{i.name}{i.qty > 1 ? ` × ${i.qty}` : ""}</li>)}
                {o.items.length > 3 && <li className="text-xs text-muted-foreground">+{o.items.length - 3} more</li>}
              </ul>
            </div>
            <button type="button" onClick={() => { reorderItems(o).forEach(({ qty, ...i }) => add(i, qty)); setAdded(o.at); }}
              className="btn-lift inline-flex shrink-0 items-center gap-1.5 rounded-md border border-foreground/20 px-3 py-2 text-sm font-semibold hover:border-foreground/40">
              <RotateCcw className="h-4 w-4" /> {added === o.at ? "Added" : "Add again"}
            </button>
          </li>
        ))}
      </ul>
      </section>}
    </div>
  );
}
