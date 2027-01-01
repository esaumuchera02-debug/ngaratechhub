import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Copy, FileUp, LoaderCircle, MessageCircle, ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bulkEstimate, bulkPageCount, bulkQuote, type BulkJob } from "@/lib/bulk-calculator";
import { bulkCalculatorRates as rates, bulkRate } from "@/lib/bulk-prices";
import { waLink } from "@/lib/business";
import { PrintFinishPreview } from "@/components/site/PrintFinishPreview";
import { BulkVolumeTiers } from "@/components/site/BulkVolumeTiers";
import { useCart } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { createPrintUploadSession } from "@/lib/print-orders.functions";
import { toast } from "sonner";

const initialJob: BulkJob = { documents: [], colour: "bw", paper: "white80", binding: "none" };
const steps = ["Your document", "Print options", "Review & estimate"];
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
function Option({ selected, title, detail, onClick }: { selected: boolean; title: string; detail?: string; onClick: () => void }) {
  const swatch = title.toLowerCase().includes("cream") ? "bg-amber-100" : title.toLowerCase().includes("glossy") ? "bg-gradient-to-br from-white via-sky-50 to-slate-200" : title.toLowerCase().includes("100") ? "bg-neutral-100" : title.toLowerCase().includes("colour") ? "bg-gradient-to-br from-sky-400 via-fuchsia-400 to-amber-300" : "bg-white";
  return <Button type="button" variant="outline" aria-pressed={selected} onClick={onClick} className={`h-auto min-h-24 justify-between gap-3 whitespace-normal rounded-2xl p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${selected ? "border-brand bg-brand/5 ring-1 ring-brand" : "bg-card"}`}>
    <span className="flex min-w-0 items-start gap-3"><span aria-hidden="true" className={`mt-0.5 h-9 w-9 shrink-0 rounded-xl border border-black/10 shadow-inner ${swatch}`} /><span className="min-w-0">{title}{detail && <span className="mt-1 block text-xs font-normal leading-relaxed text-muted-foreground">{detail}</span>}</span></span>{selected && <Check className="h-4 w-4 shrink-0 text-brand" />}
  </Button>;
}
export function BulkCalculator({ service = "Bulk Printing" }: { service?: string }) {
  const cart = useCart();
  const navigate = useNavigate();
  const [job, setJobState] = useState<BulkJob>(initialJob);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [copied, setCopied] = useState<number | null>(null);
  const [copyError, setCopyError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [manualPageCount, setManualPageCount] = useState("");
  const [pageCounts, setPageCounts] = useState<number[]>([]);
  const [activeDocument, setActiveDocument] = useState(0);
  const [designAssistance, setDesignAssistance] = useState(false);
  const [paperSize, setPaperSize] = useState<"A4" | "A3">("A4");
  const [turnaround, setTurnaround] = useState<"Standard" | "Express" | "Rush">("Standard");
  const [delivery, setDelivery] = useState<"Collection in Nairobi" | "Nairobi CBD" | "Other Nairobi areas" | "Outside Nairobi">("Collection in Nairobi");
  const [fileError, setFileError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeUploadName, setActiveUploadName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [documentPreview, setDocumentPreview] = useState<{ url: string; name: string; type: string } | null>(null);
  useEffect(() => {
    const file = files[activeDocument];
    if (!file) { setDocumentPreview(null); return; }
    const url = URL.createObjectURL(file);
    setDocumentPreview({ url, name: file.name, type: "application/pdf" });
    return () => URL.revokeObjectURL(url);
  }, [files, activeDocument]);

  const isPhotocopy = service === "Bulk Photocopying";
  const unitLabel = isPhotocopy ? "copies" : "printed pages";
  const result = bulkEstimate(job, 1, service);
  const pageCount = bulkPageCount(job);
  const turnaroundFee = turnaround === "Express" ? 500 : turnaround === "Rush" ? 1500 : 0;
  const go = (next: number) => { setStep(next); setReached(prev => Math.max(prev, next)); };
  const setJob = (next: BulkJob | ((previous: BulkJob) => BulkJob)) => { setJobState(next); setCopied(null); setCopyError(""); };
  const changeDocument = (index: number, key: "pages" | "copies", value: number) => setJob(prev => ({ ...prev, documents: prev.documents.map((d, i) => i === index ? { ...d, [key]: value } : d) }));
  const addBulkToCart = async (sides: 1 | 2) => {
    const estimate = bulkEstimate(job, sides, service);
    if (!estimate || !estimate.bindingAllowed || pageCount === null || uploading || paperSize !== "A4") return;
    if (!files.length) {
      setFileError("Please attach at least one document before online checkout. WhatsApp ordering does not require an upload.");
      setStep(0);
      return;
    }
    const sideLabel = sides === 1 ? "Single-sided" : "Double-sided";
    const uploadedPaths: string[] = [];
    setUploading(true);
    setUploadProgress(0);
    setActiveUploadName(files[0]?.name ?? "Preparing your order");
    try {
      let uploadData: { attachments?: { path: string; name: string; size: number; type: string }[]; uploadFolder?: string; uploadToken?: string } = {};
      if (files.length) {
        const session = await createPrintUploadSession({ data: {} });
        const attachments: { path: string; name: string; size: number; type: string }[] = [];
        for (const [index, file] of files.entries()) {
          setActiveUploadName(file.name);
          const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100) || "artwork";
          const path = `incoming/${session.uploadFolder}/${crypto.randomUUID()}-${safeName}`;
          const mimeTypes: Record<string, string> = { pdf: "application/pdf" };
          const type = "application/pdf";
          const { error } = await supabase.storage.from("print-order-files").upload(path, file, { contentType: type, upsert: false });
          if (error) throw new Error(`Could not upload ${file.name}: ${error.message}`);
          uploadedPaths.push(path);
          attachments.push({ path, name: file.name, size: file.size, type });
          setUploadProgress(index + 1);
        }
        uploadData = { attachments, uploadFolder: session.uploadFolder, uploadToken: session.uploadToken };
      }
      cart.add({
        id: `svc-bulk-${service.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
        name: `${service} — ${pageCount.toLocaleString("en-KE")} pages`,
        price: estimate.total + turnaroundFee,
        details: [`Colour: ${job.colour === "colour" ? "Colour" : "Black & white"}`, `Paper: ${rates.papers[job.paper].name}`, `Paper size: ${paperSize}`, `Sides: ${sideLabel}`, `Binding: ${rates.bindings[job.binding].name}`, `Turnaround: ${turnaround}`, `Delivery: ${delivery}`, ...job.documents.map((doc, i) => `Document ${i + 1}: ${doc.pages} pages × ${doc.copies} copies`)],
        lines: [{ label: "Printing", amount: estimate.printing }, { label: "Binding", amount: estimate.binding }, ...(turnaroundFee ? [{ label: `${turnaround} turnaround`, amount: turnaroundFee }] : [])],
        printOrder: { serviceKey: service, state: { selected: { [isPhotocopy ? "Copy colour" : "Print colour"]: job.colour === "colour" ? "Colour" : "Black & white", "Print sides": sideLabel, "Paper size": paperSize, "Turnaround": turnaround, "Delivery": delivery }, quantity: pageCount, documents: job.documents, binding: rates.bindings[job.binding].name, artwork: designAssistance ? "design" : "ready" }, bulkJob: { ...job, sides: sides === 1 ? "single" : "double" }, ...uploadData },
      });
      void navigate({ to: "/cart" });
    } catch (cause) {
      if (uploadedPaths.length) await supabase.storage.from("print-order-files").remove(uploadedPaths);
      toast.error(cause instanceof Error ? cause.message : "Could not upload your print files. Please try again.");
    } finally { setUploading(false); setActiveUploadName(""); }
  };
  const addFiles = async (list: FileList | null) => {
    setFileError("");
    if (!list) return;
    const next = [...files], counts = [...pageCounts];
    for (const file of Array.from(list)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext !== "pdf" || (file.type && file.type !== "application/pdf")) { setFileError(`${file.name}: PDF files only. Export Word documents to PDF before uploading.`); continue; }
      if (file.size <= 0 || file.size > 50 * 1024 * 1024) { setFileError(`${file.name}: each PDF must be smaller than 50MB.`); continue; }
      if (next.length >= 5) { setFileError("You can attach up to 5 PDF files."); break; }
      if (next.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) continue;
      try {
        const { inspectPdfPages } = await import("@/lib/pdf-inspection");
        counts.push(await inspectPdfPages(file));
        next.push(file);
      } catch (error) { setFileError(`${file.name}: ${error instanceof Error ? error.message : "This PDF could not be read. Save or export it again."}`); }
    }
    setFiles(next); setPageCounts(counts); setManualPageCount(String(counts.reduce((sum, pages) => sum + pages, 0)));
    setJob((previous) => ({ ...previous, documents: counts.map((pages, i) => ({ pages, copies: previous.documents[i]?.copies ?? 1 })) }));
    if (next.length) setActiveDocument(next.length - 1);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  const copy = async (sides: 1 | 2) => {
    const quote = bulkQuote(job, sides, service);
    if (!quote) return;
    try { await navigator.clipboard.writeText(`${quote}\nPaper size: ${paperSize}\nTurnaround: ${turnaround} (+KES ${turnaroundFee})\nDelivery: ${delivery}`); setCopied(sides); setCopyError(""); }
    catch { setCopyError("Could not copy the quote. You can send it on WhatsApp instead."); }
  };
  return <section id="pl-calculator" aria-label={`${service.toLowerCase()} price calculator`} className="bulk-print-experience scroll-mt-24 border-y border-border bg-background py-8 text-foreground md:py-12">

    <style>{`
      .bulk-print-experience{--bulk-bg:#080a09;--bulk-panel:#111412;--bulk-panel-2:#171b18;--bulk-line:#29322d;--bulk-muted:#a1aaa4;--bulk-accent:var(--brand);background:var(--bulk-bg)!important;color:#f4f7f4!important;color-scheme:dark}
      .bulk-print-experience .container-site{max-width:860px!important;gap:0}
      .bulk-print-experience header{background:#0d100e!important;border-color:var(--bulk-line)!important;border-radius:18px!important;box-shadow:none!important;padding:22px 18px!important}
      .bulk-print-experience header .display{font-size:clamp(1.55rem,5vw,2.15rem)!important;line-height:1.12!important;font-weight:650!important;letter-spacing:-.045em}
      .bulk-print-experience .eyebrow{color:var(--bulk-accent)!important;letter-spacing:.2em!important;font-size:9px!important}
      .bulk-print-experience :is(p,span,dt,dd,legend,label){text-wrap:pretty}
      .bulk-print-experience :is(.text-muted-foreground){color:var(--bulk-muted)!important}
      .bulk-print-experience :is(.bg-card,.bg-card\/95,.bg-card\/90){background:var(--bulk-panel)!important}
      .bulk-print-experience :is(.border-border,.border-dashed){border-color:var(--bulk-line)!important}
      .bulk-print-experience nav{background:#0d100e!important;border-color:var(--bulk-line)!important;border-radius:14px!important;box-shadow:none!important;padding:5px!important}
      .bulk-print-experience nav ol{gap:3px!important}
      .bulk-print-experience nav li button{font-size:10px!important;min-height:49px!important;border-radius:10px!important}
      .bulk-print-experience nav li button[aria-current=step]{background:color-mix(in oklab,var(--brand) 12%,var(--bulk-panel))!important;color:var(--bulk-accent)!important;border-color:var(--bulk-accent)!important}
      .bulk-print-experience :is(.rounded-3xl,.rounded-2xl,.rounded-xl){box-shadow:none!important}
      .bulk-print-experience .grid.gap-6.rounded-3xl{display:block!important;background:transparent!important;border:0!important;padding:0!important}
      .bulk-print-experience .grid.gap-6.rounded-3xl>div{margin-bottom:14px}
      .bulk-print-experience :is(.rounded-2xl.border,.rounded-xl.border){background:var(--bulk-panel)!important;border-color:var(--bulk-line)!important}
      .bulk-print-experience :is(input:not([type=range]),select,textarea){background:#171a18!important;color:#f5f7f5!important;border-color:#38423c!important}
      .bulk-print-experience input[type=range]{accent-color:var(--bulk-accent)!important}
      .bulk-print-experience :is(button,[role=button]){transition:background .18s ease,border-color .18s ease}
      .bulk-print-experience button[class*=bg-brand]{background:var(--bulk-accent)!important;color:var(--brand-foreground)!important}
      .bulk-print-experience button[class*=border-brand]{border-color:var(--bulk-accent)!important}
      .bulk-print-experience .bg-brand\/5{background:color-mix(in oklab,var(--brand) 12%,var(--bulk-panel))!important}
      .bulk-print-experience .bg-brand\/10{background:color-mix(in oklab,var(--brand) 18%,var(--bulk-panel))!important}
      .bulk-print-experience .text-brand{color:var(--bulk-accent)!important}
      .bulk-print-experience .border-brand\/40{border-color:color-mix(in oklab,var(--brand) 45%,var(--bulk-line))!important}
      .bulk-print-experience #bulk-artwork-upload{background:#101411!important;border-style:solid!important}
      .bulk-print-experience #bulk-artwork-upload input[type=file]+*{color:#fff}
      .bulk-print-experience #bulk-artwork-upload button{border-radius:999px!important}
      .bulk-print-experience #bulk-quote-options article{background:#111512!important;border-color:var(--bulk-line)!important}
      .bulk-print-experience .fixed.inset-x-0.bottom-0{background:rgba(12,15,13,.97)!important;border-color:var(--bulk-line)!important;backdrop-filter:blur(18px)}
      .bulk-print-experience .fixed.inset-x-0.bottom-0 button{border-radius:999px!important;min-height:42px!important}
      .bulk-print-experience :is(.bg-muted,.bg-muted\/25,.bg-muted\/60){background:#171c19!important}
      .bulk-print-experience :is(.bg-emerald-500\/10){background:color-mix(in oklab,var(--brand) 10%,var(--bulk-panel))!important}
      @media(min-width:768px){.bulk-print-experience .container-site{max-width:900px!important}.bulk-print-experience header{padding:30px!important}.bulk-print-experience .grid.gap-6.rounded-3xl{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(280px,.78fr)!important;gap:18px!important}.bulk-print-experience .grid.gap-6.rounded-3xl>div{margin-bottom:0}}
      @media(max-width:767px){.bulk-print-experience{padding-top:16px!important;padding-bottom:0!important}.bulk-print-experience .container-site{padding-left:12px;padding-right:12px}.bulk-print-experience header{margin-bottom:12px}.bulk-print-experience nav{margin-bottom:14px}.bulk-print-experience .grid.gap-6.rounded-3xl>div{padding:15px!important}.bulk-print-experience .fixed.inset-x-0.bottom-0{padding-left:14px;padding-right:14px}}
    `}</style>

    <div className="container-site mx-auto max-w-screen-2xl space-y-7 pb-24 md:space-y-9 md:pb-0">
      <header className="relative overflow-hidden rounded-3xl border border-border bg-card px-5 py-6 shadow-sm transition-shadow duration-300 sm:px-8 sm:py-8 md:px-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl"><p className="eyebrow">NGARA TECH HUB · PRINT STUDIO</p><h2 className="display mt-2 text-3xl leading-tight sm:text-4xl md:text-5xl">{isPhotocopy ? "Bulk photocopying, made simple." : "Your bulk print job, made simple."}</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Add documents individually or upload PDFs for automatic page detection. Preview the finish and see your estimate update as you customise the order.</p></div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-[260px]"><div className="rounded-2xl border border-border bg-background/80 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Documents</p><p className="mt-1 text-2xl font-semibold tabular-nums">{job.documents.length}</p></div><div className="rounded-2xl border border-border bg-background/80 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{unitLabel}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{pageCount?.toLocaleString("en-KE") ?? "—"}</p></div></div>
        </div>
      </header>
      <nav aria-label="Calculator steps" className="rounded-2xl border border-border bg-card/95 p-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/90">
        <ol className="grid grid-cols-3 gap-2">{steps.map((label, index) => <li key={label} className="min-w-0"><Button type="button" variant="ghost" disabled={index > reached} aria-current={step === index ? "step" : undefined} onClick={() => go(index)} className={`h-full min-h-14 w-full justify-start gap-2 whitespace-normal rounded-xl border-b-2 px-2 py-3 text-left text-[11px] leading-tight transition-colors sm:min-h-12 sm:px-4 sm:text-sm ${step === index ? "border-brand bg-brand/5 text-brand" : index < reached ? "border-brand/40 text-foreground" : "border-transparent text-muted-foreground"}`}><span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${step === index ? "border-brand bg-brand text-brand-foreground" : "border-current/30"}`}>{index < reached ? <Check className="h-3.5 w-3.5" /> : index + 1}</span><span className="block min-w-0 break-words">{label}</span></Button></li>)}</ol>
      </nav>
      {step === 0 && <div className="grid gap-6 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start"><div className="min-w-0 space-y-6"><h3 className="text-lg font-semibold">Start with a page count or upload your PDFs</h3>
        <div className="rounded-xl border border-border bg-card p-4"><label htmlFor="bulk-manual-page-count" className="text-sm font-semibold">Quick price estimate</label><p className="mt-1 text-xs text-muted-foreground">No file needed. Set the first document's page count, then add more documents and copies below.</p><div className="mt-3 flex flex-wrap items-center gap-3"><Input id="bulk-manual-page-count" type="number" min={1} step={1} inputMode="numeric" placeholder="e.g. 500" value={manualPageCount} onChange={(event) => { const value = event.target.value; setManualPageCount(value); if (files.length) { setFiles([]); setPageCounts([]); setActiveDocument(0); } const pages = Number(value); if (Number.isSafeInteger(pages) && pages > 0) setJob(prev => ({ ...prev, documents: prev.documents.length ? [{ pages, copies: prev.documents[0].copies }, ...prev.documents.slice(1)] : [{ pages, copies: 1 }] })); else if (!value) setJob(prev => ({ ...prev, documents: [] })); }} className="h-12 w-full max-w-[220px]" /><span className="text-xs text-muted-foreground">Minimum {rates.minimumPages} pages</span></div></div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">Quick volume adjustment</p><p className="mt-1 text-xs text-muted-foreground">Adjust the first document to preview your bulk price.</p></div><span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold tabular-nums text-brand">{pageCount?.toLocaleString("en-KE") ?? "—"} {unitLabel}</span></div>
          <input aria-label="Adjust first document page count" type="range" min={1} max={2000} step={1} value={Math.max(1, Math.min(2000, job.documents[0]?.pages ?? (Number(manualPageCount) || 1)))} disabled={files.length > 0} onChange={(event) => { const pages = Number(event.target.value); setManualPageCount(String(pages)); setJob((previous) => ({ ...previous, documents: previous.documents.length ? [{ ...previous.documents[0], pages }, ...previous.documents.slice(1)] : [{ pages, copies: 1 }] })); }} className="mt-4 w-full accent-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-40" />
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>1 page</span><span>2,000 pages</span></div>
          {files.length > 0 && <p className="mt-2 text-[11px] text-muted-foreground">PDF page counts are locked to uploaded documents. Remove the PDFs to use the manual volume slider.</p>}
        </div>
        <p className="text-sm text-muted-foreground">Minimum order: {rates.minimumPages} total {unitLabel}, including all document copies.</p>
        <div className="rounded-xl border border-border bg-muted/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Bulk volume progress</span>
            <span className={pageCount !== null && pageCount >= rates.minimumPages ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400" : "rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground"}>{pageCount !== null && pageCount >= rates.minimumPages ? "Bulk rate unlocked" : "Minimum not reached"}</span>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, (pageCount ?? 0) / rates.minimumPages * 100))}%` }} /></div>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{pageCount !== null && pageCount >= rates.minimumPages ? `${pageCount.toLocaleString("en-KE")} pages counted` : `Add ${(rates.minimumPages - (pageCount ?? 0)).toLocaleString("en-KE")} more pages`}</span><span>{rates.minimumPages.toLocaleString("en-KE")} page minimum</span></div>
          <p className="mt-4 text-xs text-muted-foreground">Page counts are read from each uploaded PDF and cannot be edited. Add or remove a PDF to change the total.</p>
        </div>
        <div id="bulk-artwork-upload" className="rounded-2xl border border-dashed border-brand/40 bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">1. Upload your PDF documents</p><p className="mt-1 text-xs text-muted-foreground">Select multiple PDFs at once · up to 5 files · 50MB each. Word files? Send them on WhatsApp.</p></div><Button type="button" variant="outline" disabled={files.length >= 5} onClick={() => fileInputRef.current?.click()}><FileUp className="h-4 w-4" />{files.length === 0 ? "Choose PDFs" : "Add more PDFs"}</Button></div>
          <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(event) => void addFiles(event.target.files)} />
          {files.length > 0 && <ul className="mt-4 space-y-2">{files.map((file, index) => <li key={file.name + file.size + file.lastModified} className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 text-xs ${activeDocument === index ? "border-brand bg-brand/5 ring-1 ring-brand/20" : "border-border bg-background"}`}><button type="button" onClick={() => setActiveDocument(index)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-500/10 font-bold text-red-600">PDF</span><span className="min-w-0"><span className="block truncate font-semibold">{file.name}</span><span className="block text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB · {pageCounts[index]} pages · {job.documents[index]?.copies ?? 1} copies</span></span></button><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => { const nextFiles=files.filter((_,i)=>i!==index), nextPages=pageCounts.filter((_,i)=>i!==index); setFiles(nextFiles); setPageCounts(nextPages); setJob(prev=>({...prev,documents:nextPages.map((pages,i)=>({pages,copies:prev.documents.filter((_,j)=>j!==index)[i]?.copies??1}))})); setManualPageCount(String(nextPages.reduce((sum,p)=>sum+p,0))); setActiveDocument(Math.max(0,Math.min(activeDocument,nextFiles.length-1))); }}><X className="h-4 w-4" /></Button></li>)}</ul>}
          <p className="mt-2 text-[11px] text-muted-foreground">{files.length} of 5 PDFs selected. Upload is required only for online checkout.</p>
          <Button type="button" variant={designAssistance ? "default" : "outline"} className="mt-3" onClick={() => setDesignAssistance((value) => !value)}>{designAssistance ? "Design assistance selected" : "I need design assistance"}</Button>
          {designAssistance && <p className="mt-2 text-xs text-muted-foreground">Our team will confirm the design brief and any design fee before production.</p>}
          {fileError && <p role="alert" className="mt-3 text-xs text-destructive">{fileError}</p>}
        </div>
        
        <BulkVolumeTiers quantity={pageCount ?? 0} />
        {job.documents.map((document, index) => <div key={files[index] ? `${files[index].name}-${index}` : index} className="grid grid-cols-[minmax(0,1fr)_minmax(88px,112px)_auto] items-end gap-2 rounded-xl border border-border bg-card p-3 sm:gap-3 sm:p-4">
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{files[index]?.name ?? `Document ${index + 1}`}</p><label className="mt-2 block text-xs"><span className="mb-1 block text-muted-foreground">Pages per copy</span><Input type="number" min={1} max={100000} step={1} disabled={Boolean(files[index])} value={document.pages} onChange={(event)=>changeDocument(index,"pages",Math.max(1,Math.min(100000,Math.floor(Number(event.target.value)||1))))} /></label>{files[index] && <p className="mt-1 text-[10px] text-muted-foreground">Detected from PDF · locked</p>}</div>
          <label className="text-xs"><span className="mb-1 block text-muted-foreground">Copies</span><Input type="number" min={1} max={100000} step={1} value={document.copies} onChange={(event)=>changeDocument(index,"copies",Math.max(1,Math.min(100000,Math.floor(Number(event.target.value)||1))))}/></label>
          <div className="flex items-center gap-1"><span className="hidden text-right text-xs text-muted-foreground sm:block">{(document.pages * document.copies).toLocaleString("en-KE")} sides</span>{job.documents.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Remove document ${index + 1}`} onClick={()=>{setFiles(prev=>prev.filter((_,i)=>i!==index));setPageCounts(prev=>prev.filter((_,i)=>i!==index));setJob(prev=>({...prev,documents:prev.documents.filter((_,i)=>i!==index)}));setActiveDocument(0);}}><X className="h-4 w-4"/></Button>}</div>
        </div>)}
        {!files.length && <Button type="button" variant="outline" className="w-full border-dashed" onClick={()=>setJob(prev=>({...prev,documents:[...prev.documents,{pages:100,copies:1}]}))}>+ Add another document</Button>}
        {!result && <p role="alert" className="text-sm text-destructive">{pageCount !== null && pageCount < rates.minimumPages ? `Please increase your order to at least ${rates.minimumPages} total ${unitLabel}.` : "Enter a positive whole number of pages and copies for each document."}</p>}
      </div><aside className="hidden min-w-0 space-y-4 lg:sticky lg:top-24 lg:block">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Your order at a glance</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{pageCount?.toLocaleString("en-KE") ?? "—"}</p>
          <p className="text-xs text-muted-foreground">Total {unitLabel} across all documents and copies</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand transition-all duration-500" style={{width:`${Math.min(100,Math.max(0,(pageCount??0)/rates.minimumPages*100))}%`}} /></div>
          <p className="mt-2 text-xs text-muted-foreground">{pageCount !== null && pageCount >= rates.minimumPages ? "Minimum volume reached" : `${Math.max(0,rates.minimumPages-(pageCount??0)).toLocaleString("en-KE")} more to reach the minimum`}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Estimate preview</p>
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Single-sided</span><strong className="tabular-nums">{bulkEstimate(job, 1, service)?.bindingAllowed ? money(bulkEstimate(job, 1, service)!.total) : "—"}</strong></div>
            <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Double-sided</span><strong className="tabular-nums">{bulkEstimate(job, 2, service)?.bindingAllowed ? money(bulkEstimate(job, 2, service)!.total) : "—"}</strong></div>
          </div>
          <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">{rates.minimumPages.toLocaleString("en-KE")} {unitLabel} minimum. Choose your finish in the next step; estimates update automatically.</p>
        </div>
      </aside></div>}
      {step === 1 && <div className="grid gap-6 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:items-start"><div className="sticky top-14 z-30 -mx-1 space-y-4 bg-background/95 px-1 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/85 lg:col-start-2 lg:row-start-1">
          <PrintFinishPreview size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides={job.documents.length ? "Single-sided reference; double-sided uses fewer sheets" : "Print preview"} printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} />
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Live order summary</p>
            <p className="mt-1 text-base font-semibold">{pageCount?.toLocaleString("en-KE") ?? "—"} {unitLabel}</p>
            <p className="mt-1 text-xs text-muted-foreground">{job.documents.length} {job.documents.length === 1 ? "document" : "documents"} · {job.colour === "bw" ? "Black & white" : "Full colour"} · {rates.papers[job.paper].name} · {rates.bindings[job.binding].name}</p>
            <div className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
              <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Single-sided estimate</span><strong className="tabular-nums">{bulkEstimate(job, 1, service)?.bindingAllowed ? money(bulkEstimate(job, 1, service)!.total) : "Unavailable"}</strong></div>
              <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Double-sided estimate</span><strong className="tabular-nums">{bulkEstimate(job, 2, service)?.bindingAllowed ? money(bulkEstimate(job, 2, service)!.total) : "Unavailable"}</strong></div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Your final total is confirmed in the review step before you add the job to your cart or continue on WhatsApp.</p>
          </div>
        </div><div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1"><h3 className="text-lg font-semibold">Choose your print options</h3>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper size</legend><div className="grid gap-3 sm:grid-cols-2"><Option title="A4" detail="Standard bulk rates apply" selected={paperSize === "A4"} onClick={() => setPaperSize("A4")} /><Option title="A3" detail="Custom quotation · rates confirmed by our team" selected={paperSize === "A3"} onClick={() => setPaperSize("A3")} /></div>{paperSize === "A3" && <p className="mt-2 rounded-xl border border-brand/20 bg-brand/5 p-3 text-xs text-muted-foreground">A3 jobs are quoted individually. A4 price tiers will not be applied.</p>}</fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Colour</legend><div className="grid gap-3 sm:grid-cols-2">
          <Option title="Black and white" detail={`${money(bulkRate(pageCount ?? rates.minimumPages, "bw", 1))} single-sided · ${money(bulkRate(pageCount ?? rates.minimumPages, "bw", 2))} double-sided per page`} selected={job.colour === "bw"} onClick={() => setJob(prev => ({ ...prev, colour: "bw" }))} />
          <Option title="Colour" detail={`${money(bulkRate(pageCount ?? rates.minimumPages, "colour", 1))} single-sided · ${money(bulkRate(pageCount ?? rates.minimumPages, "colour", 2))} double-sided per page`} selected={job.colour === "colour"} onClick={() => setJob(prev => ({ ...prev, colour: "colour" }))} />
        </div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper</legend><div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(rates.papers) as (keyof typeof rates.papers)[]).map(key => <Option key={key} title={rates.papers[key].name} detail={key === "white80" ? "Included" : key === "glossy150" ? "+KES 15 single-sided · +KES 8 double-sided / page" : `+${money(rates.papers[key].extra[0])} / page`} selected={job.paper === key} onClick={() => setJob(prev => ({ ...prev, paper: key }))} />)}
        </div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Binding</legend><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(rates.bindings) as (keyof typeof rates.bindings)[]).map(key => <Option key={key} title={rates.bindings[key].name} detail={key === "none" ? "Loose printed sheets" : `${money(rates.bindings[key].fee)} per document copy`} selected={job.binding === key} onClick={() => setJob(prev => ({ ...prev, binding: key }))} />)}</div>
          {job.binding === "tape" && <p className="mt-2 text-xs text-muted-foreground">Tape holds up to 200 physical sheets per document. The calculator will flag any document that exceeds this limit.</p>}</fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Turnaround</legend><div className="grid gap-3 sm:grid-cols-3"><Option title="Standard" detail="Usually within 3 days · No extra charge" selected={turnaround === "Standard"} onClick={() => setTurnaround("Standard")} /><Option title="Express" detail="Usually within 2 days · +KES 500" selected={turnaround === "Express"} onClick={() => setTurnaround("Express")} /><Option title="Rush" detail="Within 24 hours · +KES 1,500 · Nairobi only" selected={turnaround === "Rush"} onClick={() => {setTurnaround("Rush"); if(delivery === "Outside Nairobi") setDelivery("Collection in Nairobi");}} /></div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Delivery / collection</legend><div className="grid gap-2 sm:grid-cols-2">{(["Collection in Nairobi","Nairobi CBD","Other Nairobi areas","Outside Nairobi"] as const).map(option=><Option key={option} title={option} detail={option === "Collection in Nairobi" ? "Free" : option === "Outside Nairobi" ? "Fee confirmed on WhatsApp" : "Fee confirmed before production"} selected={delivery === option} onClick={()=>setDelivery(option)} />)}</div>{turnaround === "Rush" && <p className="mt-2 text-xs text-muted-foreground">Rush service is available in Nairobi only. Outside Nairobi orders use Standard or Express turnaround.</p>}</fieldset></div>
        </div>}
      
      {step === 2 && <div className="grid gap-6 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start"><div className="min-w-0 space-y-5"><div className="sticky top-14 z-30 -mx-1 bg-background/95 px-1 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/85 lg:hidden"><PrintFinishPreview compact size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Single-sided reference; double-sided uses fewer sheets" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /></div><h3 className="text-lg font-semibold">Review your print order</h3><p className="text-sm text-muted-foreground">Your live preview and estimate update with every change. Choose the side that works best for your job.</p>
                {uploading && <div className="rounded-xl border border-brand/20 bg-brand/5 p-3" role="status" aria-live="polite"><div className="flex items-center gap-3"><LoaderCircle className="h-5 w-5 animate-spin text-brand" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Uploading document {Math.min(uploadProgress + 1, files.length)} of {files.length}</p><p className="truncate text-xs text-muted-foreground">{activeUploadName}</p></div><span className="text-xs font-semibold tabular-nums">{Math.round(uploadProgress / files.length * 100)}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-brand transition-all" style={{width: `${uploadProgress / files.length * 100}%`}} /></div></div>}
        <div className="rounded-xl border border-border bg-background p-4 sm:p-5"><p className="text-sm font-semibold">Order setup</p><dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div><dt className="text-muted-foreground">Colour</dt><dd className="font-semibold">{job.colour === "bw" ? "Black & white" : "Full colour"}</dd></div><div><dt className="text-muted-foreground">Paper</dt><dd className="font-semibold">{rates.papers[job.paper].name}</dd></div><div><dt className="text-muted-foreground">Binding</dt><dd className="font-semibold">{rates.bindings[job.binding].name}</dd></div><div><dt className="text-muted-foreground">Volume</dt><dd className="font-semibold">{pageCount?.toLocaleString("en-KE") ?? "—"} pages</dd></div>
        </dl></div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-border pb-4 text-sm"><span>{job.colour === "colour" ? "Colour" : "Black and white"}</span><span>{rates.papers[job.paper].name}</span><span>{rates.bindings[job.binding].name}</span></div>
        <p className="text-xs text-muted-foreground">Double-sided is charged per page (one side of the paper), not per sheet.</p>
        {paperSize === "A3" ? <div className="rounded-2xl border border-brand/30 bg-brand/5 p-5"><h4 className="text-lg font-semibold">A3 custom quotation</h4><p className="mt-2 text-sm text-muted-foreground">A3 printing is priced individually. Send your specifications to Ngara Tech Hub and our team will confirm single-sided and double-sided rates, finishing, turnaround and delivery.</p><div className="mt-4 flex flex-wrap gap-2">{([1,2] as const).map(sides=><Button key={sides} variant="default" asChild><a href={waLink([`A3 bulk print quotation — Ngara Tech Hub`,`Sides: ${sides===1?"Single-sided":"Double-sided"}`,`Colour: ${job.colour==="bw"?"Black & white":"Full colour"}`,`Documents: ${job.documents.map((d,i)=>`Document ${i+1}: ${d.pages} pages × ${d.copies} copies`).join("; ")}`,`Paper: ${rates.papers[job.paper].name}`,`Binding: ${rates.bindings[job.binding].name}`,`Turnaround: ${turnaround}`,`Delivery: ${delivery}`].join("\n"))} target="_blank" rel="noopener noreferrer">Request {sides===1?"single":"double"}-sided A3 quote</a></Button>)}</div></div> : <div id="bulk-quote-options" className="grid gap-4 sm:grid-cols-2">{([1, 2] as const).map(sides => {
          const estimate = bulkEstimate(job, sides, service); if (!estimate) return null;
          const label = sides === 1 ? "Single-sided" : "Double-sided";
          const quote = bulkQuote(job, sides, service);
          return <article key={sides} aria-label={`${label} quote`} className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <h4 className="text-sm font-semibold">{label}</h4><div className="my-3"></div>{estimate.bindingAllowed ? <>
              <p className="my-4 text-3xl font-semibold tabular-nums text-brand"><span key={estimate.total + turnaroundFee} className="price-ticker">{money(estimate.total + turnaroundFee)}</span></p>
              <dl className="space-y-3 text-sm">{([["Per page", money(estimate.perPage)], ["Printing", money(estimate.printing)], ["Binding", money(estimate.binding)], ...(turnaroundFee ? [[`${turnaround} turnaround`, money(turnaroundFee)] as const] : []), ["Sheets", estimate.sheets.toLocaleString("en-KE")]] as const).map(([term, value]) => <div key={term} className="flex justify-between gap-3"><dt className="text-muted-foreground">{term}</dt><dd>{value}</dd></div>)}</dl>
              {sides === 2 && bulkEstimate(job, 1, service)?.bindingAllowed && bulkEstimate(job, 1, service)!.total > estimate.total && <p className="mt-4 text-sm font-semibold text-brand">Saves {money(bulkEstimate(job, 1, service)!.total - estimate.total)}</p>}
              <div className="mt-5 space-y-2"><Button variant="default" className="h-auto min-h-12 w-full whitespace-normal" onClick={() => void addBulkToCart(sides)} disabled={!estimate.bindingAllowed || uploading}>{uploading ? <><LoaderCircle className="h-4 w-4 shrink-0 animate-spin" />Preparing checkout…</> : <><ShoppingCart className="h-4 w-4 shrink-0" />Add to cart · Pay online</>}</Button><Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal" asChild><a href={waLink(`${quote ?? ""}\nPaper size: ${paperSize}\nTurnaround: ${turnaround} (+KES ${turnaroundFee})\nDelivery: ${delivery}`)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4 shrink-0" />Order on WhatsApp</a></Button>
                <Button variant="ghost" className="w-full" onClick={() => copy(sides)}>{copied === sides ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied === sides ? "Quote copied" : `Copy formal ${label.toLowerCase()} quote`}</Button></div>
            </> : <p className="mt-4 text-sm text-muted-foreground">Too long for tape binding. Maximum 200 sheets per document. Choose double-sided or another binding.</p>}</article>;
        })}</div>}
        {result?.minimumApplied || bulkEstimate(job, 2, service)?.minimumApplied ? <p className="text-xs text-muted-foreground">Minimum {isPhotocopy ? "photocopy" : "print"} charge: KES 200. Binding is added separately.</p> : null}
        <p className="text-xs text-muted-foreground">These are estimates; final pricing, turnaround and delivery fees are confirmed before printing.</p>
        {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}</div><aside className="hidden min-w-0 space-y-4 lg:sticky lg:top-24 lg:block"><PrintFinishPreview size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Single-sided reference; double-sided uses fewer sheets" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /><div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wider text-brand">Order summary</p><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Documents</dt><dd className="font-semibold">{job.documents.length}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Printed sides</dt><dd className="font-semibold">{pageCount?.toLocaleString("en-KE") ?? "—"}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Colour</dt><dd className="font-semibold">{job.colour === "bw" ? "Black & white" : "Full colour"}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Paper</dt><dd className="font-semibold">{rates.papers[job.paper].name}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Binding</dt><dd className="font-semibold">{rates.bindings[job.binding].name}</dd></div></dl><p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">Choose single-sided or double-sided below to add this job to your Ngara Tech Hub cart.</p></div></aside></div>}
      <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
        {step > 0 ? <Button variant="outline" onClick={() => go(step - 1)}><ArrowLeft className="h-4 w-4" />Back</Button> : <span />}
        <div className="flex items-center gap-3">{step === 2 && <button type="button" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => { setJob(initialJob); setFiles([]); setPageCounts([]); setManualPageCount(""); setActiveDocument(0); setFileError(""); setPaperSize("A4"); setTurnaround("Standard"); setDelivery("Collection in Nairobi"); setStep(0); setReached(0); setCopied(null); }}>Start over</button>}<Button variant="default" className="h-auto min-h-12 whitespace-normal" disabled={!result || step === 2} onClick={() => go(step + 1)}>{["Choose print options", "See my price"][step]}<ArrowRight className="h-4 w-4" /></Button></div>
      </div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl md:hidden" role="region" aria-label="Bulk print progress and next step">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{step === 0 ? "Your volume" : step === 1 ? "Print setup" : "Estimated from"}</p><p className="truncate text-base font-bold tabular-nums">{step === 0 ? `${pageCount?.toLocaleString("en-KE") ?? "—"} ${unitLabel}` : step === 1 ? `${job.colour === "bw" ? "Black & white" : "Full colour"} · ${rates.papers[job.paper].name}` : money(result?.total ?? 0)}</p><p className="truncate text-[10px] text-muted-foreground">{step === 0 ? `Minimum ${rates.minimumPages.toLocaleString("en-KE")} ${unitLabel}` : step === 1 ? rates.bindings[job.binding].name : "Select single or double-sided below"}</p></div>
        {step < 2 ? <Button size="sm" variant="default" disabled={!result} onClick={() => go(step + 1)}>{step === 0 ? "Print options" : "See price"}<ArrowRight className="h-4 w-4" /></Button> : <Button size="sm" variant="default" onClick={() => document.getElementById("bulk-quote-options")?.scrollIntoView({behavior:"smooth",block:"center"})}>Choose print option<ArrowRight className="h-4 w-4" /></Button>}
      </div>
    </div>
  </section>;
}
