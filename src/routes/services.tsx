import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import printing from "@/assets/printing.jpg";
import accessories from "@/assets/accessories.jpg";
import { PRINTING, ACCESSORIES, type Service } from "@/lib/services";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { waLink } from "@/lib/business";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Printing & Phone Accessory Services — Ngara Tech Hub" },
      { name: "description", content: "Document printing, photocopying, business cards, posters, stickers, bottle labels, branding, design and phone accessories in Ngara, Nairobi." },
      { property: "og:title", content: "Services — Ngara Tech Hub" },
      { property: "og:description", content: "Professional printing and quality phone accessories in Ngara, Nairobi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const [quote, setQuote] = useState<string | null>(null);
  return (
    <>
      <section className="container-site pb-12 pt-16 md:pt-24">
        <p className="eyebrow">Services</p>
        <h1 className="display mt-3 max-w-3xl text-5xl md:text-6xl">Everything you need, under one roof.</h1>
      </section>

      <Block id="printing" img={printing} eyebrow="Printing services" title="Print that looks professional." >
        <div className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PRINTING.map((s) => (
            <ServiceTile key={s.name} s={s} action={<button onClick={() => setQuote(s.name)} className="text-sm font-semibold text-brand hover:underline">Request a Quote →</button>} />
          ))}
        </div>
      </Block>

      <Block id="accessories" img={accessories} eyebrow="Phone accessories" title="Accessories that keep you connected.">
        <div className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {ACCESSORIES.map((s) => (
            <ServiceTile key={s.name} s={s} action={
              <div className="flex gap-4 text-sm font-semibold">
                <Link to="/shop" className="text-brand hover:underline">Shop →</Link>
                <a href={waLink(`Hello, do you have ${s.name.toLowerCase()} in stock?`)} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">Ask</a>
              </div>
            } />
          ))}
        </div>
      </Block>

      <Dialog open={!!quote} onOpenChange={(o) => !o && setQuote(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Request a quote</DialogTitle>
            <DialogDescription>Tell us what you need and we'll reply with pricing.</DialogDescription>
          </DialogHeader>
          {quote && <EnquiryForm kind="quote" services={PRINTING.map((p) => p.name)} defaultService={quote} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Block({ id, img, eyebrow, title, children }: { id: string; img: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="container-site py-12">
      <div className="grid items-end gap-8 md:grid-cols-2">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="display mt-3 text-3xl md:text-4xl">{title}</h2>
        </div>
        <img src={img} alt={eyebrow} loading="lazy" width={1200} height={912} className="aspect-[16/9] w-full rounded-lg object-cover" />
      </div>
      <div className="mt-10">{children}</div>
    </section>
  );
}

function ServiceTile({ s, action }: { s: Service; action: React.ReactNode }) {
  return (
    <div className="flex flex-col bg-card p-6 transition-colors hover:bg-surface">
      <div className="flex h-11 w-11 items-center justify-center rounded-md bg-accent text-accent-foreground">
        <s.icon className="h-5 w-5" />
      </div>
      <h3 className="mt-5 font-bold">{s.name}</h3>
      <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{s.desc}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}
