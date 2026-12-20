import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, Check, MessageCircle, RotateCcw, FileUp, Trash2, CheckCircle2 } from "lucide-react";
import { BUSINESS, waLink } from "@/lib/business";
import { supabase } from "@/integrations/supabase/client";
import { createPrintUploadSession, submitPrintOrder } from "@/lib/print-orders.functions";
import { toast } from "sonner";
import { pageHead } from "@/lib/seo";

type BookFormat = "Perfect-bound paperback" | "Hardcover / hard case" | "Wire-O / spiral bound" | "Saddle-stitched booklet";
type BookSize = "A4" | "A5" | "B5" | "A6" | "Custom";
type Paper = "White 80gsm" | "Book cream 80gsm" | "Heavy white 100gsm" | "Glossy art paper 150gsm";
type Binding = "Saddle-stitched" | "Perfect-bound softcover" | "Thread-sewn perfect bound" | "Softcover Wire-O" | "Hardcover Wire-O" | "Hardcase binding";

const FORMATS: { name: BookFormat; description: string }[] = [
  { name: "Perfect-bound paperback", description: "Bookshop-style softcover books for novels, reports and publications." },
  { name: "Hardcover / hard case", description: "Rigid-cover books for premium editions, keepsakes and durable reference copies." },
  { name: "Wire-O / spiral bound", description: "Lay-flat manuals, workbooks, training guides and cookbooks." },
  { name: "Saddle-stitched booklet", description: "Lightweight folded booklets for programmes, magazines and catalogues." },
];
const BINDINGS: Binding[] = ["Saddle-stitched", "Perfect-bound softcover", "Thread-sewn perfect bound", "Softcover Wire-O", "Hardcover Wire-O", "Hardcase binding"];
const VOLUME_TIERS = [50, 100, 250, 500, 1000];
const roundBookPages = (value: number) => Math.max(4, Math.ceil(Math.max(1, value) / 4) * 4);

export const Route = createFileRoute("/services/books-publishing")({
  head: () => ({ ...pageHead("/services/books-publishing", "Book Printing & Publishing in Nairobi | Ngara Tech Hub", "Configure paperback books, hardcover books, wire-o manuals and saddle-stitched booklets. Get a tailored book printing quotation from Ngara Tech Hub in Nairobi.") }),
  component: BooksPublishingPage,
});

function BooksPublishingPage() {
  const [step, setStep] = useState(1);
  const [format, setFormat] = useState<BookFormat>("Perfect-bound paperback");
  const [size, setSize] = useState<BookSize>("A5");
  const [customWidth, setCustomWidth] = useState("14.8");
  const [customHeight, setCustomHeight] = useState("21");
  const [pages, setPages] = useState("120");
  const [paper, setPaper] = useState<Paper>("White 80gsm");
  const [interior, setInterior] = useState<"Black & white" | "Full colour">("Black & white");
  const [binding, setBinding] = useState<Binding>("Perfect-bound softcover");
  const [copies, setCopies] = useState("50");
  const [fulfilment, setFulfilment] = useState<"Pickup in Ngara" | "Nairobi delivery">("Pickup in Ngara");
  const [notes, setNotes] = useState("");
  const pageCount = roundBookPages(Number(pages) || 4);
  const copyCount = Math.max(1, Math.floor(Number(copies) || 1));
  const bindingError = binding === "Saddle-stitched" && pageCount > 120
    ? "Saddle-stitched booklets are limited to 120 pages."
    : (binding === "Perfect-bound softcover" || binding === "Thread-sewn perfect bound") && pageCount < 60
      ? "Perfect binding requires at least 60 pages."
      : binding === "Hardcase binding" && pageCount < 80
        ? "Hardcase binding requires at least 80 pages."
        : "";
  const specs = useMemo(() => [
    "Book format: " + format,
    "Finished size: " + (size === "Custom" ? customWidth + " × " + customHeight + " cm (custom)" : size),
    "Interior pages: " + pageCount + " (multiple of 4)",
    "Interior: " + interior,
    "Paper stock: " + paper,
    "Cover / binding: " + binding,
    "Copies: " + copyCount.toLocaleString("en-KE"),
    "Fulfilment: " + fulfilment,
    notes.trim() ? "Additional notes: " + notes.trim() : "",
  ].filter(Boolean), [format, size, customWidth, customHeight, pageCount, interior, paper, binding, copyCount, fulfilment, notes]);
  const message = ["Hello Ngara Tech Hub, please quote my book printing order:", ...specs.map((item) => "• " + item), "", "Please confirm the total price, price per book, production lead time and artwork requirements."].join("\n");



  return (
    <main className="container-site pb-16 pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link><span>/</span>
        <Link to="/services" className="hover:text-foreground">Printing</Link><span>/</span>
        <span aria-current="page" className="font-semibold text-foreground">Books &amp; Publishing</span>
      </nav>
      <section className="rounded-2xl border bg-card p-5 sm:p-8">
        <p className="eyebrow inline-flex items-center gap-2"><BookOpen className="h-4 w-4" /> Book printing · Nairobi-wide</p>
        <h1 className="display mt-3 max-w-3xl text-3xl sm:text-4xl md:text-5xl">Books &amp; Publishing</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">From paperback books and premium hardcovers to lay-flat manuals and event booklets. Configure your specifications in four steps, then request a detailed quotation or save the job to your cart.</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full border bg-background px-3 py-2">Ngara studio pickup</span>
          <span className="rounded-full border bg-background px-3 py-2">Nairobi delivery by arrangement</span>
          <span className="rounded-full border bg-background px-3 py-2">Custom print quantities</span>
        </div>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Book formats">
        {FORMATS.map((item) => <article key={item.name} className="rounded-xl border bg-card p-4"><h2 className="font-bold">{item.name}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p></article>)}
      </section>

      <section id="book-calculator" className="mt-8 overflow-hidden rounded-2xl border bg-card">
        <div className="border-b p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="eyebrow">Interactive book calculator</p><h2 className="display mt-1 text-2xl sm:text-3xl">Build your book</h2></div>
            <span className="rounded-full border bg-background px-3 py-1.5 text-xs font-bold">4-step quote builder</span>
          </div>
          <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Calculator progress">
            {["Format", "Pages & paper", "Binding", "Copies & quote"].map((label, index) => <li key={label} className="min-w-0"><div className={"h-1.5 rounded-full " + (step >= index + 1 ? "bg-primary" : "bg-muted")} /><p className={"mt-2 truncate text-[10px] font-semibold sm:text-xs " + (step === index + 1 ? "text-primary" : "text-muted-foreground")}>{index + 1}. {label}</p></li>)}
          </ol>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {step === 1 && <div>
              <h3 className="text-lg font-bold">Step 1 · Choose your book format</h3>
              <p className="mt-1 text-sm text-muted-foreground">Select the finished style that best suits your publication.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {FORMATS.map((item) => <button key={item.name} type="button" aria-pressed={format === item.name} onClick={() => { setFormat(item.name); if (item.name === "Hardcover / hard case") setBinding("Hardcase binding"); else if (item.name === "Wire-O / spiral bound") setBinding("Softcover Wire-O"); else if (item.name === "Saddle-stitched booklet") setBinding("Saddle-stitched"); else setBinding("Perfect-bound softcover"); }} className={"rounded-xl border p-4 text-left transition-colors hover:border-primary " + (format === item.name ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-background")}>
                  <span className="flex items-center justify-between gap-2 font-bold">{item.name}{format === item.name && <Check className="h-4 w-4 text-primary" />}</span><span className="mt-2 block text-sm text-muted-foreground">{item.description}</span>
                </button>)}
              </div>
            </div>}

            {step === 2 && <div>
              <h3 className="text-lg font-bold">Step 2 · Size, page count &amp; interior</h3>
              <p className="mt-1 text-sm text-muted-foreground">Book page counts are rounded up to the next multiple of four for folded sections.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">Finished size<select value={size} onChange={(e) => setSize(e.target.value as BookSize)} className="h-11 rounded-lg border bg-background px-3 font-normal"><option>A4</option><option>A5</option><option>B5</option><option>A6</option><option>Custom</option></select></label>
                {size === "Custom" && <div className="grid grid-cols-2 gap-2"><label className="grid gap-1.5 text-sm font-semibold">Width (cm)<input type="number" min="5" max="50" step="0.1" value={customWidth} onChange={(e) => setCustomWidth(e.target.value)} className="h-11 rounded-lg border bg-background px-3 font-normal" /></label><label className="grid gap-1.5 text-sm font-semibold">Height (cm)<input type="number" min="5" max="70" step="0.1" value={customHeight} onChange={(e) => setCustomHeight(e.target.value)} className="h-11 rounded-lg border bg-background px-3 font-normal" /></label></div>}
                <label className="grid gap-1.5 text-sm font-semibold">Interior page count<input type="number" min="4" max="2000" step="4" value={pages} onChange={(e) => setPages(e.target.value)} onBlur={() => setPages(String(pageCount))} className="h-11 rounded-lg border bg-background px-3 font-normal" /><span className="text-xs font-normal text-muted-foreground">Calculated page count: {pageCount} pages</span></label>
                <label className="grid gap-1.5 text-sm font-semibold">Interior colour<select value={interior} onChange={(e) => setInterior(e.target.value as typeof interior)} className="h-11 rounded-lg border bg-background px-3 font-normal"><option>Black &amp; white</option><option>Full colour</option></select></label>
                <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">Paper stock<select value={paper} onChange={(e) => setPaper(e.target.value as Paper)} className="h-11 rounded-lg border bg-background px-3 font-normal"><option>White 80gsm</option><option>Book cream 80gsm</option><option>Heavy white 100gsm</option><option>Glossy art paper 150gsm</option></select></label>
              </div>
            </div>}

            {step === 3 && <div>
              <h3 className="text-lg font-bold">Step 3 · Cover &amp; binding</h3><p className="mt-1 text-sm text-muted-foreground">Binding requirements are checked against the selected page count.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">{BINDINGS.map((option) => <button key={option} type="button" aria-pressed={binding === option} onClick={() => setBinding(option)} className={"min-h-12 rounded-lg border px-3 py-3 text-left text-sm font-semibold transition-colors hover:border-primary " + (binding === option ? "border-primary bg-primary/5 text-primary" : "bg-background")}>{option}</button>)}</div>
              <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm"><p className="font-semibold">Binding rules</p><ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground"><li>Saddle-stitched: up to 120 pages.</li><li>Perfect-bound and thread-sewn: minimum 60 pages.</li><li>Hardcase binding: minimum 80 pages.</li><li>Final spine width and cover layout are confirmed from selected paper and page count.</li></ul></div>
              {bindingError && <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm font-semibold text-destructive">{bindingError}</p>}
            </div>}

            {step === 4 && <div>
              <h3 className="text-lg font-bold">Step 4 · Copies &amp; fulfilment</h3><p className="mt-1 text-sm text-muted-foreground">Choose the print run. Larger quantities are quoted using volume pricing.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">Number of copies<input type="number" min="1" max="100000" step="1" value={copies} onChange={(e) => setCopies(e.target.value)} className="h-11 rounded-lg border bg-background px-3 font-normal" /></label>
                <label className="grid gap-1.5 text-sm font-semibold">Pickup or delivery<select value={fulfilment} onChange={(e) => setFulfilment(e.target.value as typeof fulfilment)} className="h-11 rounded-lg border bg-background px-3 font-normal"><option>Pickup in Ngara</option><option>Nairobi delivery</option></select></label>
                <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">Special instructions (optional)<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Cover finish, ribbon, artwork status, preferred deadline…" className="rounded-lg border bg-background px-3 py-2 font-normal" /></label>
              </div>
              <div className="mt-5 rounded-xl border bg-muted/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold">Volume quotation tiers</p><span className="text-xs text-muted-foreground">Per-copy savings confirmed in your quote</span></div>
                <div className="mt-3 grid grid-cols-5 gap-2">{VOLUME_TIERS.map((tier) => <div key={tier} className={"rounded-lg border bg-card p-2 text-center " + (copyCount >= tier ? "border-primary" : "")}><p className="text-sm font-extrabold tabular-nums">{tier === 1000 ? "1,000+" : tier}</p><p className="mt-1 text-[10px] text-muted-foreground">copies</p></div>)}</div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-card p-3"><p className="text-xs text-muted-foreground">Price per book</p><p className="mt-1 font-bold">Quote required</p></div><div className="rounded-lg bg-card p-3"><p className="text-xs text-muted-foreground">Total for {copyCount.toLocaleString("en-KE")} copies</p><p className="mt-1 font-bold">Quote required</p></div></div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">We are not displaying estimated prices until the current paper, print and binding rate card is confirmed. Your specifications will be sent together so we can return an accurate per-book and total price.</p>
              </div>
            </div>}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
              <button type="button" onClick={() => setStep((current) => Math.max(1, current - 1))} disabled={step === 1} className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold disabled:opacity-40"><ArrowLeft className="h-4 w-4" /> Back</button>
              {step < 4 ? <button type="button" disabled={step === 3 && !!bindingError} onClick={() => setStep((current) => Math.min(4, current + 1))} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-40">Continue <ArrowRight className="h-4 w-4" /></button> : <span className="text-xs text-muted-foreground">Your configured specifications are ready to send.</span>}
            </div>
          </div>

          <aside className="h-fit rounded-xl border bg-muted/20 p-4 lg:sticky lg:top-24">
            <Book3DPreview format={format} binding={binding} pages={pageCount} paper={paper} />
            <p className="eyebrow">Your book specification</p><h3 className="mt-1 font-bold">{format}</h3>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Size</dt><dd className="text-right font-semibold">{size === "Custom" ? customWidth + " × " + customHeight + " cm" : size}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Pages</dt><dd className="font-semibold tabular-nums">{pageCount}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Interior</dt><dd className="text-right font-semibold">{interior}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Paper</dt><dd className="text-right font-semibold">{paper}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Binding</dt><dd className="text-right font-semibold">{binding}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Copies</dt><dd className="font-semibold tabular-nums">{copyCount.toLocaleString("en-KE")}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Fulfilment</dt><dd className="text-right font-semibold">{fulfilment}</dd></div>
            </dl>
            <div className="mt-4 rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Live pricing</p><p className="mt-1 text-xl font-extrabold">Quote required</p><p className="mt-1 text-xs text-muted-foreground">No unverified prices or hidden assumptions.</p></div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Submit your configured specifications and artwork for a quotation, or send the same details to WhatsApp.</p>
          </aside>
        </div>
      </section>
      <section className="mt-8 rounded-2xl border bg-card p-5 sm:p-7">
        <BookQuoteSubmission details={specs.join("\n")} message={message} />
      </section>
      <section className="mt-8 grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2 sm:p-7">
        <div><h2 className="font-bold">Pickup from Ngara</h2><p className="mt-1 text-sm text-muted-foreground">Collect completed book orders from {BUSINESS.location}.</p></div>
        <div><h2 className="font-bold">Delivery across Nairobi</h2><p className="mt-1 text-sm text-muted-foreground">Courier delivery can be arranged after the job is quoted and confirmed.</p></div>
      </section>
      <div className="mt-6"><Link to="/services" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="h-4 w-4" /> Back to printing services</Link></div>
    </main>
  );
}


function BookQuoteSubmission({ details, message }: { details: string; message: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState<{ reference: string; trackingUrl: string } | null>(null);

  const addFiles = (list: FileList | null) => {
    setError("");
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!["pdf", "jpg", "jpeg", "png", "docx", "ai", "psd"].includes(ext)) { setError(`${file.name}: use PDF, JPG, PNG, DOCX, AI or PSD.`); continue; }
      if (file.size <= 0 || file.size > 50 * 1024 * 1024) { setError(`${file.name}: each file must be smaller than 50MB.`); continue; }
      if (next.length >= 5) { setError("You can attach up to 5 files."); break; }
      if (!next.some((existing) => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) next.push(file);
    }
    setFiles(next);
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!ageGuardianConfirmed) { setError("Please confirm the adult or parent/guardian declaration."); return; }
    if (!name.trim() || !phone.trim() || !email.trim()) { setError("Complete your name, phone number and email address."); return; }
    setBusy(true);
    const uploadedPaths: string[] = [];
    try {
      const session = await createPrintUploadSession({ data: {} });
      const attachments: { path: string; name: string; size: number; type: string }[] = [];
      const mimeTypes: Record<string, string> = {
        pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ai: "application/postscript", psd: "image/vnd.adobe.photoshop",
      };
      for (const file of files) {
        const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100) || "artwork";
        const path = `incoming/${session.uploadFolder}/${crypto.randomUUID()}-${safeName}`;
        const type = file.type || mimeTypes[file.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";
        const { error: uploadError } = await supabase.storage.from("print-order-files").upload(path, file, { contentType: type, upsert: false });
        if (uploadError) throw new Error(`Could not upload ${file.name}: ${uploadError.message}`);
        uploadedPaths.push(path);
        attachments.push({ path, name: file.name, size: file.size, type });
      }
      const result = await submitPrintOrder({ data: {
        name: name.trim(), phone: phone.trim(), email: email.trim(), service: "Books & Publishing",
        details, attachments, uploadFolder: session.uploadFolder, uploadToken: session.uploadToken, ageGuardianConfirmed: true,
      } });
      setReference({ reference: result.reference, trackingUrl: result.trackingUrl });
      setFiles([]);
      setName("");
      setPhone("");
      setEmail("");
      setAgeGuardianConfirmed(false);
      toast.success("Book quotation request submitted.");
    } catch (cause) {
      if (uploadedPaths.length) await supabase.storage.from("print-order-files").remove(uploadedPaths);
      setError(cause instanceof Error ? cause.message : "We couldn't submit your book quotation. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (reference) return <div className="mx-auto max-w-2xl text-center">
    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
    <p className="eyebrow mt-3">Quotation request received</p>
    <h2 className="display mt-2 text-2xl">Your book specifications and files are with our team.</h2>
    <p className="mt-2 text-sm text-muted-foreground">Reference: <strong className="text-foreground">{reference.reference}</strong>. Use your private tracking link to follow progress.</p>
    <a href={reference.trackingUrl} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground">Track quotation request</a>
  </div>;

  return <div>
    <p className="eyebrow">One book-order workflow</p>
    <h2 className="display mt-2 text-2xl">Submit your book for quotation</h2>
    <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Your format, size, page count, paper, binding, quantity and fulfilment choices are already included. Add your contact details and artwork here—no need to retype the specifications.</p>
    <form onSubmit={(event) => void submit(event)} className="mt-5 grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-semibold">Full name<input required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="h-11 rounded-lg border bg-background px-3 font-normal" /></label>
        <label className="grid gap-1.5 text-sm font-semibold">Phone / WhatsApp<input required type="tel" maxLength={20} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="h-11 rounded-lg border bg-background px-3 font-normal" /></label>
        <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">Email address<input required type="email" maxLength={255} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 rounded-lg border bg-background px-3 font-normal" /></label>
      </div>
      <div className="grid gap-2">
        <div><p className="text-sm font-semibold">Book files and artwork (optional)</p><p className="mt-1 text-xs text-muted-foreground">Interior manuscript, cover artwork or reference files · PDF, JPG, PNG, DOCX, AI or PSD · up to 5 files · 50MB each.</p></div>
        <input ref={inputRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.ai,.psd" className="sr-only" onChange={(event) => addFiles(event.target.files)} />
        <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-20 w-full items-center justify-center gap-2 rounded-lg border border-dashed bg-background px-4 py-4 text-sm font-semibold hover:border-primary"><FileUp className="h-5 w-5" />Upload book files</button>
        {files.length > 0 && <ul className="grid gap-2">{files.map((file, index) => <li key={file.name + file.size + file.lastModified} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"><span className="min-w-0 truncate">{file.name} <span className="text-xs text-muted-foreground">· {(file.size / 1024 / 1024).toFixed(1)} MB</span></span><button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((old) => old.filter((_, i) => i !== index))} className="rounded p-1 text-muted-foreground hover:bg-muted"><Trash2 className="h-4 w-4" /></button></li>)}</ul>}
      </div>
      <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this request and consenting to processing the information and files needed for this job.</span></label>
      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-60">{busy ? "Uploading & submitting…" : "Submit for Quotation"}</button>
        <a href={waLink(message + (files.length ? "\n\nFiles I will attach in this WhatsApp chat: " + files.map((file) => file.name).join(", ") : "\n\nI will attach my book files in this WhatsApp chat."))} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-5 text-sm font-semibold hover:border-primary"><MessageCircle className="h-4 w-4" /> Request Quote on WhatsApp</a>
      </div>
      <p className="text-xs text-muted-foreground">Submitting a quotation request does not charge you or start production. Your files are stored privately for authorised staff to review.</p>
    </form>
  </div>;
}

type PreviewView = "isometric" | "spine" | "front";

function Book3DPreview({ format, binding, pages, paper }: { format: BookFormat; binding: Binding; pages: number; paper: Paper }) {
  const [view, setView] = useState<PreviewView>("isometric");
  const gsmCaliper: Record<Paper, number> = {
    "White 80gsm": 0.10,
    "Book cream 80gsm": 0.11,
    "Heavy white 100gsm": 0.12,
    "Glossy art paper 150gsm": 0.15,
  };
  const spineMm = Math.max(1.2, (pages / 2) * gsmCaliper[paper]);
  const thickness = Math.min(30, Math.max(4, spineMm));
  const isHardcover = binding === "Hardcase binding" || binding === "Hardcover Wire-O";
  const isWire = binding === "Softcover Wire-O" || binding === "Hardcover Wire-O";
  const isSaddle = binding === "Saddle-stitched";
  const transform = view === "front" ? "rotateX(0deg) rotateY(0deg)" : view === "spine" ? "rotateX(0deg) rotateY(-82deg)" : "rotateX(8deg) rotateY(-28deg)";
  return (
    <section aria-label="Interactive 3D book preview" className="mb-5 overflow-hidden rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <div><p className="eyebrow">Live 3D preview</p><p className="text-xs text-muted-foreground">Illustrative model · proportions update with your options</p></div>
        <button type="button" onClick={() => setView("isometric")} aria-label="Reset 3D book view" className="rounded-md border p-2 text-muted-foreground hover:text-foreground"><RotateCcw className="h-4 w-4" /></button>
      </div>
      <div className="relative mt-2 grid h-56 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-muted/60 via-background to-muted/30" style={{ perspective: "900px" }}>
        <div className="relative transition-transform duration-500" style={{ width: 158, height: 204, transformStyle: "preserve-3d", transform }}>
          <div className="absolute inset-y-1 right-0 rounded-r-sm" style={{ width: 158, transform: `translateZ(-${thickness}px)`, background: "repeating-linear-gradient(to bottom,#f8f5ed 0px,#f8f5ed 2px,#d8d2c6 3px)" }} />
          <div className="absolute inset-y-1 right-0 rounded-r-sm border-y border-r border-stone-300/70" style={{ width: 158, transform: `translateZ(-${thickness / 2}px)`, background: "repeating-linear-gradient(to bottom,#fffdf7 0px,#fffdf7 3px,#e5dfd3 4px)" }} />
          <div className="absolute inset-y-0 left-0 rounded-l-sm" style={{ width: thickness, transform: `rotateY(-90deg) translateZ(${thickness / 2}px)`, transformOrigin: "left center", background: isWire ? "linear-gradient(90deg,#a1a1aa,#f4f4f5,#71717a)" : isHardcover ? "linear-gradient(90deg,#172b45,#314d70,#172b45)" : "linear-gradient(90deg,#8f302b,#d45c53,#8f302b)" }} />
          <div className="absolute inset-0 overflow-hidden rounded-sm border border-black/15 shadow-xl" style={{ transform: `translateZ(${thickness / 2}px)`, background: "linear-gradient(135deg,rgba(255,255,255,.35),transparent 35%,rgba(255,255,255,.08) 60%,rgba(0,0,0,.12)),linear-gradient(145deg,#263f5b,#172b45 68%,#102238)" }}>
            <div className="absolute inset-0 opacity-25" style={{ background: "linear-gradient(115deg,transparent 15%,rgba(255,255,255,.65) 28%,transparent 42%)" }} />
            <div className="relative flex h-full flex-col justify-between p-4 text-center text-white">
              <span className="text-[8px] font-bold uppercase tracking-[.25em]">Ngara Tech Hub · Print Studio</span>
              <div><div className="mx-auto mb-2 h-px w-10 bg-white/60" /><p className="font-serif text-xl font-bold leading-tight">{format === "Perfect-bound paperback" ? "Your Book Title" : format === "Hardcover / hard case" ? "The Collected Edition" : format === "Wire-O / spiral bound" ? "WORKBOOK" : "PROGRAMME"}</p><p className="mt-2 text-[8px] uppercase tracking-[.18em] text-white/75">{pages} pages · {paper}</p></div>
              <span className="text-[8px] uppercase tracking-[.2em] text-white/75">{isHardcover ? "Hard case" : isWire ? "Wire binding" : isSaddle ? "Folded booklet" : "Paperback"}</span>
            </div>
          </div>
          {isHardcover && <div className="pointer-events-none absolute -inset-[5px] rounded-sm border-[5px] border-[#c6a66a]/70" style={{ transform: `translateZ(${thickness / 2 - 1}px)` }} />}
          {isWire && <div className="absolute -left-3 top-2 bottom-2 flex flex-col justify-around" style={{ transform: `translateZ(${thickness / 2 + 2}px)` }}>{Array.from({ length: 11 }, (_, i) => <span key={i} className="h-3 w-5 rounded-full border-2 border-zinc-400 bg-transparent shadow-sm" />)}</div>}
          {isSaddle && <div className="absolute left-0 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col gap-8" style={{ transform: `translateZ(${thickness / 2 + 2}px) translate(-50%,-50%)` }}><span className="h-2 w-1 rounded-sm bg-zinc-300 shadow" /><span className="h-2 w-1 rounded-sm bg-zinc-300 shadow" /></div>}
          {!isWire && !isSaddle && !isHardcover && <><div className="absolute left-0 top-0 h-full w-[3px] bg-white/30" style={{ transform: `translateZ(${thickness / 2 + 1}px)` }} /><div className="absolute left-1 top-0 h-full w-px bg-black/20" style={{ transform: `translateZ(${thickness / 2 + 1}px)` }} /></>}
        </div>
      </div>
      <div className="mt-3 flex gap-1.5" role="group" aria-label="Book preview angle">
        {(["isometric", "spine", "front"] as PreviewView[]).map((angle) => <button key={angle} type="button" aria-pressed={view === angle} onClick={() => setView(angle)} className={"min-h-9 flex-1 rounded-md border px-2 text-[11px] font-semibold capitalize transition-colors " + (view === angle ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary")}>{angle === "isometric" ? "3D view" : angle + " view"}</button>)}
      </div>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">Estimated spine thickness: {spineMm.toFixed(1)} mm · Actual thickness depends on paper caliper and finishing.</p>
    </section>
  );
}
