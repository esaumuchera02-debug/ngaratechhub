import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Minus, Plus, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SERVICE_DETAILS, buildOrderMessage, startingPrice, unitPrice, type ServiceDetail } from "@/lib/service-details";
import type { ShowcaseService } from "@/lib/services";
import { formatKES, waLink } from "@/lib/business";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function ServiceDetailDialog({ service, onClose }: { service: ShowcaseService | null; onClose: () => void }) {
  return (
    <Dialog open={!!service} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[90vh] sm:max-w-4xl sm:rounded-xl sm:border [&>button:last-child]:hidden">
        {service && SERVICE_DETAILS[service.name] && <DetailBody key={service.name} service={service} d={SERVICE_DETAILS[service.name]!} />}
      </DialogContent>
    </Dialog>
  );
}

function DetailBody({ service, d }: { service: ShowcaseService; d: ServiceDetail }) {
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(d.options.map((g) => [g.label, g.choices[0]?.label ?? ""])),
  );
  const [qty, setQty] = useState<number>(d.quantities[0] ?? 1);
  const [notes, setNotes] = useState("");
  const price = unitPrice(d, selected);
  const start = startingPrice(d);
  const setQ = (n: number) => setQty(Math.min(100000, Math.max(1, Math.round(n) || 1)));
  const message = buildOrderMessage({ service: service.name, detail: d, selected, quantity: qty, notes });

  return (
    <>
      <div className="relative flex-1 overflow-y-auto overscroll-contain">
        <div className="md:grid md:grid-cols-[1fr_1.1fr]">
          <div className="relative md:sticky md:top-0 md:self-start md:p-6">
            <img
              src={service.img}
              alt={`${service.alt} — ${service.name} at Ngara Tech Hub, Nairobi`}
              width={944}
              height={704}
              className="aspect-[16/10] w-full bg-surface object-cover md:aspect-[4/5] md:rounded-lg"
            />
            <DialogClose className="btn-lift absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/85 px-3.5 py-2 text-sm font-semibold backdrop-blur md:hidden">
              <ArrowLeft className="h-4 w-4" /> Services
            </DialogClose>
            {d.includes.length > 0 && (
              <ul className="hidden space-y-2 pt-5 text-sm text-muted-foreground md:block">
                {d.includes.map((i) => (
                  <li key={i} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {i}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="px-5 pb-6 pt-5 md:py-6 md:pl-2 md:pr-6">
            <p className="eyebrow">Ngara Tech Hub</p>
            <DialogTitle className="display mt-2 pr-10 text-2xl leading-tight md:text-3xl">{service.name}</DialogTitle>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
              {start !== undefined ? (
                <>
                  <span className="text-3xl font-extrabold tracking-tight">{formatKES(start)}</span>
                  <span className="text-sm text-muted-foreground">starting price · per {d.unit}</span>
                </>
              ) : (
                <span className="rounded-full bg-secondary px-3 py-1 text-sm font-medium">Price confirmed on WhatsApp</span>
              )}
            </div>
            <DialogDescription className="mt-3 text-sm leading-relaxed text-muted-foreground">{d.about}</DialogDescription>

            {d.options.map((g) => (
              <fieldset key={g.label} className="mt-6">
                <legend className="mb-2 text-sm font-semibold">{g.label}</legend>
                <div className={`grid gap-2 ${g.choices.length > 3 ? "grid-cols-2" : g.choices.length === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"}`}>
                  {g.choices.map((c) => {
                    const on = selected[g.label] === c.label;
                    return (
                      <button
                        key={c.label}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSelected((s) => ({ ...s, [g.label]: c.label }))}
                        className={`relative rounded-lg border px-3.5 py-3 text-left text-sm transition-all duration-200 active:scale-[0.98] ${on ? "border-brand bg-brand/10 font-semibold ring-1 ring-brand" : "bg-card hover:border-foreground/30"}`}
                      >
                        <span className="block pr-5">{c.label}</span>
                        {c.price !== undefined && <span className="mt-0.5 block text-xs text-muted-foreground">{formatKES(c.price)}</span>}
                        {g.choices.some((x) => x.price !== undefined) && c.price === undefined && <span className="mt-0.5 block text-xs text-muted-foreground">Ask for price</span>}
                        {on && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <fieldset className="mt-6">
              <legend className="mb-2 text-sm font-semibold">Quantity</legend>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center overflow-hidden rounded-lg border bg-card">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQ(qty - 1)} className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-secondary active:scale-95"><Minus className="h-4 w-4" /></button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={qty}
                    onChange={(e) => setQ(Number(e.target.value))}
                    aria-label="Quantity"
                    className="h-11 w-20 border-x bg-transparent text-center text-sm font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button type="button" aria-label="Increase quantity" onClick={() => setQ(qty + 1)} className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-secondary active:scale-95"><Plus className="h-4 w-4" /></button>
                </div>
                <span className="text-sm text-muted-foreground">{qty === 1 ? d.unit : d.units}</span>
              </div>
              <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
                {d.quantities.map((n) => (
                  <button key={n} type="button" onClick={() => setQ(n)} aria-pressed={qty === n}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 active:scale-95 ${qty === n ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>
                    {n.toLocaleString("en-KE")}
                  </button>
                ))}
              </div>
            </fieldset>

            {price !== undefined ? (
              <div className="mt-6 rounded-lg bg-surface p-4">
                <p className="text-sm">
                  {qty.toLocaleString("en-KE")} {qty === 1 ? d.unit : d.units} × {formatKES(price)} = <strong className="text-base">{formatKES(price * qty)}</strong>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Starting price. We confirm the final price on WhatsApp before we print.</p>
              </div>
            ) : (
              <p className="mt-6 rounded-lg bg-surface p-4 text-xs text-muted-foreground">Send your choices on WhatsApp and we'll confirm the price before we start.</p>
            )}

            <label className="mt-6 block text-sm font-semibold">
              Anything else? <span className="font-normal text-muted-foreground">(optional)</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} placeholder="Size, wording, deadline…" className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm font-normal" />
            </label>

            <ul className="mt-6 space-y-2 text-sm text-muted-foreground md:hidden">
              {d.includes.map((i) => (
                <li key={i} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {i}</li>
              ))}
            </ul>

            {d.link && (
              <Link to={d.link.to} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                {d.link.label} <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t bg-background/95 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:px-6">
        <div className="min-w-0 flex-1">
          {price !== undefined ? (
            <>
              <p className="text-xs text-muted-foreground">Estimate</p>
              <p className="truncate text-lg font-extrabold leading-tight">{formatKES(price * qty)}</p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Price confirmed on WhatsApp</p>
          )}
        </div>
        <a
          href={waLink(message)}
          target="_blank"
          rel="noreferrer"
          className="btn-lift inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-whatsapp px-5 py-3 text-sm font-semibold text-whatsapp-foreground"
        >
          <WhatsAppIcon className="h-4 w-4" /> Order via WhatsApp
        </a>
      </div>

      <DialogClose aria-label="Close" className="btn-lift absolute right-3 top-3 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-background/85 backdrop-blur md:inline-flex">
        <X className="h-4 w-4" />
      </DialogClose>
    </>
  );
}
