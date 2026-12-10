import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ShoppingBag, Smartphone } from "lucide-react";
import { useCart, type CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { productSlug, type Product } from "@/lib/products";
import { cleanProductName } from "@/lib/shop-catalogue";
import { toast } from "sonner";

export function PhoneBundleCustomizer({ products }: { products: Product[] }) {
  const [model, setModel] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const { add, setOpen } = useCart();
  const models = useMemo(() => [...new Set(products.flatMap((p) => [...(p.compatible_models ?? []), ...Object.keys(p.model_colours ?? {})]))].sort((a, b) => a.localeCompare(b)), [products]);
  const compatible = useMemo(() => model ? products.filter((p) => p.in_stock && (p.compatible_models?.includes(model) || Object.prototype.hasOwnProperty.call(p.model_colours ?? {}, model) || (!p.compatible_models?.length && !Object.keys(p.model_colours ?? {}).length))).sort((a,b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER)) : [], [products, model]);
  const chosen = compatible.filter((p) => selected.includes(p.id));
  const total = chosen.reduce((sum, p) => sum + (p.price ?? 0), 0);
  const canAdd = chosen.length > 0 && chosen.every((p) => p.price != null && !p.available_colours?.length && !Object.keys(p.model_colours ?? {}).length);
  const toggle = (id: string) => setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const addBundle = () => {
    if (!canAdd) return;
    chosen.forEach((p) => {
      const item: Omit<CartItem, "qty"> = { id: p.id, productId: p.id, name: cleanProductName(p.name), price: p.price, details: [`Phone model: ${model}`, "Selected in accessory bundle"] };
      add(item);
    });
    toast.success(`${chosen.length} compatible accessories added to your cart`);
    setOpen(true);
  };
  return (
    <section className="mt-12 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-5 md:p-7" aria-labelledby="phone-bundle-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="eyebrow">BUILD YOUR SETUP</p><h2 id="phone-bundle-title" className="display mt-2 text-2xl md:text-3xl">Create your phone accessory bundle</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Choose your exact phone model to find compatible accessories, select what you need and add them together.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs font-semibold"><Smartphone className="h-4 w-4 text-primary" /> Model-matched picks</span>
      </div>
      <label className="mt-6 block max-w-md text-sm font-semibold">1. Select your phone model
        <select value={model} onChange={(e) => { setModel(e.target.value); setSelected([]); }} className="mt-2 h-12 w-full rounded-lg border bg-background px-3">
          <option value="">Choose your phone model</option>
          {models.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      {!model ? <p className="mt-4 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Your compatible accessories will appear here after you choose a model.</p> : compatible.length === 0 ? <p className="mt-4 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">We don't have model-tagged accessories for {model} in stock right now. Ask us to check availability.</p> : <>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">2. Choose compatible accessories</h3><p className="text-xs text-muted-foreground">{compatible.length} in-stock options for {model}</p></div><button type="button" onClick={() => setSelected(compatible.filter((p) => p.price != null && !p.available_colours?.length && !Object.keys(p.model_colours ?? {}).length).map((p) => p.id))} className="text-xs font-semibold text-primary underline">Select quick-add items</button></div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {compatible.map((p) => {
            const active = selected.includes(p.id);
            const needsOptions = Boolean(p.available_colours?.length || Object.keys(p.model_colours ?? {}).length);
            return <article key={p.id} className={`relative rounded-xl border bg-card p-3 transition ${active ? "border-primary ring-1 ring-primary/30" : "hover:border-primary/40"}`}>
              <button type="button" onClick={() => toggle(p.id)} aria-pressed={active} className="absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full border bg-background text-primary shadow-sm" aria-label={`${active ? "Remove" : "Add"} ${p.name} ${active ? "from" : "to"} bundle`}>{active ? <Check className="h-4 w-4" /> : <span className="text-lg leading-none">+</span>}</button>
              <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="block">
                <div className="aspect-square overflow-hidden rounded-lg bg-surface">{p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-xs text-muted-foreground">Accessory</div>}</div>
                <h4 className="mt-2 line-clamp-2 pr-5 text-sm font-semibold">{cleanProductName(p.name)}</h4>
                <p className="mt-1 text-sm font-bold">{p.price != null ? formatKES(p.price) : "Price on request"}</p>
              </Link>
              {needsOptions && <p className="mt-1 text-[11px] text-muted-foreground">Model / colour options on product page</p>}
            </article>;
          })}
        </div>
        <div className="mt-5 flex flex-col gap-3 rounded-xl border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs text-muted-foreground">Your bundle · {chosen.length} selected</p><p className="text-2xl font-black tabular-nums">{formatKES(total)}</p><p className="text-xs text-muted-foreground">Current listed-price subtotal. Any bundle offer is shown only when configured by the shop.</p></div>
          <button type="button" disabled={!canAdd} onClick={addBundle} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:pointer-events-none disabled:opacity-50"><ShoppingBag className="h-4 w-4" /> Add selected to cart</button>
        </div>
        {chosen.some((p) => p.available_colours?.length || Object.keys(p.model_colours ?? {}).length) && <p className="mt-2 text-xs text-muted-foreground">Some selected products need a colour or variant choice. Open those product pages to select the exact option before adding them to your cart.</p>}
      </>}
    </section>
  );
}
