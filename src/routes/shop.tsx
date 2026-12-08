import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, X, Zap, Headphones, ShieldCheck, Smartphone, Cable, Package, ArrowUpDown, MapPin, Clock3, CreditCard, Truck, SlidersHorizontal } from "lucide-react";
import { productsQuery } from "@/lib/products";
import { waLink, formatKES } from "@/lib/business";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/ProductCard";
import { ShopBundles } from "@/components/site/ShopBundles";
import { SHOP_CATEGORIES, productCategory, productBrand, productCompatibility } from "@/lib/shop-catalogue";
import { availablePhoneModels, productMatchesSearch } from "@/lib/product-discovery";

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
    ...pageHead("/shop", "Buy Phone Accessories in Ngara, Nairobi — Chargers, Earbuds, Oraimo | Ngara Tech Hub", "Shop phone chargers, earbuds, screen protectors, phone cases, cables and Oraimo accessories in Ngara, Nairobi. Prices in KES with secure online M-PESA checkout."),
  }),
  component: ShopPage,
  errorComponent: ({ reset }) => <section className="container-site py-16"><h1 className="text-2xl font-bold">Couldn’t load the shop</h1><Button className="mt-4" onClick={reset}>Try again</Button></section>,
  notFoundComponent: () => <section className="container-site py-16"><h1 className="text-2xl font-bold">Shop not found</h1><Link to="/shop">Back to shop</Link></section>,
});

function ShopPage() {
  const { data } = useSuspenseQuery(productsQuery);
  const availablePhoneFilters = PHONE_FILTERS.filter((filter) => filter === "All phones" || data.some((p) => filter === "Oraimo" ? productBrand(p) === "Oraimo" : filter === "Other" ? productBrand(p) === "Other" : productCompatibility(p).some((x) => x.toLowerCase() === filter.toLowerCase()) || p.name.toLowerCase().includes(filter.toLowerCase()) || (p.description ?? "").toLowerCase().includes(filter.toLowerCase())));
  const availableModels = availablePhoneModels(data);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [phoneFilter, setPhoneFilter] = useState<(typeof PHONE_FILTERS)[number]>("All phones");
  const [modelFilter, setModelFilter] = useState("All models");
  const [inStockOnly, setInStockOnly] = useState(false);
  const { category } = Route.useSearch();
  const cat = category ?? "All";
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const matches = data.filter((p) => {
      const name = p.name.toLowerCase();
      const desc = (p.description ?? "").toLowerCase();
      const categoryMatches = cat === "All" || productCategory(p) === cat;
      const textMatches = productMatchesSearch(p, s);
      const brand = productBrand(p);
      const phoneMatches = phoneFilter === "All phones" || (phoneFilter === "Other" ? brand === "Other" : phoneFilter === "Oraimo" ? brand === "Oraimo" : productCompatibility(p).some((x) => x.toLowerCase() === phoneFilter.toLowerCase()) || name.toLowerCase().includes(phoneFilter.toLowerCase()) || desc.toLowerCase().includes(phoneFilter.toLowerCase()));
      const modelMatches = modelFilter === "All models" || (p.compatible_models ?? []).includes(modelFilter) || Object.prototype.hasOwnProperty.call(p.model_colours ?? {}, modelFilter);
      return categoryMatches && textMatches && phoneMatches && modelMatches && (!inStockOnly || p.in_stock);
    });
    return [...matches].sort((a, b) => {
      if (a.in_stock !== b.in_stock) return a.in_stock ? -1 : 1;
      if (sort === "price-low") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      if (sort === "price-high") return (b.price ?? -1) - (a.price ?? -1);
      return 0;
    });
  }, [data, q, cat, sort, phoneFilter, modelFilter, inStockOnly]);

  const chooseCategory = (c: string) => {
    void navigate({ to: "/shop", search: c === "All" ? {} : { category: c }, replace: true, resetScroll: false });
  };

  const resetFilters = () => { setQ(""); setPhoneFilter("All phones"); setModelFilter("All models"); setInStockOnly(false); chooseCategory("All"); };

  return (
    <section className="container-site pb-16 pt-8 md:pt-10">
      <a href="#catalogue" className="group mt-3 flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 transition hover:border-primary/60 sm:flex-row sm:items-center sm:justify-between md:px-5">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-primary">FIRST-ORDER OFFER · SAVE 5%</p><h2 className="mt-0.5 text-lg font-black tracking-tight md:text-xl">GET 5% OFF YOUR FIRST ORDER</h2><p className="mt-0.5 text-xs text-muted-foreground">New customers only. Pay online with M-PESA — your 5% discount is applied automatically at checkout.</p></div>
        <span className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-extrabold text-primary-foreground shadow-md transition group-hover:brightness-110">GET YOUR 5% OFF <span aria-hidden="true" className="ml-2">→</span></span>
      </a>

      <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg border bg-card p-3 text-[11px] sm:grid-cols-4 md:text-xs">
        <div className="flex items-start gap-2"><CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="font-semibold">M-PESA · Card · Cash</p><p className="mt-0.5 text-muted-foreground">Payment methods</p></div></div>
        <div className="flex items-start gap-2"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="font-semibold">9am – 7pm daily</p><p className="mt-0.5 text-muted-foreground">Opening hours</p></div></div>
        <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="font-semibold">Highlands Plaza, Ground Floor</p><p className="mt-0.5 text-muted-foreground">Opposite Qwetu Parklands</p></div></div>
        <div className="flex items-start gap-2"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="font-semibold">Store pickup · Delivery</p><p className="mt-0.5 text-muted-foreground">Nairobi & countrywide</p></div></div>
      </div>

      <ShopBundles />

      <section className="mt-5 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-primary">MORE THAN PHONE ACCESSORIES</p>
          <h2 className="mt-1 font-bold">Need printing for campus, work or your business?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Explore document printing, photocopying, stickers and business stationery from the same Ngara shop.</p>
        </div>
        <Link to="/services" className="inline-flex items-center justify-center rounded-md border px-4 py-2.5 text-sm font-semibold hover:bg-secondary">Explore printing</Link>
      </section>

      <div id="catalogue" className="scroll-mt-24 mt-9">
        <div className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">THE CATALOGUE</p><h2 className="display mt-2 text-2xl md:text-3xl">{cat === "All" ? "Find your accessory" : cat}</h2><p className="mt-1 text-sm text-muted-foreground">{filtered.length} {filtered.length === 1 ? "product" : "products"} found</p></div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, brands or phone models..." aria-label="Search products" className="h-11 pl-9 pr-9" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>}
            </div>
            <label className="flex h-11 items-center gap-2 rounded-md border bg-card px-3 text-sm">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
              <span className="sr-only">Sort products</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="min-w-0 bg-transparent font-medium text-foreground outline-none">
                <option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" aria-label="Filter by product category">
            <span className="sr-only">Shop by category</span>
            <Button variant="outline" onClick={() => chooseCategory("All")} aria-pressed={cat === "All"} className={`shrink-0 rounded-full ${cat === "All" ? "border-primary bg-primary text-primary-foreground" : ""}`}>All</Button>
            {SHOP_CATEGORIES.map((c) => {
              const Icon = categoryIcons[c];
              return <Button key={c} variant="outline" onClick={() => chooseCategory(c)} aria-pressed={cat === c} className={`shrink-0 gap-1.5 rounded-full ${cat === c ? "border-primary bg-primary text-primary-foreground" : ""}`}><Icon className="h-3.5 w-3.5" />{c}</Button>;
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-xl border bg-secondary/30 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-2"><SlidersHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Refine</span></div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-sm"><span className="whitespace-nowrap text-muted-foreground">Brand</span>
              <select value={phoneFilter} onChange={(e) => setPhoneFilter(e.target.value as (typeof PHONE_FILTERS)[number])} aria-label="Filter by phone model or brand" className="h-10 min-w-0 rounded-md border bg-background px-2 text-sm font-medium">
                {availablePhoneFilters.map((v) => <option key={v} value={v}>{v}</option>)} 
              </select>
            </label>
            {availableModels.length > 0 && <label className="flex items-center gap-2 text-sm"><span className="whitespace-nowrap text-muted-foreground">Exact model</span><select value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} aria-label="Filter by exact phone model" className="h-10 min-w-0 max-w-44 rounded-md border bg-background px-2 text-sm font-medium"><option value="All models">All models</option>{availableModels.map((model) => <option key={model} value={model}>{model}</option>)}</select></label>}
            <label className="inline-flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="h-4 w-4 accent-primary" /> In stock only</label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
            <Package className="mx-auto h-9 w-9 text-muted-foreground" />
            <p className="mt-4 font-semibold">{data.length === 0 ? "Products are being added soon." : "No products match these filters."}</p>
            <p className="mt-2 text-sm text-muted-foreground">Clear a filter or ask us about the accessory you need.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3"><Button variant="outline" onClick={resetFilters}>Clear filters</Button><a href={waLink("Hello, I'm looking for a phone accessory. Could you confirm availability and price?")} target="_blank" rel="noreferrer" className="btn-lift inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2.5 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon /> Ask on WhatsApp</a></div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </div>

      <div className="mt-12 flex flex-col gap-4 rounded-xl border bg-secondary/40 p-5 md:flex-row md:items-center md:justify-between md:p-7">
        <div><p className="eyebrow">NEED A HAND?</p><h2 className="mt-2 text-lg font-bold">Not sure which accessory fits your phone?</h2><p className="mt-1 text-sm text-muted-foreground">Tell us your exact phone model and we’ll help confirm compatibility and stock.</p></div>
        <a href={waLink("Hello Ngara Tech Hub, please help me find an accessory compatible with my phone. My phone model is: ")} target="_blank" rel="noreferrer" className="btn-lift inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-whatsapp px-5 py-3 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon /> Chat with us</a>
      </div>
      <p className="mt-7 text-sm text-muted-foreground">Need documents or business stationery too? Explore our <Link to="/services" className="font-medium text-foreground underline underline-offset-4">printing and photocopying services</Link>.</p>
    </section>
  );
}
