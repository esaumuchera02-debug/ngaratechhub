import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck } from "lucide-react";
import photocopyImg from "@/assets/svc-photocopy.jpg";
import documentImg from "@/assets/svc-document.jpg";
import audStudents from "@/assets/aud-copy-students.jpg";
import audOffice from "@/assets/aud-copy-office.jpg";
import audCorporate from "@/assets/aud-copy-corporate.jpg";
import audPublic from "@/assets/aud-copy-public.jpg";
import { AudienceGrid } from "@/components/site/AudienceGrid";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { BUSINESS, waLink } from "@/lib/business";
import { pageHead, SITE_URL } from "@/lib/seo";

const PATH = "/services/photocopying-ngara";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Photocopying Services in Ngara, Nairobi",
  serviceType: "Photocopying",
  description:
    "Professional photocopying services in Ngara, Nairobi — quick, clean document copies in single or bulk runs for students, offices and the general public.",
  areaServed: [
    { "@type": "Place", name: "Ngara, Nairobi" },
    { "@type": "City", name: "Nairobi" },
  ],
  provider: { "@type": "LocalBusiness", "@id": `${SITE_URL}/#business`, name: BUSINESS.name },
  url: `${SITE_URL}${PATH}`,
};

export const Route = createFileRoute("/services/photocopying-ngara")({
  head: () => ({
    ...pageHead(
      PATH,
      "Photocopying Services in Ngara, Nairobi | Ngara Tech Hub",
      "Professional photocopying services in Ngara, Nairobi. Affordable single and bulk document photocopying near Parklands for students, offices and the public. Walk in or WhatsApp us.",
    ),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
  }),
  component: PhotocopyingPage,
});

const INCLUDED = [
  "Single-page and multi-page document copies",
  "Bulk photocopying services for large runs",
  "Black & white and colour copies",
  "Notes, assignments, reports and handouts",
  "ID, certificate and official document copies",
  "Copies made while you wait",
];

const AUDIENCES = [
  { title: "University & college students", text: "Affordable bulk printing and photocopying for notes, assignments, projects and revision materials — priced for a student budget.", img: audStudents, alt: "University students with photocopying lecture notes and study materials, Ngara Nairobi" },
  { title: "Businesses & offices", text: "Bulk document printing and photocopying in Nairobi for reports, manuals, forms and day-to-day office paperwork.", img: audOffice, alt: "Office paperwork and reports for business photocopying in Nairobi" },
  { title: "Corporate clients & NGOs", text: "Reliable high-volume printing and photocopying for trainings, events and programmes, in black & white or colour.", img: audCorporate, alt: "Training and event documents for corporate and NGO photocopying in Nairobi" },
  { title: "The general public", text: "Anyone in Ngara and the surrounding areas with a big printing or photocopying job — walk in or send your file on WhatsApp.", img: audPublic, alt: "Customer collecting documents at a print shop counter in Ngara, Nairobi" },
];

function PhotocopyingPage() {
  return (
    <>
      <section className="container-site pb-12 pt-16 md:pt-24">
        <p className="eyebrow">Printing services · Ngara, Nairobi</p>
        <h1 className="display mt-3 max-w-3xl text-4xl md:text-6xl">Professional Photocopying Services in Ngara, Nairobi</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Looking for a photocopy shop in Ngara, Nairobi? Ngara Tech Hub offers quick, affordable photocopying — from a single page to bulk photocopying services for offices and schools.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <a href={waLink("Hello, I'd like a quote for photocopying.")} target="_blank" rel="noreferrer">
              <WhatsAppIcon className="h-4 w-4" /> Get a Photocopying Quote
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/services">All printing services <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      <section className="container-site grid gap-10 pb-16 md:grid-cols-2 md:items-center">
        <div className="overflow-hidden rounded-lg bg-surface">
          <img
            src={photocopyImg}
            alt="Document being photocopied on an office copier at Ngara Tech Hub, Ngara Nairobi"
            loading="lazy"
            decoding="async"
            width={944}
            height={704}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
        <div>
          <h2 className="display text-3xl md:text-4xl">What's included</h2>
          <p className="mt-4 text-muted-foreground">
            Our photocopying services in Ngara cover everything from one-off copies to high-volume runs. Bring your document in, or send it on WhatsApp and collect your copies when they're ready.
          </p>
          <ul className="mt-6 grid gap-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-center gap-3 rounded-md border bg-card p-4 text-sm font-medium">
                <BadgeCheck className="h-5 w-5 shrink-0 text-brand" /> {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="container-site py-16">
          <h2 className="display text-3xl md:text-4xl">Who we copy for</h2>
          <AudienceGrid items={AUDIENCES} />
        </div>
      </section>

      <section className="container-site grid gap-10 py-16 md:grid-cols-2 md:items-center">
        <div>
          <h2 className="display text-3xl md:text-4xl">Easy to reach, quick to serve</h2>
          <p className="mt-4 text-muted-foreground">
            We're based in {BUSINESS.location} — a convenient photocopy shop for anyone in Ngara, near Parklands, the CBD and the surrounding estates. Most jobs are ready while you wait, and larger runs are turned around quickly.
          </p>
          <p className="mt-4 text-muted-foreground">
            For affordable photocopying in Nairobi, send your document on WhatsApp and we'll confirm the price before we start.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <a href={waLink("Hello, I'd like a quote for photocopying.")} target="_blank" rel="noreferrer">
                <WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </Button>
          </div>
        </div>
        <div className="overflow-hidden rounded-lg bg-surface">
          <img
            src={documentImg}
            alt="Printed and photocopied report documents on a desk at Ngara Tech Hub, Ngara Nairobi"
            loading="lazy"
            decoding="async"
            width={944}
            height={704}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </section>

      <section className="container-site pb-20">
        <div className="rounded-lg border bg-card p-8 md:p-10">
          <h2 className="display text-2xl md:text-3xl">Related services</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Link to="/services/bulk-printing-ngara" className="group rounded-md border bg-background p-5 transition-colors hover:border-brand">
              <h3 className="font-bold group-hover:text-brand">Bulk printing in Ngara</h3>
              <p className="mt-1 text-sm text-muted-foreground">High-volume document printing at affordable rates.</p>
            </Link>
            <Link to="/services" className="group rounded-md border bg-background p-5 transition-colors hover:border-brand">
              <h3 className="font-bold group-hover:text-brand">All printing services</h3>
              <p className="mt-1 text-sm text-muted-foreground">Business cards, posters, stickers, labels and more.</p>
            </Link>
            <Link to="/contact" className="group rounded-md border bg-background p-5 transition-colors hover:border-brand">
              <h3 className="font-bold group-hover:text-brand">Contact us</h3>
              <p className="mt-1 text-sm text-muted-foreground">Directions, opening hours and enquiries.</p>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
