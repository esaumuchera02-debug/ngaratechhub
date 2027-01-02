import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CartItem } from "@/lib/cart";
import { useCart } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { FREE_NAIROBI_DELIVERY_THRESHOLD_KES } from "@/lib/delivery-rates";
import { productsQuery, type Product } from "@/lib/products";
import { CheckCircle2, Plus, Truck } from "lucide-react";
import { toast } from "sonner";

/** Fixed-price merchandise and printing count; unpriced/custom-quote lines do not. */
export function getFreeDeliveryEligibleSubtotal(items: CartItem[]) {
  return items
    .filter((item) => item.price != null && !item.pending?.length)
    .reduce((sum, item) => sum + (item.price ?? 0) * item.qty, 0);
}

export function FreeDeliveryProgress({ items, compact = false, showBoosters = true }: { items: CartItem[]; compact?: boolean; showBoosters?: boolean }) {
  const { add } = useCart();
  const subtotal = getFreeDeliveryEligibleSubtotal(items);
  const remaining = Math.max(0, FREE_NAIROBI_DELIVERY_THRESHOLD_KES - subtotal);
  const progress = Math.min(100, (subtotal / FREE_NAIROBI_DELIVERY_THRESHOLD_KES) * 100);
  const hasQuoteItems = items.some((item) => item.price == null || item.pending?.length);
  const existingProductIds = useMemo(() => new Set(items.map((item) => item.productId ?? item.id)), [items]);
  const { data: products = [], isLoading } = useQuery({ ...productsQuery, enabled: !compact });
  // Only suggest simple, in-stock products that can safely be added without a model/colour selection.
  const boosters = useMemo(() => products
    .filter((product: Product) => product.active && product.in_stock && product.price != null && product.price > 0
      && !product.compatible_models?.length && !product.available_colours?.length
      && !existingProductIds.has(product.id))
    .slice(0, 4), [products, existingProductIds]);

  return (
    <section className="rounded-xl border border-primary/20 bg-primary/[0.045] p-3 sm:p-4" aria-label="Free Nairobi delivery progress">
      <div className="flex items-center gap-2">
        <Truck className="h-4 w-4 shrink-0 text-primary" />
        <p className="text-sm font-bold">{compact ? "Free Nairobi delivery" : "Free Central Nairobi Delivery over KES 3,000 (within 10 km)"}</p>
        {compact && <span className="ml-auto text-xs font-semibold tabular-nums">{Math.round(progress)}%</span>}
      </div>
      <div className={`${compact ? "mt-1" : "mt-2"} flex items-center justify-between gap-3 text-xs`}>
        <span className="text-muted-foreground">
          {remaining > 0 ? (subtotal > 0 ? `Add ${formatKES(remaining)} more for free delivery` : "Add KES 3,000 for free delivery in eligible Nairobi areas.") : "Free delivery threshold reached for eligible Nairobi areas."}
        </span>
        {!compact && <strong className="shrink-0 tabular-nums">{Math.round(progress)}%</strong>}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Free delivery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <div className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${remaining === 0 ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${progress}%` }} />
      </div>
      {!compact && showBoosters && (remaining === 0 ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-4 w-4" /> Your cart meets the free-delivery threshold.</p>
      ) : (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold">Quick add-ons</p>
            <span className="text-[11px] text-muted-foreground">Add in one tap</span>
          </div>
          {isLoading ? (
            <p className="mt-2 text-xs text-muted-foreground">Loading available add-ons…</p>
          ) : boosters.length > 0 ? (
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {boosters.map((product: Product) => (
                <article key={product.id} className="min-w-0 rounded-lg border bg-card p-2">
                  <p className="line-clamp-2 min-h-8 text-xs font-semibold">{product.name}</p>
                  <p className="mt-1 text-xs tabular-nums text-muted-foreground">{formatKES(product.price!)}</p>
                  <button
                    type="button"
                    onClick={() => {
                      add({ id: product.id, productId: product.id, name: product.name, price: product.price!, details: [] });
                      toast.success(`${product.name} added to your cart`);
                    }}
                    className="mt-2 inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-md bg-primary px-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                    aria-label={`Add ${product.name} to cart`}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">Browse the shop for available accessories to add to your order.</p>
          )}
        </div>
      ))}
      {!compact && <p className="mt-2 text-[11px] text-muted-foreground">Fixed-price printing and phone accessories count together. Free delivery applies only to selected Central & Greater Nairobi destinations within 10 km of Highlands Plaza, Ngara. Destinations beyond 10 km and upcountry courier routes pay the standard delivery fee.</p>}
      {!compact && hasQuoteItems && <p className="mt-1 text-[11px] text-muted-foreground">Your order includes items awaiting a confirmed price; these do not count toward the threshold yet.</p>}
    </section>
  );
}
