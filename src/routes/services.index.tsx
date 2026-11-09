import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import accessories from "@/assets/accessories.jpg";
import { PRINTING, ACCESSORIES, CAMPAIGN, SHOWCASE, type Service } from "@/lib/services";
import { useReveal } from "@/hooks/use-reveal";
import { PrintHelper } from "@/components/site/PrintHelper";
import { HowItWorks } from "@/components/site/HowItWorks";
import { useFlowReveal } from "@/hooks/use-flow-reveal";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { waLink } from "@/lib/business";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/services/")({
  head: () => ({
    ...pageHead('/services', 'Bulk Printing, Photocopying & Campaign Printing in Ngara, Nairobi | Ngara Tech Hub', 'Bulk printing and photocopying, election and campaign printing, business cards, posters, stickers, bottle labels, branding and graphic design in Ngara, Nairobi. Request a quote.'),
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const [quote, setQuote] = useState<string | null>(null);
  const flowRef = useFlowReveal<HTMLDivElement>();
  return (
    <div ref={flowRef}>
      <section className="container-site pb-12 pt-16 md:pt-24">
        <p className="eyebrow">Services</p>
        <h1 className="display mt-3 max-w-3xl text-5xl md:text-6xl">Everything you need, under one roof.</h1>
      </section>

      <section id="printing" className="flow-reveal container-site pb-12">
        <div className="mb-8 flex flex-wrap gap-3">
          <Link to="/services/bulk-printing-ngara" className="btn-lift inline-flex items-center rounded-md border bg-card px-4 py-2.5 text-sm font-semibold">Bulk Printing in Ngara →</Link>
          <Link to="/services/photocopying-ngara" className="btn-lift inline-flex items-center rounded-md border bg-card px-4 py-2.5 text-sm font-semibold">Photocopying in Ngara →</Link>
        </div>
        <ShowcaseGrid onQuote={setQuote} />
      </section>

      <PrintHelper />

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

      <HowItWorks />

      <Dialog open={!!quote} onOpenChange={(o) => !o && setQuote(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Request a quote</DialogTitle>
            <DialogDescription>Tell us what you need and we'll reply with pricing.</DialogDescription>
          </DialogHeader>
          {quote && <EnquiryForm kind="quote" services={Array.from(new Set([...SHOWCASE.filter((x) => x.cta === "quote").map((x) => x.name), ...PRINTING.map((p) => p.name), ...CAMPAIGN.map((p) => p.name)]))} defaultService={quote} />}
        </DialogContent>
      </Dialog>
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
        <img src={img} alt={`${eyebrow} in Ngara, Nairobi — Ngara Tech Hub`} loading="lazy" decoding="async" width={1200} height={912} className="aspect-[16/9] w-full rounded-lg object-cover" />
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
  "Bulk & Documents": ["Bulk Printing", "Photocopying", "Colour Printing", "Document Printing"],
  "Marketing & Branding": ["Business Cards", "Posters & Flyers", "Brochures", "Election & Campaign Printing", "Corporate Printing & Branding"],
  "Stickers & Labels": ["Stickers & Product Labels"],
  "Phone Accessories": ["Phone Accessories"],
};

function ShowcaseGrid({ onQuote }: { onQuote: (name: string) => void }) {
  const [filter, setFilter] = useState("All");
  const allowed = FILTERS[filter];
  const items = allowed ? SHOWCASE.filter((s) => allowed.includes(s.name)) : SHOWCASE;
  return (
    <>
      <div className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter services">
        {Object.keys(FILTERS).map((f) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-200 active:scale-95 ${filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>
            {f}
          </button>
        ))}
      </div>
      <ShowcaseCards key={filter} items={items} onQuote={onQuote} />
    </>
  );
}

function ShowcaseCards({ items, onQuote }: { items: typeof SHOWCASE; onQuote: (name: string) => void }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => (
        <article key={s.name} className="svc-card group flex flex-col overflow-hidden rounded-lg border bg-card">
          <div className="aspect-[4/3] overflow-hidden bg-surface">
            <img src={s.img} alt={`${s.alt} — ${s.name} at Ngara Tech Hub, Nairobi`} loading="lazy" decoding="async" width={944} height={704} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-1 flex-col p-6">
            <h3 className="text-lg font-bold">{s.name}</h3>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{s.desc}</p>
            <div className="mt-5">
              {s.cta === "quote" ? (
                <button type="button" onClick={() => onQuote(s.name)} className="btn-lift inline-flex items-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Get a Quote</button>
              ) : (
                <a href={waLink("Hello, I'd like to order phone accessories.")} target="_blank" rel="noreferrer" className="btn-lift inline-flex items-center gap-2 rounded-md bg-whatsapp px-4 py-2.5 text-sm font-semibold text-whatsapp-foreground"><WhatsAppIcon className="h-4 w-4" /> Order via WhatsApp</a>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
