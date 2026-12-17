import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { ServiceOrderPage } from "@/components/site/ServiceDetailDialog";
import { SERVICE_DETAILS } from "@/lib/service-details";
import { serviceBySlug } from "@/lib/services";
import { formatKES } from "@/lib/business";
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
      }, {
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
    </div>
  );
}
