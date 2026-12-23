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
    "Bulk document printing in Ngara, Nairobi for tender submissions, procurement packs, business records, reports, manuals, schools, NGOs and offices. Choose black & white or colour and request a quote.",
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
      "Bulk Printing & Tender Document Printing in Nairobi | Ngara Tech Hub",
      "Need bulk printing in Nairobi? Print tender documents, procurement packs, reports, manuals and office records in Ngara. Black & white or colour. Request a quote.",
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
  { title: "University & college students", text: "Bulk printing for tender packs, procurement submissions, reports, proposals, manuals and other institutional documents. Share the required sets and deadline for a confirmed quote.", img: audStudents, alt: "University students studying together with printed notes" },
  { title: "Businesses & offices", text: "Bulk document printing and photocopying in Nairobi for reports, manuals, forms and day-to-day office paperwork.", img: audOffice, alt: "Colleagues reviewing printed office documents" },
  { title: "Corporate clients & NGOs", text: "Bulk printing for NGO programmes, training materials, project reports, procurement packs and organisational records in black & white or colour.", img: audCorporate, alt: "Printed contract being reviewed and signed" },
  { title: "The general public", text: "Anyone in Ngara and the surrounding areas with a big printing or photocopying job — walk in or send your file on WhatsApp.", img: audPublic, alt: "Customer paying at a shop counter" },
];

function BulkPrintingPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-border bg-gradient-to-br from-surface via-background to-brand/5"><div className="container-site relative grid gap-10 py-14 md:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)] md:items-center md:py-24">
        <div className="max-w-2xl"><p className="eyebrow">NGARA TECH HUB · PRINT STUDIO · NAIROBI</p>
        <h1 className="display mt-3 max-w-3xl text-4xl leading-[1.05] md:text-6xl">Bulk Document Printing for Tenders, Offices & Institutions</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
          Need bulk printing in Nairobi? Ngara Tech Hub prints tender submissions, procurement packs, business reports, training manuals, school materials and office documents from digital files. Choose black &amp; white or colour, single- or double-sided output, then confirm your page count, number of sets and finishing before production.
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
        </div></div><div className="relative mx-auto w-full max-w-[520px]"><div className="absolute -inset-5 rounded-[2rem] bg-brand/10 blur-2xl" /><div className="relative overflow-hidden rounded-[1.75rem] border border-border bg-card p-2 shadow-2xl"><img src={bulkImg} alt="Bulk printed and bound document sets ready for collection" loading="eager" decoding="async" width={944} height={704} className="aspect-[5/4] w-full rounded-[1.25rem] object-cover" /><div className="grid grid-cols-3 gap-2 p-3"><div className="rounded-xl bg-surface p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Minimum</p><p className="mt-1 text-lg font-bold">200+</p><p className="text-[10px] text-muted-foreground">printed sides</p></div><div className="rounded-xl bg-surface p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Options</p><p className="mt-1 text-lg font-bold">B&W / Colour</p><p className="text-[10px] text-muted-foreground">single / double</p></div><div className="rounded-xl bg-surface p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Ordering</p><p className="mt-1 text-lg font-bold">Online</p><p className="text-[10px] text-muted-foreground">M-PESA checkout</p></div></div></div></div></div></section>

      <section className="border-y bg-surface">
        <div className="container-site py-14 md:py-20">
          <p className="eyebrow">Bulk printing prices in Ngara</p>
          <h2 className="display mt-3 max-w-3xl text-3xl md:text-4xl">Clear starting rates for larger print jobs.</h2>
          <p className="mt-4 max-w-3xl text-muted-foreground">For bulk jobs of 200 pages or more, choose black &amp; white for everyday notes and office documents, or full colour for charts, presentations and materials where colour matters. Bulk photocopying is available at the same per-page rates.</p>
          <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="grid grid-cols-3 gap-2 border-b bg-muted/60 px-4 py-4 text-xs font-bold uppercase tracking-wide sm:px-6 sm:text-sm"><span>Printed sides</span><span>B&amp;W single</span><span>B&amp;W double</span></div>
            {[[ "200–499", "KSh 4", "KSh 3.50" ],[ "500–999", "KSh 3.50", "KSh 3" ],[ "1,000–2,499", "KSh 3", "KSh 2.50" ],[ "2,500+", "KSh 2.50", "KSh 2.50" ]].map(([qty, single, double]) => <div key={qty} className="grid grid-cols-3 gap-2 border-b border-border/70 px-4 py-4 text-sm transition-colors last:border-0 hover:bg-surface sm:px-6"><span className="font-medium">{qty}</span><span>{single}</span><span>{double}</span></div>)}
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

      <section className="container-site grid gap-10 py-16 md:grid-cols-2 md:items-center md:py-24">
        <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-lg">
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

      <section className="border-y border-border bg-surface">
        <div className="container-site py-16 md:py-20">
          <h2 className="display text-3xl md:text-4xl">Bulk printing for students, offices and organisations</h2>
          <AudienceGrid items={AUDIENCES} />
        </div>
      </section>

      <section className="container-site grid gap-10 py-16 md:grid-cols-2 md:items-center md:py-24">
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
        <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-lg">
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

      <section className="container-site pb-8 pt-4 md:pb-10"><div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 md:p-10"><div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/10 blur-3xl" /><div className="relative max-w-3xl"><p className="eyebrow">LIVE BULK PRINT CALCULATOR</p><h2 className="display mt-3 text-3xl md:text-4xl">Configure your print job, then preview it before checkout.</h2><p className="mt-3 leading-7 text-muted-foreground">Set your page count and copies, choose print sides, colour, paper and binding. Your estimate and document mock-up update as you go. Attach your artwork and continue to Ngara Tech Hub’s secure M-PESA checkout.</p></div></div></section>
      <BulkCalculator service="Bulk Printing" />

      <section className="container-site pb-24 pt-10 md:pb-28">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm md:p-10">
          <h2 className="display text-2xl md:text-3xl">Related services</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Link to="/services/photocopying-ngara" className="group rounded-2xl border border-border bg-background p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-md">
              <h3 className="font-bold group-hover:text-brand">Photocopying in Ngara</h3>
              <p className="mt-1 text-sm text-muted-foreground">Quick, clean copies in single or bulk runs.</p>
            </Link>
            <Link to="/services/printing/$slug" params={{ slug: "lamination" }} className="group rounded-2xl border border-border bg-background p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-md">
              <h3 className="font-bold group-hover:text-brand">Add lamination to your print job</h3>
              <p className="mt-1 text-sm text-muted-foreground">Protect report covers, certificates and A3 plans. ID KES 50 · A4 KES 70 · A3 KES 100.</p>
            </Link>
            <Link to="/services" className="group rounded-2xl border border-border bg-background p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-md">
              <h3 className="font-bold group-hover:text-brand">All printing services</h3>
              <p className="mt-1 text-sm text-muted-foreground">Business cards, posters, stickers, labels and more.</p>
            </Link>
            <Link to="/contact" className="group rounded-2xl border border-border bg-background p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-md">
              <h3 className="font-bold group-hover:text-brand">Contact us</h3>
              <p className="mt-1 text-sm text-muted-foreground">Directions, opening hours and enquiries.</p>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
