import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, MessageCircle } from "lucide-react";
import { BUSINESS, waLink } from "@/lib/business";
import { pageHead, SITE_URL, localBusinessJsonLd } from "@/lib/seo";

const FAQS = [
  { q: "Where can I get thesis binding near Qwetu Parklands?", a: "Ngara Tech Hub is at Highlands Plaza, Ground Floor, opposite Qwetu Parklands in Ngara. Ask us about clear acetate covers and tape or spiral binding for your thesis or project submission." },
  { q: "Can I print past papers and revision booklets in Ngara?", a: "Yes. We handle double-sided black-and-white past papers and revision booklets. Bring your PDF or send it on WhatsApp so we can confirm page count, copies, finishing and the final quote." },
  { q: "What is the minimum order for past papers printing?", a: "The combined bulk-printing minimum is 200 printed pages. The per-page rate depends on the total quantity and print specification; qualifying higher-volume orders can start from KES 2.50 per printed page." },
  { q: "How much does thesis and project printing cost?", a: "Black-and-white document printing starts from KES 10 per page. Clear covers, tape binding or spiral binding are quoted separately according to the document and finishing required." },
  { q: "Can I send my thesis or past papers before visiting?", a: "Yes. Send your PDF and requirements through WhatsApp to +254 769 705 399. We will confirm the specification, price and expected collection time before production." },
  { q: "Do you serve students outside Ngara?", a: "Yes. Ngara collection is available at Highlands Plaza, and Nairobi delivery can be discussed when you request a quotation." },
];
const academicCatalog = {
  "@context": "https://schema.org",
  "@type": "OfferCatalog",
  name: "Student and academic printing packages",
  itemListElement: [
    { "@type": "Offer", name: "Thesis & Project Submission Kit", description: "80gsm document printing from KES 10 per page, clear acetate front and back covers, and tape or spiral binding. Binding and finishing quoted separately.", itemOffered: { "@type": "Service", name: "Thesis and project submission printing and binding" } },
    { "@type": "Offer", name: "Past Papers & Revision Booklets", price: "2.50", priceCurrency: "KES", description: "Double-sided bulk black-and-white printing from KES 2.50 per printed page at qualifying volume; 200-page combined minimum. Final rate depends on quantity.", itemOffered: { "@type": "Service", name: "Past papers and revision booklet printing" } },
  ],
};

export const Route = createFileRoute("/services/academic-printing-ngara")({
  head: () => {
    const title = "Thesis Binding & Past Papers Printing in Ngara, Nairobi | Ngara Tech Hub";
    const description = "Thesis and project printing, clear covers, tape or spiral binding, past papers and double-sided revision booklets near Qwetu Parklands, Ngara. From KES 10/page for B&W document printing. WhatsApp +254 769 705 399.";
    const head = pageHead("/services/academic-printing-ngara", title, description);
    return {
      ...head,
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(localBusinessJsonLd) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Printing services", item: `${SITE_URL}/services` },
            { "@type": "ListItem", position: 3, name: "Academic printing in Ngara", item: `${SITE_URL}/services/academic-printing-ngara` },
          ],
        }) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "Service",
          "@id": `${SITE_URL}/services/academic-printing-ngara#service`,
          name: "Student and Academic Printing in Ngara",
          description,
          url: `${SITE_URL}/services/academic-printing-ngara`,
          provider: { "@id": `${SITE_URL}/#business` },
          areaServed: [{ "@type": "City", name: "Nairobi" }, { "@type": "Place", name: "Ngara and Qwetu Parklands" }],
          hasOfferCatalog: academicCatalog,
        }) },
        { type: "application/ld+json", children: JSON.stringify(academicCatalog) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: FAQS.map((faq) => ({ "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } })),
        }) },
      ],
    };
  },
  component: AcademicPrintingPage,
});

function AcademicPrintingPage() {
  const thesisMessage = "Hello Ngara Tech Hub, I need a quote for a Thesis & Project Submission Kit. My document page count is: __. Copies: __. Please quote 80gsm printing, clear acetate front and back covers, and tape or spiral binding separately.";
  const revisionMessage = "Hello Ngara Tech Hub, I need a quote for Past Papers & Revision Booklets. Total printed pages: __. Number of copies: __. Please quote double-sided black-and-white printing and stapling or tape binding.";
  return (
    <main className="container-site pb-16 pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link><span>/</span>
        <Link to="/services" className="hover:text-foreground">Printing services</Link><span>/</span>
        <span aria-current="page" className="font-semibold text-foreground">Academic printing in Ngara</span>
      </nav>
      <section className="relative overflow-hidden rounded-2xl border bg-card p-6 sm:p-9 md:p-12">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <p className="eyebrow relative">Student printing · Ngara, Nairobi · Opposite Qwetu Parklands</p>
        <h1 className="display relative mt-3 max-w-4xl text-3xl leading-tight sm:text-4xl md:text-5xl">Thesis Binding &amp; Past Papers Printing in Ngara</h1>
        <p className="relative mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">Prepare your thesis, project submission, past papers and revision booklets at Ngara Tech Hub. Choose document printing, clear covers, tape or spiral binding, and double-sided bulk printing with a quotation confirmed before production.</p>
        <div className="relative mt-6 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full border bg-background px-3 py-2">Thesis &amp; project binding</span>
          <span className="rounded-full border bg-background px-3 py-2">Past papers &amp; revision booklets</span>
          <span className="rounded-full border bg-background px-3 py-2">Ngara collection</span>
          <span className="rounded-full border bg-background px-3 py-2">Nairobi delivery by arrangement</span>
        </div>
      </section>
      <section className="mt-10 grid gap-5 lg:grid-cols-2" aria-label="Academic print packages">
        <article className="flex flex-col rounded-2xl border bg-card p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><GraduationCap className="h-5 w-5" /></span><p className="eyebrow">Thesis and project submissions</p></div>
          <h2 className="display mt-4 text-2xl">Thesis &amp; Project Submission Kit</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">A practical print-and-finish package for university projects, reports and thesis submissions.</p>
          <ul className="mt-5 flex-1 space-y-3 text-sm"><li>80gsm black-and-white document printing</li><li>Clear acetate front and back covers</li><li>Choice of tape or spiral binding</li><li>Page count, copies and finishing confirmed before production</li></ul>
          <div className="mt-6 border-t pt-4"><p className="text-xl font-extrabold text-primary">B&amp;W printing from KES 10/page</p><p className="mt-1 text-xs text-muted-foreground">Binding and cover finishing are quoted separately.</p></div>
          <a href={waLink(thesisMessage)} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><MessageCircle className="h-4 w-4" /> Get a thesis kit quote <ArrowRight className="h-4 w-4" /></a>
        </article>
        <article className="flex flex-col rounded-2xl border bg-card p-5 sm:p-7">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><BookOpen className="h-5 w-5" /></span><p className="eyebrow">Study and exam preparation</p></div>
          <h2 className="display mt-4 text-2xl">Past Papers &amp; Revision Booklets</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Print course packs, revision notes and past examination papers as convenient booklets.</p>
          <ul className="mt-5 flex-1 space-y-3 text-sm"><li>Double-sided black-and-white printing</li><li>200-page combined minimum for bulk pricing</li><li>Stapling or tape binding options</li><li>Volume-based rates confirmed against the final page count</li></ul>
          <div className="mt-6 border-t pt-4"><p className="text-xl font-extrabold text-primary">From KES 2.50/page</p><p className="mt-1 text-xs text-muted-foreground">Qualifying volume tier; minimum 200 printed pages. Final rate depends on quantity and specification.</p></div>
          <a href={waLink(revisionMessage)} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><MessageCircle className="h-4 w-4" /> Get a revision booklet quote <ArrowRight className="h-4 w-4" /></a>
        </article>
      </section>
      <section className="mt-12 rounded-2xl border bg-surface p-5 sm:p-8">
        <p className="eyebrow">Easy to reach from campus and the CBD</p>
        <h2 className="display mt-2 text-2xl sm:text-3xl">Academic printing near Qwetu Parklands, Ngara</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Find Ngara Tech Hub at {BUSINESS.location}. Send your files ahead on WhatsApp or bring them to the shop. We will review the page count, copies, paper and binding requirements, then confirm the quotation and expected collection time before printing.</p>
        <div className="mt-5 flex flex-wrap gap-3"><a href={BUSINESS.directions} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90">Get directions</a><a href={waLink("Hello Ngara Tech Hub, I need academic printing near Qwetu. Please help me with a quote.")} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold hover:border-brand">Ask on WhatsApp</a></div>
      </section>
      <section className="mt-12" aria-labelledby="academic-faq-title">
        <h2 id="academic-faq-title" className="display text-2xl sm:text-3xl">Student printing in Ngara — FAQs</h2>
        <div className="mt-5 divide-y rounded-xl border bg-card">{FAQS.map((faq) => <details key={faq.q} className="group p-5"><summary className="cursor-pointer list-none font-semibold marker:hidden">{faq.q}<span className="float-right text-primary">+</span></summary><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{faq.a}</p></details>)}</div>
      </section>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All printing services</Link>
        <Link to="/services/printing/ready-made-print-packages" className="text-sm font-semibold text-primary hover:underline">Business and promotional print packages</Link>
      </div>
    </main>
  );
}
