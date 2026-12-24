import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, FileUp, MapPin, Minus, Palette, Plus,
  ShoppingCart, Smartphone, Truck, X, Zap,
} from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createPrintUploadSession } from "@/lib/print-orders.functions";
import { BulkDocumentEditor } from "./BulkDocumentEditor";
import { PrintOptionHelp } from "./PrintOptionHelp";
import {
  ARTWORK_MAX_BYTES, ARTWORK_TYPES, DELIVERY_ZONES, SERVICE_DETAILS, TURNAROUND, turnaroundFee, turnaroundRule, itemValue, buildOrderMessage, orderDetails, stickerPricing, STICKER_A4_SHEET_PRICE, STICKER_LAMINATION_FEE,
  cardPrice, quoteOrder, turnaroundAllowed, documentPages, bulkOrderValid, type BulkDocument, type ArtworkMode, type ServiceDetail, type TurnaroundId,
} from "@/lib/service-details";
import type { ShowcaseService } from "@/lib/services";
import { BUSINESS, formatKES, waLink } from "@/lib/business";
import { bulkCalculatorRates } from "@/lib/bulk-prices";
import { useCart } from "@/lib/cart";
import { onlinePrintingDiscountForAmount, OnlinePrintingOffer } from "@/lib/online-printing-offer";
import { MATATU_PARCEL_DELIVERY_FEE_KES } from "@/lib/delivery-rates";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { BulkCalculator } from "./BulkCalculator";
import { BulkScanningCalculator } from "./BulkScanningCalculator";
import { BulkSavingsComparison } from "./BulkSavingsComparison";
import { ServiceLocalFaq } from "./ServiceLocalFaq";

function ArtworkThumbnail({ file }: { file: File }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview
    ? <img src={preview} alt={file.name} className="h-12 w-12 shrink-0 rounded-md border object-cover" />
    : <span aria-label="Document file" className="grid h-12 w-12 shrink-0 place-items-center rounded-md border bg-muted text-[10px] font-bold text-muted-foreground">FILE</span>;
}

export function ServiceDetailDialog({ service, onClose }: { service: ShowcaseService | null; onClose: () => void }) {
  const detail = service ? SERVICE_DETAILS[service.name] : undefined;
  return (
    <Dialog open={!!service} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[92vh] sm:max-w-5xl sm:rounded-xl sm:border [&>button:last-child]:hidden">
        {service && detail && (
          <DetailBody key={service.name} service={service} d={detail} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

const ICON = { rush: Zap, standard: Truck } as const;
const isoDay = (offset: number) => {
  const t = new Date(Date.now() + offset * 86400000);
  return t.toISOString().slice(0, 10);
};

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-1"><h2 className="text-sm font-semibold">{title}</h2><PrintOptionHelp label={title} /></div>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

/** Full-page ordering view used by /services/printing/$slug (shareable link). */
export function ServiceOrderPage({ service }: { service: ShowcaseService }) {
  const d = SERVICE_DETAILS[service.name];
  if (!d) return null;
  if (service.name === "Bulk Printing" || service.name === "Bulk Photocopying") return <><BulkPrintingCalculatorPage service={service} /><ServiceLocalFaq serviceName={service.name} /></>;
  if (service.name === "Bulk Scanning") return <><BulkScanningPage /><ServiceLocalFaq serviceName={service.name} /></>;
  return <><div className="container-site pb-12"><DetailBody key={service.name} service={service} d={d} onClose={() => {}} page /></div><ServiceLocalFaq serviceName={service.name} /></>;
}

function BulkPrintingCalculatorPage({ service }: { service: ShowcaseService }) {
  const isPhotocopy = service.name === "Bulk Photocopying";
  return <>
    <section className="container-site pb-8 pt-6 md:pt-10">
      <p className="eyebrow">{isPhotocopy ? "Photocopying services" : "Printing services"} · Ngara, Nairobi</p>
      <h1 className="display mt-3 max-w-3xl text-3xl md:text-5xl">{service.name} in Ngara, Nairobi</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        {isPhotocopy ? "Plan a high-volume photocopying job in a few steps. Add one or more documents, choose your colour, paper and binding, then see your estimated price before ordering." : "Plan a high-volume print job in a few steps. Add one or more documents, choose your colour, paper and binding, then compare your single-sided and double-sided prices before ordering."}
      </p>
    </section>
    <BulkCalculator service={service.name} />
    <BulkOrderingGuide isPhotocopy={isPhotocopy} />
  </>;
}

function BulkOrderingGuide({ isPhotocopy }: { isPhotocopy: boolean }) {
  const r = bulkCalculatorRates;
  const noun = isPhotocopy ? "copy" : "print";
  const steps = [
    { title: "Count your pages", text: `Bulk rates start at ${r.minimumPages} pages in total, combined across all your documents and copies.` },
    { title: "Pick colour and sides", text: `Tiered rates start at KES ${r.tiers[0].bw.single} single-sided / KES ${r.tiers[0].bw.double.toFixed(2)} double-sided for black & white, and KES ${r.tiers[0].colour.single} / KES ${r.tiers[0].colour.double} for colour. Per-page rates decrease as your total volume increases.` },
    { title: "Send your file on WhatsApp", text: `Share your PDF or document and the estimate above. We confirm the final price and pickup time before we ${noun}.` },
    { title: "Pick up in Ngara", text: `Collect your job at ${BUSINESS.location}. We are open ${BUSINESS.hours.map((h) => `${h.days.toLowerCase()}, ${h.time}`).join("; ")}.` },
  ];
  return (
    <section aria-labelledby="bulk-guide-title" className="container-site py-10">
      <h2 id="bulk-guide-title" className="display text-2xl md:text-3xl">How {isPhotocopy ? "bulk photocopying" : "bulk printing"} orders work</h2>
      <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.title} className="rounded-lg border bg-card p-5">
            <p className="text-xs font-semibold text-brand">Step {i + 1}</p>
            <h3 className="mt-1 font-bold">{step.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{step.text}</p>
          </li>
        ))}
      </ol>
      <a href={waLink(`Hello, I'd like a bulk ${noun} order. I'll send my file for a price and pickup time.`)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90">Send your file on WhatsApp</a>
    </section>
  );
}

function BulkScanningPage() {
  return (
    <>
      <section className="container-site pb-8 pt-6 md:pt-10">
        <p className="eyebrow">Scanning services · Ngara, Nairobi</p>
        <h1 className="display mt-3 max-w-3xl text-3xl md:text-5xl">Bulk Scanning in Ngara, Nairobi</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">Scan large volumes of documents, files, photos, registers and records. Choose your output format and scan size, then get an instant estimate at KES 5 per page.</p>
      </section>
      <BulkScanningCalculator />
    </>
  );
}

function DetailBody({ service, d, onClose, page = false }: { service: ShowcaseService; d: ServiceDetail; onClose: () => void; page?: boolean }) {
  const Title = page ? "h1" : DialogTitle;
  const Desc = page ? "p" : DialogDescription;
  const cart = useCart();
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(d.options.map((g) => [g.label, g.choices[0]?.label ?? ""])),
  );
  const [quantity, setQty] = useState<number>(Math.max(d.quantities[0] ?? 1, d.minimumQuantity ?? 1));
  const [documents, setDocuments] = useState<BulkDocument[]>([{ pages: 1, copies: 1 }]);
  const qty = d.documents ? documentPages(documents) : quantity;
  const [turnaround, setTurnaround] = useState<TurnaroundId>("standard");
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [zone, setZone] = useState<string | undefined>();
  const [date, setDate] = useState("");
  const [deliveryTown, setDeliveryTown] = useState("");
  const [deliveryCourier, setDeliveryCourier] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"doorstep_rider" | "matatu_parcel">("doorstep_rider");
  const [parcelDestination, setParcelDestination] = useState("");
  const [parcelService, setParcelService] = useState("");
  const selectedDeliveryZone = DELIVERY_ZONES.find((z) => z.id === zone);
  const isMatatuParcel = deliveryMethod === "matatu_parcel" && !!zone && zone !== "outside-nairobi" && (selectedDeliveryZone?.distanceKm ?? 0) > 10;
  const orderValid = (d.documents ? bulkOrderValid(documents) : true) && qty >= (d.minimumQuantity ?? 1) && (zone !== "outside-nairobi" || (deliveryTown.trim().length >= 2 && deliveryCourier.trim().length >= 2)) && (!isMatatuParcel || (parcelDestination.trim().length >= 2 && parcelService.trim().length >= 2));
  const [artwork, setArtwork] = useState<ArtworkMode>("ready");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [binding, setBinding] = useState(d.binding?.[0]?.label);
  const [boundCopies, setBoundCopies] = useState(1);
  const [laminate, setLaminate] = useState(false);
  const [stickerLamination, setStickerLamination] = useState<"None" | "Matte" | "Glossy">("None");
  const [lamSheets, setLamSheets] = useState<number | undefined>();
  const [notes, setNotes] = useState("");
  const [sizeW, setSizeW] = useState("");
  const [sizeH, setSizeH] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const start = cardPrice(d);
  const navigate = useNavigate();
  const addingRef = useRef(false);
  const [adding, setAdding] = useState(false);
  const setQ = (n: number) => setQty(Math.min(100000, Math.max(d.minimumQuantity ?? 1, Math.round(n) || d.minimumQuantity || 1)));
  const state = {
    selected, quantity: qty, turnaround, zone, date: zone ? date || undefined : undefined,
    deliveryTown: zone === "outside-nairobi" ? deliveryTown.trim() : undefined,
    deliveryCourier: zone === "outside-nairobi" ? deliveryCourier.trim() : undefined,
    deliveryMethod: zone ? deliveryMethod : undefined,
    parcelDestination: isMatatuParcel ? parcelDestination.trim() : undefined,
    parcelService: isMatatuParcel ? parcelService.trim() : undefined,
    artwork, fileName: artwork === "ready" && files.length ? files.map((f) => f.name).join(", ").slice(0, 255) : undefined, binding, boundCopies, notes,
    laminate, laminatedSheets: lamSheets, stickerLamination, documents: d.documents ? documents : undefined,
    size: d.customSize && sizeW && sizeH ? `${sizeW} × ${sizeH} cm` : undefined,
  };
  const quote = quoteOrder(d, state);
  const value = itemValue(d, state);
  const message = buildOrderMessage({ service: service.name, detail: d, state });
  const t = TURNAROUND.find((x) => x.id === turnaround) ?? { days: 0, time: "Same-day or next-day · usually within 24 hours" };
  const rush = TURNAROUND.find((x) => x.id === "rush");
  const rushFee = rush ? turnaroundFee(rush, value) : undefined;
  const rushLabel = rushFee !== undefined ? `+${formatKES(rushFee)}` : rush ? turnaroundRule(rush) : "confirmed on WhatsApp";
  const minDate = useMemo(() => isoDay(t.days), [t.days]);
  const hasPrice = quote.lines.some((l) => l.amount !== undefined && l.amount > 0);
  const onlineDiscountKes = hasPrice ? onlinePrintingDiscountForAmount(service.name, quote.total) : 0;
  const onlineTotal = Math.max(0, quote.total - onlineDiscountKes);

  const pickZone = (id: string | undefined) => {
    setZone(id);
    const nextZone = DELIVERY_ZONES.find((z) => z.id === id);
    if (!id || id === "outside-nairobi" || (nextZone?.distanceKm ?? 0) <= 10) setDeliveryMethod("doorstep_rider");
    if (rush && turnaround === "rush" && !turnaroundAllowed(rush, id)) setTurnaround("standard");
  };

  const onFiles = (list: FileList | null) => {
    setFileError("");
    if (!list) return;
    const next = [...files];
    for (const f of Array.from(list)) {
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
      if (![...ARTWORK_TYPES, "docx"].includes(ext)) { setFileError(`${f.name}: use PDF, JPG, PNG, DOCX, AI or PSD files.`); continue; }
      if (f.size <= 0 || f.size > ARTWORK_MAX_BYTES) { setFileError(`${f.name}: each file must be smaller than 50MB.`); continue; }
      if (next.length >= 5) { setFileError("You can attach up to 5 files."); break; }
      if (!next.some((existing) => existing.name === f.name && existing.size === f.size && existing.lastModified === f.lastModified)) next.push(f);
    }
    setFiles(next);
    if (next.length) setArtwork("ready");
    if (fileRef.current) fileRef.current.value = "";
  };

  const addToCart = async () => {
    // Guard against double taps adding the same order twice.
    if (addingRef.current || !orderValid) return;
    if (artwork !== "design" && (artwork !== "ready" || files.length === 0)) {
      setArtwork("ready");
      setFileError("Please attach your document or photo to continue to checkout, or choose “I need design assistance”.");
      document.getElementById("print-artwork-upload")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    addingRef.current = true;
    setAdding(true);
    const uploadedPaths: string[] = [];
    try {
      let uploaded: { attachments?: { path: string; name: string; size: number; type: string }[]; uploadFolder?: string; uploadToken?: string } = {};
      if (files.length) {
        const session = await createPrintUploadSession({ data: {} });
        const attachments: { path: string; name: string; size: number; type: string }[] = [];
        for (const f of files) {
          const safeName = f.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100) || "artwork";
          const path = `incoming/${session.uploadFolder}/${crypto.randomUUID()}-${safeName}`;
          const mimeByExtension: Record<string, string> = {
            pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
            docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ai: "application/postscript", psd: "image/vnd.adobe.photoshop",
          };
          const type = f.type || mimeByExtension[f.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";
          const { error } = await supabase.storage.from("print-order-files").upload(path, f, { contentType: type, upsert: false });
          if (error) throw new Error(`Could not upload ${f.name}: ${error.message}`);
          uploadedPaths.push(path);
          attachments.push({ path, name: f.name, size: f.size, type });
        }
        uploaded = { attachments, uploadFolder: session.uploadFolder, uploadToken: session.uploadToken };
      }
      cart.add({
        id: `svc-${service.name}-${Date.now()}`,
        name: `${service.name} — ${qty.toLocaleString("en-KE")} ${d.documents ? "pages" : qty === 1 ? d.unit : d.units}`,
        price: hasPrice ? quote.total : null,
        details: orderDetails(d, state),
        pending: quote.pending.length ? quote.pending : undefined,
        lines: quote.lines,
        printOrder: { serviceKey: service.name, state, ...uploaded },
      });
      onClose();
      toast.success("Printing order added to cart", { action: { label: "Continue browsing", onClick: () => { void navigate({ to: "/services" }); } } });
      void navigate({ to: "/cart" });
    } catch (cause) {
      if (uploadedPaths.length) await supabase.storage.from("print-order-files").remove(uploadedPaths);
      toast.error(cause instanceof Error ? cause.message : "Could not upload your print files. Please try again.");
      addingRef.current = false;
      setAdding(false);
    }
  };

  const choiceBtn = (on: boolean) =>
    `relative rounded-lg border px-3.5 py-3 text-left text-sm transition-all duration-200 active:scale-[0.98] ${on ? "border-brand bg-brand/10 font-semibold ring-1 ring-brand" : "bg-card hover:border-foreground/30"}`;

  return (
    <>
      <div className={page ? "relative pb-36 md:pb-0" : "relative flex-1 overflow-y-auto overscroll-contain"}>
        <div className="md:grid md:grid-cols-[0.9fr_1.1fr]">
          <div className="relative md:sticky md:top-0 md:self-start md:p-6">
            <img
              src={service.img}
              alt={`${service.alt} — ${service.name} at Ngara Tech Hub, Nairobi`}
              width={944}
              height={704}
              className="aspect-[16/10] w-full bg-surface object-cover md:aspect-[4/5] md:rounded-lg"
            />
            {!page && <DialogClose className="btn-lift absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/85 px-3.5 py-2 text-sm font-semibold backdrop-blur md:hidden">
              <ArrowLeft className="h-4 w-4" /> Services
            </DialogClose>}
            {d.includes.length > 0 && (
              <ul className="hidden space-y-2 pt-5 text-sm text-muted-foreground md:block">
                {d.includes.map((i) => (
                  <li key={i} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {i}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="px-5 pb-8 pt-5 md:py-6 md:pl-2 md:pr-6">
            <p className="eyebrow">Ngara Tech Hub</p>
            <Title className="display mt-2 pr-10 text-2xl leading-tight md:text-3xl">{service.name}</Title>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
              {start !== undefined ? (
                <>
                  <span className="text-3xl font-extrabold tracking-tight text-brand">{formatKES(start)}</span>
                  <span className="text-sm text-muted-foreground">starting price · per {d.unit}</span>
                </>
              ) : (
                <span className="rounded-full bg-secondary px-3 py-1 text-sm font-medium">{d.hideCardPrice ? "Price based on your pages & options" : "Price confirmed on WhatsApp"}</span>
              )}
            </div>
            <Desc className="mt-3 text-sm leading-relaxed text-muted-foreground">{d.about}</Desc>
            {d.printJob && (
              <p className="mt-4 flex items-start gap-2.5 rounded-lg border border-whatsapp/25 bg-whatsapp/10 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-whatsapp" />
                <span><b>Printing from your phone?</b> Choose your options, tap <b>Order via WhatsApp</b>, then send your file in the same chat.</span>
              </p>
            )}

            {d.customSize && (
              <Section title="Size" hint="width × height in cm">
                <div className="flex items-center gap-2">
                  <input inputMode="decimal" aria-label="Width in cm" placeholder="Width" value={sizeW} onChange={(e) => setSizeW(e.target.value.replace(/[^0-9.]/g, "").slice(0, 5))} className="h-12 w-24 rounded-lg border bg-background px-3 text-base" />
                  <span className="text-muted-foreground">×</span>
                  <input inputMode="decimal" aria-label="Height in cm" placeholder="Height" value={sizeH} onChange={(e) => setSizeH(e.target.value.replace(/[^0-9.]/g, "").slice(0, 5))} className="h-12 w-24 rounded-lg border bg-background px-3 text-base" />
                  <span className="text-sm text-muted-foreground">cm</span>
                </div>
                {(() => {
                  const pricing = stickerPricing(sizeW && sizeH ? `${sizeW} × ${sizeH} cm` : undefined, qty);
                  return pricing.piecesPerSheet > 0
                    ? <div className="mt-3 rounded-lg bg-brand/10 px-3 py-3 text-xs text-foreground">
                        <p><b>TicTac sticker printing</b> · KES {pricing.unitPrice?.toFixed(3)} per sticker</p>
                        <p className="mt-1">Your {qty.toLocaleString("en-KE")} {qty === 1 ? "sticker" : "stickers"} are priced individually. The price changes with the sticker size.</p>
                      </div>
                    : <p className="mt-2 text-xs text-muted-foreground">Enter the sticker width and height to calculate the price per sticker.</p>;
                })()}
              </Section>
            )}
            {d.customSize && (
              <Section title="Lamination" hint="KES 1 per sticker — not per A4 sheet">
                <div className="grid grid-cols-3 gap-2">
                  {(["None", "Matte", "Glossy"] as const).map((finish) => {
                    const on = stickerLamination === finish;
                    return <button key={finish} type="button" aria-pressed={on} onClick={() => setStickerLamination(finish)} className={choiceBtn(on)}>
                      <span className="block pr-4">{finish === "None" ? "No lamination" : finish}</span>
                      {finish !== "None" && <span className="mt-1 block text-xs text-muted-foreground">+KES {STICKER_LAMINATION_FEE} / sticker</span>}
                      {on && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                    </button>;
                  })}
                </div>
              </Section>
            )}

            {d.options.map((g) => (
              <Section key={g.label} title={g.label}>
                <div className={`grid gap-2 ${g.choices.length === 3 ? "grid-cols-2 sm:grid-cols-3" : g.choices.length === 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2"}`}>
                  {g.choices.map((c) => {
                    const on = selected[g.label] === c.label;
                    return (
                      <button key={c.label} type="button" aria-pressed={on} onClick={() => setSelected((s) => ({ ...s, [g.label]: c.label }))} className={choiceBtn(on)}>
                        <span className="block pr-5">{c.label}</span>
                        {c.price !== undefined && <span className="mt-0.5 block text-xs font-semibold text-brand">{formatKES(c.price)} / {d.unit}</span>}
                        {g.choices.some((x) => x.price !== undefined) && c.price === undefined && <span className="mt-0.5 block text-xs text-muted-foreground">Ask for price</span>}
                        {on && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                      </button>
                    );
                  })}
                </div>
              </Section>
            ))}

            {d.documents ? <Section title="Your documents" hint="200-page minimum"><BulkDocumentEditor documents={documents} onChange={setDocuments} unitPrice={quote.unit} subtotal={quote.lines[0]?.amount} /></Section> : <Section title="Quantity" hint={d.minimumQuantity ? `${d.minimumQuantity} ${d.units} minimum` : qty === 1 ? d.unit : d.units}>
              <div className="inline-flex items-center overflow-hidden rounded-lg border bg-card">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQ(qty - 1)} className="flex h-12 w-12 items-center justify-center transition-colors hover:bg-secondary active:scale-95"><Minus className="h-4 w-4" /></button>
                <input
                  type="number" inputMode="numeric" min={d.minimumQuantity ?? 1} value={qty} onChange={(e) => setQ(Number(e.target.value))} aria-label="Quantity"
                  className="h-12 w-24 border-x bg-transparent text-center text-base font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button type="button" aria-label="Increase quantity" onClick={() => setQ(qty + 1)} className="flex h-12 w-12 items-center justify-center transition-colors hover:bg-secondary active:scale-95"><Plus className="h-4 w-4" /></button>
              </div>
              <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
                {d.quantities.map((n) => (
                  <button key={n} type="button" onClick={() => setQ(n)} aria-pressed={qty === n}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 active:scale-95 ${qty === n ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>
                    {n.toLocaleString("en-KE")}
                  </button>
                ))}
              </div>
            </Section>}

            {d.binding && (
              <Section title="Binding" hint="Optional add-on">
                <div className="grid grid-cols-2 gap-2">
                  {d.binding.map((b, i) => {
                    const on = binding === b.label;
                    return (
                      <button key={b.label} type="button" aria-pressed={on} onClick={() => setBinding(b.label)} className={choiceBtn(on)}>
                        <span className="block pr-5">{b.label}</span>
                        {i > 0 && <span className="mt-0.5 block text-xs text-muted-foreground">{b.fee !== undefined ? `+${formatKES(b.fee)} per copy` : "Fee confirmed on WhatsApp"}</span>}
                        {on && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                      </button>
                    );
                  })}
                </div>
                {binding !== d.binding[0]?.label && (
                  <label className="mt-3 flex items-center justify-between gap-3 rounded-lg border bg-card px-3.5 py-2.5 text-sm">
                    <span>How many bound copies?</span>
                    <input type="number" inputMode="numeric" min={1} value={boundCopies}
                      onChange={(e) => setBoundCopies(Math.min(10000, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
                      className="h-9 w-20 rounded-md border bg-background text-center font-semibold" aria-label="Bound copies" />
                  </label>
                )}
              </Section>
            )}

            {d.laminate && (
              <Section title="Laminate it too?" hint="Optional add-on">
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" aria-pressed={!laminate} onClick={() => setLaminate(false)} className={choiceBtn(!laminate)}>
                    <span className="block pr-5">No lamination</span>
                    {!laminate && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                  </button>
                  <button type="button" aria-pressed={laminate} onClick={() => setLaminate(true)} className={choiceBtn(laminate)}>
                    <span className="block pr-5">Laminate ({d.laminate.label})</span>
                    <span className="mt-0.5 block text-xs font-semibold text-brand">+{formatKES(d.laminate.fee)} / sheet</span>
                    {laminate && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                  </button>
                </div>
                {laminate && (
                  <label className="mt-3 flex items-center justify-between gap-3 rounded-lg border bg-card px-3.5 py-2.5 text-sm">
                    <span>How many sheets to laminate?</span>
                    <input type="number" inputMode="numeric" min={1} value={lamSheets ?? qty}
                      onChange={(e) => setLamSheets(Math.min(100000, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
                      className="h-9 w-20 rounded-md border bg-background text-center font-semibold" aria-label="Sheets to laminate" />
                  </label>
                )}
              </Section>
            )}

            {d.printJob && (
              <>
                <Section title="Turnaround" hint="How fast we produce it">
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Turnaround">
                    {TURNAROUND.map((o) => {
                      const on = turnaround === o.id;
                      const allowed = turnaroundAllowed(o, zone);
                      const Icon = ICON[o.id];
                      return (
                        <button key={o.id} type="button" role="radio" aria-checked={on} disabled={!allowed} onClick={() => setTurnaround(o.id)}
                          className={`relative flex flex-col rounded-xl border p-2.5 text-left transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:p-3.5 ${on ? "border-foreground bg-card shadow-md ring-1 ring-foreground" : "bg-card hover:border-foreground/30"}`}>
                          <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${o.id === "rush" ? "bg-primary text-primary-foreground" : "bg-whatsapp/15 text-whatsapp"}`}>
                            {o.label}
                          </span>
                          <span className={`absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full border sm:h-5 sm:w-5 ${on ? "border-foreground bg-foreground text-background" : ""}`}>
                            {on && <Check className="h-3 w-3" />}
                          </span>
                          <span className="mt-2.5 flex items-center gap-1.5">
                            <Icon className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
                            <span className="text-sm font-bold sm:text-base">{o.time}</span>
                          </span>
                          <span className={`text-xs ${o.rate ? "text-muted-foreground" : "font-semibold text-whatsapp"}`}>{(() => { if (!o.rate) return "No extra"; const f = turnaroundFee(o, value); return f !== undefined ? `+${formatKES(f)}` : turnaroundRule(o); })()}</span>
                          <span className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" />{o.regions}</span>
                        </button>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Delivery" hint="Optional">
                  <div className="overflow-hidden rounded-xl border bg-card">
                    <button type="button" aria-expanded={deliveryOpen} onClick={() => setDeliveryOpen((o) => !o)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm transition-colors hover:bg-secondary/60">
                      <Truck className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">Delivery zone & fee</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {zone ? [selectedDeliveryZone?.label, selectedDeliveryZone?.distanceKm ? selectedDeliveryZone.distanceKm + " km" : undefined, formatKES(isMatatuParcel ? MATATU_PARCEL_DELIVERY_FEE_KES : selectedDeliveryZone?.fee ?? 0), isMatatuParcel ? "Matatu Stage Parcel" : zone === "outside-nairobi" ? "Upcountry Courier" : "Doorstep Rider"].filter(Boolean).join(" · ") : "Pick up at our Ngara shop"}
                        </span>
                      </span>
                      <ChevronDown className={`h-4 w-4 shrink-0 transition-transform duration-300 ${deliveryOpen ? "rotate-180" : ""}`} />
                    </button>
                    <div className={`grid transition-all duration-300 ease-out ${deliveryOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                      <div className="overflow-hidden">
                        <div className="space-y-2 border-t p-3">
                          {[{ id: undefined as string | undefined, label: "No delivery — I'll pick up in Ngara", distanceKm: undefined, fee: 0 as number | undefined }, ...DELIVERY_ZONES].map((z) => {
                            const on = zone === z.id;
                            return (
                              <button key={z.label} type="button" aria-pressed={on} onClick={() => pickZone(z.id)} className={`${choiceBtn(on)} flex w-full items-center justify-between gap-3`}>
                                <span>{z.label}</span>
                                <span className="shrink-0 text-xs text-muted-foreground">{z.id === undefined ? "Free" : [z.distanceKm ? z.distanceKm + " km" : undefined, formatKES(z.fee ?? 0)].filter(Boolean).join(" · ")}</span>
                              </button>
                            );
                          })}
                          {zone && (
                            <label className="flex items-center gap-3 rounded-lg border bg-background px-3.5 py-2.5 text-sm">
                              <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                              <span className="flex-1">Delivery date</span>
                              <input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-sm" aria-label="Choose a delivery date" />
                            </label>
                          )}
                          {zone && zone !== "outside-nairobi" && (selectedDeliveryZone?.distanceKm ?? 0) > 10 && (
                             <fieldset className="space-y-2 rounded-lg border p-3">
                               <legend className="px-1 text-xs font-semibold">Delivery option</legend>
                               <div className="grid grid-cols-2 gap-2">
                                 <button type="button" aria-pressed={deliveryMethod === "doorstep_rider"} onClick={() => setDeliveryMethod("doorstep_rider")} className={`${choiceBtn(deliveryMethod === "doorstep_rider")} text-left`}>
                                   <span className="block text-sm font-semibold">Direct Doorstep Rider</span><span className="mt-1 block text-xs text-muted-foreground">Road-distance rate</span>
                                 </button>
                                 <button type="button" aria-pressed={deliveryMethod === "matatu_parcel"} onClick={() => setDeliveryMethod("matatu_parcel")} className={`${choiceBtn(deliveryMethod === "matatu_parcel")} text-left`}>
                                   <span className="block text-sm font-semibold">Matatu Stage Parcel</span><span className="mt-1 block text-xs text-muted-foreground">Flat KES 200</span>
                                 </button>
                               </div>
                             </fieldset>
                           )}
                           {isMatatuParcel && (
                             <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                               <p className="text-xs leading-relaxed text-muted-foreground">Your order will be sent to the stage you specify. Enter the destination town / stage and preferred SACCO or matatu service.</p>
                               <label className="block space-y-1.5 text-sm font-medium" htmlFor="print-parcel-destination">Destination town / stage *
                                 <input id="print-parcel-destination" value={parcelDestination} onChange={(e) => setParcelDestination(e.target.value)} maxLength={100} required placeholder="e.g. Ruiru Town — Super Metro Stage" className="h-11 w-full rounded-md border bg-background px-3 font-normal" />
                               </label>
                               <label className="block space-y-1.5 text-sm font-medium" htmlFor="print-parcel-service">Preferred SACCO / matatu service *
                                 <input id="print-parcel-service" value={parcelService} onChange={(e) => setParcelService(e.target.value)} maxLength={120} required placeholder="e.g. Super Metro, Embassava, KBS" className="h-11 w-full rounded-md border bg-background px-3 font-normal" />
                               </label>
                               <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Flat parcel fee: {formatKES(MATATU_PARCEL_DELIVERY_FEE_KES)}</p>
                             </div>
                           )}
                           {zone === "outside-nairobi" && (
                            <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                              <p className="text-xs leading-relaxed text-muted-foreground">Upcountry parcels leave Nairobi by courier or bus parcel service. Tell us your destination town and preferred parcel office.</p>
                              <label className="block space-y-1.5 text-sm font-medium" htmlFor="print-delivery-town">Destination town / city *
                                <input id="print-delivery-town" value={deliveryTown} onChange={(e) => setDeliveryTown(e.target.value)} maxLength={100} required placeholder="e.g. Nakuru, Eldoret, Kisumu, Nyeri, Mombasa" className="h-11 w-full rounded-md border bg-background px-3 font-normal" />
                              </label>
                              <label className="block space-y-1.5 text-sm font-medium" htmlFor="print-delivery-courier">Preferred courier / parcel office *
                                <input id="print-delivery-courier" value={deliveryCourier} onChange={(e) => setDeliveryCourier(e.target.value)} maxLength={120} required placeholder="e.g. Fargo Courier, G4S, Easy Coach, 2NK, North Rift" className="h-11 w-full rounded-md border bg-background px-3 font-normal" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Section>

                <Section title="Your file or design" hint="Required for online checkout · optional for WhatsApp">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {([
                      { id: "later", label: "Send it on WhatsApp", sub: "Easiest from your phone" },
                      { id: "ready", label: "Upload it here", sub: "PDF, image or design file" },
                      { id: "design", label: "I need design assistance", sub: d.designFee !== undefined ? `From ${formatKES(d.designFee)}` : "Designing fee confirmed on WhatsApp" },
                    ] as const).map((o) => {
                      const on = artwork === o.id;
                      return (
                        <button key={o.id} type="button" aria-pressed={on} onClick={() => { setArtwork(o.id); if (o.id !== "ready") setFiles([]); }} className={choiceBtn(on)}>
                          <span className="block pr-5">{o.label}</span>
                          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{o.sub}</span>
                          {on && <Check className="absolute right-2.5 top-2.5 h-4 w-4 text-brand" />}
                        </button>
                      );
                    })}
                  </div>
                  {artwork === "ready" && (
                    <>
                      <button id="print-artwork-upload" type="button" onClick={() => fileRef.current?.click()}
                        className={`mt-3 flex w-full items-start gap-3 rounded-xl border border-dashed bg-card px-4 py-4 text-left transition-colors hover:border-brand hover:bg-brand/5 ${fileError && files.length === 0 ? "border-destructive bg-destructive/5 ring-1 ring-destructive" : ""}`}>
                        <FileUp className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                        <span className="min-w-0 text-sm">
                          <span className="block truncate font-semibold">{files.length ? `Add or change files (${files.length}/5)` : "Upload your photo or document"}</span>
                          <span className="block text-xs text-muted-foreground">PDF, JPG, PNG, DOCX, AI or PSD · up to 5 files · 50MB each. WhatsApp orders still need files attached in the chat.</span>
                        </span>
                      </button>
                      {files.length > 0 && <ul aria-label="Selected print files" className="mt-2 space-y-2">{files.map((f, index) => <li key={f.name + f.size + f.lastModified} className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-sm"><div className="flex min-w-0 items-center gap-3"><ArtworkThumbnail file={f} /><span className="min-w-0 truncate">{f.name}<span className="block text-xs text-muted-foreground">· {(f.size / 1024 / 1024).toFixed(1)} MB · checked</span></span></div><button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((old) => old.filter((_, i) => i !== index))} className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-destructive"><X className="h-4 w-4" /></button></li>)}</ul>}
                    </>
                  )}
                  <input ref={fileRef} type="file" multiple accept=".pdf,.ai,.psd,.jpg,.jpeg,.png,.docx" className="hidden" onChange={(e) => onFiles(e.target.files)} />
                  {fileError && <p className="mt-2 text-xs font-medium text-destructive">{fileError}</p>}
                  {artwork === "design" && (
                    <p className="mt-3 flex items-start gap-2 rounded-lg bg-brand/10 px-3.5 py-2.5 text-xs text-foreground">
                      <Palette className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      We'll create your print-ready layout. {d.designFee !== undefined ? `A starting design fee of ${formatKES(d.designFee)} is added to your order. More complex artwork may cost more; we'll request your approval before any additional charge.` : "We'll tell you the designing fee before we start."}
                    </p>
                  )}
                </Section>
              </>
            )}

            <label className="mt-7 block text-sm font-semibold">
              Anything else? <span className="font-normal text-muted-foreground">(optional)</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} placeholder="Size, wording, deadline…" className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm font-normal" />
            </label>

            <section className="mt-7 rounded-xl border bg-surface p-4" aria-label="Order summary">
              {onlineDiscountKes > 0 && <OnlinePrintingOffer compact />}
              <h2 className="mt-3 text-sm font-semibold">Order summary</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Service</dt><dd className="text-right font-medium">{service.name}</dd></div>
                {quote.unit !== undefined && (
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Unit price</dt><dd>{formatKES(quote.unit)} / {d.unit}</dd></div>
                )}
                {quote.lines.map((l) => (
                  <div key={l.label} className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{l.label}</dt>
                    <dd className={l.amount === undefined ? "text-right text-xs text-muted-foreground" : "font-medium"}>{l.amount === undefined ? "Confirmed on WhatsApp" : formatKES(l.amount)}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex items-end justify-between gap-3 rounded-lg bg-background px-4 py-3">
                <div>
                  <p className="font-semibold">Total</p>
                  <p className="text-xs text-muted-foreground">{quote.pending.length ? "Plus items confirmed on WhatsApp" : onlineDiscountKes > 0 ? "Estimated first-order price with online M-PESA payment" : "Final price confirmed before we print"}</p>
                </div>
                <div className="text-right">{onlineDiscountKes > 0 && <><p className="text-xs text-muted-foreground line-through">{formatKES(quote.total)}</p><p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">First-order print discount: −{formatKES(onlineDiscountKes)}</p></>}<p className={"whitespace-nowrap text-xl font-extrabold tracking-tight sm:text-2xl " + (onlineDiscountKes > 0 ? "text-emerald-700 dark:text-emerald-400" : "")}>{hasPrice ? formatKES(onlineTotal) : "On WhatsApp"}</p></div>
              </div>
              {d.printJob && (
                <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Production: <b className="text-foreground">{t.time}</b>{turnaround !== "rush" && <> · Priority <b className="text-foreground">Rush</b>: same-day within 4 hours in Nairobi ({rushLabel})</>} Delivery time is separate.</span>
                </p>
              )}
            </section>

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

      <div className={page ? "fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:sticky md:inset-x-auto md:bottom-4 md:mx-0 md:flex md:items-center md:gap-4 md:rounded-lg md:border md:px-6" : "border-t bg-background/95 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:flex md:items-center md:gap-4 md:px-6"}>
        <div className="mb-2.5 flex items-baseline justify-between gap-3 md:mb-0 md:block md:min-w-0 md:flex-1">
          <p className="text-xs text-muted-foreground">{quote.pending.length ? "Estimated total" : "Total"}</p>
          <p className="truncate text-lg font-extrabold leading-tight">{hasPrice ? formatKES(quote.total) : "Price on WhatsApp"}</p>
        </div>
        <div className="min-w-0 md:mr-2 md:max-w-xs">
          <p className="text-[11px] leading-4 text-muted-foreground">
            {quote.pending.length
              ? "Some details still need confirmation. WhatsApp is the quickest way to finalise this job."
              : "Order online to continue to secure M-PESA checkout, or use WhatsApp to send your file and confirm details."}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0">
          {quote.pending.length || !hasPrice ? (
            <Button asChild disabled={!orderValid} className="col-span-2 h-auto whitespace-normal bg-whatsapp px-3 py-3 text-sm font-semibold text-whatsapp-foreground hover:bg-whatsapp/90 hover:text-whatsapp-foreground">
              <a href={orderValid ? waLink(message) : undefined} aria-disabled={!orderValid} onClick={(e) => { if (!orderValid) e.preventDefault(); }} tabIndex={orderValid ? 0 : -1} target="_blank" rel="noreferrer">
                <WhatsAppIcon className="h-4 w-4" /> Request Quote
              </a>
            </Button>
          ) : (
            <Button type="button" onClick={addToCart} disabled={adding || !orderValid} aria-busy={adding} aria-label="Order online and continue to cart"
              className="btn-lift inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-70">
              <ShoppingCart className="h-4 w-4" /> {adding ? "Uploading…" : "Order Online"}
            </Button>
          )}
          {!(quote.pending.length || !hasPrice) && <Button asChild disabled={!orderValid} className="h-auto whitespace-normal bg-whatsapp px-3 py-3 text-sm font-semibold text-whatsapp-foreground hover:bg-whatsapp/90 hover:text-whatsapp-foreground">
            <a href={orderValid ? waLink(message) : undefined} aria-disabled={!orderValid} onClick={(e) => { if (!orderValid) e.preventDefault(); }} tabIndex={orderValid ? 0 : -1} target="_blank" rel="noreferrer">
              <WhatsAppIcon className="h-4 w-4" /> Order via WhatsApp
            </a>
          </Button>}
        </div>
      </div>

      {!page && <DialogClose aria-label="Close" className="btn-lift absolute right-3 top-3 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-background/85 backdrop-blur md:inline-flex">
        <X className="h-4 w-4" />
      </DialogClose>}
    </>
  );
}
