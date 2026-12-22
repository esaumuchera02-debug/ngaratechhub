import { createFileRoute, Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import accessoriesAsset from "@/assets/phone-accessories.jpg.asset.json";
const accessories = accessoriesAsset.url;
import { ArrowRight, Calculator, FileText, Minus, Plus, Search, X, CreditCard, Layers, Scissors, Image as ImageIcon, Ruler, ShieldCheck } from "lucide-react";
import { ACCESSORIES, SERVICE_SLUGS, SHOWCASE, type Service, type ShowcaseService } from "@/lib/services";
import { BULK_MIN_PAGES, SERVICE_DETAILS, cardPrice, priceList, unitPrice } from "@/lib/service-details";
import { bulkEstimate, type BulkJob } from "@/lib/bulk-calculator";
import { useReveal } from "@/hooks/use-reveal";
import { ServicePopularBadge } from "@/components/site/ServicePopularBadge";
import { PrintHelper } from "@/components/site/PrintHelper";
import { HowItWorks } from "@/components/site/HowItWorks";
import { useFlowReveal } from "@/hooks/use-flow-reveal";
import { formatKES, waLink } from "@/lib/business";
import { pageHead, pexelsShare } from "@/lib/seo";
import { StudentPrintShortcut } from "@/components/site/StudentPrintShortcut";
import { StudentProjectPackager } from "@/components/site/StudentProjectPackager";
import { PHOTOS } from "@/lib/photos";
import { FindUsStrip } from "@/components/site/HomeExtras";
import { OnlinePrintingOffer } from "@/lib/online-printing-offer";

export const Route = createFileRoute("/services/")({
  head: () => {
    const head = pageHead('/services', 'Printing at Ngara Tech Hub | Printing Services in Ngara, Nairobi', 'Explore printing services in Ngara, Nairobi: document and bulk printing, photocopying, campaign printing, business cards, posters, stickers, bottle labels and branding. Request a quote.', pexelsShare(357514));
    return {
      ...head,
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "OfferCatalog",
          "@id": "https://www.ngaratech.co.ke/services#offer-catalog",
          name: "Academic and business print packages in Nairobi",
          url: "https://www.ngaratech.co.ke/services",
          itemListElement: [
            { "@type": "Offer", name: "Thesis & Project Submission Kit", itemOffered: { "@type": "Service", name: "80gsm document printing, clear acetate covers and tape or spiral binding" }, description: "Black-and-white printing from KES 10 per page; binding and finishing quoted separately." },
            { "@type": "Offer", name: "Past Papers & Revision Booklets", price: "2.50", priceCurrency: "KES", itemOffered: { "@type": "Service", name: "Double-sided black-and-white past papers and revision booklet printing" }, description: "From KES 2.50 per printed page at qualifying volume; 200-page combined minimum. Final rate depends on quantity." },
            { "@type": "Offer", name: "Business Launch Stationery Pack", price: "5500", priceCurrency: "KES", itemOffered: { "@type": "Service", name: "200 business cards, 50 letterheads and 50 envelopes" } },
            { "@type": "Offer", name: "Retail & Promotional Pack", itemOffered: { "@type": "Service", name: "A5 flyers and custom branded product stickers in custom sizes" } },
          ],
        }),
      }],
    };
  },
  component: ServicesPage,
});

function ServicesPage() {
  const flowRef = useFlowReveal<HTMLDivElement>();
  const [serviceSearch, setServiceSearch] = useState("");
  const [estimatorOpen, setEstimatorOpen] = useState(false);
  return (
    <div ref={flowRef}>
      <section className="container-site pb-8 pt-6 md:pb-10 md:pt-12">
        <div className="mx-auto max-w-4xl text-center">
          <p className="eyebrow">PRINTING &amp; BRANDING · NGARA, NAIROBI</p>
          <h1 className="display mt-3 text-3xl sm:text-4xl md:text-5xl">Printing Services in Ngara, Nairobi</h1>
          <p className="mt-2 text-sm text-muted-foreground">Fast turnaround · Highlands Plaza ground floor · Delivery across Nairobi</p>
          <div className="mx-auto mt-4 max-w-3xl"><OnlinePrintingOffer /></div>
          <label className="mx-auto mt-5 flex min-h-12 max-w-2xl items-center gap-3 rounded-xl border bg-card px-4 text-left shadow-sm transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input value={serviceSearch} onChange={(event) => setServiceSearch(event.target.value)} type="search" placeholder="Search documents, stickers, cards, flyers…" aria-label="Search printing services" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            {serviceSearch && <button type="button" onClick={() => setServiceSearch("")} aria-label="Clear service search" className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button>}
          </label>
        </div>
        <div className="mt-5 overflow-hidden rounded-xl border bg-card shadow-sm">
          <button type="button" aria-expanded={estimatorOpen} aria-controls="services-quick-estimator"
            onClick={() => setEstimatorOpen((open) => !open)}
            className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
            <span className="flex min-w-0 items-center gap-2.5">
              <Calculator className="h-4 w-4 shrink-0 text-brand" />
              <span className="truncate text-sm font-bold">Quick Print &amp; Bulk Calculator</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-foreground">KES · Live</span>
              <span className="text-xs font-semibold text-brand">{estimatorOpen ? "Collapse" : "Open"}</span>
              <span aria-hidden="true" className="text-muted-foreground">{estimatorOpen ? "▴" : "▾"}</span>
            </span>
          </button>
          {estimatorOpen && (
            <div id="services-quick-estimator" className="border-t p-3 sm:p-5">
              <PrintHeroEstimator />
            </div>
          )}
        </div>
      </section>

      <section id="printing" className="flow-reveal container-site pb-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow">Browse and order</p><h2 className="display mt-2 text-2xl md:text-3xl">All printing services</h2></div>
          <a href="#quick-estimator" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">Need a custom estimate? <ArrowRight className="h-4 w-4" /></a>
        </div>
        <ShowcaseGrid search={serviceSearch} onSearchChange={setServiceSearch} />
      </section>

      <FindUsStrip />
      <PrintBundles />
      <PriceList />
      <StudentPrintShortcut />
      <StudentProjectPackager />

      <Block id="accessories" img={accessories} eyebrow="Phone accessories" title="Accessories that keep you connected.">
        <AccessoryGrid>
          {ACCESSORIES.map((s) => (
            <ServiceTile key={s.name} s={s} action={
              <div className="flex gap-4 text-sm font-semibold">
                <Link to="/shop" className="text-brand hover:underline">Shop →</Link>
                <a href={waLink(`Hello, do you have ${s.name.toLowerCase()} in stock?`)} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">Ask</a>
              </div>
            } />
          ))}
        </AccessoryGrid>
      </Block>
      <PrintHelper />
      <HowItWorks />
    </div>
  );
}

type HeroJobType = "document" | "bulk" | "cards";
type HeroColour = "Black & white" | "Colour";

/** Compact estimator for the services-page hero. All displayed rates come from the configured service and bulk pricing sources. */
function PrintHeroEstimator() {
  const [jobType, setJobType] = useState<HeroJobType>("document");
  const [colour, setColour] = useState<HeroColour>("Black & white");
  const [sides, setSides] = useState<1 | 2>(2);
  const [quantity, setQuantity] = useState("25");
  const [binding, setBinding] = useState<"none" | "stapled" | "spiral" | "tape">("none");
  const minimum = jobType === "bulk" ? BULK_MIN_PAGES : 1;
  const pages = Math.max(minimum, Math.floor(Number(quantity) || minimum));
  const validQuantity = Number.isFinite(Number(quantity)) && Number.isInteger(Number(quantity)) && Number(quantity) >= minimum;
  const bulkJob: BulkJob = {
    documents: [{ pages, copies: 1 }],
    colour: colour === "Colour" ? "colour" : "bw",
    paper: "white80",
    binding: "none",
  };
  const bulk = jobType === "bulk" ? bulkEstimate(bulkJob, sides) : null;
  const documentRate = unitPrice(SERVICE_DETAILS["Document Printing"]!, { "Print colour": colour }) ?? 0;
  const cardRate = unitPrice(SERVICE_DETAILS["Business Cards"]!, {}) ?? 0;
  const rate = jobType === "document" ? documentRate : jobType === "cards" ? cardRate : (bulk && pages ? bulk.total / pages : 0);
  const total = jobType === "bulk" ? (bulk?.total ?? 0) : rate * pages;
  const unit = jobType === "cards" ? "cards" : "pages";
  const service = jobType === "document" ? "Document Printing" : jobType === "bulk" ? "Bulk Printing" : "Business Cards";
  const estimateMessage = [
    "Hello Ngara Tech Hub, I'd like to place a print order.",
    `Service: ${service}`,
    jobType !== "cards" ? `Colour: ${colour}` : "Paper: Card stock options confirmed in quote",
    jobType === "bulk" ? `Sides: ${sides === 1 ? "Single-sided" : "Double-sided"}` : null,
    binding !== "none" ? `Binding: ${binding}` : null,
    `Quantity: ${pages} ${unit}`,
    `Estimated total: ${formatKES(total)}`,
    "Please confirm the final price and collection time before printing.",
  ].filter(Boolean).join("\n");
  const adjust = (delta: number) => setQuantity(String(Math.max(minimum, pages + delta)));
  return (
    <div className="paper-stock-card relative overflow-hidden p-5 sm:p-6">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand via-primary to-brand/40" />
      <div className="flex items-center justify-between gap-3">
        <div><p className="eyebrow inline-flex items-center gap-2"><Calculator className="h-4 w-4" /> Instant estimator</p><h2 className="mt-1 text-xl font-bold">Quick print &amp; bulk estimate</h2></div>
        <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-accent-foreground">KES · Live</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="Choose print service">
        {([
          ["document", "Documents"],
          ["bulk", "Bulk 200+"],
          ["cards", "Cards"],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={jobType === value} onClick={() => { setJobType(value); setQuantity(value === "bulk" ? String(BULK_MIN_PAGES) : value === "cards" ? "100" : "25"); }}
            className={`min-h-11 rounded-lg border px-2 text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${jobType === value ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-background text-muted-foreground hover:border-brand hover:text-foreground"}`}>
            {label}
          </button>
        ))}
      </div>
      {jobType !== "cards" && (
        <label className="mt-4 grid gap-1.5 text-sm font-semibold">Print colour
          <select value={colour} onChange={(event) => setColour(event.target.value as HeroColour)} className="h-11 rounded-lg border bg-background px-3 font-normal">
            <option value="Black & white">Black &amp; white</option><option value="Colour">Colour</option>
          </select>
        </label>
      )}
      {jobType === "bulk" && (
        <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Print sides">
          <button type="button" aria-pressed={sides === 1} onClick={() => setSides(1)} className={`min-h-10 rounded-lg border text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${sides === 1 ? "border-brand bg-brand/10 text-brand" : "bg-background"}`}>Single-sided</button>
          <button type="button" aria-pressed={sides === 2} onClick={() => setSides(2)} className={`min-h-10 rounded-lg border text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${sides === 2 ? "border-brand bg-brand/10 text-brand" : "bg-background"}`}>Double-sided</button>
        </div>
      )}
      <div className="mt-4">
        <label htmlFor="hero-print-quantity" className="mb-1.5 block text-sm font-semibold">{jobType === "cards" ? "Number of cards" : "Number of pages"}</label>
        <div className="flex h-12 items-center overflow-hidden rounded-lg border bg-background">
          <button type="button" onClick={() => adjust(-1)} disabled={pages <= minimum} aria-label="Decrease quantity" className="grid h-full w-12 shrink-0 place-items-center text-muted-foreground transition-colors hover:bg-secondary disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <input id="hero-print-quantity" type="number" min={minimum} step="1" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} onBlur={() => setQuantity(String(pages))} className="h-full min-w-0 flex-1 border-x bg-transparent text-center text-base font-semibold tabular-nums outline-none" />
          <button type="button" onClick={() => adjust(1)} aria-label="Increase quantity" className="grid h-full w-12 shrink-0 place-items-center text-muted-foreground transition-colors hover:bg-secondary"><Plus className="h-4 w-4" /></button>
        </div>
        {jobType === "bulk" && <p className="mt-1.5 text-xs text-muted-foreground">Minimum {BULK_MIN_PAGES} total pages · white 80gsm paper · no binding</p>}
        {jobType === "document" && <p className="mt-1.5 text-xs text-muted-foreground">Ask us to confirm same-visit availability for small jobs</p>}
        {jobType === "cards" && <p className="mt-1.5 text-xs text-muted-foreground">Card-stock options · design and finishing confirmed separately</p>}
        {!validQuantity && <p role="alert" className="mt-1 text-xs text-destructive">Enter at least {minimum} {unit}.</p>}
      </div>
      <div className="mt-4 rounded-xl border bg-background/70 p-3">
        <p className="text-xs font-bold">Finishing preview · binding</p>
        <div className="mt-2 grid grid-cols-4 gap-2" role="group" aria-label="Choose binding preview">
          {([{value:"none",label:"None"},{value:"stapled",label:"Stapled"},{value:"spiral",label:"Spiral"},{value:"tape",label:"Tape"}] as const).map((option) => <button key={option.value} type="button" aria-pressed={binding===option.value} onClick={() => setBinding(option.value)} className={"min-h-10 rounded-lg border px-1 text-[11px] font-bold transition " + (binding===option.value ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:border-primary/40")}>{option.label}</button>)}
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-lg bg-muted/50 p-3">
          <div className="relative flex h-16 w-12 shrink-0 items-center justify-center rounded-sm border bg-card shadow-sm">
            {binding === "spiral" && <span className="absolute -left-1 top-1 bottom-1 w-2 rounded-full border-y-2 border-dotted border-foreground/60" />}{binding === "stapled" && <span className="absolute left-1 top-2 h-1.5 w-1.5 rounded-full border border-foreground/70" />}{binding === "tape" && <span className="absolute left-0 top-0 bottom-0 w-2 border-r bg-muted" />}
            <span className="text-[8px] font-bold text-muted-foreground">PAGES</span>
          </div>
          <div className="min-w-0"><p className="text-xs font-bold">{({none:"Unbound sheets",stapled:"Stapled corner",spiral:"Spiral-bound booklet",tape:"Tape-bound spine"} as const)[binding]}</p><p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">Visual guide only. Binding cost and readiness are confirmed separately for your page count.</p></div>
        </div>
      </div>
      <div className="sticky bottom-2 z-20 mt-5 flex flex-wrap items-end justify-between gap-4 rounded-xl border bg-accent/95 p-4 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-accent/60 sm:shadow-none sm:backdrop-blur-none">
        <div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">Estimated total · {pages.toLocaleString("en-KE")} {unit}</p><p className="mt-1 flex items-baseline gap-1.5 text-brand"><span className="text-xs font-semibold text-muted-foreground">KES</span><span className="text-3xl font-extrabold tracking-tight tabular-nums">{Math.round(total).toLocaleString("en-KE")}</span></p><p className="text-xs text-muted-foreground">{formatKES(rate)} per {jobType === "cards" ? "card" : "page"}</p><p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{jobType === "document" && pages <= 10 ? "Usually ready while you wait · confirm at the counter" : "Collection time confirmed with your final quote"}</p></div>
        <a href={validQuantity ? waLink(estimateMessage) : undefined} target="_blank" rel="noreferrer" aria-disabled={!validQuantity} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 ${!validQuantity ? "pointer-events-none opacity-50" : ""}`}>Order this print <ArrowRight className="h-4 w-4" /></a>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Estimates use configured rates. Bulk binding, premium paper, artwork, delivery and final turnaround are quoted separately where applicable.</p>
    </div>
  );
}

function Block({ id, img, eyebrow, title, children }: { id: string; img: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flow-reveal container-site py-12">
      <div className="grid items-end gap-8 md:grid-cols-2">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="display mt-3 text-3xl md:text-4xl">{title}</h2>
        </div>
        <img src={img} alt={`${eyebrow} on display at Ngara Tech Hub, Ngara Nairobi`} loading="lazy" decoding="async" width={1200} height={912} className="aspect-[16/9] w-full rounded-lg object-cover" />
      </div>
      <div className="mt-10">{children}</div>
    </section>
  );
}

function ServiceTile({ s, action }: { s: Service; action: React.ReactNode }) {
  return (
    <div className="svc-card flex flex-col bg-card p-6">
      <div className="flex h-11 w-11 items-center justify-center rounded-md bg-accent text-accent-foreground">
        <s.icon className="h-5 w-5" />
      </div>
      <h3 className="mt-5 font-bold">{s.name}</h3>
      <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{s.desc}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}

function AccessoryGrid({ children }: { children: React.ReactNode }) {
  const ref = useReveal<HTMLDivElement>();
  return <div ref={ref} className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}

const FILTERS: Record<string, string[] | null> = {
  All: null,
  Documents: ["Document Printing", "Photocopying", "Bulk Scanning", "Bulk Printing", "Bulk Photocopying", "Books & Publishing"],
  Marketing: ["Posters & Flyers", "Brochures", "Election & Campaign Printing", "Corporate Printing & Branding"],
  "Branding & Stickers": ["Business Cards", "Envelopes", "Certificates", "Letterheads", "Stickers & Product Labels"],
  "A3 & Architectural": ["A3 Printing", "Construction Printing & Document Protection", "Lamination"],
  "Other Services": ["Photo Printing", "Phone Accessories"],
};

function ShowcaseGrid({ search, onSearchChange }: { search: string; onSearchChange: (value: string) => void }) {
  const [filter, setFilter] = useState("All");
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [activeTabStyle, setActiveTabStyle] = useState({ left: 0, width: 0, ready: false });
  useLayoutEffect(() => {
    const updateIndicator = () => {
      const active = tabRefs.current[filter];
      if (!active) return;
      setActiveTabStyle({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    };
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [filter]);
  const allowed = FILTERS[filter];
  const query = search.trim().toLowerCase();
  const filtered = (allowed ? SHOWCASE.filter((s) => allowed.includes(s.name)) : SHOWCASE)
    .filter((s) => !query || (s.name + " " + s.desc).toLowerCase().includes(query));
  return (
    <>
      <div ref={tabListRef} className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter services">
        <span aria-hidden="true" className="pointer-events-none absolute hidden" />
        <div className="relative flex shrink-0 gap-2">
          {activeTabStyle.ready && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-0 rounded-full bg-primary shadow-sm transition-[left,width] duration-300 ease-out motion-reduce:transition-none" style={{ left: activeTabStyle.left, width: activeTabStyle.width }} />}
          {Object.keys(FILTERS).map((f) => (
            <button key={f} ref={(node) => { tabRefs.current[f] = node; }} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
              className={"relative z-10 shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-200 active:scale-95 " + (filter === f ? "border-transparent bg-transparent text-primary-foreground" : "border-border bg-card hover:bg-secondary")}>
              {f}
            </button>
          ))}
        </div>
      </div>
      {query || filter !== "All" ? (
        filtered.length ? <ShowcaseCards key={filter + "-" + query} items={filtered} /> : (
          <div className="rounded-lg border border-dashed bg-card px-5 py-10 text-center">
            <p className="font-semibold">No matching services found</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another search or clear the filters.</p>
            <button type="button" onClick={() => { onSearchChange(""); setFilter("All"); }} className="mt-4 text-sm font-semibold text-brand hover:underline">Clear search and filters</button>
          </div>
        )
      ) : <GroupedCards />}
    </>
  );
}
/** "All" view: on phones, swipeable rows per group; on larger screens one flat grid (wrappers use md:contents). */
function GroupedCards() {
  const ref = useReveal<HTMLDivElement>();
  const groups = Object.entries(FILTERS)
    .filter((e): e is [string, string[]] => e[1] !== null)
    .map(([label, names]) => ({ label, items: names.map((n) => SHOWCASE.find((s) => s.name === n)).filter((s): s is ShowcaseService => !!s) }));
  const grouped = new Set(groups.flatMap((g) => g.items.map((s) => s.name)));
  const rest = SHOWCASE.filter((s) => !grouped.has(s.name));
  if (rest.length) groups.push({ label: "More services", items: rest });
  return (
    <div ref={ref} className="space-y-9 md:grid md:grid-cols-2 md:gap-6 md:space-y-0 lg:grid-cols-3">
      {groups.map((g) => (
        <div key={g.label} className="md:contents">
          <div className="mb-3 flex items-baseline justify-between md:hidden">
            <h3 className="text-lg font-bold">{g.label}</h3>
            {g.items.length > 1 && <span className="text-xs text-muted-foreground">{g.items.length} services · swipe</span>}
          </div>
          <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 md:contents">
            {g.items.map((s) => (
              <div key={s.name} className={`flex shrink-0 snap-start md:contents ${g.items.length > 1 ? "w-[82%]" : "w-full"}`}>
                <ShowcaseCard s={s} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ShowcaseCards({ items }: { items: ShowcaseService[] }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => <ShowcaseCard key={s.name} s={s} />)}
    </div>
  );
}

/** Short, honest turnaround copy shown on each relevant printing service card. */
function serviceTurnaround(name: string): string | undefined {
  if (["Document Printing", "Photocopying", "Lamination", "Certificates", "Photo Printing", "A3 Printing"].includes(name)) {
    return "While you wait · subject to queue";
  }
  if (name === "Books & Publishing") return "Custom quote · 2–5 days";
  if (name === "Bulk Scanning") return "Confirm turnaround on WhatsApp";
  if (name === "Phone Accessories") return undefined;
  return "Standard same-day / next-day · Rush within 4 hrs";
}

function ShowcaseCard({ s }: { s: ShowcaseService }) {
        const d = SERVICE_DETAILS[s.name];
        const turnaround = serviceTurnaround(s.name);
        const start = d ? cardPrice(d) : undefined;
        const slug = SERVICE_SLUGS[s.name];
        const isConstruction = s.name === "Construction Printing & Document Protection";
        const isBooks = s.name === "Books & Publishing";
        if (!slug && !isConstruction && !isBooks) return null;
        const linkProps = isBooks
          ? { to: "/services/books-publishing" as const }
          : isConstruction
            ? { to: "/construction-printing-nairobi" as const }
            : { to: "/services/printing/$slug" as const, params: { slug: slug! } };
        return (
          <Link {...linkProps} aria-label={`${s.name}${start !== undefined ? ` — from ${formatKES(start)} per ${d?.unit}` : ""} — view options and order`}
            className="svc-card group flex w-full flex-col overflow-hidden rounded-lg border bg-card text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
              <img src={s.img} alt={`${s.alt} — ${s.name}`} loading="lazy" decoding="async" width={944} height={704} className="h-full w-full object-cover" />
              <ServicePopularBadge name={s.name} />
              {start !== undefined && (
                <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-extrabold text-brand-foreground shadow-md">
                  From {formatKES(start)}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-6 pb-0">
              <h3 className="text-lg font-bold">{s.name}</h3>
              <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{s.desc}</p>
            </div>
            <div className="mx-6 mb-6 mt-5 flex items-end justify-between gap-3 rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 transition-colors duration-300 group-hover:border-brand/40 group-hover:bg-brand/10">
              <div className="min-w-0">
                {start !== undefined ? (
                  <span className="block leading-none">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Starting at</span>
                    <span className="mt-1 block">
                      <span className="text-2xl font-extrabold tracking-tight text-brand">{formatKES(start)}</span>
                      <span className="text-sm font-medium text-muted-foreground"> / {d?.unit}</span>
                    </span>
                  </span>
                ) : d?.hideCardPrice ? (
                  <span className="block leading-tight">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Price</span>
                    <span className="mt-1 block text-sm font-bold">Based on your pages & options</span>
                  </span>
                ) : (
                  <span className="block leading-tight">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Price</span>
                    <span className="mt-1 block text-sm font-bold">Quoted on WhatsApp</span>
                  </span>
                )}
                {turnaround && (
                  <span className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <span aria-hidden="true">⏱</span>
                    <span>Turnaround: {turnaround}</span>
                  </span>
                )}
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand">
                Order <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        );
}


function PrintBundles() {
  const [filter, setFilter] = useState<"all" | "academic" | "business">("all");
  const bundles = [
    {
      id: "thesis",
      category: "academic" as const,
      tag: "Academic · Popular near Qwetu",
      title: "Thesis & project submission kit",
      image: PHOTOS.bulkReports,
      alt: "Printed and bound academic reports and project documents",
      included: ["80gsm clear document printing", "Clear acetate front and back covers", "Choice of tape or spiral binding"],
      price: "B&W from KES 10/page",
      note: "Binding and finishing confirmed on WhatsApp",
      message: "a thesis or project submission kit with 80gsm printing, clear acetate front and back covers, and tape or spiral binding",
      action: "Send PDF on WhatsApp",
    },
    {
      id: "revision",
      category: "academic" as const,
      tag: "Academic · Bulk study material",
      title: "Past papers & revision booklets",
      image: PHOTOS.audPrintStudents,
      alt: "Students reviewing printed study materials and handouts",
      included: ["Double-sided black & white printing", "200-page combined minimum", "Stapling or tape binding options"],
      price: "From KES 2.50/page",
      note: "Bulk rate · 200-page minimum",
      message: "past papers or revision booklets with double-sided black and white printing and finishing",
      action: "Open bulk calculator",
    },
    {
      id: "launch",
      category: "business" as const,
      tag: "For businesses",
      title: "Business launch stationery pack",
      image: PHOTOS.corporate,
      alt: "Printed business stationery and branded corporate print materials",
      included: ["200 business cards · KES 2,000", "50 branded letterheads · KES 2,250", "50 branded envelopes · KES 1,250"],
      price: "Complete pack · KES 5,500",
      note: "Artwork and design requirements confirmed before production",
      message: "a business launch stationery pack with 200 business cards, 50 branded letterheads and 50 branded envelopes",
      action: "Order package on WhatsApp",
    },
    {
      id: "promo",
      category: "business" as const,
      tag: "For businesses",
      title: "Retail & promotional pack",
      image: PHOTOS.campaignFlyers,
      alt: "Printed promotional flyers and branded retail stickers",
      included: ["A5 promotional flyers from KES 20", "Custom branded product stickers", "Gloss or matte finishing options"],
      price: "Custom pricing by size & artwork",
      note: "Send your artwork or request a design quote",
      message: "a retail and promotional pack with A5 flyers, branded product stickers and gloss or matte finishing",
      action: "Request promo quote",
    },
  ];
  const visible = bundles.filter((bundle) => filter === "all" || bundle.category === filter);

  return (
    <section className="flow-reveal container-site py-12 md:py-16" aria-labelledby="print-packages-title">
      <div className="max-w-3xl">
        <p className="eyebrow">Print more together</p>
        <h2 id="print-packages-title" className="display mt-2 text-3xl md:text-4xl">Academic &amp; business print packages</h2>
        <p className="mt-3 text-sm text-muted-foreground">Combine printing, finishing and branded stationery in one order. Send your files on WhatsApp for a clear quotation before production.</p>
      </div>

      <div className="sticky top-16 z-20 -mx-5 mt-6 flex gap-2 overflow-x-auto border-y bg-background/95 px-5 py-3 backdrop-blur sm:static sm:mx-0 sm:w-fit sm:overflow-visible sm:rounded-full sm:border sm:px-2 sm:py-2" role="group" aria-label="Filter print packages">
        {([
          ["all", "All packages"],
          ["academic", "🎓 Academic & students"],
          ["business", "💼 Businesses & retail"],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${filter === value ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:border-brand hover:text-brand"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid items-stretch gap-5 md:grid-cols-2 md:gap-6">
        {visible.map((bundle) => (
          <article key={bundle.id} className="group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-lg">
            <div className="aspect-[16/9] overflow-hidden bg-surface">
              <img src={bundle.image} alt={bundle.alt} loading="lazy" decoding="async" width={1200} height={675}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
            </div>
            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand">{bundle.tag}</span>
              <h3 className="mt-2 text-xl font-bold tracking-tight">{bundle.title}</h3>
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Included</p>
                <ul className="mt-2 space-y-2">
                  {bundle.included.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span aria-hidden="true" className="mt-0.5 font-bold text-brand">✓</span><span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5 border-t pt-4">
                <p className="text-lg font-extrabold tracking-tight text-brand">{bundle.price}</p>
                <p className="mt-1 text-xs text-muted-foreground">{bundle.note}</p>
              </div>
              {bundle.id === "revision" ? (
                <Link to="/services/printing/$slug" params={{ slug: "bulk-printing" }}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
                  {bundle.action} <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <a href={waLink("Hello Ngara Tech Hub, I'd like a quote for " + bundle.message + ". Please confirm available options, finishing costs and turnaround.")}
                  target="_blank" rel="noreferrer"
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
                  {bundle.action} <ArrowRight className="h-4 w-4" />
                </a>
              )}
              {bundle.category === "academic" && (
                <Link to="/services/academic-printing-ngara" className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-brand hover:bg-accent/40">
                  Academic printing details <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function PriceList() {
  const rows = priceList(SHOWCASE.map((s) => s.name));
  return (
    <section id="prices" className="flow-reveal container-site scroll-mt-24 pb-14">
      <div className="rounded-2xl border bg-card p-5 md:p-8">
        <p className="eyebrow">Price list</p>
        <h2 className="display mt-2 text-3xl md:text-4xl">What does it cost?</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Our everyday prices in KES. Bulk printing, bulk photocopying and custom jobs are priced for your order on WhatsApp.</p>
        <ul className="mt-6 divide-y">
          {rows.map((r) => {
            const slug = SERVICE_SLUGS[r.service];
            if (!slug) return null;
            return (
            <li key={r.service}>
              <Link to="/services/printing/$slug" params={{ slug }}
                className="group flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <span className="min-w-0">
                  <span className="font-semibold group-hover:text-brand">{r.service}</span>
                  {r.note && <span className="block text-xs text-muted-foreground">{r.note}</span>}
                </span>
                <span className="flex flex-wrap gap-1.5 sm:justify-end">
                  {r.items.map((i) => (
                    <span key={i.label || r.service} className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold">
                      {i.label && <span className="text-muted-foreground">{i.label} </span>}
                      <span className="text-brand">{formatKES(i.price)}</span>
                      <span className="font-normal text-muted-foreground"> / {r.unit}</span>
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          ); })}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">Standard production is usually same-day or next-day (within 24 hours). Rush priority is same-day within 4 hours in Nairobi and costs +30% (minimum KES 300). Nairobi rider delivery is subject to availability; upcountry courier transit is usually 2–3 days after dispatch.</p>
      </div>
    </section>
  );
}
