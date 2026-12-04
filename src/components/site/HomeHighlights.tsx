import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatKES } from "@/lib/business";
import { cardPrice, SERVICE_DETAILS } from "@/lib/service-details";
import { SHOWCASE, SERVICE_SLUGS } from "@/lib/services";
import { type Product } from "@/lib/products";
import { ProductCard } from "@/components/site/ProductCard";
import { homepageProducts } from "@/lib/product-discovery";

const QUICK_PRICES = ["Photocopying", "Document Printing", "Lamination"];
const POPULAR_SERVICES = ["Document Printing", "Business Cards", "Posters & Flyers", "Lamination"];

export function HeroPrices() {
  return (
    <div className="mt-6 grid grid-cols-3 gap-3 border-t border-border/60 pt-4">
      {QUICK_PRICES.map((name) => {
        const detail = SERVICE_DETAILS[name];
        const slug = SERVICE_SLUGS[name];
        if (!detail || !slug) return null;
        return <Link key={name} to="/services/printing/$slug" params={{ slug }} className="min-w-0 rounded-sm focus-visible:outline-2 focus-visible:outline-ring hover:text-brand">
          <span className="block text-xs text-muted-foreground">{name === "Document Printing" ? "B&W printing" : name}</span>
          <span className="mt-1 block text-sm font-bold">From {formatKES(cardPrice(detail))}</span>
          <span className="block text-xs text-muted-foreground">/ {detail.unit}{name === "Lamination" ? " · printing extra" : ""}</span>
        </Link>;
      })}
    </div>
  );
}

export function PopularServices() {
  return <section className="container-site py-12 md:py-16">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="eyebrow">Everyday printing</p><h2 className="display mt-2 text-3xl md:text-4xl">Popular printing services</h2></div>
      <Button asChild variant="ghost"><Link to="/services">All services <ArrowRight className="h-4 w-4" /></Link></Button>
    </div>
    <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
      {POPULAR_SERVICES.map((name) => {
        const service = SHOWCASE.find((s) => s.name === name);
        const detail = SERVICE_DETAILS[name];
        const slug = SERVICE_SLUGS[name];
        if (!service || !detail || !slug) return null;
        return <article key={name} className="group flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
          <Link to="/services/printing/$slug" params={{ slug }} className="focus-visible:outline-2 focus-visible:outline-ring">
            <img src={service.img} alt={service.alt} width={600} height={450} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
            <h3 className="px-4 pt-4 font-bold group-hover:text-brand">{name}</h3>
          </Link>
          <div className="flex flex-1 flex-col p-4 pt-2">
            <p className="font-bold text-brand">From {formatKES(cardPrice(detail))}<span className="block text-xs font-normal text-muted-foreground">/ {detail.unit}</span></p>
            <p className="mt-2 flex-1 text-xs text-muted-foreground">{name === "Lamination" ? "ID, A4 & A3 · printing charged separately" : service.desc}</p>
            <Button asChild variant="outline" className="mt-4 w-full gap-1 px-2"><Link to="/services/printing/$slug" params={{ slug }}>Order <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </article>;
      })}
    </div>
  </section>;
}

export function FeaturedProducts({ products }: { products: Product[] }) {
  const featured = homepageProducts(products);
  if (!featured.length) return null;
  return <section className="border-y bg-surface/40">
    <div className="container-site py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">In the shop</p><h2 className="display mt-2 text-3xl md:text-4xl">Phone accessories, ready to pick up</h2></div>
        <Button asChild variant="ghost"><Link to="/shop">All accessories <ArrowRight className="h-4 w-4" /></Link></Button>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-6">{featured.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div>
  </section>;
}