import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, FileUp, GraduationCap, Megaphone, MessageCircle, Rocket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/business";
import { pageHead, SITE_URL, pexelsShare, localBusinessJsonLd } from "@/lib/seo";
import { supabase } from "@/integrations/supabase/client";
import { createPrintUploadSession, submitPrintOrder } from "@/lib/print-orders.functions";
import { toast } from "sonner";

const PACKAGES = [
  { name: "Startup Branding Kit", audience: "For new businesses", description: "Bring your core identity and first customer-facing materials together.", icon: Rocket, includes: ["Business cards", "Letterhead artwork", "Logo or brand artwork consultation", "Social profile artwork"] },
  { name: "Business Marketing Kit", audience: "For promotions and launches", description: "Coordinate printed materials for your next campaign, promotion or event.", icon: Megaphone, includes: ["Flyers or brochures", "Business cards", "Poster or promotional artwork", "Print-ready file check"] },
  { name: "Corporate Office Kit", audience: "For everyday office use", description: "Keep essential business stationery consistent across your team.", icon: BriefcaseBusiness, includes: ["Letterheads", "Branded envelopes", "Receipt or invoice books", "Business cards"] },
  { name: "Business Launch Stationery Pack", audience: "Fixed starter bundle · KES 5,500", description: "A coordinated starter stationery set for a new or growing Nairobi business.", icon: BriefcaseBusiness, includes: ["200 business cards", "50 letterheads", "50 envelopes", "Complete pack price: KES 5,500"] },
  { name: "Retail & Promotional Pack", audience: "For shops, products and promotions", description: "Put your retail promotion together with A5 flyers and branded product stickers in custom sizes.", icon: Megaphone, includes: ["A5 promotional flyers", "Branded product stickers", "Custom sizes and quantities", "Gloss or matte finish quoted to specification"] },
  { name: "Event Branding Kit", audience: "For events and exhibitions", description: "Bring event promotion and attendee materials together in one coordinated print enquiry.", icon: Megaphone, includes: ["Event flyers or programmes", "Posters or banners", "Name badges or lanyards quoted to specification", "Print-ready artwork check"] },
  { name: "Student & Study Kit", audience: "For coursework and projects", description: "Explore our dedicated academic printing page for thesis binding, project submission kits, past papers and revision booklets.", icon: GraduationCap, includes: ["Thesis and project printing", "Clear covers and binding options", "Past papers and revision booklets", "Bulk double-sided printing"] },
] as const;

const FAQS = [
  { q: "Can I change items or quantities in a package?", a: "Yes. Tell us what you would like to change, including quantities, sizes, paper or finishing. We will confirm the revised specification and quotation before production." },
  { q: "Do the packages have fixed prices?", a: "Package prices depend on quantities, materials, artwork and finishing. Request a quotation for your selected package; no payment is taken from this page." },
  { q: "Can I collect my order in Ngara?", a: "Yes. Collection can be arranged at Ngara Tech Hub, Highlands Plaza, Ngara. Nairobi delivery can also be discussed when requesting your quotation." },
  { q: "How long will production take?", a: "Turnaround depends on the selected items, quantities and artwork readiness. We confirm the expected completion time with your quotation." },
];

export const Route = createFileRoute("/services/printing/ready-made-print-packages")({
  head: () => {
    const title = "Ready-Made Print Packages in Nairobi | Ngara Tech Hub";
    const description = "Combine business stationery, marketing materials and study printing in one convenient package. Explore ready-made print solutions and request a tailored quote from Ngara Tech Hub in Nairobi.";
    const head = pageHead("/services/printing/ready-made-print-packages", title, description, pexelsShare(9550363));
    return {
      ...head,
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(localBusinessJsonLd) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Printing services", item: `${SITE_URL}/services` },
            { "@type": "ListItem", position: 3, name: "Ready-Made Print Packages", item: `${SITE_URL}/services/printing/ready-made-print-packages` },
          ],
        }) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "Service",
          "@id": `${SITE_URL}/services/printing/ready-made-print-packages#service`,
          name: "Ready-Made Print Packages",
          description,
          url: `${SITE_URL}/services/printing/ready-made-print-packages`,
          provider: { "@id": `${SITE_URL}/#business` },
          areaServed: { "@type": "City", name: "Nairobi" },
          serviceType: "Business printing packages and bundled print solutions",
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Business and promotional print packages",
            itemListElement: [
              { "@type": "Offer", name: "Business Launch Stationery Pack", price: "5500", priceCurrency: "KES", itemOffered: { "@type": "Service", name: "200 business cards, 50 letterheads and 50 envelopes" } },
              { "@type": "Offer", name: "Retail & Promotional Pack", itemOffered: { "@type": "Service", name: "A5 promotional flyers and custom branded product stickers" } },
              { "@type": "Offer", name: "Business Marketing Kit", itemOffered: { "@type": "Service", name: "Flyers, brochures, business cards and promotional artwork" } },
              { "@type": "Offer", name: "Corporate Office Kit", itemOffered: { "@type": "Service", name: "Letterheads, branded envelopes, receipt books and business cards" } },
            ],
          },
        }) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: FAQS.map((faq) => ({ "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } })),
        }) },
      ],
    };
  },
  component: ReadyMadePrintPackagesPage,
});

function ReadyMadePrintPackagesPage() {
  const [selected, setSelected] = useState<string>(PACKAGES[0].name);
  const [quantities, setQuantities] = useState("");
  const [changes, setChanges] = useState("");
  const [deadline, setDeadline] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState<{ reference: string; trackingUrl: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const message = useMemo(() => [
    "Hello Ngara Tech Hub, I would like a quotation for a ready-made print package.",
    `Package: ${selected}`,
    quantities.trim() ? `Quantities: ${quantities.trim()}` : "",
    changes.trim() ? `Requested changes: ${changes.trim()}` : "",
    deadline.trim() ? `Required by: ${deadline.trim()}` : "",
    "",
    "Please confirm the item specifications, total price and production turnaround before I place the order.",
  ].filter(Boolean).join("\n"), [selected, quantities, changes, deadline]);

  const addFiles = (list: FileList | null) => {
    setSubmitError("");
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!["pdf", "jpg", "jpeg", "png", "docx", "ai", "psd"].includes(ext)) { setSubmitError(`${file.name}: use PDF, JPG, PNG, DOCX, AI or PSD.`); continue; }
      if (file.size <= 0 || file.size > 50 * 1024 * 1024) { setSubmitError(`${file.name}: each file must be smaller than 50MB.`); continue; }
      if (next.length >= 5) { setSubmitError("You can attach up to 5 files."); break; }
      if (!next.some((existing) => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) next.push(file);
    }
    setFiles(next);
    if (fileRef.current) fileRef.current.value = "";
  };

  const submitQuote = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitError("");
    if (!ageGuardianConfirmed) { setSubmitError("Please confirm the adult or parent/guardian declaration."); return; }
    if (!name.trim() || !phone.trim() || !email.trim()) { setSubmitError("Complete your name, phone number and email address."); return; }
    setSubmitting(true);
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
        name: name.trim(), phone: phone.trim(), email: email.trim(), service: "Ready-Made Print Packages",
        details: message, attachments, uploadFolder: session.uploadFolder, uploadToken: session.uploadToken, ageGuardianConfirmed: true,
      } });
      setSubmitted({ reference: result.reference, trackingUrl: result.trackingUrl });
      setFiles([]);
      toast.success("Package quotation request submitted.");
    } catch (cause) {
      if (uploadedPaths.length) await supabase.storage.from("print-order-files").remove(uploadedPaths);
      setSubmitError(cause instanceof Error ? cause.message : "We couldn't submit your package quotation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container-site pb-16 pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link><span>/</span>
        <Link to="/services" className="hover:text-foreground">Printing services</Link><span>/</span>
        <span aria-current="page" className="font-semibold text-foreground">Ready-made print packages</span>
      </nav>

      <section className="relative overflow-hidden rounded-2xl border bg-card p-6 sm:p-9 md:p-12">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <p className="eyebrow relative">More done in one order · Ngara, Nairobi</p>
        <h1 className="display relative mt-3 max-w-3xl text-3xl leading-tight sm:text-4xl md:text-5xl">Ready-Made Print Solutions</h1>
        <p className="relative mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">Bring related print jobs together instead of ordering each item separately. Choose a starting package, adjust the items or quantities, and get one clear quotation before production. Business launch stationery and retail promotion packages are featured here; students can explore the dedicated <Link to="/services/academic-printing-ngara" className="font-semibold text-primary underline-offset-4 hover:underline">academic printing page</Link>.</p>
        <div className="relative mt-6 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full border bg-background px-3 py-2">Custom quantities</span>
          <span className="rounded-full border bg-background px-3 py-2">Ngara collection</span>
          <span className="rounded-full border bg-background px-3 py-2">Nairobi delivery by arrangement</span>
          <span className="rounded-full border bg-background px-3 py-2">Quote before you order</span>
        </div>
      </section>

      <section className="mt-10" aria-labelledby="package-list-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow">Choose your starting point</p><h2 id="package-list-title" className="display mt-2 text-2xl sm:text-3xl">Packages for work, business and study</h2></div>
          <span className="rounded-full border bg-secondary px-3 py-1.5 text-xs font-semibold">Custom quote</span>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PACKAGES.map(({ name, audience, description, includes, icon: Icon }) => (
            <article key={name} className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{audience}</p>
              <h3 className="mt-2 text-lg font-bold">{name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {includes.map((item) => <li key={item} className="flex gap-2"><span aria-hidden="true" className="font-bold text-brand">✓</span><span>{item}</span></li>)}
              </ul>
              <p className="mt-5 text-sm font-semibold">Request a custom quote</p>
              <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => { setSelected(name); document.getElementById("package-enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Customise this package <ArrowRight className="ml-2 h-4 w-4" /></Button>
              <a className="mt-3 text-center text-sm font-semibold text-primary underline-offset-4 hover:underline" href={waLink(`Hello Ngara Tech Hub, please quote the ${name}. Please confirm the available quantities, item specifications, pricing and turnaround.`)} target="_blank" rel="noreferrer">WhatsApp enquiry</a>
            </article>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Package contents are suggested starting points. Final quantities, materials, artwork, finishing, pricing and turnaround are confirmed in your quotation. No payment is taken until the order specifications and price are agreed.</p>
      </section>

      <section id="package-enquiry" className="mt-12 scroll-mt-24 rounded-2xl border bg-surface p-5 sm:p-8" aria-labelledby="package-enquiry-title">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Make it yours</p>
            <h2 id="package-enquiry-title" className="display mt-2 text-2xl sm:text-3xl">Request your package quotation</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Select a package and tell us what you need changed. Your choices are added to a WhatsApp message so our team can confirm the exact specification and price.</p>
          </div>
          <div className="space-y-4">
            {submitted ? <div className="rounded-xl border bg-card p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-3 font-bold">Quotation request received</h3>
              <p className="mt-2 text-sm text-muted-foreground">Reference: <strong className="text-foreground">{submitted.reference}</strong>. Your package requirements and files are with our team.</p>
              <a href={submitted.trackingUrl} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground">Track quotation request</a>
            </div> : <form onSubmit={(event) => void submitQuote(event)} className="space-y-4">
              <label className="block text-sm font-semibold">Package
                <select value={selected} onChange={(event) => setSelected(event.target.value)} className="mt-2 h-12 w-full rounded-lg border bg-background px-3 font-normal">
                  {PACKAGES.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold">Quantities (optional)
                <input value={quantities} onChange={(event) => setQuantities(event.target.value.slice(0, 240))} maxLength={240} placeholder="e.g. 200 cards, 100 flyers" className="mt-2 h-12 w-full rounded-lg border bg-background px-3 font-normal" />
              </label>
              <label className="block text-sm font-semibold">Changes or extra items (optional)
                <textarea value={changes} onChange={(event) => setChanges(event.target.value.slice(0, 1000))} maxLength={1000} rows={4} placeholder="e.g. Change the flyer size, add folders, or use a different paper finish." className="mt-2 w-full rounded-lg border bg-background px-3 py-3 font-normal" />
              </label>
              <label className="block text-sm font-semibold">When do you need it? (optional)
                <input value={deadline} onChange={(event) => setDeadline(event.target.value.slice(0, 120))} maxLength={120} placeholder="e.g. By 20 January" className="mt-2 h-12 w-full rounded-lg border bg-background px-3 font-normal" />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold">Full name<input required value={name} onChange={(event) => setName(event.target.value)} maxLength={100} autoComplete="name" className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" /></label>
                <label className="block text-sm font-semibold">Phone / WhatsApp<input required value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={20} type="tel" autoComplete="tel" className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" /></label>
                <label className="block text-sm font-semibold sm:col-span-2">Email address<input required value={email} onChange={(event) => setEmail(event.target.value)} maxLength={255} type="email" autoComplete="email" className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" /></label>
              </div>
              <div className="grid gap-2">
                <div><p className="text-sm font-semibold">Artwork and reference files (optional)</p><p className="mt-1 text-xs text-muted-foreground">PDF, JPG, PNG, DOCX, AI or PSD · up to 5 files · 50MB each.</p></div>
                <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.ai,.psd" className="sr-only" onChange={(event) => addFiles(event.target.files)} />
                <button type="button" onClick={() => fileRef.current?.click()} className="flex min-h-16 w-full items-center justify-center gap-2 rounded-lg border border-dashed bg-background px-4 py-3 text-sm font-semibold hover:border-primary"><FileUp className="h-5 w-5" />Attach files</button>
                {files.length > 0 && <ul className="grid gap-2">{files.map((file, index) => <li key={file.name + file.size + file.lastModified} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"><span className="min-w-0 truncate">{file.name} <span className="text-xs text-muted-foreground">· {(file.size / 1024 / 1024).toFixed(1)} MB</span></span><button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((old) => old.filter((_, i) => i !== index))} className="rounded p-1 text-muted-foreground hover:bg-muted"><Trash2 className="h-4 w-4" /></button></li>)}</ul>}
              </div>
              <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this request and consenting to processing the information and files needed for this job.</span></label>
              {submitError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{submitError}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                <Button type="submit" disabled={submitting} className="h-12 w-full">{submitting ? "Uploading & submitting…" : "Submit for Quotation"}</Button>
                <Button asChild variant="outline" className="h-12 w-full">
                  <a href={waLink(message + (files.length ? "\n\nFiles I will attach in this WhatsApp chat: " + files.map((file) => file.name).join(", ") : "\n\nI will attach my artwork in this WhatsApp chat."))} target="_blank" rel="noreferrer"><MessageCircle className="mr-2 h-4 w-4" /> Request quote on WhatsApp</a>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Submitting an enquiry does not charge you or start production. Your files are stored privately for authorised staff to review.</p>
            </form>}
          </div>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="package-faq-title">
        <h2 id="package-faq-title" className="display text-2xl sm:text-3xl">Ready-made print packages — FAQs</h2>
        <div className="mt-5 divide-y rounded-xl border bg-card">
          {FAQS.map((faq) => <details key={faq.q} className="group p-5"><summary className="cursor-pointer list-none font-semibold marker:hidden">{faq.q}<span className="float-right text-primary">+</span></summary><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{faq.a}</p></details>)}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All printing services</Link>
        <a href={waLink("Hello Ngara Tech Hub, I need help choosing a ready-made print package.")} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary hover:underline">Ask us which package fits</a>
      </div>
    </main>
  );
}
