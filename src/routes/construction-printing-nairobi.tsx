import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ClipboardCheck, FileText, Layers3, Ruler, ShieldCheck, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PHOTOS } from "@/lib/photos";
import { waLink } from "@/lib/business";
import { pageHead, SITE_URL } from "@/lib/seo";

const PATH = "/construction-printing-nairobi";
const FAQS = [
  { q: "Do you print A3 architectural drawings and construction plans?", a: "Yes. Ngara Tech Hub offers A3 printing for architectural drawings, construction and site plans, charts and project schedules. Send your file or request a project quotation so we can confirm the specifications and price." },
  { q: "Can you laminate construction drawings and site documents?", a: "Yes. We offer A3, A4 and ID-size lamination for ready-printed drawings, site plans, safety notices, permits, inspection checklists and schedules." },
  { q: "Does the lamination price include printing?", a: "No. Lamination and printing are separate services and are charged separately. You can bring ready-printed documents or request a separate printing quote." },
  { q: "Can you handle bulk orders for construction projects?", a: "Yes. Contractors and project teams can request a bulk quotation. Share the document sizes, quantities, finishing requirements and deadline so we can review the job." },
  { q: "Where is Ngara Tech Hub located?", a: "We are at Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi." },
];

export const Route = createFileRoute("/construction-printing-nairobi")({
  head: () => {
    const title = "Construction Printing & A3 Plan Lamination in Nairobi | Ngara Tech Hub";
    const description = "A3 architectural drawing and site-plan printing, plus A3, A4 and ID lamination for contractors and construction teams in Nairobi. Request a bulk project quote.";
    return {
      ...pageHead(PATH, title, description, PHOTOS.a3Printing),
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Construction Printing in Nairobi", item: SITE_URL + PATH },
              ],
            },
            {
              "@type": "Service",
              "@id": SITE_URL + PATH + "#service",
              name: "Construction printing and document lamination",
              serviceType: ["A3 architectural drawing printing", "Construction plan printing", "A3, A4 and ID document lamination"],
              description,
              url: SITE_URL + PATH,
              provider: { "@id": SITE_URL + "/#business" },
              areaServed: { "@type": "City", name: "Nairobi" },
              audience: { "@type": "BusinessAudience", audienceType: "Contractors, architects, quantity surveyors, engineers and project managers" },
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQS.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a },
              })),
            },
          ],
        }),
      }],
    };
  },
  component: ConstructionPrintingPage,
});

function ConstructionPrintingPage() {
  return (
    <main>
      <section className="relative isolate overflow-hidden border-b bg-surface">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--brand)/0.16),transparent_55%)]" />
        <div className="container-site grid items-center gap-10 py-12 md:grid-cols-[1.05fr_0.95fr] md:py-20">
          <div>
            <nav aria-label="Breadcrumb" className="mb-6 text-xs font-medium text-muted-foreground">
              <Link to="/" className="hover:text-brand">Home</Link> / <span aria-current="page">Construction printing</span>
            </nav>
            <p className="eyebrow">For contractors &amp; construction teams · Nairobi</p>
            <h1 className="display mt-4 max-w-2xl text-4xl leading-[1.05] sm:text-5xl md:text-6xl">Construction printing that keeps your project moving.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Print A3 architectural drawings and site plans, then protect frequently handled documents with A3, A4 and ID lamination. Practical print support for contractors, architects, quantity surveyors, engineers and project managers.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12">
                <Link to="/services/printing/$slug" params={{ slug: "a3-printing" }}>Print A3 drawings <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 bg-background">
                <Link to="/services/printing/$slug" params={{ slug: "lamination" }}>Explore lamination</Link>
              </Button>
            </div>
            <a className="mt-4 inline-flex text-sm font-semibold text-brand underline-offset-4 hover:underline" href={waLink("Hello Ngara Tech Hub, I need a quotation for construction printing or document lamination. I will share the sizes, quantities and deadline.")} target="_blank" rel="noreferrer">
              Request a bulk project quote <ArrowRight className="ml-1 h-4 w-4" />
            </a>
          </div>
          <div className="relative">
            <div className="absolute -inset-3 -z-10 rounded-2xl border border-brand/20 bg-brand/5 rotate-2" />
            <img src={PHOTOS.a3Printing} alt="Large-format A3 technical drawings printed for a construction project" width={1200} height={900} fetchPriority="high" decoding="async" className="aspect-[4/3] w-full rounded-xl object-cover shadow-xl" />
            <div className="absolute -bottom-4 left-4 right-4 rounded-xl border bg-card/95 p-4 shadow-lg backdrop-blur sm:left-8 sm:right-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand"><Ruler className="h-5 w-5" /></div>
                <div><p className="font-bold">A3 plans · Site documents · Lamination</p><p className="text-xs text-muted-foreground">Printing and lamination priced separately</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-site py-14 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Your project document workflow</p>
          <h2 className="display mt-3 text-3xl sm:text-4xl">From drawing file to protected site document.</h2>
          <p className="mt-4 text-muted-foreground">Choose the service you need, share the job details and get a clear quotation before work begins.</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <WorkflowCard number="01" icon={FileText} title="Print your plans" text="A3 architectural drawings, site plans, project charts and schedules from your supplied files." />
          <WorkflowCard number="02" icon={ShieldCheck} title="Protect key documents" text="A3, A4 and ID lamination for safety notices, permits, checklists and frequently handled documents." />
          <WorkflowCard number="03" icon={ClipboardCheck} title="Confirm your project" text="Share sizes, quantities and deadlines. We review the requirements and confirm the quotation with you." />
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="container-site py-14 md:py-20">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow">Choose your service</p>
            <h2 className="display mt-3 text-3xl sm:text-4xl">The right finish for the job.</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <ServiceCard image={PHOTOS.a3Printing} alt="A3 technical drawing printing" icon={Ruler} title="A3 construction drawing printing" description="Print architectural drawings, construction and site plans, charts, schedules and other large-format project documents." bullets={["A3 print format", "Black & white or colour options", "Project quantities quoted to your requirements"]} href="/services/printing/a3-printing" cta="View A3 printing options" />
            <ServiceCard image={PHOTOS.lamination} alt="Laminated construction plans and site documents" icon={Layers3} title="A3, A4 & ID lamination" description="Add a protective layer to ready-printed site documents that are regularly handled or displayed." bullets={["Architectural drawings and site plans", "Safety notices, permits and checklists", "Bulk quantities welcome"]} href="/services/printing/lamination" cta="View lamination options" />
          </div>
          <p className="mt-6 rounded-lg border bg-card p-4 text-sm text-muted-foreground"><strong className="text-foreground">Please note:</strong> Lamination prices cover lamination only. Printing is a separate service and is charged separately. Protection helps with moisture, dust, stains and everyday handling; it is not a waterproofing guarantee.</p>
        </div>
      </section>

      <section className="container-site py-14 md:py-20">
        <div className="grid gap-8 md:grid-cols-[0.85fr_1.15fr] md:items-start">
          <div>
            <p className="eyebrow">Bulk project enquiries</p>
            <h2 className="display mt-3 text-3xl sm:text-4xl">Have a full set of drawings or a site-wide document job?</h2>
            <p className="mt-4 text-muted-foreground">Tell us what you need and when you need it. For a faster quotation, include the document size, number of sheets or sets, colour requirements, lamination requirements and deadline.</p>
            <Button asChild className="mt-6 h-12">
              <a href={waLink("Hello Ngara Tech Hub, please quote my construction project. Document size(s): ; Quantity / number of sets: ; Printing (black & white or colour): ; Lamination: ; Deadline: ; Please advise.")} target="_blank" rel="noreferrer">Request project quotation <ArrowRight className="ml-2 h-4 w-4" /></a>
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile icon={CheckCircle2} title="Quote before production" text="We confirm the job requirements and pricing before you proceed." />
            <InfoTile icon={Layers3} title="Print + finishing" text="Arrange printing and lamination together, with each service priced separately." />
            <InfoTile icon={Truck} title="Pickup or delivery" text="Ask us to confirm collection or available delivery arrangements for your order." />
            <InfoTile icon={ClipboardCheck} title="Project quantities" text="Share bulk quantities and specifications for a project-specific quotation." />
          </div>
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="container-site py-14 md:py-20">
          <div className="max-w-2xl"><p className="eyebrow">Common questions</p><h2 className="display mt-3 text-3xl sm:text-4xl">Construction printing FAQs</h2></div>
          <div className="mt-8 divide-y rounded-xl border bg-card px-5">
            {FAQS.map((item) => <details key={item.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold marker:hidden">{item.q}<span className="text-xl text-brand transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">{item.a}</p>
            </details>)}
          </div>
        </div>
      </section>

      <section className="container-site py-14 md:py-20">
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-primary p-7 text-primary-foreground sm:p-10 md:flex-row md:items-center">
          <div><p className="text-sm font-semibold uppercase tracking-wider opacity-75">Ngara Tech Hub · Ngara, Nairobi</p><h2 className="display mt-2 text-3xl sm:text-4xl">Let's get your project documents ready.</h2><p className="mt-3 max-w-xl opacity-80">Send your requirements for A3 printing, document lamination or a bulk construction project quote.</p></div>
          <a href={waLink("Hello Ngara Tech Hub, I would like to discuss a construction printing project.")} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-whatsapp px-6 py-3.5 font-semibold text-whatsapp-foreground hover:opacity-95">Contact our team <ArrowRight className="h-4 w-4" /></a>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">Visit us at Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi.</p>
      </section>
    </main>
  );
}

function WorkflowCard({ number, icon: Icon, title, text }: { number: string; icon: typeof FileText; title: string; text: string }) {
  return <article className="rounded-xl border bg-card p-6 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-bold tracking-widest text-brand">{number}</span><Icon className="h-6 w-6 text-brand" /></div><h3 className="mt-6 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p></article>;
}

function ServiceCard({ image, alt, icon: Icon, title, description, bullets, href, cta }: { image: string; alt: string; icon: typeof FileText; title: string; description: string; bullets: string[]; href: "/services/printing/a3-printing" | "/services/printing/lamination"; cta: string }) {
  return <article className="group overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-lg">
    <div className="aspect-[16/9] overflow-hidden bg-muted"><img src={image} alt={alt} loading="lazy" decoding="async" width={1200} height={675} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /></div>
    <div className="p-6"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand/10 text-brand"><Icon className="h-5 w-5" /></div><h3 className="mt-4 text-xl font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p><ul className="mt-4 space-y-2">{bullets.map((bullet) => <li key={bullet} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span>{bullet}</span></li>)}</ul><Button asChild className="mt-6 w-full"><Link to={href}>{cta} <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></div>
  </article>;
}

function InfoTile({ icon: Icon, title, text }: { icon: typeof FileText; title: string; text: string }) {
  return <div className="rounded-xl border bg-card p-5"><Icon className="h-5 w-5 text-brand" /><h3 className="mt-3 font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p></div>;
}
