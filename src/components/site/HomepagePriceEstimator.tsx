import { useMemo, useState } from "react";
import { ArrowRight, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatKES, waLink } from "@/lib/business";
import { BULK_MIN_PAGES, SERVICE_DETAILS, unitPrice } from "@/lib/service-details";

type JobType = "document" | "bulk";
type PrintColour = "Black & white" | "Colour";

export function HomepagePriceEstimator() {
  const [jobType, setJobType] = useState<JobType>("document");
  const [colour, setColour] = useState<PrintColour>("Black & white");
  const [quantity, setQuantity] = useState("50");
  const pages = Math.max(jobType === "bulk" ? BULK_MIN_PAGES : 1, Math.floor(Number(quantity) || 1));
  const service = jobType === "bulk" ? "Bulk Printing" : "Document Printing";
  const detail = SERVICE_DETAILS[service];
  const price = unitPrice(detail, { "Print colour": colour });
  const total = useMemo(() => (price ?? 0) * pages, [price, pages]);
  const minimumNote = jobType === "bulk" ? `Bulk rate applies from ${BULK_MIN_PAGES} pages.` : "Small document jobs are usually ready while you wait.";
  const message = [
    "Hello Ngara Tech Hub, I'd like to place a printing order.",
    `Service: ${service}`,
    `Colour: ${colour}`,
    `Quantity: ${pages} pages`,
    `Estimated total: ${formatKES(total)}`,
    "Please confirm the final price and pickup time.",
  ].join("\n");

  return <section className="container-site py-10 md:py-14" aria-labelledby="homepage-price-title">
    <div className="grid gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7 md:grid-cols-[1fr_1.15fr] md:items-center">
      <div>
        <p className="eyebrow inline-flex items-center gap-2"><Calculator className="h-4 w-4" /> Quick print estimate</p>
        <h2 id="homepage-price-title" className="display mt-2 text-2xl sm:text-3xl">Know your printing cost upfront.</h2>
        <p className="mt-3 text-sm text-muted-foreground">Choose your print type, colour and number of pages to see an instant estimate in Kenyan shillings.</p>
        <p className="mt-3 text-xs text-muted-foreground">{minimumNote} Final price is confirmed before printing.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-semibold">Print type
          <select value={jobType} onChange={(event) => { const next = event.target.value as JobType; setJobType(next); setQuantity(next === "bulk" ? String(BULK_MIN_PAGES) : "50"); }} className="h-11 rounded-md border bg-background px-3 font-normal">
            <option value="document">Document printing</option>
            <option value="bulk">Bulk printing (200+ pages)</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">Print colour
          <select value={colour} onChange={(event) => setColour(event.target.value as PrintColour)} className="h-11 rounded-md border bg-background px-3 font-normal">
            <option value="Black & white">Black &amp; white</option>
            <option value="Colour">Colour</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">Number of pages
          <input type="number" min={jobType === "bulk" ? BULK_MIN_PAGES : 1} step="1" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} onBlur={() => setQuantity(String(pages))} className="h-11 rounded-md border bg-background px-3 font-normal" />
        </label>
        <div className="flex items-end justify-between gap-3 rounded-lg bg-accent/60 p-4 sm:col-span-2">
          <div><p className="text-xs font-medium text-muted-foreground">Estimated total · {pages.toLocaleString("en-KE")} pages</p><p className="mt-1 text-2xl font-extrabold tabular-nums text-brand">{formatKES(total)}</p><p className="text-xs text-muted-foreground">{formatKES(price)} per page</p></div>
          <Button asChild className="shrink-0"><a href={waLink(message)} target="_blank" rel="noreferrer">Order this now <ArrowRight className="ml-1 h-4 w-4" /></a></Button>
        </div>
      </div>
    </div>
  </section>;
}
