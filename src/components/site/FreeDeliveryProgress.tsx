import type { CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { CheckCircle2, Truck } from "lucide-react";

const FREE_NAIROBI_DELIVERY_THRESHOLD = 10_000;

export function getFreeDeliveryEligibleSubtotal(items: CartItem[]) {
  return items
    .filter((item) => item.price != null && !item.pending?.length && (Boolean(item.productId) || !item.id.startsWith("svc-")))
    .reduce((sum, item) => sum + (item.price ?? 0) * item.qty, 0);
}

export function FreeDeliveryProgress({ items }: { items: CartItem[] }) {
  const subtotal = getFreeDeliveryEligibleSubtotal(items);
  const remaining = Math.max(0, FREE_NAIROBI_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_NAIROBI_DELIVERY_THRESHOLD) * 100);
  const hasPricedItems = items.some((item) => item.price != null && !item.pending?.length && (Boolean(item.productId) || !item.id.startsWith("svc-")));
  const hasQuoteItems = items.some((item) => item.price == null || item.pending?.length);

  return (
    <section className="rounded-xl border border-primary/20 bg-primary/[0.045] p-3" aria-label="Free Nairobi delivery progress">
      <div className="flex items-center gap-2">
        <Truck className="h-4 w-4 shrink-0 text-primary" />
        <p className="text-sm font-bold">Free Nairobi delivery over KES 10,000</p>
      </div>
      {hasPricedItems ? (
        <>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs">
            <span className="text-muted-foreground">{remaining > 0 ? `Add ${formatKES(remaining)} more to unlock free delivery` : "You've unlocked free Nairobi delivery!"}</span>
            <strong className="tabular-nums">{Math.round(progress)}%</strong>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Free delivery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
            <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${remaining === 0 ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${progress}%` }} />
          </div>
          {remaining === 0 && <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-4 w-4" /> You've qualified for free Nairobi delivery!</p>}
        </>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Items requiring a custom quote are reviewed separately and don't count toward the delivery threshold.</p>
      )}
      {hasQuoteItems && hasPricedItems && <p className="mt-2 text-[11px] text-muted-foreground">Custom-quote items are reviewed separately.</p>}
    </section>
  );
}
