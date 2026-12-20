import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Search, X, Zap, Headphones, ShieldCheck, Smartphone, Cable, Package, ArrowUpDown, SlidersHorizontal, ArrowLeftRight } from "lucide-react";
import { productsQuery } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/ProductCard";
import { PhoneBundleCustomizer } from "@/components/site/PhoneBundleCustomizer";
import { ShopBundles } from "@/components/site/ShopBundles";
import { SHOP_CATEGORIES, productCategory, productBrand, productCompatibility } from "@/lib/shop-catalogue";
import { availablePhoneModels, productMatchesSearch } from "@/lib/product-discovery";
import { parseRecentlyViewedProductIds, RECENTLY_VIEWED_PRODUCTS_KEY } from "@/lib/recently-viewed";
import { productSlug, type Product } from "@/lib/products";
import { ShopWelcomePopup } from "@/components/site/ShopWelcomePopup";
import { TrustHighlights } from "@/components/site/TrustHighlights";
import { PHOTOS } from "@/lib/photos";

const categoryIcons = {
  Chargers: Zap,
  Cables: Cable,
  "Earbuds & Earphones": Headphones,
  "Screen Protectors": ShieldCheck,
  "Phone Cases": Smartphone,
  "Adapters & Hubs": Package,
} as const;

const PHONE_FILTERS = ["All phones", "iPhone", "Samsung", "Tecno", "Infinix", "itel", "Redmi", "Xiaomi", "Oppo", "Vivo", "Huawei", "Oraimo", "Other"] as const;

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): { category?: string } => ({
    ...(typeof search["category"] === "string" && SHOP_CATEGORIES.includes(search["category"] as (typeof SHOP_CATEGORIES)[number]) ? { category: search["category"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    ...pageHead("/shop", "Buy Phone Accessories in Ngara, Nairobi — Chargers, Earbuds, Oraimo | Ngara Tech Hub", "Shop phone chargers, earbuds, screen protectors, phone cases, cables and Oraimo accessories in Ngara, Nairobi. Prices in KES with online M-PESA checkout."),
  }),
  component: ShopPage,
  errorComponent: ({ reset }) => <section className="container-site py-16"><h1 className="text-2xl font-bold">Couldn’t load the shop</h1><Button className="mt-4" onClick={reset}>Try again</Button></section>,
  notFoundComponent: () => <section className="container-site py-16"><h1 className="text-2xl font-bold">Shop not found</h1><Link to="/shop">Back to shop</Link></section>,
});

function ShopPage() {
  const { data } = useSuspenseQuery(productsQuery);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  useEffect(() => {
    try { setRecentlyViewedIds(parseRecentlyViewedProductIds(window.localStorage.getItem(RECENTLY_VIEWED_PRODUCTS_KEY))); } catch { setRecentlyViewedIds([]); }
  }, []);
  const recentlyViewed = useMemo(() => recentlyViewedIds.map((id) => data.find((item) => item.id === id)).filter((item): item is (typeof data)[number] => Boolean(item?.active)), [data, recentlyViewedIds]);
  const availablePhoneFilters = PHONE_FILTERS.filter((filter) => filter === "All phones" || data.some((p) => filter === "Oraimo" ? productBrand(p) === "Oraimo" : filter === "Other" ? productBrand(p) === "Other" : productCompatibility(p).some((x) => x.toLowerCase() === filter.toLowerCase()) || p.name.toLowerCase().includes(filter.toLowerCase()) || (p.description ?? "").toLowerCase().includes(filter.toLowerCase())));
  const availableModels = availablePhoneModels(data);
  const deviceBrands = ["Apple", "Samsung", "Tecno", "Infinix", "itel", "Xiaomi", "Redmi", "Oppo", "Vivo", "Huawei"] as const;
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [phoneFilter, setPhoneFilter] = useState<(typeof PHONE_FILTERS)[number]>("All phones");
  const [modelFilter, setModelFilter] = useState("All models");
  const [deviceBrand, setDeviceBrand] = useState("All brands");
  const deviceModels = availableModels.filter((model) => deviceBrand === "All brands" || (deviceBrand === "Apple" ? /^(iphone|apple)\b/i.test(model) : model.toLowerCase().startsWith(deviceBrand.toLowerCase())));
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const invalidPriceRange = minPrice.trim() !== "" && maxPrice.trim() !== "" && Number(minPrice) > Number(maxPrice);
  const [searchFocused, setSearchFocused] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const compareProducts = useMemo(() => compareIds.map((id) => data.find((item) => item.id === id)).filter((item): item is Product => Boolean(item)), [data, compareIds]);
  const searchSuggestions = useMemo(() => q.trim() ? data.filter((p) => p.active && productMatchesSearch(p, q)).slice(0, 6) : [], [data, q]);
  const { category } = Route.useSearch();
  const cat = category ?? "All";
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    if (invalidPriceRange) return [];
    const s = q.trim().toLowerCase();
    const matches = data.filter((p) => {
      const name = p.name.toLowerCase();
      const desc = (p.description ?? "").toLowerCase();
      const categoryMatches = cat === "All" || productCategory(p) === cat;
      const textMatches = productMatchesSearch(p, s);
      const brand = productBrand(p);
      const phoneMatches = phoneFilter === "All phones" || (phoneFilter === "Other" ? brand === "Other" : phoneFilter === "Oraimo" ? brand === "Oraimo" : productCompatibility(p).some((x) => x.toLowerCase() === phoneFilter.toLowerCase()) || name.toLowerCase().includes(phoneFilter.toLowerCase()) || desc.toLowerCase().includes(phoneFilter.toLowerCase()));
      const deviceBrandMatches = deviceBrand === "All brands" || (p.compatible_models ?? []).some((model) => deviceBrand === "Apple" ? /^(iphone|apple)\b/i.test(model) : model.toLowerCase().startsWith(deviceBrand.toLowerCase())) || Object.keys(p.model_colours ?? {}).some((model) => deviceBrand === "Apple" ? /^(iphone|apple)\b/i.test(model) : model.toLowerCase().startsWith(deviceBrand.toLowerCase()));
      const modelMatches = modelFilter === "All models" || (p.compatible_models ?? []).includes(modelFilter) || Object.prototype.hasOwnProperty.call(p.model_colours ?? {}, modelFilter);
      const price = p.price;
      const minPriceMatches = !minPrice.trim() || (price !== null && price >= Number(minPrice));
      const maxPriceMatches = !maxPrice.trim() || (price !== null && price <= Number(maxPrice));
      return categoryMatches && textMatches && phoneMatches && deviceBrandMatches && modelMatches && (!inStockOnly || p.in_stock) && minPriceMatches && maxPriceMatches;
    });
    return [...matches].sort((a, b) => {
      if (a.in_stock !== b.in_stock) return a.in_stock ? -1 : 1;
      if (sort === "price-low") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      if (sort === "price-high") return (b.price ?? -1) - (a.price ?? -1);
      if (sort === "name-az") return a.name.localeCompare(b.name);
      return 0;
    });
  }, [data, q, cat, sort, phoneFilter, deviceBrand, modelFilter, inStockOnly, minPrice, maxPrice, invalidPriceRange]);

  const toggleCompare = (product: Product) => setCompareIds((current) => current.includes(product.id) ? current.filter((id) => id !== product.id) : current.length < 3 ? [...current, product.id] : current);

  const chooseCategory = (c: string) => {
    void navigate({ to: "/shop", search: c === "All" ? {} : { category: c }, replace: true, resetScroll: false });
  };

  const resetFilters = () => { setQ(""); setPhoneFilter("All phones"); setDeviceBrand("All brands"); setModelFilter("All models"); setInStockOnly(false); setMinPrice(""); setMaxPrice(""); chooseCategory("All"); };

  return (
    <section className="container-site pb-16 pt-8 md:pt-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary/5 px-3 py-2 text-xs"><span className="font-bold text-primary">FIRST ORDER? SAVE 5% AT CHECKOUT</span><span className="text-muted-foreground">M-PESA · Card · Store pickup · Nairobi delivery</span></div>

      <section aria-labelledby="shop-hero-title" className="relative isolate mb-8 min-h-[520px] overflow-hidden rounded-3xl border bg-slate-950 shadow-sm sm:min-h-[520px]">
        <img
          src="/images/shop-hero.webp?v=20261220"
          alt="Smiling man using a smartphone while wearing white wireless headphones against a light blue background"
          className="absolute inset-0 h-full w-full rounded-3xl object-cover object-[78%_center] sm:object-[64%_center] sm:object-[68%_center]"
          fetchPriority="high"
        />
        <div aria-hidden="true" className="absolute inset-0 rounded-3xl bg-gradient-to-r from-black/90 via-black/72 to-black/25 sm:from-black/90 sm:via-black/65 sm:to-black/10" />
        <div aria-hidden="true" className="absolute inset-0 rounded-3xl bg-gradient-to-t from-black/40 via-transparent to-black/5" />
        <div className="relative z-10 flex min-h-[520px] max-w-3xl flex-col justify-center px-5 py-7 sm:min-h-[520px] sm:px-9 sm:py-12 lg:px-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">NGARA TECH HUB · SHOP ONLINE</p>
          <h1 id="shop-hero-title" className="display mt-2 max-w-[18rem] text-[1.75rem] leading-[1.12] text-white sm:mt-3 sm:max-w-2xl sm:text-4xl sm:leading-tight lg:text-[2.75rem]">Sound, Power &amp; Protection for Your Everyday Devices.</h1>
          <p className="mt-3 max-w-[19rem] text-[13px] leading-5 text-white/90 sm:mt-4 sm:max-w-xl sm:text-base sm:leading-6">Discover phone accessories, chargers, cables, headphones and everyday tech essentials. Visit us at Highlands Plaza, Ngara or order for Nairobi delivery.</p>
          <div className="relative mt-5 w-full max-w-xl sm:mt-6">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setSearchFocused(true)} onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)} placeholder="Search products, brands or phone models..." aria-label="Search products" className="h-12 rounded-xl border-white bg-white pl-12 pr-11 text-sm text-slate-900 shadow-xl placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-white sm:h-14" />
            {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"><X className="h-4 w-4" /></button>}
            {searchFocused && !q && <div className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border bg-card p-3 text-card-foreground shadow-xl"><p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Popular searches</p><div className="flex flex-wrap gap-2">{["Oraimo charger","iPhone Type-C cable","Samsung screen protector","Wireless earbuds","Fast charger"].map((term) => <button key={term} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setQ(term)} className="rounded-full border px-2.5 py-1.5 text-xs font-medium hover:border-primary hover:bg-primary/5">{term}</button>)}</div></div>}
            {searchFocused && q.trim() && <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-xl border bg-card p-2 text-card-foreground shadow-xl">{searchSuggestions.length ? <>{searchSuggestions.map((product) => <Link key={product.id} to="/shop/$productId" params={{ productId: productSlug(product) }} onMouseDown={() => setSearchFocused(false)} className="flex items-center gap-3 rounded-lg p-2 hover:bg-secondary"><span className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-secondary">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-contain" loading="lazy" /> : <Package className="m-3 h-5 w-5 text-muted-foreground" />}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{product.name}</span><span className="block truncate text-[10px] text-muted-foreground">{productBrand(product)} · {productCategory(product)}</span></span><span className="shrink-0 text-xs font-bold tabular-nums">{product.price == null ? "Ask for price" : `KES ${product.price.toLocaleString("en-KE")}`}</span></Link>)}</> : <div className="p-3 text-xs text-muted-foreground">No matching products yet. Try a shorter search.</div>}</div>}
          </div>
          <div className="mt-4 flex max-w-[21rem] flex-wrap gap-x-3 gap-y-2 text-[11px] font-semibold leading-4 text-white sm:mt-5 sm:max-w-2xl sm:gap-x-4 sm:text-xs sm:leading-normal">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-white" /> Walk-in pickup · Highlands Plaza</span>
            <span className="inline-flex items-center gap-1.5"><Zap className="h-4 w-4 text-white" /> Same-day Nairobi rider delivery</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-white" /> Secure M-PESA checkout</span>
          </div>
        </div>
      </section>

      <div id="catalogue" className="scroll-mt-24 mt-3">
        <div className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">THE CATALOGUE</p><h2 className="display mt-2 text-2xl md:text-3xl">Explore the catalogue</h2><p className="mt-1 text-sm text-muted-foreground">Browse phone cases, chargers, cables, screen protectors, earbuds and more.</p><p className="mt-3 text-sm font-semibold">{cat === "All" ? "Find your accessory" : cat} <span className="font-normal text-muted-foreground">· {filtered.length} {filtered.length === 1 ? "product" : "products"} found</span></p></div>
          <label className="flex h-11 items-center gap-2 rounded-md border bg-card px-3 text-sm">
            <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
            <span className="sr-only">Sort products</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="min-w-0 bg-transparent font-medium text-foreground outline-none">
              <option value="newest">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name-az">Name: A to Z</option>
            </select>
          </label>
        </div>

        <div className="sticky top-[4.25rem] z-30 -mx-5 mt-4 border-y bg-background/95 px-5 py-2 shadow-sm backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:shadow-none"><p className="mb-2 hidden text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:block">Shop by category</p><div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">{[{label:"All",value:"All"},{label:"Chargers",value:SHOP_CATEGORIES.find((c) => c.toLowerCase().includes("charger")) ?? "Chargers"},{label:"Screen Protectors",value:SHOP_CATEGORIES.find((c) => c.toLowerCase().includes("screen")) ?? "Screen Protectors"},{label:"Cases",value:SHOP_CATEGORIES.find((c) => c.toLowerCase().includes("case")) ?? "Phone Cases"},{label:"Audio",value:SHOP_CATEGORIES.find((c) => c.toLowerCase().includes("ear")) ?? "Earbuds & Earphones"}].map((item) => <button key={item.label} type="button" onClick={() => chooseCategory(item.value)} aria-pressed={cat === item.value} className={"min-h-10 shrink-0 rounded-full border px-4 text-xs font-bold transition " + (cat === item.value ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground")}>{item.label}</button>)}</div></div>
        <div id="device-finder" className="mt-5 scroll-mt-28 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-secondary/30 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Smartphone className="h-5 w-5" /></span>
            <div className="min-w-0"><p className="text-sm font-bold">Find accessories for your exact phone</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Choose your phone brand and a model configured in our catalogue. We’ll show products explicitly marked as compatible.</p></div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-muted-foreground">1. Phone brand
              <select value={deviceBrand} onChange={(e) => { setDeviceBrand(e.target.value); setModelFilter("All models"); setPhoneFilter("All phones"); }} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 text-sm font-medium text-foreground">
                <option value="All brands">Choose a brand</option>
                {deviceBrands.filter((brand) => availableModels.some((model) => brand === "Apple" ? /^(iphone|apple)\b/i.test(model) : model.toLowerCase().startsWith(brand.toLowerCase()))).map((brand) => <option key={brand} value={brand}>{brand}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-muted-foreground">2. Exact phone model
              <select value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} disabled={deviceBrand === "All brands"} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 text-sm font-medium text-foreground disabled:opacity-60">
                <option value="All models">{deviceBrand === "All brands" ? "Choose a brand first" : "All compatible models"}</option>
                {deviceModels.map((model) => <option key={model} value={model}>{model}</option>)}
              </select>
            </label>
          </div>
          {deviceBrand !== "All brands" && deviceModels.length === 0 && <p className="mt-3 text-xs text-muted-foreground">We haven’t configured exact models for this brand yet. Ask us to confirm compatibility before ordering.</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-muted-foreground">{modelFilter !== "All models" ? `Showing catalogue items listed for ${modelFilter}.` : deviceBrand !== "All brands" ? `Choose a model to narrow results for ${deviceBrand}.` : "Model choices come from products configured by our shop team."}</p><button type="button" onClick={() => { setDeviceBrand("All brands"); setModelFilter("All models"); }} className="text-xs font-bold text-primary underline underline-offset-2">Reset device</button></div>
        </div>
        <div className="mt-4"><p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Find accessories for your device</p><div className="flex gap-2 overflow-x-auto pb-1">{availablePhoneFilters.filter((v) => v !== "All phones").map((v) => <button key={v} type="button" onClick={() => { setPhoneFilter(phoneFilter === v ? "All phones" : v as (typeof PHONE_FILTERS)[number]); setDeviceBrand("All brands"); setModelFilter("All models"); }} aria-pressed={phoneFilter === v} className={"shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition " + (phoneFilter === v ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50")}>{v}</button>)}</div></div>
        <div className="mt-4 flex flex-col gap-3 rounded-xl border bg-secondary/30 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-2"><SlidersHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Refine</span></div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="inline-flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="h-4 w-4 accent-primary" /> In stock only</label>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <label className="text-[11px] font-medium text-muted-foreground">Min KES<input aria-label="Minimum price in KES" type="number" min="0" inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Any" className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm text-foreground sm:w-24" /></label>
              <label className="text-[11px] font-medium text-muted-foreground">Max KES<input aria-label="Maximum price in KES" type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Any" className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm text-foreground sm:w-24" /></label>
            </div>
          </div>
          {invalidPriceRange && <p role="alert" className="mt-3 text-xs font-semibold text-destructive">Minimum price cannot be higher than maximum price. Adjust either amount to see matching products.</p>}
        </div>

        {(cat !== "All" || phoneFilter !== "All phones" || deviceBrand !== "All brands" || modelFilter !== "All models" || inStockOnly || minPrice.trim() || maxPrice.trim() || q.trim()) && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-muted-foreground">Active:</span>{q.trim() && <button onClick={() => setQ("")} className="rounded-full bg-secondary px-2.5 py-1 text-xs">{q} ×</button>}{cat !== "All" && <button onClick={() => chooseCategory("All")} className="rounded-full bg-secondary px-2.5 py-1 text-xs">{cat} ×</button>}{phoneFilter !== "All phones" && <button onClick={() => setPhoneFilter("All phones")} className="rounded-full bg-secondary px-2.5 py-1 text-xs">{phoneFilter} ×</button>}{deviceBrand !== "All brands" && <button onClick={() => { setDeviceBrand("All brands"); setModelFilter("All models"); }} className="rounded-full bg-secondary px-2.5 py-1 text-xs">{deviceBrand} ×</button>}{modelFilter !== "All models" && <button onClick={() => setModelFilter("All models")} className="rounded-full bg-secondary px-2.5 py-1 text-xs">{modelFilter} ×</button>}{inStockOnly && <button onClick={() => setInStockOnly(false)} className="rounded-full bg-secondary px-2.5 py-1 text-xs">In stock ×</button>}{minPrice.trim() && <button onClick={() => setMinPrice("")} className="rounded-full bg-secondary px-2.5 py-1 text-xs">Min KES {minPrice} ×</button>}{maxPrice.trim() && <button onClick={() => setMaxPrice("")} className="rounded-full bg-secondary px-2.5 py-1 text-xs">Max KES {maxPrice} ×</button>}<button onClick={resetFilters} className="px-2 py-1 text-xs font-bold text-primary underline underline-offset-2">Clear all</button></div>}
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
            <Package className="mx-auto h-9 w-9 text-muted-foreground" />
            <p className="mt-4 font-semibold">{data.length === 0 ? "Products are being added soon." : "No products match these filters."}</p>
            <p className="mt-2 text-sm text-muted-foreground">Clear a filter or ask us about the accessory you need.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3"><Button variant="outline" onClick={resetFilters}>Clear filters</Button><a href={waLink("Hello, I'm looking for a phone accessory. Could you confirm availability and price?")} target="_blank" rel="noreferrer" className="btn-lift inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2.5 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon /> Ask on WhatsApp</a></div>
          </div>
        ) : (
          <div key={[cat, phoneFilter, deviceBrand, modelFilter, q, sort, inStockOnly, minPrice, maxPrice].join("|")} className="shop-product-grid-enter mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => <ProductCard key={p.id} p={p} onCompare={toggleCompare} isCompared={compareIds.includes(p.id)} compareDisabled={compareIds.length >= 3} />)}
          </div>
        )}
      </div>


      {recentlyViewed.length > 0 && <section className="mt-12 border-t pt-8" aria-labelledby="recently-viewed-title"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2 id="recently-viewed-title" className="display mt-2 text-2xl">Recently viewed</h2><p className="mt-1 text-sm text-muted-foreground">Products you have looked at on this device.</p></div><button type="button" onClick={() => { try { window.localStorage.removeItem(RECENTLY_VIEWED_PRODUCTS_KEY); } catch { /* Storage can be disabled by the browser. */ } setRecentlyViewedIds([]); }} className="text-xs font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">Clear history</button></div><div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{recentlyViewed.slice(0, 4).map((item) => <ProductCard key={item.id} p={item} />)}</div></section>}
      <TrustHighlights />
      <ShopBundles />
      <PhoneBundleCustomizer products={data} />
      <div className="mt-12 flex flex-col gap-4 rounded-xl border bg-secondary/40 p-5 md:flex-row md:items-center md:justify-between md:p-7">
        <div><p className="eyebrow">NEED A HAND?</p><h2 className="mt-2 text-lg font-bold">Not sure which accessory fits your phone?</h2><p className="mt-1 text-sm text-muted-foreground">Tell us your exact phone model and we’ll help confirm compatibility and stock.</p></div>
        <a href={waLink("Hello Ngara Tech Hub, please help me find an accessory compatible with my phone. My phone model is: ")} target="_blank" rel="noreferrer" className="btn-lift inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-whatsapp px-5 py-3 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon /> Chat with us</a>
      </div>
      <section className="mt-12 rounded-xl border bg-card p-4 sm:p-5"><p className="text-xs font-extrabold uppercase tracking-wide text-primary">ALSO AT NGARA TECH HUB</p><div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold">Need printing for campus, work or your business?</h2><p className="mt-1 text-sm text-muted-foreground">Document printing, photocopying, stickers and business stationery.</p></div><Link to="/services" className="inline-flex shrink-0 items-center justify-center rounded-md border px-4 py-2.5 text-sm font-semibold hover:bg-secondary">Explore printing</Link></div></section>
      {compareProducts.length > 0 && <div className="fixed inset-x-0 bottom-[calc(5.35rem+env(safe-area-inset-bottom))] z-50 border-t bg-background/95 p-3 shadow-2xl backdrop-blur md:bottom-0"><div className="container-site flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-sm font-bold">Compare products <span className="text-muted-foreground">({compareProducts.length}/3)</span></p><p className="truncate text-xs text-muted-foreground">{compareProducts.map((item) => item.name).join(" · ")}</p></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={() => setCompareIds([])} className="rounded-md px-3 py-2 text-xs font-semibold text-muted-foreground underline">Clear</button><Button type="button" disabled={compareProducts.length < 2} onClick={() => setCompareOpen(true)} className="gap-2"><ArrowLeftRight className="h-4 w-4" /> Compare</Button></div></div></div>}
      {compareOpen && <div role="dialog" aria-modal="true" aria-labelledby="product-compare-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6" onClick={() => setCompareOpen(false)}><section className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-background p-4 shadow-2xl sm:p-6" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">MAKE THE RIGHT CHOICE</p><h2 id="product-compare-title" className="display mt-1 text-2xl">Compare products</h2><p className="mt-1 text-sm text-muted-foreground">Compare catalogue details side by side. Confirm exact compatibility before ordering.</p></div><button type="button" onClick={() => setCompareOpen(false)} aria-label="Close comparison" className="rounded-full border p-2"><X className="h-4 w-4" /></button></div><div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">{compareProducts.map((item) => <article key={item.id} className="min-w-0 rounded-xl border p-3"><div className="aspect-square overflow-hidden rounded-lg bg-secondary">{item.image_url ? <img src={item.image_url} alt={item.name} className="h-full w-full object-contain" /> : <Package className="m-auto mt-10 h-8 w-8 text-muted-foreground" />}</div><h3 className="mt-3 line-clamp-2 text-sm font-bold">{item.name}</h3><p className="mt-1 text-lg font-extrabold tabular-nums">{item.price == null ? "Price on request" : formatKES(item.price)}</p><dl className="mt-3 space-y-2 text-xs"><div><dt className="font-semibold text-muted-foreground">Brand</dt><dd>{productBrand(item)}</dd></div><div><dt className="font-semibold text-muted-foreground">Category</dt><dd>{productCategory(item)}</dd></div><div><dt className="font-semibold text-muted-foreground">Availability</dt><dd>{item.in_stock ? "In stock" : "Out of stock"}</dd></div><div><dt className="font-semibold text-muted-foreground">Compatible models</dt><dd>{item.compatible_models?.length ? item.compatible_models.join(", ") : "Not specified"}</dd></div><div><dt className="font-semibold text-muted-foreground">Colours</dt><dd>{item.available_colours?.length ? item.available_colours.join(", ") : "Not specified"}</dd></div></dl><button type="button" onClick={() => toggleCompare(item)} className="mt-4 w-full rounded-md border px-3 py-2 text-xs font-semibold hover:bg-secondary">Remove</button></article>)}</div></section></div>}
      <ShopWelcomePopup />
    </section>
  );
}
