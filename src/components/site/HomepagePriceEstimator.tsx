import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Calculator, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatKES, waLink } from "@/lib/business";
import { BULK_MIN_PAGES, SERVICE_DETAILS, unitPrice } from "@/lib/service-details";
import { bulkRate } from "@/lib/bulk-prices";
import { useCart } from "@/lib/cart";

type JobType = "document" | "bulk";
type PrintColour = "Black & white" | "Colour";
type PrintSides = "Single-sided" | "Double-sided";

export function HomepagePriceEstimator() {
  const cart = useCart();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [jobType, setJobType] = useState<JobType>("document");
  const [colour, setColour] = useState<PrintColour>("Black & white");
  const [sides, setSides] = useState<PrintSides>("Single-sided");
  const [quantity, setQuantity] = useState("50");
  const minimum = jobType === "bulk" ? BULK_MIN_PAGES : 1;
  const pages = Math.max(minimum, Math.floor(Number(quantity) || minimum));
  const service = jobType === "bulk" ? "Bulk Printing" : "Document Printing";
  const detail = SERVICE_DETAILS[service]!;
  const price = jobType === "bulk"
    ? bulkRate(pages, colour === "Colour" ? "colour" : "bw", sides === "Single-sided" ? 1 : 2)
    : unitPrice(detail, { "Print colour": colour, "Print sides": sides });
  const total = useMemo(() => (price ?? 0) * pages, [price, pages]);
  const minimumNote = jobType === "bulk"
    ? `Bulk rate applies from ${BULK_MIN_PAGES} pages.`
    : "Small document jobs are usually ready while you wait.";
  const message = [
    "Hello Ngara Tech Hub, I'd like to place a printing order.",
    `Service: ${service}`,
    `Colour: ${colour}`,
    `Print sides: ${sides}`,
    `Quantity: ${pages} pages`,
    `Estimated total: ${formatKES(total)}`,
    "Please confirm the final price and pickup time.",
  ].join("\n");

  return (
    <section className="container-site py-5 md:py-7" aria-label="Quick Print & Bulk Calculator">
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="homepage-quick-estimator"
          onClick={() => setIsOpen((open) => !open)}
          className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Calculator className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate text-sm font-bold sm:text-base">Quick Print &amp; Bulk Calculator</span>
          </span>
          <span className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-foreground">KES · Live</span>
            <span className="text-xs font-semibold text-brand">{isOpen ? "Collapse" : "Open"}</span>
            <span aria-hidden="true" className="text-muted-foreground">{isOpen ? "▴" : "▾"}</span>
          </span>
        </button>

        {isOpen && (
          <div id="homepage-quick-estimator" className="border-t p-4 sm:p-6">
            <div className="grid gap-5 md:grid-cols-[0.8fr_1.2fr] md:items-start">
              <div>
                <p className="eyebrow">Instant estimate · Kenyan shillings</p>
                <h2 id="homepage-price-title" className="display mt-2 text-2xl sm:text-3xl">Know your printing cost upfront.</h2>
                <p className="mt-3 text-sm text-muted-foreground">Choose your print type, colour, sides and quantity to see an instant estimate.</p>
                <p className="mt-3 text-xs text-muted-foreground">{minimumNote} Final price is confirmed before printing.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">Print type
                  <select
                    value={jobType}
                    onChange={(event) => {
                      const next = event.target.value as JobType;
                      setJobType(next);
                      setQuantity(next === "bulk" ? String(BULK_MIN_PAGES) : "50");
                    }}
                    className="h-11 rounded-md border bg-background px-3 font-normal"
                  >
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

                <fieldset className="grid gap-2 sm:col-span-2">
                  <legend className="text-sm font-semibold">Print sides</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Single-sided", "Double-sided"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={sides === option}
                        onClick={() => setSides(option)}
                        className={`min-h-10 rounded-md border px-3 text-sm font-semibold transition-colors ${sides === option ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent"}`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-1.5 text-sm font-semibold sm:col-span-2">
                  <label htmlFor="homepage-print-quantity">Number of pages</label>
                  <div className="flex h-11 items-center rounded-md border bg-background">
                    <button type="button" aria-label="Decrease page quantity" disabled={pages <= minimum} onClick={() => setQuantity(String(Math.max(minimum, pages - 1)))} className="grid h-full w-11 shrink-0 place-items-center rounded-l-md text-muted-foreground transition hover:bg-accent disabled:opacity-40">
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      id="homepage-print-quantity"
                      type="number"
                      min={minimum}
                      step="1"
                      inputMode="numeric"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      onBlur={() => setQuantity(String(pages))}
                      className="h-full min-w-0 flex-1 bg-transparent text-center font-normal outline-none"
                    />
                    <button type="button" aria-label="Increase page quantity" onClick={() => setQuantity(String(pages + 1))} className="grid h-full w-11 shrink-0 place-items-center rounded-r-md text-muted-foreground transition hover:bg-accent">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-lg bg-accent/60 p-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Estimated total · {pages.toLocaleString("en-KE")} pages</p>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums text-brand"><span key={total} className="price-ticker">{formatKES(total)}</span></p>
                    <p className="text-xs text-muted-foreground">{formatKES(price)} per page · {sides.toLowerCase()}</p>
                  </div>
                  <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto"><Button className="w-full" onClick={() => { const selected = { "Print colour": colour, "Print sides": sides }; const bulkJob = jobType === "bulk" ? { documents: [{ pages, copies: 1 }], colour: colour === "Colour" ? "colour" as const : "bw" as const, paper: "white80" as const, binding: "none" as const, sides: sides === "Single-sided" ? "single" as const : "double" as const } : undefined; cart.add({ id: `svc-home-${jobType}-${Date.now()}`, name: `${service} — ${pages.toLocaleString("en-KE")} pages`, price: total, details: [`Colour: ${colour}`, `Print sides: ${sides}`, `Quantity: ${pages.toLocaleString("en-KE")} pages`], lines: [{ label: `${pages.toLocaleString("en-KE")} pages × ${formatKES(price)} per page`, amount: total }], printOrder: { serviceKey: service, state: { selected, quantity: pages, ...(bulkJob ? { documents: bulkJob.documents } : {}) }, ...(bulkJob ? { bulkJob } : {}) } }); void navigate({ to: "/cart" }); }}>Add to cart · Pay online</Button><Button asChild variant="outline" className="w-full"><a href={waLink(message)} target="_blank" rel="noreferrer">Order on WhatsApp <ArrowRight className="ml-1 h-4 w-4" /></a></Button></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
