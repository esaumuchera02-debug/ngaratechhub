import { useQuery } from "@tanstack/react-query";
import type { CartItem } from "@/lib/cart";
import { useCart } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { productsQuery, type Product } from "@/lib/products";
import { CheckCircle2, Plus, Truck } from "lucide-react";
import { toast } from "sonner";

const FREE_NAIROBI_DELIVERY_THRESHOLD = 10_000;

export function getFreeDeliveryEligibleSubtotal(items: CartItem[]) {
  // Any confirmed, fixed-price line counts, including print jobs. Items awaiting a custom quote do not.
  return items
    .filter((item) => item.price != null && !item.pending?.length)
    .reduce((sum, item) => sum + (item.price ?? 0) * item.qty, 0);
}

export function FreeDeliveryProgress({ items }: { items: CartItem[] }) {
  const { add } = useCart();
  const { data: products = [] } = useQuery(productsQuery);
  const subtotal = getFreeDeliveryEligibleSubtotal(items);
  const remaining = Math.max(0, FREE_NAIROBI_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_NAIROBI_DELIVERY_THRESHOLD) * 100);
  const hasPricedItems = items.some((item) => item.price != null && !item.pending?.length);
  const hasQuoteItems = items.some((item) => item.price == null || item.pending?.length);
  const inCart = new Set(items.map((item) => item.productId ?? item.id));
  const boosters = products
    .filter((product: Product) => product.active && product.in_stock && product.price != null && product.price > 0
      && !inCart.has(product.id)
      && !product.compatible_models?.length
      && !product.available_colours?.length
      && !/print|sticker|label|flyer|business card|brochure|photocopy|laminat|binding|publishing/i.test(product.name + " " + product.category))
    .map((product: Product) => ({
      product,
      score: /charger|adapter/i.test(product.name) ? 5
        : /cable/i.test(product.name) ? 4
        : /earbud|earphone|headphone/i.test(product.name) ? 3
        : /screen glass|tempered glass|screen protector/i.test(product.name) ? 2 : 1,
    }))
    .sort((a, b) => b.score - a.score || (a.product.price ?? 0) - (b.product.price ?? 0))
    .slice(0, 4)
    .map(({ product }) => product);

  return (
    <section className="rounded-xl border border-primary/20 bg-primary/[0.045] p-3" aria-label="Free Nairobi delivery progress">
      <div className="flex items-center gap-2">
        <Truck className="h-4 w-4 shrink-0 text-primary" />
        <p className="text-sm font-bold">Free Nairobi delivery over KES 10,000</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {remaining > 0
          ? items.length === 0
            ? "Add KES 10,000 of items to unlock free doorstep delivery across Nairobi."
            : `Add ${formatKES(remaining)} more to unlock free Nairobi delivery.`
          : "Your fixed-price items qualify for free Nairobi delivery!"}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{remaining > 0 ? "Your progress" : "Free delivery unlocked"}</span>
        <strong className="tabular-nums">{Math.round(progress)}%</strong>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Free delivery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${remaining === 0 ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${progress}%` }} />
      </div>
      {remaining === 0 && <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-4 w-4" /> You've qualified for free Nairobi delivery!</p>}
      {hasQuoteItems && <p className="mt-2 text-[11px] text-muted-foreground">Custom-quote items are excluded; confirmed fixed-price printing and accessories both count.</p>}
      {boosters.length > 0 && remaining > 0 && (
        <div className="mt-3 border-t border-primary/15 pt-3">
          <p className="text-xs font-semibold">Quick add-ons to reach free delivery</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {boosters.map((product) => (
              <div key={product.id} className="flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-background/70 p-2">
                <div className="min-w-0">
                  <p className="line-clamp-2 text-xs font-semibold">{product.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{formatKES(product.price)}</p>
                </div>
                <button type="button" aria-label={`Add ${product.name} to cart`} onClick={() => {
                  add({ id: product.id, productId: product.id, name: product.name, price: product.price!, details: [] });
                  toast.success(product.name + " added to your cart");
                }} className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-semibold hover:bg-secondary">
                  <Plus className="h-3 w-3" /> Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
