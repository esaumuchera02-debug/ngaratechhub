import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, ShoppingBag, ImageOff } from "lucide-react";
import { toast } from "sonner";
import { productsQuery, type Product } from "@/lib/products";
import { PRODUCT_CATEGORIES, formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop Phone Accessories in Nairobi — Ngara Tech Hub" },
      { name: "description", content: "Browse chargers, earbuds, screen protectors, phone cases, cables and Oraimo accessories. Order on WhatsApp." },
      { property: "og:title", content: "Shop — Ngara Tech Hub" },
      { property: "og:description", content: "Phone accessories with prices in KES. Order easily on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const { data = [], isLoading } = useQuery(productsQuery);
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
      <h1 className="display mt-3 text-5xl md:text-6xl">Accessories</h1>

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
              className={`shrink-0 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${cat === c ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-lg bg-surface" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-16 rounded-lg border border-dashed p-12 text-center">
          <p className="font-semibold">{data.length === 0 ? "Products are being added soon." : "No products match your search."}</p>
          <p className="mt-2 text-sm text-muted-foreground">Ask us on WhatsApp — we likely have what you need.</p>
          <a href={waLink("Hello, I'm looking for a phone accessory.")} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2.5 text-sm font-semibold text-whatsapp-foreground">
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
  const { add, setOpen } = useCart();
  return (
    <article className="group flex flex-col">
      <div className="aspect-square overflow-hidden rounded-lg bg-surface">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>
        )}
      </div>
      <p className="mt-4 text-xs font-medium text-muted-foreground">{p.category}</p>
      <h3 className="mt-1 line-clamp-2 font-semibold">{p.name}</h3>
      <p className="mt-1 font-bold">{formatKES(p.price)}</p>
      {!p.in_stock && <p className="text-xs text-destructive">Out of stock</p>}
      <div className="mt-3 flex gap-2">
        <button
          disabled={!p.in_stock}
          onClick={() => {
            add({ id: p.id, name: p.name, price: p.price });
            toast.success(`${p.name} added to cart`, { action: { label: "View cart", onClick: () => setOpen(true) } });
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40"
        >
          <ShoppingBag className="h-4 w-4" /> Add
        </button>
        <a
          href={waLink(`Hello, I'd like to order: ${p.name} (${formatKES(p.price)})`)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Order ${p.name} on WhatsApp`}
          className="inline-flex items-center justify-center rounded-md bg-whatsapp px-3 text-whatsapp-foreground hover:opacity-90"
        >
          <WhatsAppIcon />
        </a>
      </div>
    </article>
  );
}
