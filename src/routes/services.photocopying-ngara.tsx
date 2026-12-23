import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, BookOpen, Clock, Copy, FileText, Layers, Palette } from "lucide-react";
import { PHOTOS } from "@/lib/photos";
const photocopyImg = PHOTOS.photocopy;
const documentImg = PHOTOS.copyPages;
const audStudents = PHOTOS.audCopyStudents;
const audOffice = PHOTOS.audCopyOffice;
const audCorporate = PHOTOS.audCopyCorporate;
const audPublic = PHOTOS.audCopyPublic;
import { AudienceGrid } from "@/components/site/AudienceGrid";
import { FeatureList } from "@/components/site/FeatureList";
import { BulkCalculator } from "@/components/site/BulkCalculator";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { BUSINESS, waLink } from "@/lib/business";
import { pageHead, SITE_URL, pexelsShare } from "@/lib/seo";

const PATH = "/services/photocopying-ngara";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Bulk Document Photocopying in Ngara, Nairobi",
  serviceType: "Photocopying",
  description:
    "Document photocopying in Ngara, Nairobi for tender packs, procurement records, office files, registers, reports, academic materials and everyday documents. Single and bulk runs.",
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
      "Bulk Document Photocopying in Nairobi | Ngara Tech Hub",
      "Need bulk photocopying in Nairobi? Copy tender documents, procurement files, office records, registers, reports and academic materials at Ngara Tech Hub. Request a quote.",
      pexelsShare(9301887),
    ),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
  }),
  component: PhotocopyingPage,
});

const INCLUDED = [
  { text: "Single-page and multi-page document copies", icon: Copy },
  { text: "Bulk photocopying services for large runs", icon: Layers },
  { text: "Black & white and colour copies", icon: Palette },
  { text: "Notes, assignments, reports and handouts", icon: BookOpen },
  { text: "ID, certificate and official document copies", icon: BadgeCheck },
  { text: "Copies made while you wait", icon: Clock },
];

const AUDIENCES = [
  { title: "University & college students", text: "Photocopy tender documents, procurement records, reports, contracts, registers and other large document sets from paper originals.", img: audStudents, alt: "Student working through notes in a library" },
  { title: "Businesses & offices", text: "Bulk document printing and photocopying in Nairobi for reports, manuals, forms and day-to-day office paperwork.", img: audOffice, alt: "Office worker making copies on a photocopier" },
  { title: "Corporate clients & NGOs", text: "Bulk copies of training materials, procurement records, project reports, forms and organisational paperwork.", img: audCorporate, alt: "Team planning over printed documents" },
  { title: "The general public", text: "Anyone in Ngara and the surrounding areas with a big printing or photocopying job — walk in or send your file on WhatsApp.", img: audPublic, alt: "Two people collecting copies at a photocopier" },
];

function PhotocopyingPage() {
  return (
    <>
      <section className="container-site pb-12 pt-16 md:pt-24">
        <p className="eyebrow">Printing services · Ngara, Nairobi</p>
        <h1 className="display mt-3 max-w-3xl text-4xl md:text-6xl">Photocopying Services in Ngara, Nairobi</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Looking for bulk photocopying in Nairobi? Ngara Tech Hub handles paper originals for tender submissions, procurement files, office records, contracts, registers, reports, school materials and large document sets. Choose the quantity and specifications, then confirm the final price before copying.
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

      <BulkCalculator service="Bulk Photocopying" />

      <section className="container-site grid gap-10 pb-16 md:grid-cols-2 md:items-center">
        <div className="overflow-hidden rounded-lg bg-surface">
          <img
            src={photocopyImg}
            alt="Document being placed on a photocopier"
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
          <FeatureList items={INCLUDED} />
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
            We're based in {BUSINESS.location} — a convenient photocopy shop for anyone in Ngara, near Parklands, the CBD and the surrounding estates. Ask us to confirm the collection time for your job.
          </p>
          <p className="mt-4 text-muted-foreground">
            For photocopying in Nairobi, send your document on WhatsApp and we will confirm the price before we start.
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
            alt="Printed report pages held in hand"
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
              <p className="mt-1 text-sm text-muted-foreground">High-volume document printing with quotations based on quantity and specifications.</p>
            </Link>
            <Link to="/services/printing/$slug" params={{ slug: "lamination" }} className="group rounded-md border bg-background p-5 transition-colors hover:border-brand">
              <h3 className="font-bold group-hover:text-brand">Laminate your copies</h3>
              <p className="mt-1 text-sm text-muted-foreground">Protect IDs, certificates and documents. ID KES 50 · A4 KES 70 · A3 KES 100.</p>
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
