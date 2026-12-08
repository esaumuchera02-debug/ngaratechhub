import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import accessoriesAsset from "@/assets/phone-accessories.jpg.asset.json";
const accessories = accessoriesAsset.url;
import { ArrowRight, Search, X } from "lucide-react";
import { ACCESSORIES, SERVICE_SLUGS, SHOWCASE, type Service, type ShowcaseService } from "@/lib/services";
import { SERVICE_DETAILS, cardPrice, priceList } from "@/lib/service-details";
import { useReveal } from "@/hooks/use-reveal";
import { ServicePopularBadge } from "@/components/site/ServicePopularBadge";
import { PrintHelper } from "@/components/site/PrintHelper";
import { HowItWorks } from "@/components/site/HowItWorks";
import { useFlowReveal } from "@/hooks/use-flow-reveal";
import { formatKES, waLink } from "@/lib/business";
import { pageHead, pexelsShare } from "@/lib/seo";
import { StudentPrintShortcut } from "@/components/site/StudentPrintShortcut";
import { PHOTOS } from "@/lib/photos";

export const Route = createFileRoute("/services/")({
  head: () => ({
    ...pageHead('/services', 'Bulk Printing, Photocopying & Campaign Printing in Ngara, Nairobi | Ngara Tech Hub', 'Bulk printing and photocopying, election and campaign printing, business cards, posters, stickers, bottle labels, branding and graphic design in Ngara, Nairobi. Request a quote.', pexelsShare(357514)),
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const flowRef = useFlowReveal<HTMLDivElement>();
  return (
    <div ref={flowRef}>
      <section className="container-site pb-10 pt-16 md:pt-24">
        <p className="eyebrow">Print online with Ngara Tech Hub</p>
        <h1 className="display mt-3 max-w-3xl text-5xl md:text-6xl">Your print job, planned and priced in a few taps.</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">From student notes and office documents to branded labels, business cards and campaign materials. Choose a service, configure your job and see an estimate before you order.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href="#printing" className="btn-lift inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Explore print services <ArrowRight className="h-4 w-4" /></a>
          <Link to="/services/printing/$slug" params={{ slug: "bulk-printing" }} className="inline-flex min-h-12 items-center justify-center rounded-md border bg-card px-5 py-3 text-sm font-semibold transition-colors hover:border-brand hover:text-brand">Calculate a bulk order</Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <a href="#prices" className="inline-flex items-center gap-1 hover:text-foreground">View price list <ArrowRight className="h-3.5 w-3.5" /></a>
          <Link to="/construction-printing-nairobi" className="inline-flex items-center gap-1 hover:text-foreground">Construction printing <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </section>


      <section id="printing" className="flow-reveal container-site pb-12">
        <h2 className="display mb-6 text-3xl md:text-4xl">Explore our printing services</h2>
        <ShowcaseGrid />
      </section>


      <PrintBundles />
      <PriceList />
      <StudentPrintShortcut />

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
  "Bulk & Documents": ["Bulk Printing", "Bulk Photocopying", "Bulk Scanning", "Photocopying", "Document Printing", "A3 Printing", "Construction Printing & Document Protection", "Photo Printing", "Lamination"],
  Stationery: ["Business Cards", "Envelopes", "Certificates", "Letterheads"],
  "Marketing & Branding": ["Posters & Flyers", "Brochures", "Election & Campaign Printing", "Corporate Printing & Branding"],
  "Stickers & Labels": ["Stickers & Product Labels"],
  "Phone Accessories": ["Phone Accessories"],
};

function ShowcaseGrid() {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const allowed = FILTERS[filter];
  const query = search.trim().toLowerCase();
  const filtered = (allowed ? SHOWCASE.filter((s) => allowed.includes(s.name)) : SHOWCASE)
    .filter((s) => !query || (s.name + " " + s.desc).toLowerCase().includes(query));
  return (
    <>
      <label className="mb-5 flex min-h-12 items-center gap-3 rounded-lg border bg-card px-4 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} type="search" placeholder="Search printing, stickers, business cards…" aria-label="Search printing services" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear service search" className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button>}
      </label>
      <div className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter services">
        {Object.keys(FILTERS).map((f) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
            className={"shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-200 active:scale-95 " + (filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary")}>
            {f}
          </button>
        ))}
      </div>
      {query || filter !== "All" ? (
        filtered.length ? <ShowcaseCards key={filter + "-" + query} items={filtered} /> : (
          <div className="rounded-lg border border-dashed bg-card px-5 py-10 text-center">
            <p className="font-semibold">No matching services found</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another search or clear the filters.</p>
            <button type="button" onClick={() => { setSearch(""); setFilter("All"); }} className="mt-4 text-sm font-semibold text-brand hover:underline">Clear search and filters</button>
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
            <h2 className="text-lg font-bold">{g.label}</h2>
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
  if (name === "Bulk Scanning") return "Confirm turnaround on WhatsApp";
  if (name === "Phone Accessories") return undefined;
  return "Standard 1–3 days · Rush 24h available";
}

function ShowcaseCard({ s }: { s: ShowcaseService }) {
        const d = SERVICE_DETAILS[s.name];
        const turnaround = serviceTurnaround(s.name);
        const start = d ? cardPrice(d) : undefined;
        const slug = SERVICE_SLUGS[s.name];
        const isConstruction = s.name === "Construction Printing & Document Protection";
        if (!slug && !isConstruction) return null;
        return (
          <Link to={isConstruction ? "/construction-printing-nairobi" : "/services/printing/$slug"} params={isConstruction ? undefined : { slug }} aria-label={`${s.name}${start !== undefined ? ` — from ${formatKES(start)} per ${d?.unit}` : ""} — view options and order`}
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
      alt: "Professional business stationery and branded corporate print materials",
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
        <p className="mt-4 text-xs text-muted-foreground">Rush (24 hrs) and Express (2 days) cost extra; Standard (3 days) is free. Final price is confirmed before we print.</p>
      </div>
    </section>
  );
}
