import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, ImageOff, ShoppingCart, X, Eye } from "lucide-react";
import { useCart } from "@/lib/cart";
import { triggerHaptic } from "@/lib/haptics";
import { type Product, productSlug } from "@/lib/products";
import { formatKES } from "@/lib/business";
import { connectorLabels } from "@/lib/product-discovery";
import { cleanProductName, needsPhoneModel, productBenefit, productBrand, productCompatibility, productCategory } from "@/lib/shop-catalogue";
import { ProductRating } from "@/components/site/ProductRating";
import { getAvailableProductColours } from "@/lib/product-variants";

export function ProductCard({ p, onCompare, isCompared = false, compareDisabled = false }: { p: Product; onCompare?: (product: Product) => void; isCompared?: boolean; compareDisabled?: boolean }) {
  const { add, setOpen } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickModel, setQuickModel] = useState("");
  const [quickColour, setQuickColour] = useState("");
  const [quickCustomModel, setQuickCustomModel] = useState("");
  const quickColours = getAvailableProductColours(p.available_colours, p.model_colours, quickModel || quickCustomModel.trim());
  const quickImage = (quickModel && quickColour && p.variant_images?.[quickModel]?.[quickColour]) || (!quickModel && quickColour && p.colour_images?.[quickColour]) || p.image_url;
  const quickViewAdd = () => {
    const selectedModel = quickModel || quickCustomModel.trim();
    if ((p.compatible_models?.length || (needsPhoneModel(p) && !p.compatible_models?.length)) && !selectedModel) { triggerHaptic("warning"); return; }
    if (quickColours.length && !quickColour) { triggerHaptic("warning"); return; }
    const details = [selectedModel ? `Phone model: ${selectedModel}` : "", quickColour ? `Colour: ${quickColour}` : ""].filter(Boolean);
    add({ id: details.length ? `${p.id}-${selectedModel.toLowerCase()}-${quickColour.toLowerCase()}` : p.id, productId: p.id, name, price: p.price, details });
    setQuickViewOpen(false);
    setJustAdded(true);
    setOpen(false);
    window.setTimeout(() => setJustAdded(false), 1400);
  };
  const name = cleanProductName(p.name);
  const quickAdd = () => {
    add({ id: p.id, productId: p.id, name, price: p.price });
    setJustAdded(true);
    setOpen(false);
    window.setTimeout(() => setJustAdded(false), 1400);
  };
  const hasOptions = Boolean(p.compatible_models?.length || p.available_colours?.length);
  const detailLabel = hasOptions ? "View options" : "View product";

  return (
    <>
    <article className="paper-stock-card group flex min-w-0 flex-col p-2.5 sm:p-3">
      <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="flex h-full flex-col rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
        <div className="relative aspect-square overflow-hidden rounded-lg border border-foreground/5 bg-surface shadow-sm">
          {p.image_url ? <img src={p.image_url} alt={`${name} — ${productCategory(p)} at Ngara Tech Hub`} loading="lazy" decoding="async" className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.05]" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>}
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
      <button type="button" onClick={() => { triggerHaptic("tap"); setQuickModel(""); setQuickColour(""); setQuickCustomModel(""); setQuickViewOpen(true); }} className="mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-border bg-background text-xs font-semibold transition hover:border-primary hover:bg-primary/5"><Eye className="h-3.5 w-3.5" /> Quick view</button>
      {!p.in_stock && <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="mt-2 inline-flex h-8 items-center justify-center text-[11px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Notify me when restocked</Link>}
      {onCompare && <button type="button" onClick={() => onCompare(p)} disabled={compareDisabled && !isCompared} aria-pressed={isCompared} className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">{isCompared ? "✓ Added to compare" : compareDisabled ? "Compare limit reached" : "＋ Compare"}</button>}

    </article>
    {quickViewOpen && createPortal(<div className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { triggerHaptic("tap"); setQuickViewOpen(false); } }}>
      <section role="dialog" aria-modal="true" aria-label={`Quick view: ${name}`} className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-background p-4 shadow-2xl sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Quick view</p><h2 className="text-base font-bold">{name}</h2></div><button type="button" onClick={() => { triggerHaptic("tap"); setQuickViewOpen(false); }} aria-label="Close quick view" className="rounded-full border p-2 hover:bg-muted"><X className="h-4 w-4" /></button></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl bg-secondary/40">{quickImage ? <img src={quickImage} alt={name} className="max-h-64 w-full object-contain" /> : <ImageOff className="h-8 w-8 text-muted-foreground" />}</div>
          <div className="min-w-0">
            <p className="text-xl font-extrabold tabular-nums">{p.price == null ? "Price on request" : formatKES(p.price)}</p>
            <p className={`mt-1 text-xs font-semibold ${p.in_stock ? "text-emerald-700" : "text-muted-foreground"}`}>{p.in_stock ? "In stock" : "Currently unavailable"}</p>
            {needsPhoneModel(p) && !p.compatible_models?.length && <label className="mt-4 block text-xs font-bold">Enter phone model<input value={quickCustomModel} onChange={(event) => setQuickCustomModel(event.target.value)} maxLength={80} placeholder="e.g. Samsung Galaxy A17" className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm font-normal" /></label>}
            {Boolean(p.compatible_models?.length) && <fieldset className="mt-4"><legend className="text-xs font-bold">Choose phone model</legend><div className="mt-2 flex flex-wrap gap-2">{p.compatible_models!.map((model) => <button key={model} type="button" aria-pressed={quickModel === model} onClick={() => { triggerHaptic("tap"); setQuickModel(model); setQuickColour(""); }} className={`rounded-full border px-3 py-2 text-xs font-semibold ${quickModel === model ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary"}`}>{model}</button>)}</div></fieldset>}
            {(quickColours.length > 0 || (p.available_colours?.length ?? 0) > 0) && <fieldset className="mt-4"><legend className="text-xs font-bold">Choose colour</legend>{!quickColours.length ? <p className="mt-2 text-xs text-muted-foreground">Choose a phone model first to see its available colours.</p> : <div className="mt-2 flex flex-wrap gap-2">{quickColours.map((colour) => <button key={colour} type="button" aria-pressed={quickColour === colour} onClick={() => { triggerHaptic("tap"); setQuickColour(colour); }} className={`rounded-full border px-3 py-2 text-xs font-semibold ${quickColour === colour ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary"}`}>{colour}</button>)}</div>}</fieldset>}
            <p className="mt-4 text-xs text-muted-foreground">Your selected model and colour will be included in your cart.</p>
            <button type="button" disabled={!p.in_stock || p.price == null || (Boolean(p.compatible_models?.length) && !quickModel) || (needsPhoneModel(p) && !p.compatible_models?.length && !quickCustomModel.trim()) || (quickColours.length > 0 && !quickColour)} onClick={quickViewAdd} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><ShoppingCart className="h-4 w-4" /> Add selected item to cart</button>
            <Link to="/shop/$productId" params={{ productId: productSlug(p) }} onClick={() => setQuickViewOpen(false)} className="mt-2 block text-center text-xs font-semibold text-primary underline underline-offset-4">Full product details</Link>
          </div>
        </div>
      </section>
    </div>, document.body)}
    </>
  );
}
