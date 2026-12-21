import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Copy, FileText, GraduationCap, Layers, Palette } from "lucide-react";
import { PHOTOS } from "@/lib/photos";
const bulkImg = PHOTOS.bulk;
const colourImg = PHOTOS.bulkReports;
const audStudents = PHOTOS.audPrintStudents;
const audOffice = PHOTOS.audPrintOffice;
const audCorporate = PHOTOS.audPrintCorporate;
const audPublic = PHOTOS.audPrintPublic;
import { AudienceGrid } from "@/components/site/AudienceGrid";
import { FeatureList } from "@/components/site/FeatureList";
import { BulkCalculator } from "@/components/site/BulkCalculator";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { BUSINESS, waLink } from "@/lib/business";
import { pageHead, SITE_URL, pexelsShare } from "@/lib/seo";

const PATH = "/services/bulk-printing-ngara";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Bulk Printing Services in Ngara, Nairobi",
  serviceType: "Bulk printing",
  description:
    "Bulk printing in Ngara, Nairobi — high-volume document printing in black & white or colour for students, offices, NGOs and businesses.",
  areaServed: [
    { "@type": "Place", name: "Ngara, Nairobi" },
    { "@type": "City", name: "Nairobi" },
  ],
  provider: { "@type": "LocalBusiness", "@id": `${SITE_URL}/#business`, name: BUSINESS.name },
  url: `${SITE_URL}${PATH}`,
};

export const Route = createFileRoute("/services/bulk-printing-ngara")({
  head: () => ({
    ...pageHead(
      PATH,
      "Bulk Printing Services in Ngara, Nairobi | Ngara Tech Hub",
      "Bulk printing in Ngara, Nairobi. High-volume document printing in black & white or colour for students, offices and businesses. Request a quotation on WhatsApp.",
      pexelsShare(357514),
    ),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
  }),
  component: BulkPrintingPage,
});

const INCLUDED = [
  { text: "Academic notes, assignments, past papers and reports", icon: GraduationCap },
  { text: "Manuals, handouts and training materials", icon: BookOpen },
  { text: "Office documents, forms and letterheads", icon: FileText },
  { text: "Black & white and full-colour bulk printing", icon: Palette },
  { text: "Single-sided or double-sided runs", icon: Copy },
  { text: "Large orders handled in one visit", icon: Layers },
];

const AUDIENCES = [
  { title: "University & college students", text: "Bulk printing and photocopying for notes, assignments, projects and revision materials, with pricing based on quantity and specifications.", img: audStudents, alt: "University students studying together with printed notes" },
  { title: "Businesses & offices", text: "Bulk document printing and photocopying in Nairobi for reports, manuals, forms and day-to-day office paperwork.", img: audOffice, alt: "Colleagues reviewing printed office documents" },
  { title: "Corporate clients & NGOs", text: "High-volume printing and photocopying for trainings, events and programmes, in black & white or colour.", img: audCorporate, alt: "Printed contract being reviewed and signed" },
  { title: "The general public", text: "Anyone in Ngara and the surrounding areas with a big printing or photocopying job — walk in or send your file on WhatsApp.", img: audPublic, alt: "Customer paying at a shop counter" },
];

function BulkPrintingPage() {
  return (
    <>
      <section className="container-site pb-12 pt-16 md:pt-24">
        <p className="eyebrow">Printing services · Ngara, Nairobi</p>
        <h1 className="display mt-3 max-w-3xl text-4xl md:text-6xl">Bulk Printing Services in Ngara, Nairobi</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Need a large document run? Ngara Tech Hub offers bulk printing in Ngara, Nairobi — high-volume document printing in black &amp; white or colour. We confirm specifications, pricing and turnaround before production.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <a href={waLink("Hello, I'd like a quote for bulk printing.")} target="_blank" rel="noreferrer">
              <WhatsAppIcon className="h-4 w-4" /> Get a Bulk Printing Quote
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/services">All printing services <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>


      <section className="border-y bg-surface">
        <div className="container-site py-14 md:py-16">
          <p className="eyebrow">Bulk printing prices in Ngara</p>
          <h2 className="display mt-3 max-w-3xl text-3xl md:text-4xl">Clear starting rates for larger print jobs.</h2>
          <p className="mt-4 max-w-3xl text-muted-foreground">For bulk jobs of 200 pages or more, choose black &amp; white for everyday notes and office documents, or full colour for charts, presentations and materials where colour matters. Bulk photocopying is available at the same per-page rates.</p>
          <div className="mt-8 overflow-hidden rounded-lg border bg-card">
            <div className="grid grid-cols-3 gap-2 border-b bg-muted/40 px-4 py-3 text-xs font-semibold sm:text-sm"><span>Printed sides</span><span>B&amp;W single</span><span>B&amp;W double</span></div>
            {[[ "200–499", "KSh 4", "KSh 3.50" ],[ "500–999", "KSh 3.50", "KSh 3" ],[ "1,000–2,499", "KSh 3", "KSh 2.50" ],[ "2,500+", "KSh 2.50", "KSh 2.50" ]].map(([qty, single, double]) => <div key={qty} className="grid grid-cols-3 gap-2 border-b px-4 py-3 text-sm last:border-0"><span className="font-medium">{qty}</span><span>{single}</span><span>{double}</span></div>)}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border bg-card p-4"><p className="font-semibold">Colour single-sided</p><p className="mt-1 text-xl font-extrabold">From KSh 6</p><p className="text-xs text-muted-foreground">KSh 10 (200–499), KSh 8 (500–999), KSh 6 (1,000+)</p></div>
            <div className="rounded-lg border bg-card p-4"><p className="font-semibold">Colour double-sided</p><p className="mt-1 text-xl font-extrabold">From KSh 5.50</p><p className="text-xs text-muted-foreground">KSh 9 (200–499), KSh 7 (500–999), KSh 5.50 (1,000+)</p></div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Minimum bulk order: 200 printed sides. Rates are per printed side on standard A4 white 80gsm paper. A3, upgraded paper, heavy-coverage colour, binding, lamination and delivery are quoted separately. Double-sided means two printed sides per sheet.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg"><a href={waLink("Hello, I'd like a quote for bulk printing. My job is 200 pages or more. Please confirm the price and turnaround.")} target="_blank" rel="noreferrer"><WhatsAppIcon className="h-4 w-4" /> Get a bulk quote</a></Button>
            <Button asChild size="lg" variant="outline"><Link to="/services/photocopying-ngara">Bulk photocopying details <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          </div>
        </div>
      </section>

      <section className="container-site grid gap-10 pb-16 md:grid-cols-2 md:items-center">
        <div className="overflow-hidden rounded-lg bg-surface">
          <img
            src={bulkImg}
            alt="Binders packed with bulk printed documents"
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
            Our bulk printing service covers colour and black-and-white printing for school, office and business documents. Send your file on WhatsApp or bring it in for a quotation based on quantity and specifications.
          </p>
          <FeatureList items={INCLUDED} />
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="container-site py-16">
          <h2 className="display text-3xl md:text-4xl">Bulk printing for students, offices and organisations</h2>
          <AudienceGrid items={AUDIENCES} />
        </div>
      </section>

      <section className="container-site grid gap-10 py-16 md:grid-cols-2 md:items-center">
        <div>
          <h2 className="display text-3xl md:text-4xl">Choose black &amp; white or full-colour printing</h2>
          <p className="mt-4 text-muted-foreground">
            Choose black &amp; white or full colour based on your charts, photos and presentation needs. We confirm the print specification with you before production.
          </p>
          <p className="mt-4 text-muted-foreground">
            We're based in {BUSINESS.location} — easy to reach from the CBD, Parklands and the surrounding estates. Send your document on WhatsApp and we'll confirm the price before we print.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <a href={waLink("Hello, I'd like a quote for bulk printing.")} target="_blank" rel="noreferrer">
                <WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </Button>
          </div>
        </div>
        <div className="overflow-hidden rounded-lg bg-surface">
          <img
            src={colourImg}
            alt="Bulk printed reports held together with binder clips"
            loading="lazy"
            decoding="async"
            width={944}
            height={704}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </section>

      <section className="container-site pb-8"><div className="max-w-3xl"><h2 className="display text-3xl md:text-4xl">Configure and order your exact print job</h2><p className="mt-3 text-muted-foreground">Choose pages, copies, print type, paper, sides and binding. See your live price, attach your files and continue to secure M-PESA checkout or send the exact specifications on WhatsApp.</p></div></section>
      <BulkCalculator service="Bulk Printing" />

      <section className="container-site pb-20">
        <div className="rounded-lg border bg-card p-8 md:p-10">
          <h2 className="display text-2xl md:text-3xl">Related services</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Link to="/services/photocopying-ngara" className="group rounded-md border bg-background p-5 transition-colors hover:border-brand">
              <h3 className="font-bold group-hover:text-brand">Photocopying in Ngara</h3>
              <p className="mt-1 text-sm text-muted-foreground">Quick, clean copies in single or bulk runs.</p>
            </Link>
            <Link to="/services/printing/$slug" params={{ slug: "lamination" }} className="group rounded-md border bg-background p-5 transition-colors hover:border-brand">
              <h3 className="font-bold group-hover:text-brand">Add lamination to your print job</h3>
              <p className="mt-1 text-sm text-muted-foreground">Protect report covers, certificates and A3 plans. ID KES 50 · A4 KES 70 · A3 KES 100.</p>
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
