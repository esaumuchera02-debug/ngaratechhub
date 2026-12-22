import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Copy, FileUp, LoaderCircle, MessageCircle, Minus, Plus, RotateCcw, ShoppingCart, X } from "lucide-react";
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
function BulkFileThumbnail({ file }: { file: File }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview
    ? <img src={preview} alt={file.name} className="h-12 w-12 shrink-0 rounded-md border object-cover" />
    : <span aria-label="Document file" className="grid h-12 w-12 shrink-0 place-items-center rounded-md border bg-muted text-[10px] font-bold text-muted-foreground">PDF</span>;
}

const steps = ["Pages & copies", "Customize finish", "Your price"];
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
function Option({ selected, title, detail, onClick }: { selected: boolean; title: string; detail?: string; onClick: () => void }) {
  return <Button type="button" variant="outline" aria-pressed={selected} onClick={onClick} className={`h-auto min-h-20 justify-between gap-2 whitespace-normal rounded-lg p-4 text-left ${selected ? "border-brand bg-brand/10 ring-1 ring-brand" : "bg-card"}`}>
    <span>{title}{detail && <span className="mt-1 block text-xs font-normal text-muted-foreground">{detail}</span>}</span>{selected && <Check className="h-4 w-4 shrink-0 text-brand" />}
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
  const [pageCounts, setPageCounts] = useState<number[]>([]);
  const [activeDocument, setActiveDocument] = useState(0);
  const [designAssistance, setDesignAssistance] = useState(false);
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
  const go = (next: number) => { setStep(next); setReached(prev => Math.max(prev, next)); };
  const setJob = (next: BulkJob | ((previous: BulkJob) => BulkJob)) => { setJobState(next); setCopied(null); setCopyError(""); };
  const changeDocument = (index: number, key: "pages" | "copies", value: number) => setJob(prev => ({ ...prev, documents: prev.documents.map((d, i) => i === index ? { ...d, [key]: value } : d) }));
  const addBulkToCart = async (sides: 1 | 2) => {
    const estimate = bulkEstimate(job, sides, service);
    if (!estimate || !estimate.bindingAllowed || pageCount === null || uploading) return;
    if (!files.length) {
      setFileError("Please attach at least one document before online checkout. WhatsApp ordering does not require an upload.");
      document.getElementById("bulk-artwork-upload")?.scrollIntoView({ behavior: "smooth", block: "center" });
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
        price: estimate.total,
        details: [`Colour: ${job.colour === "colour" ? "Colour" : "Black & white"}`, `Paper: ${rates.papers[job.paper].name}`, `Sides: ${sideLabel}`, `Binding: ${rates.bindings[job.binding].name}`, ...job.documents.map((doc, i) => `Document ${i + 1}: ${doc.pages} pages × ${doc.copies} copies`)],
        lines: [{ label: "Printing", amount: estimate.printing }, { label: "Binding", amount: estimate.binding }],
        printOrder: { serviceKey: service, state: { selected: { [isPhotocopy ? "Copy colour" : "Print colour"]: job.colour === "colour" ? "Colour" : "Black & white", "Print sides": sideLabel }, quantity: pageCount, documents: job.documents, binding: rates.bindings[job.binding].name, artwork: designAssistance ? "design" : "ready" }, bulkJob: { ...job, sides: sides === 1 ? "single" : "double" }, ...uploadData },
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
    setFiles(next); setPageCounts(counts);
    setJob((previous) => ({ ...previous, documents: counts.map((pages, i) => ({ pages, copies: previous.documents[i]?.copies ?? 1 })) }));
    if (next.length) setActiveDocument(next.length - 1);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  const copy = async (sides: 1 | 2) => {
    const quote = bulkQuote(job, sides, service);
    if (!quote) return;
    try { await navigator.clipboard.writeText(quote); setCopied(sides); setCopyError(""); }
    catch { setCopyError("Could not copy the quote. You can send it on WhatsApp instead."); }
  };
  return <section id="pl-calculator" aria-label={`${service.toLowerCase()} price calculator`} className="bulk-print-experience scroll-mt-24 border-y border-border bg-background py-8 text-foreground md:py-12">
    <div className="container-site mx-auto max-w-7xl space-y-7 pb-24 md:space-y-9 md:pb-0">
      <header className="relative overflow-hidden rounded-3xl border border-border bg-card px-5 py-6 shadow-sm transition-shadow duration-300 sm:px-8 sm:py-8 md:px-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl"><p className="eyebrow">NGARA TECH HUB · PRINT STUDIO</p><h2 className="display mt-2 text-3xl leading-tight sm:text-4xl md:text-5xl">{isPhotocopy ? "Bulk photocopying, made simple." : "Your bulk print job, made simple."}</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Build your order, preview the finished document and see your estimate update as you customise it.</p></div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-[260px]"><div className="rounded-2xl border border-border bg-background/80 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Documents</p><p className="mt-1 text-2xl font-semibold tabular-nums">{job.documents.length}</p></div><div className="rounded-2xl border border-border bg-background/80 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{unitLabel}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{pageCount?.toLocaleString("en-KE") ?? "—"}</p></div></div>
        </div>
      </header>
      <nav aria-label="Calculator steps" className="sticky top-0 z-40 rounded-2xl border border-border bg-card/95 p-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <ol className="grid grid-cols-3 gap-2">{steps.map((label, index) => <li key={label}><Button type="button" variant="ghost" disabled={index > reached} aria-current={step === index ? "step" : undefined} onClick={() => go(index)} className={`h-auto min-h-12 w-full justify-center whitespace-normal rounded-xl px-2 text-center text-xs sm:justify-start sm:px-4 ${step === index ? "bg-brand text-brand-foreground shadow-sm hover:bg-brand/90" : index < reached ? "bg-brand/10 text-brand" : "text-muted-foreground"}`}><span className="mr-1.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current/30 text-[10px] font-bold">{index + 1}</span><span>{label}</span></Button></li>)}</ol>
      </nav>
      {step === 0 && <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start"><div className="min-w-0 space-y-6"><h3 className="text-lg font-semibold">{isPhotocopy ? "How many pages would you like to photocopy?" : "How many pages would you like to print?"}</h3>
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
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">1. Upload your PDF documents</p><p className="mt-1 text-xs text-muted-foreground">PDF only · up to 5 files · 50MB each. Export Word documents to PDF before uploading.</p></div><Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}><FileUp className="h-4 w-4" />Choose PDFs</Button></div>
          <input ref={fileInputRef} type="file" multiple accept="application/pdf,.pdf" className="hidden" onChange={(event) => void addFiles(event.target.files)} />
          {files.length ? <ul className="mt-4 space-y-2">{files.map((file, index) => <li key={file.name + file.size + file.lastModified} className={`flex items-center gap-3 rounded-lg border p-3 text-xs ${activeDocument === index ? "border-brand bg-brand/5" : "border-border"}`}>
            <button type="button" onClick={() => setActiveDocument(index)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-red-500/10 font-bold text-red-600">PDF</span><span className="min-w-0 truncate font-medium">{file.name}<span className="block text-[11px] font-normal text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB · {pageCounts[index]} pages · {activeDocument === index ? "Previewing" : "Select to preview"}</span></span></button>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => { const f=files.filter((_,i)=>i!==index), p=pageCounts.filter((_,i)=>i!==index); setFiles(f); setPageCounts(p); setJob(prev=>({...prev,documents:p.map((pages,i)=>({pages,copies:prev.documents.filter((_,j)=>j!==index)[i]?.copies??1}))})); setActiveDocument(Math.max(0,Math.min(activeDocument,f.length-1))); }}><X className="h-4 w-4" /></Button>
          </li>)}</ul> : <p className="mt-4 rounded-lg bg-muted/50 p-4 text-center text-xs text-muted-foreground">No PDFs uploaded yet. Choose a PDF to detect its page count.</p>}
          {fileError && <p role="alert" className="mt-3 text-xs text-destructive">{fileError}</p>}
        </div>
        <BulkVolumeTiers quantity={pageCount ?? 0} />
        {job.documents.map((document, index) => <div key={files[index]?.name ?? index} className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{files[index]?.name ?? `Document ${index+1}`}</p><p className="text-xs text-muted-foreground">{document.pages.toLocaleString("en-KE")} detected pages · locked</p></div>
          <label className="w-28 shrink-0 text-xs"><span className="mb-1 block">Copies</span><Input type="number" min={1} step={1} value={document.copies} onChange={(event)=>changeDocument(index,"copies",Math.max(1,Math.floor(Number(event.target.value)||1)))}/></label>
        </div>)}
        {!result && <p role="alert" className="text-sm text-destructive">{pageCount !== null && pageCount < rates.minimumPages ? `Please increase your order to at least ${rates.minimumPages} total ${unitLabel}.` : "Enter a positive whole number of pages and copies for each document."}</p>}
      </div><aside className="hidden min-w-0 space-y-4 lg:sticky lg:top-24 lg:block"><PrintFinishPreview size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Live document preview" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /><div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wider text-brand">Your order at a glance</p><p className="mt-2 text-3xl font-semibold tabular-nums">{pageCount?.toLocaleString("en-KE") ?? "—"}</p><p className="text-xs text-muted-foreground">Total {unitLabel} across all documents and copies</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand transition-all duration-500" style={{width:`${Math.min(100,Math.max(0,(pageCount??0)/rates.minimumPages*100))}%`}} /></div><p className="mt-2 text-xs text-muted-foreground">{pageCount !== null && pageCount >= rates.minimumPages ? "Minimum volume reached" : `${Math.max(0,rates.minimumPages-(pageCount??0)).toLocaleString("en-KE")} more to reach the minimum`}</p></div></aside></div>}
      {step === 1 && <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:items-start"><div className="sticky top-14 z-30 -mx-1 bg-background/95 px-1 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/85 lg:hidden"><PrintFinishPreview compact size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Single-sided reference; double-sided uses fewer sheets" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /></div><div className="min-w-0 space-y-6"><h3 className="text-lg font-semibold">Customize your paper, colour and binding</h3>
        <fieldset><legend className="mb-3 text-sm font-semibold">Colour</legend><div className="grid gap-3 sm:grid-cols-2">
          <Option title="Black and white" detail={`${money(bulkRate(pageCount ?? rates.minimumPages, "bw", 1))} single-sided · ${money(bulkRate(pageCount ?? rates.minimumPages, "bw", 2))} double-sided per page`} selected={job.colour === "bw"} onClick={() => setJob(prev => ({ ...prev, colour: "bw" }))} />
          <Option title="Colour" detail={`${money(bulkRate(pageCount ?? rates.minimumPages, "colour", 1))} single-sided · ${money(bulkRate(pageCount ?? rates.minimumPages, "colour", 2))} double-sided per page`} selected={job.colour === "colour"} onClick={() => setJob(prev => ({ ...prev, colour: "colour" }))} />
        </div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper</legend><div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(rates.papers) as (keyof typeof rates.papers)[]).map(key => <Option key={key} title={rates.papers[key].name} detail={key === "white80" ? "Included" : key === "glossy150" ? "+KES 15 single-sided · +KES 8 double-sided / page" : `+${money(rates.papers[key].extra[0])} / page`} selected={job.paper === key} onClick={() => setJob(prev => ({ ...prev, paper: key }))} />)}
        </div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Binding</legend><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(rates.bindings) as (keyof typeof rates.bindings)[]).map(key => <Option key={key} title={rates.bindings[key].name} detail={key === "none" ? "Loose printed sheets" : `${money(rates.bindings[key].fee)} per document copy`} selected={job.binding === key} onClick={() => setJob(prev => ({ ...prev, binding: key }))} />)}</div>
          {job.binding === "tape" && <p className="mt-2 text-xs text-muted-foreground">Tape holds up to 200 sheets per document: 200 pages single-sided or 400 double-sided.</p>}</fieldset></div>
        <aside className="hidden min-w-0 lg:sticky lg:top-24 lg:block"><PrintFinishPreview size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Single-sided reference; double-sided uses fewer sheets" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /></aside></div>}
      
      {step === 2 && <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start"><div className="min-w-0 space-y-5"><h3 className="text-lg font-semibold">Review your print order</h3><p className="text-sm text-muted-foreground">Your live preview and estimate update with every change. Choose the side that works best for your job.</p><div className="sticky top-14 z-30 -mx-1 bg-background/95 px-1 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/85 lg:hidden"><PrintFinishPreview compact size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Live order preview" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /></div>
        <div id="bulk-artwork-upload" className={`rounded-2xl border border-dashed bg-card p-5 shadow-sm transition-colors duration-300 sm:p-6 ${fileError && !files.length ? "border-destructive ring-1 ring-destructive" : "border-brand/40 hover:border-brand"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">Upload your documents</p><p className="mt-1 text-xs text-muted-foreground">Attach at least one file for online checkout · PDF only · PDF only · up to 5 files · 50MB each. Page counts are detected automatically and locked. The selected PDF’s first page appears in the 3D preview.</p></div><Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}><FileUp className="h-4 w-4" />Choose files</Button></div>
          <input ref={fileInputRef} type="file" multiple accept="application/pdf,.pdf" className="hidden" onChange={(event) => addFiles(event.target.files)} />
          {uploading && <div className="mt-4 rounded-lg border border-brand/20 bg-brand/5 p-3" role="status" aria-live="polite"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"><LoaderCircle className="h-5 w-5 animate-spin" /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{files.length ? `Uploading document ${Math.min(uploadProgress + 1, files.length)} of ${files.length}` : "Preparing your online order"}</p><p className="truncate text-xs text-muted-foreground">{activeUploadName}</p></div><span className="text-xs font-semibold tabular-nums">{files.length ? `${Math.round(uploadProgress / files.length * 100)}%` : "…"}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Document upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={files.length ? Math.round(uploadProgress / files.length * 100) : 0}><div className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out" style={{ width: `${files.length ? Math.max(8, uploadProgress / files.length * 100) : 100}%` }} /></div></div>}
          {files.length > 0 && <ul className="mt-3 space-y-2">{files.map((file, index) => <li key={file.name + file.size + file.lastModified} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-xs"><div className="flex min-w-0 items-center gap-3"><BulkFileThumbnail file={file} /><span className="min-w-0 truncate">{file.name}<span className="block text-[11px] text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB · checked</span></span></div><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => setFiles((old) => old.filter((_, i) => i !== index))}><X className="h-4 w-4" /></Button></li>)}</ul>}
          <Button type="button" variant={designAssistance ? "default" : "outline"} className="mt-3" onClick={() => { setDesignAssistance((value) => !value); setFileError(""); }}>{designAssistance ? "Design assistance selected" : "I need design assistance"}</Button>
          {designAssistance && <p className="mt-2 text-xs text-muted-foreground">Our team will contact you to confirm the design brief and any design fee before production.</p>}
          {fileError && <p role="alert" className="mt-2 text-xs text-destructive">{fileError}</p>}
        </div>
        <div className="rounded-xl border border-border bg-background p-4 sm:p-5"><p className="text-sm font-semibold">Order setup</p><dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div><dt className="text-muted-foreground">Colour</dt><dd className="font-semibold">{job.colour === "bw" ? "Black & white" : "Full colour"}</dd></div><div><dt className="text-muted-foreground">Paper</dt><dd className="font-semibold">{rates.papers[job.paper].name}</dd></div><div><dt className="text-muted-foreground">Binding</dt><dd className="font-semibold">{rates.bindings[job.binding].name}</dd></div><div><dt className="text-muted-foreground">Volume</dt><dd className="font-semibold">{pageCount?.toLocaleString("en-KE") ?? "—"} pages</dd></div>
        </dl></div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-border pb-4 text-sm"><span>{job.colour === "colour" ? "Colour" : "Black and white"}</span><span>{rates.papers[job.paper].name}</span><span>{rates.bindings[job.binding].name}</span></div>
        <p className="text-xs text-muted-foreground">Double-sided is charged per page (one side of the paper), not per sheet.</p>
        <div className="grid gap-4 sm:grid-cols-2">{([1, 2] as const).map(sides => {
          const estimate = bulkEstimate(job, sides, service); if (!estimate) return null;
          const label = sides === 1 ? "Single-sided" : "Double-sided";
          const quote = bulkQuote(job, sides, service);
          return <article key={sides} aria-label={`${label} quote`} className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <h4 className="text-sm font-semibold">{label}</h4><div className="my-3"><PrintFinishPreview compact size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides={label} printedSides={pageCount ?? 0} physicalSheets={estimate.sheets} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /></div>{estimate.bindingAllowed ? <>
              <p className="my-4 text-3xl font-semibold tabular-nums text-brand"><span key={estimate.total} className="price-ticker">{money(estimate.total)}</span></p>
              <dl className="space-y-3 text-sm">{([["Per page", money(estimate.perPage)], ["Printing", money(estimate.printing)], ["Binding", money(estimate.binding)], ["Sheets", estimate.sheets.toLocaleString("en-KE")]] as const).map(([term, value]) => <div key={term} className="flex justify-between gap-3"><dt className="text-muted-foreground">{term}</dt><dd>{value}</dd></div>)}</dl>
              {sides === 2 && bulkEstimate(job, 1, service)?.bindingAllowed && bulkEstimate(job, 1, service)!.total > estimate.total && <p className="mt-4 text-sm font-semibold text-brand">Saves {money(bulkEstimate(job, 1, service)!.total - estimate.total)}</p>}
              <div className="mt-5 space-y-2"><Button variant="default" className="h-auto min-h-12 w-full whitespace-normal" onClick={() => void addBulkToCart(sides)} disabled={!estimate.bindingAllowed || uploading}>{uploading ? <><LoaderCircle className="h-4 w-4 shrink-0 animate-spin" />Preparing checkout…</> : <><ShoppingCart className="h-4 w-4 shrink-0" />Add to cart · Pay online</>}</Button><Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal" asChild><a href={waLink(quote ?? "")} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4 shrink-0" />Order on WhatsApp</a></Button>
                <Button variant="ghost" className="w-full" onClick={() => copy(sides)}>{copied === sides ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied === sides ? "Quote copied" : `Copy formal ${label.toLowerCase()} quote`}</Button></div>
            </> : <p className="mt-4 text-sm text-muted-foreground">Too long for tape binding. Maximum 200 sheets per document. Choose double-sided or another binding.</p>}</article>;
        })}</div>
        {result?.minimumApplied || bulkEstimate(job, 2, service)?.minimumApplied ? <p className="text-xs text-muted-foreground">Minimum {isPhotocopy ? "photocopy" : "print"} charge: KES 200. Binding is added separately.</p> : null}
        <p className="text-xs text-muted-foreground">These are estimates; final pricing, turnaround and delivery fees are confirmed before printing.</p>
        {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}</div><aside className="hidden min-w-0 space-y-4 lg:sticky lg:top-24 lg:block"><PrintFinishPreview size="A4" paper={rates.papers[job.paper].name} finish={rates.bindings[job.binding].name} sides="Final order preview" printedSides={pageCount ?? 0} physicalSheets={pageCount ?? 0} documents={job.documents.length} type={job.colour === "bw" ? "Black & white" : "Full colour"} documentPreviewUrl={documentPreview?.url} documentPreviewType={documentPreview?.type} documentName={documentPreview?.name} /><div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wider text-brand">Order summary</p><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Documents</dt><dd className="font-semibold">{job.documents.length}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Printed sides</dt><dd className="font-semibold">{pageCount?.toLocaleString("en-KE") ?? "—"}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Colour</dt><dd className="font-semibold">{job.colour === "bw" ? "Black & white" : "Full colour"}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Paper</dt><dd className="font-semibold">{rates.papers[job.paper].name}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Binding</dt><dd className="font-semibold">{rates.bindings[job.binding].name}</dd></div></dl><p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">Choose single-sided or double-sided below to add this job to your Ngara Tech Hub cart.</p></div></aside></div>}
      <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
        {step > 0 ? <Button variant="outline" onClick={() => go(step - 1)}><ArrowLeft className="h-4 w-4" />Back</Button> : <span />}
        <Button variant="default" className="h-auto min-h-12 whitespace-normal" disabled={!result} onClick={() => step === 2 ? (setJob(initialJob), setStep(0), setReached(0), setCopied(null)) : go(step + 1)}>{step === 2 ? <RotateCcw className="h-4 w-4" /> : null}{["Customize paper & finish", "See my price", "Start over"][step]}{step < 2 && <ArrowRight className="h-4 w-4" />}</Button>
      </div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl md:hidden" role="region" aria-label="Bulk print progress and next step">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{step === 0 ? "Your volume" : step === 1 ? "Print setup" : "Estimated from"}</p><p className="truncate text-base font-bold tabular-nums">{step === 0 ? `${pageCount?.toLocaleString("en-KE") ?? "—"} ${unitLabel}` : step === 1 ? `${job.colour === "bw" ? "Black & white" : "Full colour"} · ${rates.papers[job.paper].name}` : money(result?.total ?? 0)}</p><p className="truncate text-[10px] text-muted-foreground">{step === 0 ? `Minimum ${rates.minimumPages.toLocaleString("en-KE")} ${unitLabel}` : step === 1 ? rates.bindings[job.binding].name : "Select single or double-sided below"}</p></div>
        {step < 2 ? <Button size="sm" variant="default" disabled={!result} onClick={() => go(step + 1)}>{step === 0 ? "Print options" : "See price"}<ArrowRight className="h-4 w-4" /></Button> : <Button size="sm" variant="default" onClick={() => document.getElementById("bulk-artwork-upload")?.scrollIntoView({behavior:"smooth",block:"center"})}><FileUp className="h-4 w-4" />Upload file</Button>}
      </div>
    </div>
  </section>;
}
