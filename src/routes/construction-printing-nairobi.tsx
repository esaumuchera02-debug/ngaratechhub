import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileCheck, HardHat, Layers3, Ruler, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/business";
import { pageHead, SITE_URL, pexelsShare } from "@/lib/seo";
import { PHOTOS } from "@/lib/photos";

const title = "Construction Printing & A3 Drawing Printing in Nairobi | Ngara Tech Hub";
const description = "A3 architectural drawing and site-plan printing, plus A3, A4 and ID lamination in Ngara, Nairobi. Practical document support for contractors, architects, engineers and project teams. Bulk project enquiries welcome.";

export const Route = createFileRoute("/construction-printing-nairobi")({
  head: () => ({
    ...pageHead("/construction-printing-nairobi", title, description, pexelsShare(9550363)),
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${SITE_URL}/construction-printing-nairobi#service`,
        name: "Construction printing and document protection",
        serviceType: ["A3 architectural drawing printing", "Construction plan printing", "Document lamination"],
        description,
        url: `${SITE_URL}/construction-printing-nairobi`,
        provider: { "@id": `${SITE_URL}/#business` },
        areaServed: { "@type": "City", name: "Nairobi" },
        audience: { "@type": "BusinessAudience", audienceType: "Construction companies and project teams" }
      })
    }]
  }),
  component: ConstructionPrintingPage,
});

function ConstructionPrintingPage() {
  return <main>
    <section className="relative isolate overflow-hidden border-b bg-surface">
      <div className="absolute inset-0 -z-10 opacity-20"><img src={PHOTOS.a3Printing} alt="" className="h-full w-full object-cover" /></div>
      <div className="container-site grid items-center gap-10 py-14 md:grid-cols-[1.1fr_.9fr] md:py-24">
        <div>
          <p className="eyebrow">For construction companies &amp; project teams · Nairobi</p>
          <h1 className="display mt-4 max-w-3xl text-4xl leading-tight sm:text-5xl md:text-6xl">Construction printing &amp; document protection in Nairobi.</h1>
          <p className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">From A3 architectural drawings and site plans to laminated safety notices, inspection checklists, permits and project schedules, get practical print support for your construction work.</p>
          <p className="mt-3 text-sm text-muted-foreground">Supporting contractors, architects, quantity surveyors, civil and structural engineers, project managers and property teams.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><Link to="/services/printing/$slug" params={{slug:"a3-printing"}}>Explore A3 drawing printing <ArrowRight className="ml-2 h-4 w-4"/></Link></Button>
            <Button asChild size="lg" variant="outline"><a href={waLink("Hello Ngara Tech Hub, I need a quotation for construction printing. Please advise on A3 drawings, lamination and bulk project quantities.")} target="_blank" rel="noreferrer">Request a project quote</a></Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Printing and lamination are separate services and are charged separately.</p>
        </div>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-xl">
          <img src={PHOTOS.a3Printing} alt="A3 architectural drawings prepared for a construction project" width={1200} height={900} className="aspect-[4/3] w-full object-cover" fetchPriority="high"/>
          <div className="grid grid-cols-2 gap-px bg-border">
            <div className="bg-card p-4"><Ruler className="h-5 w-5 text-primary"/><p className="mt-2 text-sm font-semibold">A3 drawing prints</p><p className="text-xs text-muted-foreground">Plans, layouts and schedules</p></div>
            <div className="bg-card p-4"><ShieldCheck className="h-5 w-5 text-primary"/><p className="mt-2 text-sm font-semibold">Document lamination</p><p className="text-xs text-muted-foreground">A3, A4 and ID sizes</p></div>
          </div>
        </div>
      </div>
    </section>

    <section className="container-site py-14 md:py-20">
      <div className="max-w-2xl"><p className="eyebrow">Print support for the project lifecycle</p><h2 className="display mt-3 text-3xl sm:text-4xl">The documents your team works with, ready for the site.</h2><p className="mt-4 text-muted-foreground">Get plans and working documents printed, then laminate the items that need extra protection during routine handling.</p></div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <article className="overflow-hidden rounded-xl border bg-card"><img src={PHOTOS.a3Printing} alt="A3 construction drawings and site plans" loading="lazy" width={1200} height={675} className="aspect-[16/9] w-full object-cover"/><div className="p-6"><div className="flex items-center gap-2 text-primary"><Ruler className="h-5 w-5"/><span className="text-xs font-bold uppercase tracking-wider">Printing</span></div><h3 className="mt-3 text-xl font-bold">A3 architectural drawings &amp; site plans</h3><p className="mt-2 text-sm text-muted-foreground">Print construction drawings, floor plans, layouts, project charts, work schedules and other large-format documents.</p><Link to="/services/printing/$slug" params={{slug:"a3-printing"}} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">View A3 printing service <ArrowRight className="h-4 w-4"/></Link></div></article>
        <article className="overflow-hidden rounded-xl border bg-card"><img src={PHOTOS.lamination} alt="Laminated site notices and project documents" loading="lazy" width={1200} height={675} className="aspect-[16/9] w-full object-cover"/><div className="p-6"><div className="flex items-center gap-2 text-primary"><Layers3 className="h-5 w-5"/><span className="text-xs font-bold uppercase tracking-wider">Protection</span></div><h3 className="mt-3 text-xl font-bold">A3, A4 &amp; ID lamination</h3><p className="mt-2 text-sm text-muted-foreground">Laminate safety notices, inspection checklists, permits, site instructions, certificates and frequently handled documents. Helps protect against dust, moisture, stains and everyday handling.</p><Link to="/services/printing/$slug" params={{slug:"lamination"}} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">View lamination options <ArrowRight className="h-4 w-4"/></Link></div></article>
      </div>
    </section>

    <section className="border-y bg-surface"><div className="container-site py-14 md:py-20"><div className="max-w-2xl"><p className="eyebrow">Simple ordering process</p><h2 className="display mt-3 text-3xl sm:text-4xl">From project files to print-ready documents.</h2></div><div className="mt-8 grid gap-4 sm:grid-cols-3">
      {[{n:"01",t:"Choose your service",d:"Select A3 printing, lamination, or both. Each service is priced separately.",i:FileCheck},{n:"02",t:"Share project details",d:"Tell us the sizes, quantities, finish and required turnaround. Bulk quantities are welcome.",i:HardHat},{n:"03",t:"Confirm your quotation",d:"We'll confirm the job details, pricing and collection or delivery arrangements before production.",i:ShieldCheck}].map(step=><article key={step.n} className="rounded-xl border bg-card p-5"><step.i className="h-6 w-6 text-primary"/><p className="mt-4 text-xs font-bold tracking-widest text-primary">{step.n}</p><h3 className="mt-2 font-bold">{step.t}</h3><p className="mt-2 text-sm text-muted-foreground">{step.d}</p></article>)}
    </div></div></section>

    <section className="container-site py-14 md:py-20"><div className="grid gap-8 md:grid-cols-[.8fr_1.2fr]"><div><p className="eyebrow">Project enquiries</p><h2 className="display mt-3 text-3xl sm:text-4xl">Need multiple sets or recurring print support?</h2><p className="mt-4 text-muted-foreground">Send your project requirements for a quotation. Include the document sizes, quantities, whether you need printing, lamination or both, and your deadline.</p><Button asChild className="mt-6"><a href={waLink("Hello Ngara Tech Hub, please quote for a construction project. Document type(s): __. Size(s): __. Quantity: __. Printing, lamination or both: __. Required by: __.")} target="_blank" rel="noreferrer">Request a bulk project quote <ArrowRight className="ml-2 h-4 w-4"/></a></Button></div><div className="rounded-xl border bg-card p-6"><h3 className="font-bold">Frequently asked questions</h3><div className="mt-4 divide-y"><div className="py-4"><h4 className="font-semibold">Can I print A3 architectural drawings?</h4><p className="mt-2 text-sm text-muted-foreground">Yes. We offer A3 printing for architectural drawings, construction plans, charts and project documents.</p></div><div className="py-4"><h4 className="font-semibold">Can you laminate documents we have already printed?</h4><p className="mt-2 text-sm text-muted-foreground">Yes. You can bring ready-printed documents for A3, A4 or ID lamination.</p></div><div className="py-4"><h4 className="font-semibold">Is printing included in the lamination price?</h4><p className="mt-2 text-sm text-muted-foreground">No. Printing and lamination are separate services and are charged separately.</p></div><div className="py-4"><h4 className="font-semibold">Do you accept bulk project quantities?</h4><p className="mt-2 text-sm text-muted-foreground">Yes. Share your quantities and project details to request a bulk quotation.</p></div></div></div></div></section>
    <section className="container-site pb-16"><div className="rounded-2xl bg-primary p-7 text-primary-foreground sm:p-10"><p className="text-xs font-bold uppercase tracking-widest opacity-80">Ngara Tech Hub · Ngara, Nairobi</p><h2 className="display mt-3 text-3xl sm:text-4xl">Let's get your project documents ready.</h2><p className="mt-3 max-w-2xl opacity-85">Contact our team with your drawing and document requirements. We'll help you choose the right print and lamination options.</p><Button asChild variant="secondary" className="mt-6"><a href={waLink("Hello Ngara Tech Hub, I'd like help with construction printing and document protection.")} target="_blank" rel="noreferrer">Talk to our team <ArrowRight className="ml-2 h-4 w-4"/></a></Button><p className="mt-4 text-xs opacity-75">Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi.</p></div></section>
  </main>;
}
