import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, X, Zap, Headphones, ShieldCheck, Smartphone, Cable, Sparkles, Package, ArrowUpDown, ArrowRight } from "lucide-react";
import { productsQuery } from "@/lib/products";
import { BUSINESS, PRODUCT_CATEGORIES, waLink } from "@/lib/business";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/ProductCard";

const categoryIcons = {
  Chargers: Zap,
  "Earbuds & Earphones": Headphones,
  "Screen Protectors": ShieldCheck,
  "Phone Cases": Smartphone,
  Cables: Cable,
  Oraimo: Sparkles,
  Other: Package,
};

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): { category?: string } => ({ ...(typeof search["category"] === "string" && PRODUCT_CATEGORIES.includes(search["category"]) ? { category: search["category"] } : {}) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    ...pageHead("/shop", "Buy Phone Accessories in Ngara, Nairobi — Chargers, Earbuds, Oraimo | Ngara Tech Hub", "Shop phone chargers, earbuds, screen protectors, phone cases, cables and Oraimo accessories in Ngara, Nairobi. Prices in KES, order on WhatsApp."),
  }),
  component: ShopPage,
  errorComponent: ({ reset }) => <section className="container-site py-16"><h1 className="text-2xl font-bold">Couldn’t load the shop</h1><Button className="mt-4" onClick={reset}>Try again</Button></section>,
  notFoundComponent: () => <section className="container-site py-16"><h1 className="text-2xl font-bold">Shop not found</h1><Link to="/shop">Back to shop</Link></section>,
});

function ShopPage() {
  const { data } = useSuspenseQuery(productsQuery);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const { category } = Route.useSearch();
  const cat = category ?? "All";
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const matches = data.filter(
      (p) => (cat === "All" || p.category === cat) && (!s || p.name.toLowerCase().includes(s) || (p.description ?? "").toLowerCase().includes(s) || p.category.toLowerCase().includes(s)),
    );
    return [...matches].sort((a, b) => {
      if (sort === "price-low") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      if (sort === "price-high") return (b.price ?? -1) - (a.price ?? -1);
      return 0;
    });
  }, [data, q, cat, sort]);

  const chooseCategory = (c: string) => {
    void navigate({ to: "/shop", search: c === "All" ? {} : { category: c }, replace: true, resetScroll: false });
  };

  return (
    <section className="container-site pb-16 pt-10 md:pt-16">
      <div className="relative isolate overflow-hidden rounded-2xl border bg-card px-6 py-10 md:px-10 md:py-14">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="eyebrow">NGARA TECH HUB · SHOP</p>
          <h1 className="display mt-3 text-4xl leading-tight md:text-6xl">Everyday tech.<br /><span className="text-primary">Ready when you are.</span></h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            Find the phone accessories you need — from reliable chargers and cables to earphones, screen protection and Oraimo essentials.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#catalogue" className="btn-lift inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Explore products <ArrowRight className="h-4 w-4" /></a>
            <a href={waLink("Hello Ngara Tech Hub, I'd like to ask about your available phone accessories.")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-foreground/20 px-5 py-3 text-sm font-semibold text-foreground hover:bg-secondary"><WhatsAppIcon /> Ask about stock</a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <span>✓ Prices in KES</span><span>✓ WhatsApp order confirmation</span><span>✓ Visit us in Ngara</span>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div><p className="eyebrow">FIND YOUR EVERYDAY ESSENTIALS</p><h2 className="display mt-2 text-2xl md:text-3xl">Shop by category</h2></div>
          <button type="button" onClick={() => chooseCategory("All")} className="hidden text-sm font-semibold text-muted-foreground hover:text-foreground sm:inline-flex sm:items-center sm:gap-1">View all <ArrowRight className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PRODUCT_CATEGORIES.map((c) => {
            const Icon = categoryIcons[c as keyof typeof categoryIcons] ?? Package;
            const active = cat === c;
            return (
              <button key={c} type="button" onClick={() => chooseCategory(c)} aria-pressed={active}
                className={`group flex min-h-24 items-center gap-3 rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md ${active ? "border-primary bg-primary/5" : "bg-card"}`}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-secondary text-foreground transition-colors group-hover:bg-primary/10"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block text-sm font-semibold leading-snug">{c}</span><span className="mt-1 block text-xs text-muted-foreground">Explore range</span></span>
              </button>
            );
          })}
        </div>
      </div>

      <div id="catalogue" className="scroll-mt-24 mt-14">
        <div className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">THE CATALOGUE</p><h2 className="display mt-2 text-3xl md:text-4xl">{cat === "All" ? "Shop all accessories" : cat}</h2><p className="mt-2 text-sm text-muted-foreground">{filtered.length} {filtered.length === 1 ? "product" : "products"} {q ? "found" : "available to browse"}</p></div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products..." aria-label="Search products" className="h-11 pl-9 pr-9" />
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

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {["All", ...PRODUCT_CATEGORIES].map((c) => (
            <Button variant="outline" key={c} onClick={() => chooseCategory(c)} aria-pressed={cat === c}
              className={`shrink-0 rounded-full px-4 text-sm transition-all duration-200 active:scale-95 ${cat === c ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" : "hover:bg-secondary"}`}>
              {c}
            </Button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
            <Package className="mx-auto h-9 w-9 text-muted-foreground" />
            <p className="mt-4 font-semibold">{data.length === 0 ? "Products are being added soon." : "No products match your search."}</p>
            <p className="mt-2 text-sm text-muted-foreground">Try another search or ask us about the accessory you need.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={() => { setQ(""); chooseCategory("All"); }}>Clear filters</Button>
              <a href={waLink("Hello, I'm looking for a phone accessory. Could you confirm availability and price?")} target="_blank" rel="noreferrer" className="btn-lift inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2.5 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon /> Ask on WhatsApp</a>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </div>

      <div className="mt-16 flex flex-col gap-4 rounded-xl border bg-secondary/40 p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div><p className="eyebrow">NEED A HAND?</p><h2 className="mt-2 text-xl font-bold">Not sure which accessory fits your phone?</h2><p className="mt-1 text-sm text-muted-foreground">Tell us your phone model and we’ll help you check compatibility and current stock.</p></div>
        <a href={waLink("Hello Ngara Tech Hub, please help me find an accessory compatible with my phone. My phone model is: ")} target="_blank" rel="noreferrer" className="btn-lift inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-whatsapp px-5 py-3 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon /> Chat with us</a>
      </div>

      <p className="mt-8 text-sm text-muted-foreground">Visit {BUSINESS.location}, open daily from 9am to 7pm. Need documents or business stationery too? Explore our <Link to="/services" className="font-medium text-foreground underline underline-offset-4">printing and photocopying services</Link>, or <Link to="/contact" className="font-medium text-foreground underline underline-offset-4">contact us for directions</Link>.</p>
    </section>
  );
}
