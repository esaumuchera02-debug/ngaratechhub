import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ImageOff, ShoppingCart, X, Eye } from "lucide-react";
import { useCart } from "@/lib/cart";
import { type Product, productSlug } from "@/lib/products";
import { formatKES } from "@/lib/business";
import { connectorLabels } from "@/lib/product-discovery";
import { cleanProductName, productBenefit, productBrand, productCompatibility, productCategory } from "@/lib/shop-catalogue";
import { ProductRating } from "@/components/site/ProductRating";

export function ProductCard({ p, onCompare, isCompared = false, compareDisabled = false }: { p: Product; onCompare?: (product: Product) => void; isCompared?: boolean; compareDisabled?: boolean }) {
  const { add, setOpen } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickModel, setQuickModel] = useState("");
  const [quickColour, setQuickColour] = useState("");
  const quickColours = quickModel && p.model_colours?.[quickModel] ? p.model_colours[quickModel] : (p.model_colours && Object.keys(p.model_colours).length ? [] : (p.available_colours ?? []));
  const quickImage = (quickModel && quickColour && p.variant_images?.[quickModel]?.[quickColour]) || (!quickModel && quickColour && p.colour_images?.[quickColour]) || p.image_url;
  const quickViewAdd = () => {
    if (p.compatible_models?.length && !quickModel) return;
    if (quickColours.length && !quickColour) return;
    const details = [quickModel ? `Phone model: ${quickModel}` : "", quickColour ? `Colour: ${quickColour}` : ""].filter(Boolean);
    add({ id: details.length ? `${p.id}-${quickModel.toLowerCase()}-${quickColour.toLowerCase()}` : p.id, productId: p.id, name, price: p.price, details });
    setQuickViewOpen(false);
    setJustAdded(true);
    setOpen(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };
  const name = cleanProductName(p.name);
  const quickAdd = () => {
    add({ id: p.id, productId: p.id, name, price: p.price });
    setJustAdded(true);
    setOpen(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };
  const hasOptions = Boolean(p.compatible_models?.length || p.available_colours?.length);
  const detailLabel = hasOptions ? "View options" : "View product";

  return (
    <article className="paper-stock-card group flex min-w-0 flex-col p-2.5 sm:p-3">
      <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="flex h-full flex-col rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
        <div className="relative aspect-square overflow-hidden rounded-lg border border-foreground/5 bg-surface shadow-sm">
          {p.image_url ? <img src={p.image_url} alt={`${name} — ${productCategory(p)} at Ngara Tech Hub`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>}
          {!p.in_stock && <span className="absolute left-2 top-2 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">Out of stock</span>}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{productCategory(p)}</span>
          {productBrand(p) !== "Other" && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold">{productBrand(p)}</span>}
        </div>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-snug group-hover:underline sm:text-base">{name}</h3>
        <div className="mt-1 min-h-4"><ProductRating productId={p.id} compact /></div>
        <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">{productBenefit(p)}</p>
        <div className="mt-2 flex min-h-5 flex-wrap gap-1.5 text-[10px]">
          <span className={p.in_stock ? "font-semibold text-whatsapp" : "font-semibold text-muted-foreground"}>{p.in_stock ? "In stock" : "Unavailable"}</span>
          {p.in_stock && <span className="rounded-full border border-emerald-600/25 bg-emerald-500/5 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400">In stock · Highlands Plaza</span>}
          {connectorLabels(p).map((label) => <span key={label} className="rounded border px-1.5 py-0.5 text-muted-foreground">{label}</span>)}
          {(p.compatible_models?.length ? p.compatible_models.slice(0, 3) : productCompatibility(p)).map((label) => <span key={label} className="rounded border border-primary/20 bg-primary/5 px-1.5 py-0.5 text-muted-foreground">{label}</span>)}
          {(p.compatible_models?.length ?? 0) > 3 && <span className="text-muted-foreground">+{(p.compatible_models?.length ?? 0) - 3} models</span>}
        </div>
        <div className="mt-3">
          {p.price == null ? <p className="text-base font-extrabold tracking-tight">Price on request</p> : <>
            <p className="flex items-baseline gap-1.5"><span className="text-[10px] font-semibold text-muted-foreground">KES</span><span className="text-xl font-extrabold tracking-tight tabular-nums">{p.price.toLocaleString("en-KE")}</span></p>
            <p className="text-[10px] font-semibold text-primary">First-order price: {formatKES(Math.round(p.price * 0.95))} · Save 5%</p>
          </>}
        </div>
        <span className="mt-auto inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
          {detailLabel}
        </span>
      </Link>
      {p.in_stock && !hasOptions && p.price != null && <button type="button" onClick={quickAdd} aria-live="polite" className={`quick-add-button mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-primary/30 bg-primary/5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground ${justAdded ? "is-added" : ""}`}>{justAdded ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}{justAdded ? "Added!" : "Quick add"}</button>}
      <button type="button" onClick={() => { setQuickModel(""); setQuickColour(""); setQuickViewOpen(true); }} className="mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-border bg-background text-xs font-semibold transition hover:border-primary hover:bg-primary/5"><Eye className="h-3.5 w-3.5" /> Quick view</button>
      {!p.in_stock && <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="mt-2 inline-flex h-8 items-center justify-center text-[11px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Notify me when restocked</Link>}
      {onCompare && <button type="button" onClick={() => onCompare(p)} disabled={compareDisabled && !isCompared} aria-pressed={isCompared} className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">{isCompared ? "✓ Added to compare" : compareDisabled ? "Compare limit reached" : "＋ Compare"}</button>}

    </article>
  );
}
