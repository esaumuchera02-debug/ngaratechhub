import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Copy, FileUp, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { createPrintUploadSession, submitPrintOrder } from "@/lib/print-orders.functions";
import { waLink } from "@/lib/business";

function PrintFileThumbnail({ file }: { file: File }) {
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

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png", "doc", "docx", "xlsx"]);
const MAX_FILES = 5;

export function PrintOrderForm({ service }: { service: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ reference: string; trackingUrl: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!ALLOWED_EXTENSIONS.has(ext)) { setError(`${file.name}: use PDF, JPG, PNG, DOC, DOCX or XLSX files.`); continue; }
      if (file.size <= 0 || file.size > MAX_FILE_BYTES) { setError(`${file.name}: each file must be smaller than 50MB.`); continue; }
      if (next.length >= MAX_FILES) { setError(`You can attach up to ${MAX_FILES} files.`); break; }
      if (!next.some((f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified)) next.push(file);
    }
    setFiles(next);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    if (!ageGuardianConfirmed) { setError("Please confirm the adult or parent/guardian declaration."); setBusy(false); return; }
    const formElement = event.currentTarget;
    if (!formElement.reportValidity()) { setBusy(false); return; }
    const form = new FormData(formElement);
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const details = String(form.get("details") ?? "").trim();
    if (!name || !phone || !email || !details) {
      setError("Complete your name, phone, email and job requirements.");
      setBusy(false);
      return;
    }
    const uploadedPaths: string[] = [];
    try {
      const uploadSession = await createPrintUploadSession({ data: {} });
      const folder = uploadSession.uploadFolder;
      const attachments = [];
      for (const file of files) {
        const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100) || "artwork";
        const path = `incoming/${folder}/${crypto.randomUUID()}-${safeName}`;
        const mimeByExtension: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
        const contentType = file.type || mimeByExtension[file.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";
        const { error: uploadError } = await supabase.storage.from("print-order-files").upload(path, file, { contentType, upsert: false });
        if (uploadError) throw new Error(`Could not upload ${file.name}: ${uploadError.message}`);
        uploadedPaths.push(path);
        attachments.push({ path, name: file.name, size: file.size, type: file.type || mimeByExtension[file.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream" });
      }
      const response = await submitPrintOrder({ data: {
        name, phone, email, service, details, attachments, uploadFolder: folder, uploadToken: uploadSession.uploadToken, ageGuardianConfirmed: true,
      } });
      setResult({ reference: response.reference, trackingUrl: response.trackingUrl });
      setFiles([]);
      formElement.reset();
      setAgeGuardianConfirmed(false);
    } catch (cause) {
      if (uploadedPaths.length) await supabase.storage.from("print-order-files").remove(uploadedPaths);
      setError(cause instanceof Error ? cause.message : "We couldn't submit your print order. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) return (
    <section className="rounded-xl border bg-card p-6 md:p-8">
      <div className="mx-auto max-w-xl text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <p className="eyebrow mt-4">Request submitted</p>
        <h2 className="display mt-2 text-2xl md:text-3xl">We've received your print order.</h2>
        <p className="mt-3 text-sm text-muted-foreground">Your reference is <strong className="text-foreground">{result.reference}</strong>. Save this private tracking link so you can check progress later.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2"><Button asChild className="w-full sm:w-auto"><a href={result.trackingUrl}>Track this print order</a></Button><Button type="button" variant="outline" className="w-full sm:w-auto" onClick={async () => { try { await navigator.clipboard.writeText(result.trackingUrl); setCopied(true); } catch { setCopied(false); } }}><Copy className="h-4 w-4" />{copied ? "Tracking link copied" : "Copy tracking link"}</Button></div>
      </div>
    </section>
  );

  return (
    <section className="rounded-xl border bg-card p-5 md:p-8">
      <div className="max-w-2xl">
        <p className="eyebrow">Order online</p>
        <h2 className="display mt-2 text-2xl md:text-3xl">Submit your {service.toLowerCase()} job</h2>
        <p className="mt-2 text-sm text-muted-foreground">Tell us what you need and attach your document or artwork. We'll review the job, confirm the final quotation and email you a private order-tracking link. Submitting this request does not start production or charge you.</p>
      </div>
      <form ref={formRef} onSubmit={submit} className="mt-6 grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="print-name">Full name</Label><Input id="print-name" name="name" required maxLength={100} autoComplete="name" /></div>
          <div className="grid gap-1.5"><Label htmlFor="print-phone">Phone / WhatsApp</Label><Input id="print-phone" name="phone" type="tel" required maxLength={20} autoComplete="tel" /></div>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="print-email">Email address</Label><Input id="print-email" name="email" type="email" required maxLength={255} autoComplete="email" /></div>
        <div className="grid gap-1.5"><Label htmlFor="print-details">Job requirements</Label><Textarea id="print-details" name="details" required minLength={1} maxLength={3000} rows={5} placeholder="Quantity, paper size, colour or black & white, single/double-sided, finishing, deadline and collection or delivery preference…" /></div>
        <div className="grid gap-2">
          <Label htmlFor="print-files">Upload documents or artwork (optional)</Label>
          <input ref={inputRef} id="print-files" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx" onChange={(e) => addFiles(e.target.files)} className="sr-only" />
          <button type="button" onClick={() => { setError(""); inputRef.current?.click(); }} aria-describedby="print-files-help" className="flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-background px-4 py-5 text-sm transition-colors hover:border-brand hover:bg-brand/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <FileUp className="h-6 w-6 text-brand" /><span className="font-semibold">Choose files</span><span id="print-files-help" className="text-xs text-muted-foreground">PDF, JPG, PNG, DOC, DOCX or XLSX · up to 5 files · 50MB each</span>
          </button>
          {files.length > 0 && <ul aria-label="Selected files" aria-live="polite" className="grid gap-2">{files.map((file, index) => <li key={file.name + file.size + file.lastModified} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"><div className="flex min-w-0 items-center gap-3"><PrintFileThumbnail file={file} /><span className="min-w-0 truncate">{file.name} <span className="block text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB · checked</span></span></div><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => setFiles((old) => old.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>}
        </div>
        <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this print request and consenting to the processing of the information and files needed for this job.</span></label>
        {error && <p role="alert" aria-live="assertive" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"><Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">{busy ? <><Loader2 className="h-4 w-4 animate-spin" />Uploading & submitting…</> : "Submit print order request"}</Button><Button type="button" variant="outline" size="lg" disabled={busy} className="w-full sm:w-auto" onClick={() => { const form = formRef.current; if (!form) return; const values = new FormData(form); const requirements = String(values.get("details") ?? "").trim(); const fullName = String(values.get("name") ?? "").trim(); const phone = String(values.get("phone") ?? "").trim(); const email = String(values.get("email") ?? "").trim(); const fileNames = files.map((file) => file.name); const message = ["Hello Ngara Tech Hub, I would like to discuss a printing job.", `Service: ${service}`, fullName ? `Name: ${fullName}` : "", phone ? `Phone: ${phone}` : "", email ? `Email: ${email}` : "", requirements ? `Job requirements: ${requirements}` : "", fileNames.length ? `Files I will attach in this WhatsApp chat: ${fileNames.join(", ")}` : "I will send my files in this WhatsApp chat.", "Please confirm the final price and specifications before I pay."].filter(Boolean).join("\n"); window.open(waLink(message), "_blank", "noopener,noreferrer"); }}>Order via WhatsApp</Button></div>
        <p className="text-xs text-muted-foreground">Your uploaded files are stored privately. Only authorised Ngara Tech Hub administrators can access them.</p>
      </form>
    </section>
  );
}
