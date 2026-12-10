import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, GraduationCap, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cardPrice, SERVICE_DETAILS } from "@/lib/service-details";
import { formatKES, waLink } from "@/lib/business";
import { SERVICE_SLUGS } from "@/lib/services";

type ProjectType = "Assignment / report" | "Research project" | "Thesis / dissertation" | "Revision notes";
type Binding = "No binding" | "Spiral binding" | "Tape binding" | "Hardcover binding";

export function StudentPrintShortcut() {
  const detail = SERVICE_DETAILS["Document Printing"];
  return <section className="border-y bg-accent/40"><div className="container-site flex flex-col gap-5 py-7 md:flex-row md:items-center md:justify-between">
    <div className="flex items-start gap-4"><GraduationCap className="mt-1 h-7 w-7 shrink-0 text-brand" /><div><h2 className="text-xl font-bold">Student quick-print</h2><p className="mt-1 text-sm text-muted-foreground">Assignments, notes &amp; reports{detail ? ` · B&W from ${formatKES(cardPrice(detail))} / page` : ""}</p><p className="mt-1 text-xs text-muted-foreground">Most small walk-in prints ready while you wait · 200+ pages? Choose bulk printing.</p></div></div>
    <div className="flex flex-wrap gap-2"><Button asChild><Link to="/services/printing/$slug" params={{ slug: SERVICE_SLUGS["Document Printing"] ?? "documents" }}>Print documents <ArrowRight /></Link></Button><Button asChild variant="outline"><a href={waLink("Hello, I'd like to print my assignment. Can you confirm the price and pickup time?")} target="_blank" rel="noreferrer">Send my file on WhatsApp</a></Button></div>
  </div></section>;
}

export function StudentProjectPackager() {
  const [project, setProject] = useState<ProjectType>("Thesis / dissertation");
  const [pages, setPages] = useState("100");
  const [copies, setCopies] = useState("1");
  const [colour, setColour] = useState("Black & white");
  const [binding, setBinding] = useState<Binding>("Spiral binding");
  const [cover, setCover] = useState("Printed title page");
  const [deadline, setDeadline] = useState("Standard");
  const pageCount = Math.max(1, Math.floor(Number(pages) || 1));
  const copyCount = Math.max(1, Math.floor(Number(copies) || 1));
  const valid = /^\\d+$/.test(pages) && Number(pages) > 0 && /^\\d+$/.test(copies) && Number(copies) > 0;
  const message = useMemo(() => [
    "Hello Ngara Tech Hub, please prepare a student project print quote.",
    `Project: ${project}`,
    `Pages per copy: ${pageCount}`,
    `Number of copies: ${copyCount}`,
    `Print: ${colour}`,
    `Binding: ${binding}`,
    `Cover: ${cover}`,
    `Turnaround requested: ${deadline}`,
    "Please confirm the full price, finishing options and collection time before printing.",
  ].join("\\n"), [project, pageCount, copyCount, colour, binding, cover, deadline]);
  return <section className="container-site py-12" aria-labelledby="student-packager-title">
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="grid gap-6 bg-gradient-to-br from-primary/10 via-card to-accent/40 p-5 sm:p-7 md:grid-cols-[1fr_auto] md:items-center">
        <div><p className="eyebrow inline-flex items-center gap-2"><BookOpen className="h-4 w-4" /> STUDENT PRINT STUDIO</p><h2 id="student-packager-title" className="display mt-2 text-2xl md:text-3xl">Build your project or thesis package</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Put printing, copies, binding and cover preferences into one clear request. We’ll confirm the exact price before production.</p></div>
        <div className="hidden h-16 w-16 place-items-center rounded-2xl border bg-card text-primary md:grid"><GraduationCap className="h-8 w-8" /></div>
      </div>
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_300px]">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">1. What are you printing?
            <select value={project} onChange={e => setProject(e.target.value as ProjectType)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal">
              {(["Assignment / report", "Research project", "Thesis / dissertation", "Revision notes"] as ProjectType[]).map(v => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">2. Print colour
            <select value={colour} onChange={e => setColour(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal"><option>Black &amp; white</option><option>Colour</option><option>Mixed (some colour pages)</option></select>
          </label>
          <label className="text-sm font-semibold">3. Pages per copy
            <input type="number" min="1" step="1" inputMode="numeric" value={pages} onChange={e => setPages(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal" />
          </label>
          <label className="text-sm font-semibold">4. Number of copies
            <input type="number" min="1" step="1" inputMode="numeric" value={copies} onChange={e => setCopies(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal" />
          </label>
          <label className="text-sm font-semibold">5. Binding
            <select value={binding} onChange={e => setBinding(e.target.value as Binding)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal">
              {(["No binding", "Spiral binding", "Tape binding", "Hardcover binding"] as Binding[]).map(v => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">6. Cover finish
            <select value={cover} onChange={e => setCover(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal"><option>Printed title page</option><option>Clear front + card back</option><option>Hard cover</option><option>I'll confirm with the team</option></select>
          </label>
          <label className="text-sm font-semibold sm:col-span-2">7. When do you need it?
            <select value={deadline} onChange={e => setDeadline(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3 font-normal"><option>Standard</option><option>Rush (24 hours, subject to confirmation)</option><option>Express (2 days, subject to confirmation)</option><option>Flexible</option></select>
          </label>
        </div>
        <aside className="flex flex-col rounded-xl border bg-secondary/30 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Your project summary</p>
          <p className="mt-3 text-lg font-bold">{project}</p>
          <div className="mt-4 space-y-2 text-sm"><div className="flex justify-between gap-3"><span className="text-muted-foreground">Total printed pages</span><strong className="tabular-nums">{(pageCount * copyCount).toLocaleString("en-KE")}</strong></div><div className="flex justify-between gap-3"><span className="text-muted-foreground">Copies</span><strong>{copyCount}</strong></div><div className="flex justify-between gap-3"><span className="text-muted-foreground">Print</span><strong>{colour}</strong></div><div className="flex justify-between gap-3"><span className="text-muted-foreground">Finishing</span><strong className="text-right">{binding}</strong></div></div>
          <div className="mt-5 rounded-lg border bg-card p-3"><p className="text-xs font-semibold text-muted-foreground">Price</p><p className="mt-1 text-sm font-bold">Get a confirmed quote</p><p className="mt-1 text-xs text-muted-foreground">Binding, cover and rush charges vary by job. No finishing fee is guessed here.</p></div>
          <Button asChild className="mt-4 h-auto min-h-12 whitespace-normal" disabled={!valid}><a href={valid ? waLink(message) : undefined} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> Request project quote <ArrowRight className="h-4 w-4" /></a></Button>
          {!valid && <p role="alert" className="mt-2 text-xs text-destructive">Enter a valid page count and number of copies.</p>}
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Your selections open a WhatsApp quote request. Please share your PDF or document after the team confirms the options.</p>
        </aside>
      </div>
    </div>
  </section>;
}
