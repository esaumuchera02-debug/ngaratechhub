import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Layers, MessageCircle, Smartphone, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUSINESS, formatKES, waLink } from "@/lib/business";
import { SERVICE_SLUGS } from "@/lib/services";
import { SERVICE_DETAILS, cardPrice } from "@/lib/service-details";

const QUICK_PRINT_OPTIONS = [
  { value: "Document Printing", label: "A4 document printing", hint: "Assignments, reports & office documents" },
  { value: "Bulk Printing", label: "Bulk printing", hint: "200+ pages · student and office rates" },
  { value: "Lamination", label: "Lamination", hint: "ID, A4 & A3 · while you wait" },
] as const;

export function HomepageQuickActionCard() {
  const [service, setService] = useState<(typeof QUICK_PRINT_OPTIONS)[number]["value"]>("Document Printing");
  const selected = QUICK_PRINT_OPTIONS.find((option) => option.value === service)!;
  const detail = SERVICE_DETAILS[service];
  const price = cardPrice(detail);
  const slug = SERVICE_SLUGS[service];
  const priceLabel = service === "Bulk Printing" ? "KES 4 / page · single-sided" : price === undefined ? "Get a quick quote" : `From ${formatKES(price)} / ${detail.unit}`;
  const message = [
    "Hello Ngara Tech Hub, I'd like to enquire about printing.",
    `Service: ${selected.label}`,
    `Starting price shown: ${priceLabel}`,
    "Please confirm the price for my quantity and specifications.",
  ].join("\n");

  return (
    <aside className="relative w-full max-w-xl justify-self-end rounded-2xl border border-border/70 bg-card/95 p-4 shadow-xl shadow-black/10 backdrop-blur-sm sm:p-5 md:p-6" aria-label="Quick print actions">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><Zap className="h-4 w-4" /></span>
          Quick Print &amp; File Drop
        </div>
        <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-foreground">FAST ORDER</span>
      </div>

      <label htmlFor="homepage-quick-service" className="mt-5 block text-xs font-semibold text-muted-foreground">WHAT WOULD YOU LIKE TO PRINT?</label>
      <select
        id="homepage-quick-service"
        value={service}
        onChange={(event) => setService(event.target.value as typeof service)}
        className="mt-2 h-12 w-full rounded-lg border border-input bg-background px-3 text-sm font-semibold text-foreground shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
      >
        {QUICK_PRINT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <p className="mt-2 min-h-5 text-xs text-muted-foreground">{selected.hint}</p>

      <div className="mt-4 rounded-xl bg-accent/65 p-4">
        <p className="text-xs font-medium text-muted-foreground">Transparent starting price</p>
        <p className="mt-1 text-2xl font-extrabold tracking-tight text-brand">{priceLabel}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Final price depends on quantity and options. We confirm it with you before printing.
          {service === "Lamination" ? " Printing is charged separately." : ""}
        </p>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button asChild className="h-11 w-full">
          <a href={waLink(message)} target="_blank" rel="noreferrer">
            <MessageCircle className="mr-2 h-4 w-4" /> Send File on WhatsApp
          </a>
        </Button>
        <Button asChild variant="outline" className="h-11 w-full">
          <Link to="/services/printing/$slug" params={{ slug }}>
            <FileText className="mr-2 h-4 w-4" /> Calculate / Details
          </Link>
        </Button>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">Send your PDF or document to {BUSINESS.phoneDisplay} · collect in Ngara</p>

      <div className="mt-5 flex items-center gap-3 rounded-xl border bg-background/75 p-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Smartphone className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Need tech essentials too?</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Privacy glass, chargers, cables &amp; earphones.</p>
        </div>
        <Link to="/shop" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary hover:underline">
          Shop <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-brand" /> Price confirmed before printing</span>
        <span className="inline-flex items-center gap-1"><Layers className="h-3.5 w-3.5 text-brand" /> Bulk rates available</span>
      </div>
    </aside>
  );
}
