import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, ShoppingBag, ImageOff } from "lucide-react";
import { productsQuery, type Product } from "@/lib/products";
import { BUSINESS, PRODUCT_CATEGORIES, formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/shop")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    ...pageHead('/shop', 'Buy Phone Accessories in Ngara, Nairobi — Chargers, Earbuds, Oraimo | Ngara Tech Hub', 'Shop phone chargers, earbuds, screen protectors, phone cases, cables and Oraimo accessories in Ngara, Nairobi. Prices in KES, order on WhatsApp.'),
  }),
  component: ShopPage,
});

function ShopPage() {
  const { data } = useSuspenseQuery(productsQuery);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.filter(
      (p) => (cat === "All" || p.category === cat) && (!s || p.name.toLowerCase().includes(s) || (p.description ?? "").toLowerCase().includes(s)),
    );
  }, [data, q, cat]);

  return (
    <section className="container-site pb-10 pt-16 md:pt-24">
      <p className="eyebrow">Shop</p>
      <h1 className="display mt-3 text-5xl md:text-6xl">Phone accessories in Ngara</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
        Shop chargers, USB-C, Lightning and Micro-USB cables, earbuds, earphones, phone cases, screen protectors and Oraimo accessories at Ngara Tech Hub in Nairobi. Check the listed prices in KES and ask us on WhatsApp about compatibility and current stock.
      </p>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Visit {BUSINESS.location}, open daily from 9am to 7pm. Need documents or business stationery too? Explore our <Link to="/services" className="font-medium text-foreground underline underline-offset-4">printing and photocopying services</Link>, or <Link to="/contact" className="font-medium text-foreground underline underline-offset-4">contact us for directions</Link>.
      </p>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="h-11 pl-9" />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {["All", ...PRODUCT_CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-md border px-3.5 py-2 text-sm font-medium transition-all duration-200 active:scale-95 ${cat === c ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <h2 className="sr-only">Phone accessory catalogue</h2>
      {filtered.length === 0 ? (
        <div className="mt-16 rounded-lg border border-dashed p-12 text-center">
          <p className="font-semibold">{data.length === 0 ? "Products are being added soon." : "No products match your search."}</p>
          <p className="mt-2 text-sm text-muted-foreground">Ask us on WhatsApp — we likely have what you need.</p>
          <a href={waLink("Hello, I'm looking for a phone accessory.")} target="_blank" rel="noreferrer" className="btn-lift mt-5 inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2.5 text-sm font-semibold text-whatsapp-foreground">
            <WhatsAppIcon /> Ask on WhatsApp
          </a>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </section>
  );
}

function ProductCard({ p }: { p: Product }) {
  const { add } = useCart();
  const navigate = useNavigate();
  return (
    <article className="group flex flex-col">
      <Link to="/shop/$productId" params={{ productId: p.id }} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
      <div className="aspect-square overflow-hidden rounded-lg bg-surface">
        {p.image_url ? (
          <img src={p.image_url} alt={`${p.name} — ${p.category ?? "phone accessory"} at Ngara Tech Hub, Nairobi`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>
        )}
      </div>
      <p className="mt-4 text-xs font-medium text-muted-foreground">{p.category}</p>
      <h3 className="mt-1 line-clamp-2 font-semibold group-hover:underline">{p.name}</h3>
      </Link>
      <p className="mt-1 font-bold">{formatKES(p.price)}</p>
      {!p.in_stock && <p className="text-xs text-destructive">Out of stock</p>}
      <div className="mt-3 flex gap-2">
        <button
          disabled={!p.in_stock}
          onClick={() => {
            add({ id: p.id, name: p.name, price: p.price });
            void navigate({ to: "/cart" });
          }}
          className="btn-lift inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-40"
        >
          <ShoppingBag className="h-4 w-4" /> Add
        </button>
        <a
          href={waLink(`Hello, I'd like to order: ${p.name} (${formatKES(p.price)})`)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Order ${p.name} on WhatsApp`}
          className="btn-lift inline-flex items-center justify-center rounded-md bg-whatsapp px-3 text-whatsapp-foreground hover:opacity-95"
        >
          <WhatsAppIcon />
        </a>
      </div>
    </article>
  );
}
