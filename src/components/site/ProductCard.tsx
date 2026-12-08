import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShoppingBag, ImageOff, MessageCircle } from "lucide-react";
import { type Product, productSlug } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";

import { connectorLabels } from "@/lib/product-discovery";
import { cleanProductName, needsPhoneModel, productBenefit, productBrand, productCompatibility, productCategory } from "@/lib/shop-catalogue";
import { toast } from "sonner";

export function ProductCard({ p }: { p: Product }) {
  const { add, setOpen } = useCart();
  const [phoneModel, setPhoneModel] = useState("");
  const [colour, setColour] = useState("");
  const name = cleanProductName(p.name);
  const needsModel = needsPhoneModel(p);
  const details = [phoneModel.trim() ? `Phone model: ${phoneModel.trim()}` : "", colour.trim() ? `Colour: ${colour.trim()}` : ""].filter(Boolean);
  const orderId = details.length ? `${p.id}-${phoneModel.trim().toLowerCase()}-${colour.trim().toLowerCase()}` : p.id;

  const addToCart = () => {
    if ((needsModel || p.compatible_models?.length) && !phoneModel.trim()) {
      toast.error("Please select your phone model.");
      return;
    }
    if (p.available_colours?.length && !colour.trim()) {\n      toast.error("Please select a colour.");\n      return;\n    }\n    add({ id: orderId, productId: p.id, name, price: p.price, details });
    toast.success(`${name} added to your cart`);
    setOpen(true);
  };

  return (
    <article className="group flex min-w-0 flex-col rounded-xl border bg-card p-2.5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-3">
      <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
        <div className="relative aspect-square overflow-hidden rounded-lg bg-surface">
          {p.image_url ? <img src={p.image_url} alt={`${name} — ${productCategory(p)} at Ngara Tech Hub`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>}
          {!p.in_stock && <span className="absolute left-2 top-2 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">Out of stock</span>}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{productCategory(p)}</span>
          {productBrand(p) !== "Other" && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold">{productBrand(p)}</span>}
        </div>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-snug group-hover:underline sm:text-base">{name}</h3>
      </Link>
      <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">{productBenefit(p)}</p>
      <div className="mt-2 flex min-h-5 flex-wrap gap-1.5 text-[10px]">
        <span className={p.in_stock ? "font-semibold text-whatsapp" : "font-semibold text-muted-foreground"}>{p.in_stock ? "In stock" : "Unavailable"}</span>
        {connectorLabels(p).map((label) => <span key={label} className="rounded border px-1.5 py-0.5 text-muted-foreground">{label}</span>)}
        {(p.compatible_models?.length ? p.compatible_models.slice(0, 3) : productCompatibility(p)).map((label) => <span key={label} className="rounded border border-primary/20 bg-primary/5 px-1.5 py-0.5 text-muted-foreground">{label}</span>)}
        {p.compatible_models?.length > 3 && <span className="text-muted-foreground">+{p.compatible_models.length - 3} models</span>}
      </div>
      <div className="mt-3">
        {p.price == null ? <p className="text-base font-extrabold tracking-tight">Price on request</p> : <>
          <p className="text-xs text-muted-foreground line-through">{formatKES(p.price)}</p>
          <p className="text-base font-extrabold tracking-tight">{formatKES(Math.round(p.price) - Math.round(Math.round(p.price) * 0.05))}</p>
          <p className="text-[10px] font-semibold text-primary">Online checkout price · 5% off</p>
        </>}
      </div>

      {p.in_stock && p.price != null ? (
        <>
          {(needsModel || p.compatible_models?.length || p.available_colours?.length) ? <div className="mt-2 grid gap-2">
            {(needsModel || p.compatible_models?.length > 0) && <label className="text-[11px] font-medium text-muted-foreground">Phone model *
              {p.compatible_models?.length ? <select required value={phoneModel} onChange={(e) => setPhoneModel(e.target.value)} aria-label={`Phone model for ${name}`} className="mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-xs text-foreground"><option value="">Select phone model</option>{p.compatible_models.map((model) => <option key={model} value={model}>{model}</option>)}</select> : <input required value={phoneModel} onChange={(e) => setPhoneModel(e.target.value)} placeholder="Enter your phone model" aria-label={`Phone model for ${name}`} className="mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-xs text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15" />}
            </label>}
            {p.available_colours?.length ? <label className="text-[11px] font-medium text-muted-foreground">Colour *
              <select required value={colour} onChange={(e) => setColour(e.target.value)} aria-label={`Colour for ${name}`} className="mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-xs text-foreground"><option value="">Select colour</option>{p.available_colours.map((value) => <option key={value} value={value}>{value}</option>)}</select>
            </label> : (needsModel && <label className="text-[11px] font-medium text-muted-foreground">Colour (optional)
              <input value={colour} onChange={(e) => setColour(e.target.value)} placeholder="Enter preferred colour" aria-label={`Colour for ${name}`} className="mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-xs text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15" />
            </label>)}
          </div> : null}
          <Button onClick={addToCart} aria-label={`Add ${name} to cart`} className="mt-3 h-10 w-full gap-2 text-sm font-semibold transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
            <ShoppingBag className="h-4 w-4" /> Add to cart
          </Button>
        </>
      ) : (
        <div className="mt-3 grid gap-2">
           
          <a href={waLink(p.in_stock ? `Hello Ngara Tech Hub, please confirm the price of ${name}.` : `Hello Ngara Tech Hub, please notify me when ${name} is available. Is there an alternative in stock?`)} target="_blank" rel="noreferrer" aria-label={`Ask on WhatsApp about ${name} availability`} className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-whatsapp/30 text-xs font-semibold text-foreground transition-colors hover:bg-whatsapp/10">
            <MessageCircle className="h-3.5 w-3.5" /> {p.in_stock ? "Ask price on WhatsApp" : "Notify me on WhatsApp"}
          </a>
        </div>
      )}
    </article>
  );
}
