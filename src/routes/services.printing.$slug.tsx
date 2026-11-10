import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { ServiceOrderPage } from "@/components/site/ServiceDetailDialog";
import { SERVICE_DETAILS } from "@/lib/service-details";
import { serviceBySlug } from "@/lib/services";
import { formatKES } from "@/lib/business";
import { cardPrice } from "@/lib/service-details";
import { pageHead, SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/services/printing/$slug")({
  loader: ({ params }) => {
    const service = serviceBySlug(params.slug);
    if (!service || !SERVICE_DETAILS[service.name]) throw notFound();
    return { name: service.name, slug: params.slug };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Service not found | Ngara Tech Hub" }, { name: "robots", content: "noindex" }] };
    const service = serviceBySlug(params.slug)!;
    const d = SERVICE_DETAILS[service.name]!;
    const start = cardPrice(d);
    const path = `/services/printing/${params.slug}`;
    const title = `${service.name} in Ngara, Nairobi${start !== undefined ? ` — from ${formatKES(start)}` : ""} | Ngara Tech Hub`;
    const desc = `${service.desc} Choose your options, see the price and order on WhatsApp — Ngara Tech Hub, Nairobi.`;
    const h = pageHead(path, title, desc);
    return {
      ...h,
      meta: h.meta.map((m) => ("property" in m && m.property === "og:type" ? { property: "og:type", content: "product" } : m)),
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_URL}/services` },
            { "@type": "ListItem", position: 3, name: service.name, item: `${SITE_URL}${path}` },
          ],
        }),
      }],
    };
  },
  component: ServicePage,
  notFoundComponent: () => (
    <div className="container-site py-24 text-center">
      <h1 className="display text-3xl">Service not found</h1>
      <Link to="/services" className="mt-6 inline-block font-semibold text-brand hover:underline">← Back to Services</Link>
    </div>
  ),
  errorComponent: () => (
    <div className="container-site py-24 text-center">
      <h1 className="display text-3xl">Something went wrong</h1>
      <Link to="/services" className="mt-6 inline-block font-semibold text-brand hover:underline">← Back to Services</Link>
    </div>
  ),
});

function ServicePage() {
  const { slug } = Route.useParams();
  const service = serviceBySlug(slug)!;
  return (
    <div className="container-site pb-16 pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <Link to="/services" className="hover:text-foreground">Services</Link>
        <ChevronRight className="h-4 w-4" />
        <span aria-current="page" className="font-medium text-foreground">{service.name}</span>
      </nav>
      <Link to="/services" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Services
      </Link>
      <div className="mt-4 overflow-visible rounded-xl border bg-card">
        <ServiceOrderPage service={service} />
      </div>
    </div>
  );
}
