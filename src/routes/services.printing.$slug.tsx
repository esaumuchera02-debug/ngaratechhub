import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { ServiceOrderPage } from "@/components/site/ServiceDetailDialog";
import { SERVICE_DETAILS } from "@/lib/service-details";
import { serviceBySlug } from "@/lib/services";
import { BUSINESS, formatKES, waLink } from "@/lib/business";
import { cardPrice } from "@/lib/service-details";
import { pageHead, SITE_URL } from "@/lib/seo";
import { serviceFaqs } from "@/lib/service-faqs";

export const Route = createFileRoute("/services/printing/$slug")({
  loader: ({ params }) => {
    const service = serviceBySlug(params.slug);
    if (!service || !SERVICE_DETAILS[service.name]) throw notFound();
    return { name: service.name, slug: params.slug };
  },
  head: ({ params, loaderData }) => {
    const service = loaderData ? serviceBySlug(params.slug) : undefined;
    const d = service ? SERVICE_DETAILS[service.name] : undefined;
    if (!service || !d) return { meta: [{ title: "Service unavailable | Ngara Tech Hub" }, { name: "robots", content: "noindex" }] };
    const start = cardPrice(d);
    const path = `/services/printing/${params.slug}`;
    const title = `${service.name} in Ngara, Nairobi${start !== undefined ? ` — from ${formatKES(start)}` : ""} | Ngara Tech Hub`;
    const desc = `${service.desc} ${start !== undefined ? "Choose options and order" : "Request a personalised quote"} on WhatsApp at Ngara Tech Hub, Ngara, Nairobi.`;
    const h = pageHead(path, title, desc);
    return {
      ...h,
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Printing", item: `${SITE_URL}/services` },
            { "@type": "ListItem", position: 3, name: service.name, item: `${SITE_URL}${path}` },
          ],
        }),
      }, ...(service.name === "Lamination" ? [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "Where can I laminate documents near Ngara or Fig Tree?", acceptedAnswer: { "@type": "Answer", text: "Ngara Tech Hub provides ID, A4 and A3 lamination at Highlands Plaza, Ground Floor, opposite Qwetu Parklands in Ngara, Nairobi. Open daily from 9:00 AM to 7:00 PM." } },
            { "@type": "Question", name: "How long does lamination take?", acceptedAnswer: { "@type": "Answer", text: "Most walk-in lamination jobs are handled while you wait. Timing depends on the size and quantity." } },
            { "@type": "Question", name: "What sizes can I laminate?", acceptedAnswer: { "@type": "Answer", text: "We laminate ID-size documents, A4 documents and A3 plans. Bulk quantities can be quoted separately." } }
          ]
        }),
      }] : []), {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          "@id": `${SITE_URL}${path}#service`,
          name: service.name,
          description: service.desc,
          url: `${SITE_URL}${path}`,
          provider: { "@id": `${SITE_URL}/#business` },
          areaServed: { "@type": "City", name: "Nairobi" },
        }),
      }, {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: serviceFaqs(service.name).map((faq) => ({
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: { "@type": "Answer", text: faq.a },
          })),
        }),
      }],
    };
  },
  component: ServicePage,
  notFoundComponent: () => (
    <div className="container-site py-24 text-center">
      <h1 className="display text-3xl">Service not found</h1>
      <Link to="/services" className="mt-6 inline-block font-semibold text-brand hover:underline">← Back to Printing</Link>
    </div>
  ),
  errorComponent: () => (
    <div className="container-site py-24 text-center">
      <h1 className="display text-3xl">Something went wrong</h1>
      <Link to="/services" className="mt-6 inline-block font-semibold text-brand hover:underline">← Back to Printing</Link>
    </div>
  ),
});

function ServicePage() {
  const { slug } = Route.useParams();
  const service = serviceBySlug(slug);
  if (!service) throw notFound();
  return (
    <div className="container-site pb-16 pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <Link to="/services" className="hover:text-foreground">Printing</Link>
        <ChevronRight className="h-4 w-4" />
        <span aria-current="page" className="font-medium text-foreground">{service.name}</span>
      </nav>
      <Link to="/services" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Printing
      </Link>
      <div className="mt-4 overflow-visible rounded-xl border bg-card">
        <ServiceOrderPage service={service} />
      </div>
      {service.name === "Lamination" && (
        <>
          <section className="mt-6 rounded-xl border bg-card p-5 sm:p-7">
            <p className="eyebrow">Walk-in lamination · Ngara, Nairobi</p>
            <h2 className="display mt-2 text-2xl sm:text-3xl">Document lamination near Ngara &amp; Fig Tree</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Need to protect an ID, certificate, report or A3 plan? Visit Ngara Tech Hub at Highlands Plaza, Ground Floor, opposite Qwetu Parklands. Most small walk-in jobs are completed while you wait. Open daily, 9:00 AM–7:00 PM.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={BUSINESS.directions} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90">Get directions</a>
              <a href={waLink("Hello Ngara Tech Hub, I'd like to confirm lamination for my document. Please advise on availability.")} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold hover:border-brand">Ask about lamination</a>
            </div>
            <p className="mt-4 text-sm font-semibold">Lamination rates: ID KES 50 · A4 KES 70 · A3 KES 100. Printing is charged separately.</p>
          </section>
          <section className="mt-8">
            <h2 className="display text-2xl sm:text-3xl">Lamination near me – frequently asked questions</h2>
            <div className="mt-4 grid gap-3">
              <article className="rounded-lg border bg-card p-4"><h3 className="font-bold">Where can I laminate documents near Ngara or Fig Tree?</h3><p className="mt-2 text-sm text-muted-foreground">Visit Ngara Tech Hub at Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara. We are open daily from 9:00 AM to 7:00 PM.</p></article>
              <article className="rounded-lg border bg-card p-4"><h3 className="font-bold">How long does lamination take?</h3><p className="mt-2 text-sm text-muted-foreground">Most small walk-in lamination jobs are completed in minutes while you wait. Larger quantities may take longer.</p></article>
              <article className="rounded-lg border bg-card p-4"><h3 className="font-bold">What sizes do you laminate?</h3><p className="mt-2 text-sm text-muted-foreground">We laminate ID cards and documents, A4 sheets and A3 plans. Bulk lamination is available on quotation.</p></article>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
