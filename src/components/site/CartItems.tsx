import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCart, type CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";

/** Cart rows shared by the cart page and the cart drawer. */
export function CartItemList({ items, highlightId, roomy = false }: { items: CartItem[]; highlightId?: string | null; roomy?: boolean }) {
  const { setQty, remove, add } = useCart();
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [expandedBreakdowns, setExpandedBreakdowns] = useState<string[]>([]);
  const removalTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => () => {
    removalTimers.current.forEach((timer) => clearTimeout(timer));
    removalTimers.current.clear();
  }, []);

  const removeWithUndo = (item: CartItem) => {
    setRemovingIds((current) => [...current, item.id]);
    const timer = setTimeout(() => {
      remove(item.id);
      removalTimers.current.delete(item.id);
    }, 180);
    removalTimers.current.set(item.id, timer);
    toast(`${item.name} removed`, {
      action: {
        label: "Undo",
        onClick: () => {
          const pendingTimer = removalTimers.current.get(item.id);
          if (pendingTimer) {
            clearTimeout(pendingTimer);
            removalTimers.current.delete(item.id);
            setRemovingIds((current) => current.filter((id) => id !== item.id));
          } else {
            add(item, item.qty);
          }
        },
      },
      duration: 6000,
    });
  };

  return (
    <ul className={roomy ? "space-y-3" : "divide-y"}>
      {items.map((i) => {
        const isNew = !!highlightId && i.id === highlightId;
        return (
          <li
            key={i.id}
            className={roomy ? `overflow-hidden rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[max-height,opacity,transform,padding,margin] duration-200 ease-out motion-reduce:transition-none sm:p-5 lg:p-6 ${removingIds.includes(i.id) ? "-translate-x-2 scale-[0.98] !m-0 !border-0 !p-0 opacity-0" : "opacity-100"} ${isNew ? "border-brand ring-1 ring-brand" : ""}` : "py-4"}
            style={roomy ? { maxHeight: removingIds.includes(i.id) ? 0 : 1000 } : undefined}
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                {isNew && <span className="mb-1.5 inline-flex rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">Just added</span>}
                <p className={`font-semibold leading-snug ${roomy ? "text-base lg:text-lg" : "truncate text-sm"}`}>{i.name}</p>
                <p className="text-xs text-muted-foreground">
                  {i.price == null ? "Price to be confirmed before payment" : `${formatKES(i.price)}${i.details ? " per order" : " each"}`}
                </p>
              </div>
              <button onClick={() => removeWithUndo(i)} aria-label={`Remove ${i.name}`} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-200 hover:bg-secondary hover:text-destructive active:scale-95 motion-reduce:transition-none">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {i.details && i.details.length > 0 && !i.printOrder && (
              <ul className={`mt-2 space-y-0.5 leading-snug text-muted-foreground ${roomy ? "text-xs sm:text-sm" : "text-[11px]"}`}>
                {i.details.map((d) => <li key={d}>{d}</li>)}
              </ul>
            )}

            {roomy && i.printOrder?.attachments && i.printOrder.attachments.length > 0 && (
              <div className="mt-3 rounded-lg border bg-background p-3">
                <p className="text-xs font-semibold">Attached print files</p>
                <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                  {i.printOrder.attachments.map((file) => <li key={file.path} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate">{file.name}</span><span className="shrink-0 tabular-nums">{(file.size / 1024 / 1024).toFixed(1)} MB</span></li>)}
                </ul>
              </div>
            )}

            {roomy && !i.printOrder && i.lines && i.lines.length > 0 && (
              <dl className="mt-3 space-y-1.5 rounded-lg bg-surface px-3.5 py-3 text-sm">
                {i.lines.map((l) => <div key={l.label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{l.label}</dt><dd className={l.amount === undefined ? "text-right text-xs text-muted-foreground" : "font-medium"}>{l.amount === undefined ? "Confirmed on WhatsApp" : formatKES(l.amount)}</dd></div>)}
              </dl>
            )}
            {roomy && i.printOrder && ((i.details?.length ?? 0) > 0 || (i.lines?.length ?? 0) > 0) && (
              <div className="mt-3">
                <button type="button" aria-expanded={expandedBreakdowns.includes(i.id)} onClick={() => setExpandedBreakdowns((current) => current.includes(i.id) ? current.filter((id) => id !== i.id) : [...current, i.id])} className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-xs font-semibold text-primary transition-colors hover:bg-secondary">
                  {expandedBreakdowns.includes(i.id) ? "Hide breakdown" : "View breakdown"}
                </button>
                {expandedBreakdowns.includes(i.id) && (
                  <div className="mt-2 space-y-3">
                    {i.details && i.details.length > 0 && <ul className="space-y-0.5 leading-snug text-xs text-muted-foreground sm:text-sm">{i.details.map((d) => <li key={d}>{d}</li>)}</ul>}
                    {i.lines && i.lines.length > 0 && <dl className="space-y-1.5 rounded-lg bg-surface px-3.5 py-3 text-sm">{i.lines.map((l) => <div key={l.label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{l.label}</dt><dd className={l.amount === undefined ? "text-right text-xs text-muted-foreground" : "font-medium"}>{l.amount === undefined ? "Confirmed on WhatsApp" : formatKES(l.amount)}</dd></div>)}</dl>}
                  </div>
                )}
              </div>
            )}
            {!roomy && i.pending && i.pending.length > 0 && (
              <p className="mt-0.5 text-[11px] text-foreground/70">To confirm: {i.pending.join(", ")}</p>
            )}

            <div className={`mt-4 flex items-center justify-between gap-3 ${roomy ? "border-t pt-4" : ""}`}>
              <div className="flex items-center rounded-lg border bg-background">
                <button className="inline-flex h-11 w-11 items-center justify-center rounded-l-lg disabled:opacity-30 transition-colors duration-200 hover:bg-secondary active:scale-95 motion-reduce:transition-none" disabled={i.qty <= 1} onClick={() => setQty(i.id, i.qty - 1)} aria-label={`Decrease quantity of ${i.name}`}><Minus className="h-3.5 w-3.5" /></button>
                <span className="w-8 text-center text-sm font-semibold" aria-label={`Quantity of ${i.name}`}>{i.qty}</span>
                <button className="inline-flex h-11 w-11 items-center justify-center rounded-r-lg transition-colors duration-200 hover:bg-secondary active:scale-95 motion-reduce:transition-none" onClick={() => setQty(i.id, i.qty + 1)} aria-label={`Increase quantity of ${i.name}`}><Plus className="h-3.5 w-3.5" /></button>
              </div>
              <p className="text-sm font-extrabold tabular-nums lg:text-base">{i.price == null ? "Quote needed" : formatKES(i.price * i.qty)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
