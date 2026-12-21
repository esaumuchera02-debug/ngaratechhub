import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw, ShoppingBag, ArrowRight } from "lucide-react";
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
  const { items, total, clear, lastAddedId, ready } = useCart();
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
    <section className="container-site min-h-[min(720px,75vh)] pb-28 pt-10 md:pb-16 md:pt-16">
      <div className="flex flex-col gap-5 border-b pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Your order</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="display text-4xl md:text-5xl">Your cart</h1>
            {ready && items.length > 0 && <span className="rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">{items.reduce((sum, item) => sum + item.qty, 0)} items</span>}
          </div>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">Review your items, adjust quantities and choose how you would like to pay.</p>
        </div>
        {items.length > 0 && <ContinueShopping toShop={toShop} />}
      </div>

      {ready && <div className="mt-5"><FreeDeliveryProgress items={items} /></div>}

      <div className="mt-5 flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-0.5 text-xl">📦</span>
          <div>
            <p className="text-sm font-semibold">Already placed an order or want live updates?</p>
            <p className="mt-1 text-xs text-muted-foreground">Log in to track preparation and delivery, download receipts, check print job status, and view your Ngara Rewards points.</p>
          </div>
        </div>
        <Link to="/account" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-primary/30 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10">Track orders &amp; rewards</Link>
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
            <Link to="/shop" className="btn-lift inline-flex items-center justify-center rounded-md bg-[#29AEEF] px-4 py-3 text-sm font-extrabold text-[#050505] hover:bg-[#1D9BD8]">Browse accessories</Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-10 lg:items-start">
          <div className="min-w-0">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Items in your cart</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">Make any changes before checkout.</p>
              </div>
              <button onClick={clear} className="hidden rounded-md px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive lg:inline-flex">Clear cart</button>
            </div>
            <CartItemList items={items} highlightId={lastAddedId} roomy />
            <div id="online-checkout" ref={checkoutRef} className="mt-6 scroll-mt-24 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
              <MpesaStkCheckout items={items} />
            </div>
            <div className="mt-4"><TrustBadges compact /></div>
            <button onClick={clear} className="mt-3 w-full rounded-md py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive lg:hidden">Clear cart</button>
          </div>

          <aside className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto" aria-label="Order summary">
            <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">{!hasPrinting && <div className="rounded-lg border border-[#29AEEF]/35 bg-[#29AEEF]/10 p-3"><p className="text-xs font-extrabold uppercase tracking-wider text-primary">FIRST-ORDER OFFER</p><p className="mt-1 text-2xl font-black text-foreground">GET 5% OFF</p><p className="mt-1 text-xs text-muted-foreground">Optional: verify your email at checkout to claim 5% off your first eligible shop order.</p></div>}{eligibleOrderSubtotal > 0 && <div className="rounded-lg border border-border bg-muted/40 p-3"><div className="flex items-center justify-between gap-3"><p className="text-sm font-extrabold text-foreground">Ngara Rewards</p><span className="rounded-full bg-[#29AEEF] px-2.5 py-1 text-[11px] font-extrabold text-[#050505]">{rewardPointsOnPayment} pts on payment</span></div><p className="mt-1 text-xs text-muted-foreground">Earn 1 point for every KES 100 spent on paid printing and shop orders.</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, (estimatedRewardSpend % 100))}%` }} /></div><p className="mt-2 text-xs font-semibold text-foreground">{estimatedRewardSpend % 100 === 0 ? `Add KES 100 to earn your next point.` : `Add ${formatKES(nextRewardMilestone - estimatedRewardSpend)} to earn another point.`} <span className="font-normal text-muted-foreground">Use the same M-PESA number to collect your points.</span></p></div>}
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold tracking-tight">Order summary</h2>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">{items.reduce((sum, item) => sum + item.qty, 0)} items</span>
            </div>
            <ul className="mt-4 divide-y divide-border text-sm">
              {items.map((item) => <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{item.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.qty} × {item.price == null ? "Price to confirm" : formatKES(item.price)}</p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">{item.price == null ? "TBC" : formatKES(item.price * item.qty)}</p>
              </li>)}
            </ul>
            <dl className="mt-2 space-y-2 border-t pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{pending ? "Priced items subtotal" : "Subtotal"}</dt>
                <dd className="font-medium">{formatKES(total)}</dd>
              </div>
              
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="font-medium">Confirmed at checkout</dd>
              </div>
            </dl>
            {printingDiscount > 0 && <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">First online print order? You could save {formatKES(printingDiscount)}. Verify your email at checkout to check eligibility.</p>}
            <div className="mt-3 flex items-end justify-between gap-3 rounded-lg bg-surface px-4 py-3">
              <div>
                <p className="font-semibold">{pending ? "Estimated priced subtotal" : "Total before delivery"}</p>
                <p className="text-xs text-muted-foreground">{pending ? "Excludes items awaiting price or specification confirmation; final total is confirmed by our team." : "Final price confirmed before payment"}</p>
              </div>
              <p className="whitespace-nowrap text-2xl font-extrabold tracking-tight text-emerald-700 dark:text-emerald-400">{formatKES(total)}</p>
            </div>
            </div>

          </aside>
          <div className="lg:col-span-2"><CartRecommendations /></div>
          {!checkoutVisible && <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-lg backdrop-blur sm:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Items subtotal</p>
                <p className="truncate text-lg font-extrabold tabular-nums">{formatKES(total - printingDiscount)}</p>
                <p className="text-[10px] text-muted-foreground">{pending ? "Priced items only · TBC items excluded" : "Delivery added if selected"}</p>
              </div>
              <a href="#online-checkout" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#29AEEF] px-4 text-sm font-extrabold text-[#050505] shadow-sm hover:bg-[#1D9BD8]"><ArrowRight className="h-4 w-4" /> Proceed to Checkout</a>
            </div>
          </div>}
        </div>
      )}

      <OrderAgain />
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
