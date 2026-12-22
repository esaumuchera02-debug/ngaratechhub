import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import AutoScroll from "embla-carousel-auto-scroll";
import { ServicePopularBadge } from "@/components/site/ServicePopularBadge";
import { Button } from "@/components/ui/button";
import { formatKES } from "@/lib/business";
import { cardPrice, SERVICE_DETAILS } from "@/lib/service-details";
import { SHOWCASE, SERVICE_SLUGS } from "@/lib/services";
import { type Product } from "@/lib/products";
import { ProductCard } from "@/components/site/ProductCard";
import { homepageProducts } from "@/lib/product-discovery";
import { BUSINESS } from "@/lib/business";

const QUICK_PRICES = ["Photocopying", "Document Printing", "Lamination"];
const POPULAR_SERVICES = ["Document Printing", "Business Cards", "Bulk Printing", "Bulk Photocopying", "Stickers & Product Labels", "Posters & Flyers", "Lamination"];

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
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const plugins = useMemo(() => [AutoScroll({
    speed: 0.7, startDelay: 800, playOnInit: false,
    stopOnInteraction: false, stopOnMouseEnter: true, stopOnFocusIn: true,
  })], []);
  const [carouselRef, carousel] = useEmblaCarousel({ loop: true, align: "start" }, plugins);
  useEffect(() => {
    const auto = carousel?.plugins().autoScroll;
    if (!auto) return;
    if (paused || reducedMotion) auto.stop(); else auto.play();
  }, [carousel, paused, reducedMotion]);
  useEffect(() => {
    if (!carousel) return;
    const update = () => setSelectedIndex(carousel.selectedScrollSnap());
    update();
    carousel.on("select", update);
    return () => { carousel.off("select", update); };
  }, [carousel]);
  return <section className="container-site py-12 md:py-16" aria-label="Printing services">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="eyebrow">Everyday printing</p><h2 className="display mt-2 text-3xl md:text-4xl">Popular printing services</h2></div>
      <Button asChild variant="ghost"><Link to="/services">All services <ArrowRight className="h-4 w-4" /></Link></Button>
    </div>
    <div ref={carouselRef} className="mt-7 overflow-hidden" aria-roledescription="carousel" aria-label="Everyday printing services">
    <div className="-ml-4 flex touch-pan-y md:-ml-6">
      {POPULAR_SERVICES.map((name) => {
        const service = SHOWCASE.find((s) => s.name === name);
        const detail = SERVICE_DETAILS[name];
        const slug = SERVICE_SLUGS[name];
        if (!service || !detail || !slug) return null;
        return <div key={name} className="flex min-w-0 shrink-0 grow-0 basis-[78%] pl-4 sm:basis-[44%] md:pl-6 lg:basis-1/4">
        <article className="group flex w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
          <Link to="/services/printing/$slug" params={{ slug }} className="focus-visible:outline-2 focus-visible:outline-ring">
            <div className="relative aspect-[4/3] overflow-hidden bg-surface">
              <img src={service.img} alt={service.alt} width={600} height={450} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:transform-none" />
              <ServicePopularBadge name={name} />
            </div>
            <h3 className="px-4 pt-4 font-bold group-hover:text-brand">{name}</h3>
          </Link>
          <div className="flex flex-1 flex-col p-4 pt-2">
            <p className="inline-flex w-fit flex-col rounded-full bg-accent px-3 py-1.5 text-sm font-bold text-brand">{cardPrice(detail) !== undefined ? `From ${formatKES(cardPrice(detail))}` : "Quote on WhatsApp"}<span className="text-[11px] font-medium text-muted-foreground">/ {detail.unit}</span></p>
            <p className="mt-2 flex-1 text-xs text-muted-foreground">{name === "Lamination" ? "Walk-in ID, A4 & A3 · while you wait · printing extra" : service.desc}</p>
            <Button asChild variant="outline" className="mt-4 w-full gap-1 px-2"><Link to="/services/printing/$slug" params={{ slug }}>{name === "Lamination" ? "Lamination details" : "Order"} <ArrowRight className="h-4 w-4" /></Link></Button>
            {name === "Lamination" && <a href={BUSINESS.directions} target="_blank" rel="noreferrer" className="mt-2 text-center text-xs font-bold text-brand hover:underline">Get directions to our Ngara shop</a>}
          </div>
        </article></div>;
      })}
    </div>
    </div>
    <div className="mt-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-1.5" aria-label={`Slide ${selectedIndex + 1} of ${POPULAR_SERVICES.length}`}>
        {POPULAR_SERVICES.map((name, index) => <button key={name} type="button" aria-label={`Go to ${name}`} aria-current={selectedIndex === index ? "true" : undefined} onClick={() => carousel?.scrollTo(index)} className={`h-2 rounded-full transition-all ${selectedIndex === index ? "w-6 bg-brand" : "w-2 bg-muted-foreground/35 hover:bg-muted-foreground/60"}`} />)}
      </div>
      <div className="hidden gap-2 md:flex">
        <Button variant="outline" size="icon" aria-label="Previous services" title="Previous services" onClick={() => carousel?.scrollPrev()}><ChevronLeft /></Button>
        {!reducedMotion && <Button variant="outline" size="icon" aria-label={paused ? "Play service animation" : "Pause service animation"} title={paused ? "Play service animation" : "Pause service animation"} onClick={() => setPaused((value) => !value)}>{paused ? <Play /> : <Pause />}</Button>}
        <Button variant="outline" size="icon" aria-label="Next services" title="Next services" onClick={() => carousel?.scrollNext()}><ChevronRight /></Button>
      </div>
    </div>
  </section>;
}

export function FeaturedProducts({ products, loading = false }: { products: Product[]; loading?: boolean }) {
  const featured = homepageProducts(products);
  if (loading && !featured.length) return <section className="border-y bg-surface/40" aria-label="Featured accessories loading" aria-busy="true"><div className="container-site py-12 md:py-16"><div className="h-8 w-64 max-w-full animate-pulse rounded bg-muted" /><div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">{[0,1,2,3].map((item) => <div key={item} className="overflow-hidden rounded-xl border bg-card"><div className="aspect-square animate-pulse bg-muted" /><div className="space-y-2 p-3"><div className="h-4 w-4/5 animate-pulse rounded bg-muted" /><div className="h-4 w-2/5 animate-pulse rounded bg-muted" /><div className="h-9 animate-pulse rounded bg-muted" /></div></div>)}</div></div></section>;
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
