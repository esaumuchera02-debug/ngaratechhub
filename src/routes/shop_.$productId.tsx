import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, ImageOff, ShoppingBag, MessageCircle, X, ZoomIn, Truck, CreditCard, MapPin } from "lucide-react";
import { productQuery, productsQuery, productSlug } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";

import { pageHead, SITE_URL } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { connectorLabels, relatedProducts } from "@/lib/product-discovery";
import { cleanProductName, needsPhoneModel, productBenefit, productBrand, productCategory } from "@/lib/shop-catalogue";
import { toast } from "sonner";
import { ProductReviews } from "@/components/site/ProductReviews";
import { FrequentlyBoughtTogether } from "@/components/site/FrequentlyBoughtTogether";
import { supabase } from "@/integrations/supabase/client";
import { ProductRating } from "@/components/site/ProductRating";
import { MpesaTillCopy } from "@/components/site/MpesaTillCopy";
import { parseRecentlyViewedProductIds, RECENTLY_VIEWED_PRODUCTS_KEY, rememberRecentlyViewedProduct } from "@/lib/recently-viewed";

const UUID = /^[0-9a-f-]{36}$/i;

export const Route = createFileRoute("/shop_/$productId")({
  loader: async ({ context, params }) => {
    const catalogue = await context.queryClient.ensureQueryData(productsQuery);
    const product = UUID.test(params.productId)
      ? catalogue.find((item) => item.id === params.productId)
      : catalogue.find((item) =>
          productSlug(item) === params.productId ||
          params.productId.endsWith(`-${item.id.slice(0, 8).toLowerCase()}`),
        );

    if (!product) throw notFound();

    const canonicalSlug = productSlug(product);
    if (params.productId !== canonicalSlug) {
      throw redirect({
        to: "/shop/$productId",
        params: { productId: canonicalSlug },
        replace: true,
        statusCode: 308,
      });
    }

    await context.queryClient.ensureQueryData(productQuery(product.id));
    const { data: approvedRatings } = await supabase.from("product_reviews").select("rating").eq("product_id", product.id).eq("status", "approved").limit(500);
    const ratingCount = approvedRatings?.length ?? 0;
    const ratingAverage = ratingCount ? approvedRatings!.reduce((sum, review) => sum + review.rating, 0) / ratingCount : 0;
    return {
      id: product.id,
      name: cleanProductName(product.name),
      rawName: product.name,
      description: product.description,
      image: product.image_url,
      price: product.price,
      inStock: product.in_stock,
      category: productCategory(product),
      brand: productBrand(product),
      ratingCount,
      ratingAverage,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Product | Ngara Tech Hub" }, { name: "robots", content: "noindex" }] };

    const path = `/shop/${productSlug({ id: loaderData.id, name: loaderData.rawName })}`;
    const desc = loaderData.description?.slice(0, 155) || `${loaderData.name} at Ngara Tech Hub, Ngara, Nairobi. Shop online with M-PESA checkout.`;
    const img = loaderData.image?.startsWith("https://") ? loaderData.image : undefined;
    const canonicalUrl = `${SITE_URL}${path}`;
    const productData = {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${canonicalUrl}#product`,
      name: loaderData.name,
      description: desc,
      sku: loaderData.id,
      category: loaderData.category,
      ...(loaderData.brand !== "Other" ? { brand: { "@type": "Brand", name: loaderData.brand } } : {}),
      ...(img ? { image: [img] } : {}),
      ...(loaderData.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: loaderData.ratingAverage.toFixed(1), reviewCount: loaderData.ratingCount, bestRating: 5, worstRating: 1 } } : {}),
      url: canonicalUrl,
      ...(loaderData.price !== null && Number.isFinite(loaderData.price) && loaderData.price > 0
        ? {
            offers: {
              "@type": "Offer",
              url: canonicalUrl,
              priceCurrency: "KES",
              price: loaderData.price.toFixed(2),
              availability: `https://schema.org/${loaderData.inStock ? "InStock" : "OutOfStock"}`,
              itemCondition: "https://schema.org/NewCondition",
              seller: { "@type": "Organization", name: "Ngara Tech Hub" },
            },
          }
        : {}),
    };
    const breadcrumbData = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
        { "@type": "ListItem", position: 3, name: loaderData.name, item: canonicalUrl },
      ],
    };

    const socialHead = pageHead(path, `${loaderData.name} | Ngara Tech Hub Shop`, desc, img);
    const productMeta = [
      { property: "og:type", content: "product" },
      { property: "product:price:amount", content: loaderData.price !== null && Number.isFinite(loaderData.price) && loaderData.price > 0 ? loaderData.price.toFixed(2) : undefined },
      { property: "product:price:currency", content: loaderData.price !== null && Number.isFinite(loaderData.price) && loaderData.price > 0 ? "KES" : undefined },
      { property: "product:availability", content: loaderData.inStock ? "in stock" : "out of stock" },
      ...(img ? [{ property: "og:image:alt", content: loaderData.name }] : []),
    ].filter((meta): meta is { property: string; content: string } => Boolean(meta.content));
    return {
      ...socialHead,
      meta: [...socialHead.meta.filter((meta) => !("property" in meta && meta.property === "og:type")), ...productMeta],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(productData).replace(/</g, "\\u003c") },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbData).replace(/</g, "\\u003c") },
      ],
    };
  },
  notFoundComponent: () => <section className="container-site py-24 text-center"><h1 className="display text-4xl">Product not found</h1><Link to="/shop" className="mt-6 inline-block underline">Back to the shop</Link></section>,
  errorComponent: () => <section className="container-site py-24 text-center"><h1 className="display text-4xl">Couldn't load this product</h1><Link to="/shop" className="mt-6 inline-block underline">Back to the shop</Link></section>,
  component: ProductPage,
});

function colourHex(value: string) {
  // Normalise admin-entered names so spaces, hyphens and capitalisation
  // do not prevent a colour swatch from resolving.
  const key = value.trim().toLowerCase().replace(/[\\s_-]+/g, "");
  const colours: Record<string, string> = {
    red: "#ef4444",
    blue: "#2563eb",
    royalblue: "#2563eb",
    yellow: "#facc15",
    black: "#000000",
    matteblack: "#000000",
    white: "#ffffff",
    clear: "#e5f4f8",
    pink: "#ec4899",
    softpink: "#ec4899",
    hotpink: "#ff69b4",
    babypink: "#f4c2c2",
    lightpink: "#ffb6c1",
    green: "#16a34a",
    purple: "#9333ea",
    vibrantpurple: "#9333ea",
    lightpurple: "#b19cd9",
    lavender: "#b19cd9",
    orange: "#f97316",
    grey: "#9ca3af",
    gray: "#9ca3af",
    gold: "#d4af37",
    silver: "#c0c0c0",
    navy: "#1e3a8a",
    navyblue: "#000080",
    brown: "#92400e",
    beige: "#d6c3a1",
  };

  // Unknown names use a visible neutral fallback instead of invalid CSS
  // values that browsers silently render as white/transparent.
  return colours[key] ?? "#9ca3af";
}

function ProductPage() {
  const { id } = Route.useLoaderData();
  const { data: p } = useSuspenseQuery(productQuery(id));
  const { data: catalogue } = useSuspenseQuery(productsQuery);
  const { add, setOpen, count } = useCart();
  const [phoneModel, setPhoneModel] = useState("");
  const [colour, setColour] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [galleryImage, setGalleryImage] = useState<string | null>(null);
  useEffect(() => {
    if (!p?.id) return;
    try {
      const existing = parseRecentlyViewedProductIds(window.localStorage.getItem(RECENTLY_VIEWED_PRODUCTS_KEY));
      window.localStorage.setItem(RECENTLY_VIEWED_PRODUCTS_KEY, JSON.stringify(rememberRecentlyViewedProduct(existing, p.id)));
    } catch { /* Browsers may disable local storage; product browsing must still work. */ }
  }, [p?.id]);
  if (!p) return null;
  const hasPerModelColours = Boolean(p.model_colours && Object.keys(p.model_colours).length > 0);
  const availableColours = phoneModel && p.model_colours && Object.prototype.hasOwnProperty.call(p.model_colours, phoneModel)
    ? (p.model_colours[phoneModel] ?? [])
    : (hasPerModelColours ? [] : (p.available_colours ?? []));
  const modelColourImage = phoneModel && colour ? p.variant_images?.[phoneModel]?.[colour] : undefined;
  const selectedImage = galleryImage || modelColourImage || (!p.model_colours && colour && p.colour_images?.[colour]) || p.image_url;
  const galleryImages = [...new Set([selectedImage, p.image_url, ...Object.values(p.colour_images ?? {}), ...Object.values(p.variant_images ?? {}).flatMap((images) => Object.values(images))].filter((image): image is string => Boolean(image)))];
  const name = cleanProductName(p.name);
  const needsModel = needsPhoneModel(p);
  const related = relatedProducts(p, catalogue);
  const details = [phoneModel.trim() ? `Phone model: ${phoneModel.trim()}` : "", colour.trim() ? `Colour: ${colour.trim()}` : ""].filter(Boolean);

  const addToCart = () => {
    if ((needsModel || p.compatible_models?.length) && !phoneModel.trim()) { toast.error("Please select your phone model."); return; }
    if (availableColours.length && !colour.trim()) { toast.error("Please select a colour."); return; }
    add({ id: details.length ? `${p.id}-${phoneModel.trim().toLowerCase()}-${colour.trim().toLowerCase()}` : p.id, productId: p.id, name, price: p.price, details }, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
    toast.success(`${name} added to your cart`);
    setOpen(true);
  };

  return (
    <section className="product-page container-site min-w-0 max-w-full overflow-x-clip pb-44 pt-5 md:pb-16 md:pt-16">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Link to="/shop" className="hover:text-foreground">Shop</Link><span aria-hidden>›</span><Link to="/shop" search={{ category: productCategory(p) }} className="hover:text-foreground">{productCategory(p)}</Link><span aria-hidden>›</span><span aria-current="page" className="text-foreground">{name}</span></nav>
      <div className="mt-4 grid min-w-0 grid-cols-1 gap-6 md:mt-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:items-start md:gap-12">
        <div className="min-w-0 w-full max-w-full self-start md:sticky md:top-24"><button type="button" onClick={() => selectedImage && setZoomOpen(true)} aria-label="Zoom product image" className="group relative block aspect-square h-auto min-h-[220px] w-full max-w-full overflow-hidden rounded-xl bg-surface sm:max-h-[480px] md:max-h-[520px]">{selectedImage ? <img key={selectedImage} src={selectedImage} alt={`${name}${colour ? ` in ${colour}` : ""} at Ngara Tech Hub, Nairobi`} fetchPriority="high" className="nth-product-image h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-10 w-10" /></div>}<span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-3 py-1.5 text-xs font-semibold shadow"><ZoomIn className="h-3.5 w-3.5" /> Zoom</span></button>{galleryImages.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{galleryImages.map((image, index) => <button key={image} type="button" onClick={() => setGalleryImage(image)} aria-label={`View product image ${index + 1}`} className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-150 md:h-16 md:w-16 ${image === selectedImage ? "border-primary ring-2 ring-primary/15" : "border-border hover:border-primary/60"}`}><img src={image} alt={`${name} view ${index + 1}`} className="h-full w-full object-cover" /></button>)}</div>}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">{productCategory(p)}</span>
            {productBrand(p) !== "Other" && <span className="inline-flex items-center rounded-full border bg-background px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{productBrand(p)}</span>}
          </div>
          <h1 className="display mt-3 break-words text-2xl font-bold leading-tight [overflow-wrap:anywhere] md:text-3xl">{name}</h1>
          <div className="mt-2"><ProductRating productId={p.id} onClick={() => document.getElementById("product-reviews")?.scrollIntoView({ behavior: "smooth", block: "start" })} /></div>
          <p className="mt-3 text-sm text-muted-foreground">{productBenefit(p)}</p>
          <div className="mt-5 rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5"><div className="flex flex-wrap items-center gap-2"><p className="text-2xl font-bold">{p.price != null ? formatKES(p.price) : "Price on request"}</p>{p.price != null && <span className="rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary">KES {Math.round(p.price * 0.95).toLocaleString("en-KE")} with eligible first-order offer</span>}</div><div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${p.in_stock ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}><span className={`h-1.5 w-1.5 rounded-full ${p.in_stock ? "bg-emerald-500" : "bg-muted-foreground"}`} />{p.in_stock ? "In stock" : "Out of stock"}</span><span className="text-muted-foreground">Highlands Plaza pickup · Nairobi rider delivery</span></div></div>
          {p.in_stock && p.price != null ? <>
            {Boolean(needsModel || (p.compatible_models?.length ?? 0) > 0 || availableColours.length > 0) && <div className="mt-5 flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5">
              {(needsModel || (p.compatible_models?.length ?? 0) > 0) && <fieldset className="min-w-0 text-sm font-medium">
                <legend className="flex flex-wrap items-center gap-2 text-sm font-bold"><span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary-foreground">Step 1</span>Choose phone model *</legend>
                {p.compatible_models?.length ? <><p className="mt-1 mb-2 text-xs font-medium leading-relaxed text-foreground/75">Choose your exact phone model to see compatible colour options.</p><div className="flex flex-wrap gap-2" role="group" aria-label={`Choose phone model for ${name}`}>{p.compatible_models.map((model) => {
                  const modelHasColourSetup = Boolean(p.model_colours && Object.prototype.hasOwnProperty.call(p.model_colours, model));
                  return <button key={model} type="button" aria-pressed={phoneModel === model} onClick={() => { setPhoneModel(model); setColour(""); setGalleryImage(null); }} className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${phoneModel === model ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background hover:border-primary hover:bg-primary/5"}`}><span>{model}</span><span className={`ml-1.5 inline-block h-1.5 w-1.5 rounded-full ${p.in_stock ? "bg-emerald-500" : "bg-muted-foreground"}`} aria-label={p.in_stock ? "Product in stock" : "Product out of stock"} />{modelHasColourSetup && <span className="ml-1 text-[10px] opacity-80" aria-label="Colour options configured">•</span>}</button>;
                })}</div></> : <input required value={phoneModel} onChange={(e) => setPhoneModel(e.target.value)} placeholder="Enter your phone model" aria-label={`Phone model for ${name}`} className="mt-1.5 h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />}

              </fieldset>}
              {(availableColours.length > 0 || (Boolean(p.compatible_models?.length) && hasPerModelColours)) ? <div className="min-w-0 text-sm font-medium"><div className="flex min-h-[48px] items-center justify-between gap-3"><span className="flex flex-wrap items-center gap-2 font-bold"><span className="rounded-full border border-primary/30 bg-background px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary">Step 2</span>Colour *</span></div>
                {Boolean(p.compatible_models?.length) && !phoneModel ? <p className="mt-2 text-xs font-normal text-muted-foreground">Select your phone model first to see its available colours.</p> : availableColours.length ? <><div className="mt-3 flex items-center gap-3 rounded-lg border bg-background p-2"><span className="grid h-[84px] w-[84px] shrink-0 place-items-center overflow-hidden rounded-md border bg-secondary">{colour && (modelColourImage || (!hasPerModelColours && p.colour_images?.[colour])) ? <img key={modelColourImage || p.colour_images?.[colour]} src={modelColourImage || p.colour_images?.[colour]} alt={`${colour} ${name} selected variant preview`} className="h-full w-full object-contain" /> : <span className="h-full w-full" style={{ backgroundColor: colour ? colourHex(colour) : "transparent" }}>{!colour && <ImageOff className="m-auto h-6 w-6 text-muted-foreground" />}</span>}</span><div className="min-w-0"><p className="text-xs font-semibold">{colour ? `${colour} selected` : "Live colour preview"}</p><p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{colour ? "Preview of your selected finish. The main product photo updates to match." : "Tap a colour below to preview this exact variant."}</p></div></div><div className="mt-3 flex flex-wrap items-center gap-3">{availableColours.map((value) => <button key={value} type="button" onClick={() => { setColour(value); setGalleryImage(null); }} aria-label={`Select ${value}`} aria-pressed={colour === value} title={value} className={`nth-colour-swatch grid h-9 w-9 place-items-center rounded-full border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${colour === value ? "is-selected border-primary ring-2 ring-primary/25 ring-offset-2" : "border-border hover:scale-105"}`}><span className="relative h-6 w-6 rounded-full border border-black/15 shadow-inner" style={{ backgroundColor: colourHex(value) }}>{colour === value && <Check className={`nth-colour-check absolute inset-0 m-auto h-4 w-4 drop-shadow ${["white","yellow","clear","beige","silver"].includes(value.trim().toLowerCase()) ? "text-slate-900" : "text-white"}`} strokeWidth={3} />}</span></button>)}</div><p className="mt-2 text-xs font-normal text-muted-foreground">Selected colour: <strong className="text-foreground">{colour || "Choose a colour"}</strong></p></> : <p className="mt-2 text-xs font-normal text-muted-foreground">No colours have been configured for this model yet.</p>}
              </div> : (needsModel && <label className="text-sm font-medium">Colour (optional)
                <input value={colour} onChange={(e) => setColour(e.target.value)} placeholder="Enter preferred colour" aria-label={`Colour for ${name}`} className="mt-1.5 h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
              </label>)}
            </div>}
            <div className="mt-6 hidden flex-wrap items-center gap-3 rounded-xl bg-muted/40 p-3 md:flex"><div className="flex h-11 items-center rounded-md border"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="h-full w-10 text-lg disabled:opacity-40">−</button><span className="min-w-8 text-center font-semibold tabular-nums">{quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)} className="h-full w-10 text-lg">+</button></div><Button onClick={addToCart} disabled={justAdded} aria-live="polite" className={`quick-add-button h-12 flex-1 gap-2 font-semibold sm:flex-none ${justAdded ? "is-added" : ""}`}>{justAdded ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}<span key={justAdded ? "added" : "add"} className="nth-add-label">{justAdded ? "Added!" : "Add to cart"}</span></Button></div>
          </> : <div className="mt-7 grid gap-3 sm:max-w-sm">
            <span className="flex h-11 items-center justify-center rounded-md bg-muted text-sm font-semibold text-muted-foreground">{p.in_stock ? "Price on request" : "Out of stock"}</span>
            <a href={waLink(p.in_stock ? `Hello Ngara Tech Hub, please confirm the price of ${name}.` : `Hello Ngara Tech Hub, please notify me when ${name} is available. Is there an alternative in stock?`)} target="_blank" rel="noreferrer" aria-label={`Ask about ${name} availability on WhatsApp`} className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-whatsapp/30 text-sm font-semibold hover:bg-whatsapp/10"><MessageCircle className="h-4 w-4" /> {p.in_stock ? "Ask price on WhatsApp" : "Notify me / Ask on WhatsApp"}</a>
          </div>}
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted-foreground"><MpesaTillCopy /><span className="inline-flex items-center gap-1 rounded-md border px-2 py-1"><CreditCard className="h-3.5 w-3.5" /> Card</span><span className="rounded-md border px-2 py-1">Cash on pickup</span></div>
          
          <div className="mt-3 grid gap-2 rounded-xl border bg-secondary/30 p-3 md:grid-cols-2 md:gap-4"><div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="text-sm font-semibold">Free shop pickup · Ngara</p><p className="text-xs text-muted-foreground">Highlands Plaza, Ground Floor, opposite Qwetu Parklands. Same-day collection subject to stock and confirmation.</p></div></div><div className="flex items-start gap-2 border-t pt-2"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="text-sm font-semibold">Nairobi rider delivery available</p><p className="text-xs text-muted-foreground">Delivery fee is calculated at checkout. Same-day timing is confirmed with our team before dispatch.</p></div></div></div>
          <div className="mt-3 flex flex-wrap gap-2">{connectorLabels(p).map((label) => <span key={label} className="rounded-sm border px-2 py-1 text-xs text-muted-foreground">{label}</span>)}{p.compatible_models?.map((model) => <span key={model} className="rounded-sm border border-primary/20 bg-primary/5 px-2 py-1 text-xs text-muted-foreground">{model}</span>)}</div>
          {p.description && <section className="mt-7 border-t pt-5"><h2 className="text-base font-bold">Product description</h2><p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">{p.description}</p></section>}
          <section className="mt-4 rounded-xl border bg-muted/30 p-4"><h2 className="text-sm font-bold">Specifications & compatibility</h2><ul className="mt-2 grid gap-1 text-xs text-muted-foreground"><li>Brand: {productBrand(p) === "Other" ? "See product description" : productBrand(p)}</li><li>Compatibility: {p.compatible_models?.length ? p.compatible_models.join(", ") : "Check the product description or ask us"}</li><li>Before collection: Ask us to confirm the item and test compatibility where applicable.</li></ul></section>
        </div>
      </div>
      {related.length > 0 && <section className="mt-14 border-t pt-8"><h2 className="text-2xl font-bold">Complete your setup</h2><p className="mt-2 text-sm text-muted-foreground">Confirm compatibility with your phone before ordering.</p><div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3">{related.map((item) => <Link key={item.id} to="/shop/$productId" params={{ productId: productSlug(item) }} className="group min-w-0"><div className="aspect-square overflow-hidden rounded-lg bg-surface">{item.image_url ? <img src={item.image_url} alt={cleanProductName(item.name)} loading="lazy" className="h-full w-full object-contain transition-transform group-hover:scale-105" /> : <div className="grid h-full place-items-center text-muted-foreground"><ImageOff /></div>}</div><h3 className="mt-3 font-semibold group-hover:underline">{cleanProductName(item.name)}</h3><p className="mt-1 text-sm text-muted-foreground">{formatKES(item.price)}</p></Link>)}</div></section>}
      <FrequentlyBoughtTogether productId={p.id} />
      <ProductReviews productId={p.id} />
      {zoomOpen && selectedImage && <div role="dialog" aria-modal="true" aria-label="Product image preview" className="nth-product-zoom-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setZoomOpen(false)}><button type="button" onClick={() => setZoomOpen(false)} aria-label="Close image preview" className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white"><X className="h-6 w-6" /></button><img src={selectedImage} alt={`${name} enlarged`} className="nth-product-zoom-image max-h-[88vh] max-w-full object-contain" style={{ touchAction: "pan-x pan-y pinch-zoom" }} onClick={(event) => event.stopPropagation()} /></div>}
      {p.in_stock && p.price != null && <div className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 px-3 md:hidden"><div className="mx-auto flex max-w-xl items-center gap-2 rounded-xl border border-border/80 bg-background/95 p-2 shadow-2xl backdrop-blur"><Link to="/shop" aria-label="Back to shop" className="flex shrink-0 flex-col items-center justify-center rounded-lg px-2 py-1 text-[10px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"><span className="text-lg leading-none">←</span><span>Back</span></Link><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold tabular-nums">{formatKES(p.price)}</p><p className="truncate text-[10px] text-muted-foreground">{phoneModel || "Choose options above"}</p></div><div className="flex h-9 shrink-0 items-center rounded-lg border"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="h-full w-7 text-base disabled:opacity-40">−</button><span className="min-w-5 text-center text-xs font-semibold tabular-nums">{quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)} className="h-full w-7 text-base">+</button></div><Button onClick={addToCart} disabled={justAdded} aria-live="polite" className={`quick-add-button h-10 shrink-0 gap-1.5 px-3 text-xs ${justAdded ? "is-added" : ""}`}>{justAdded ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}<span key={justAdded ? "added" : "add"} className="nth-add-label">{justAdded ? "Added" : "Add"}</span>{count > 0 && <span className="rounded-full bg-primary-foreground/20 px-1.5 py-0.5 text-[10px] font-bold">{count}</span>}</Button></div></div>}
    </section>
  );
}
