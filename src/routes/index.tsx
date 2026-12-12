import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, FileText, GraduationCap, Palette, Wallet, Smartphone, Printer, MessageCircle } from "lucide-react";
import { PHOTOS } from "@/lib/photos";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/business";
import { OpenStatus } from "@/components/site/OpenStatus";
import { HomepagePriceEstimator } from "@/components/site/HomepagePriceEstimator";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead, localBusinessJsonLd, pexelsShare } from "@/lib/seo";
import { CAMPAIGN } from "@/lib/services";
import { useReveal } from "@/hooks/use-reveal";
import { FaqSection } from "@/components/site/FaqSection";
import { HowItWorks } from "@/components/site/HowItWorks";
import { FeatureList } from "@/components/site/FeatureList";
import { useFlowReveal } from "@/hooks/use-flow-reveal";
import { FindUsStrip, RealWorkGallery } from "@/components/site/HomeExtras";
import { StudentPrintShortcut } from "@/components/site/StudentPrintShortcut";
import { HeroPrices, PopularServices, FeaturedProducts } from "@/components/site/HomeHighlights";
import { productsQuery } from "@/lib/products";
import { CustomerReviewWall, homepageReviewsQuery } from "@/components/site/CustomerReviewWall";
import { CampusEssentials } from "@/components/site/CampusEssentials";

export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead('/', 'Bulk Printing, Photocopy & Phone Accessories in Ngara, Nairobi | Ngara Tech Hub', 'Bulk printing and photocopying in Ngara, Nairobi: documents, campaign printing, stickers, bottle labels, business cards, posters and branding — plus phone accessories. Chat on WhatsApp.', pexelsShare(9550363));
    return { ...head, links: [...(head.links ?? []),
      { rel: "preload", as: "image", href: PHOTOS.heroDesktop, type: "image/jpeg", fetchPriority: "high", media: "(min-width: 768px)" },
      { rel: "preload", as: "image", href: PHOTOS.heroMobile, type: "image/jpeg", fetchPriority: "high", media: "(max-width: 767px)" },
    ],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(localBusinessJsonLd) }],
    };
  },
  // Load below-the-fold sections before render so they don't pop in and push the page (CLS).
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(productsQuery),
    context.queryClient.prefetchQuery(homepageReviewsQuery),
  ]),
  component: Index,
  errorComponent: HomeError,
  notFoundComponent: () => <section className="container-site py-16"><h1 className="text-2xl font-bold">Page not found</h1><Button asChild className="mt-4"><Link to="/">Back to home</Link></Button></section>,
});

function HomeError() {
  const router = useRouter();
  return <section className="container-site py-16"><h1 className="text-2xl font-bold">We couldn’t load this page</h1><Button className="mt-4" onClick={() => { void router.invalidate(); }}>Try again</Button><Button asChild variant="outline" className="ml-2"><a href={waLink()}>Contact us on WhatsApp</a></Button></section>;
}

function Index() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const flowRef = useFlowReveal<HTMLDivElement>();
  return (
    <div ref={flowRef}>
      <section className="relative isolate overflow-hidden">
        <picture>
          <source media="(max-width: 767px)" srcSet={PHOTOS.heroMobile} width={1080} height={1350} />
          <img src={PHOTOS.heroDesktop} alt="Commercial printing press stacking freshly printed sheets" fetchPriority="high" decoding="async" width={2400} height={1142} className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        </picture>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-background/88 via-background/70 to-background/55 md:bg-gradient-to-r md:from-background md:via-background/78 md:to-background/20" />
        <div className="container-site flex items-center py-10 sm:py-12 md:min-h-[580px] md:py-14">
        <div className="fade-up w-full max-w-2xl">
          <div className="mb-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full border bg-background/80 px-3 py-2 text-xs font-semibold shadow-sm">
            <OpenStatus className="text-foreground" />
            <span className="text-muted-foreground">· 9:00 AM–7:00 PM · Highlands Plaza, Ngara (Opposite Qwetu)</span>
          </div>
          <p className="eyebrow">Ngara Tech Hub · Ngara, Nairobi</p>
          <h1 className="display mt-3 max-w-2xl text-[2.5rem] leading-[1.05] sm:mt-4 sm:text-5xl md:text-6xl lg:text-7xl">
            Printing &amp; photocopying, made easy<span className="text-brand">.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:mt-6 sm:text-lg">
            From everyday document prints to high-volume jobs, stickers and business branding — get quality printing and photocopying in Ngara, Nairobi. Plus phone accessories for your everyday tech.
          </p>
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <Button asChild size="lg" className="h-12 w-full sm:h-11 sm:w-auto">
              <Link to="/services">Explore Printing <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 w-full bg-background/70 sm:h-11 sm:w-auto">
              <Link to="/shop">Browse Shop &amp; Accessories</Link>
            </Button>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link to="/shop" className="group rounded-2xl border bg-card/95 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Smartphone className="h-5 w-5" /></span><div className="min-w-0"><h2 className="font-extrabold">Phone Accessories</h2><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Chargers, cables, privacy glass &amp; cases</p></div></div>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">Shop accessories <ArrowRight className="h-4 w-4" /></span>
            </Link>
            <Link to="/services" className="group rounded-2xl border bg-card/95 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Printer className="h-5 w-5" /></span><div className="min-w-0"><h2 className="font-extrabold">Print &amp; Document Hub</h2><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Instant printing, binding &amp; bulk rates</p></div></div>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">Order or calculate <ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
          <a href={waLink("Hello Ngara Tech Hub, I’m in a hurry and would like to send a PDF/document for printing. Please confirm the price and collection time.")} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-3 rounded-xl border border-whatsapp/25 bg-whatsapp/5 p-3.5 transition hover:bg-whatsapp/10">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground"><MessageCircle className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold">In a hurry? Send your file on WhatsApp</span><span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">Send your PDF or document to +254 769 705 399, then collect your print at Highlands Plaza.</span></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-whatsapp" />
          </a>
          <HeroPrices />
          <Button asChild variant="link" className="mt-2 h-auto justify-start px-0 text-sm"><Link to="/services">Explore all printing services <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
        </div>
        </div>
      </section>

      <FindUsStrip />
      <HomepagePriceEstimator />
      <StudentPrintShortcut />
      <CampusEssentials />
      <PopularServices />
      <FeaturedProducts products={products} />
      <CustomerReviewWall />
      <RealWorkGallery />

      <section className="flow-reveal border-y bg-surface">
        <div className="container-site py-14 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">Bulk printing &amp; photocopying</p>
            <h2 className="display mt-3 text-[2rem] leading-tight sm:text-4xl md:text-5xl">Big jobs, fair prices, ready fast.</h2>
            <p className="mt-5 text-muted-foreground">
              Affordable high-volume printing and photocopying for university and college students, offices, NGOs and businesses — in black &amp; white or colour, with reliable turnaround.
            </p>
            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
              <Button asChild size="lg" className="h-12 w-full sm:h-11 sm:w-auto">
                <Link to="/services/printing/$slug" params={{ slug: "bulk-printing" }}>Calculate bulk printing <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 w-full sm:h-11 sm:w-auto">
                <a href={waLink("Hello, I'd like a quote for bulk printing.")} target="_blank" rel="noreferrer">Print in Bulk on WhatsApp</a>
              </Button>
            </div>
          </div>
          <FeatureList
            layout="grid"
            items={[
              { text: "Academic notes, assignments and reports", icon: GraduationCap },
              { text: "Manuals and office documents", icon: FileText },
              { text: "Black & white and colour printing", icon: Palette },
              { text: "Affordable rates for high-volume jobs", icon: Wallet },
            ]}
          />
          <p className="mt-5 text-sm font-semibold text-brand">200+ printed pages · Combine multiple documents and copies</p>
        </div>
      </section>

      <section className="flow-reveal border-y bg-surface">
        <div className="container-site py-14 md:py-20">
          <div className="max-w-3xl">
            <p className="eyebrow">For contractors &amp; construction teams</p>
            <h2 className="display mt-3 text-[2rem] leading-tight sm:text-4xl md:text-5xl">Construction printing &amp; document protection.</h2>
            <p className="mt-5 text-muted-foreground">
              Get A3 construction drawings and project documents printed, then protect frequently handled plans and notices with A3, A4 or ID lamination. Useful for contractors, architects, quantity surveyors, engineers and project managers in Nairobi.
            </p>
          </div>
          <div className="mt-6">
            <Button asChild variant="outline"><Link to="/construction-printing-nairobi">Explore construction printing services <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <Link to="/services/printing/$slug" params={{ slug: "a3-printing" }} className="svc-card group overflow-hidden rounded-lg border bg-card">
              <div className="aspect-[16/9] overflow-hidden bg-background">
                <img src={PHOTOS.a3Printing} alt="A3 construction drawing printing" loading="lazy" decoding="async" width={1200} height={675} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold">A3 drawings &amp; site plans</h3>
                <p className="mt-2 text-sm text-muted-foreground">Print architectural drawings, construction plans, charts and project schedules in A3.</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">View A3 printing <ArrowRight className="h-4 w-4" /></span>
              </div>
            </Link>
            <Link to="/services/printing/$slug" params={{ slug: "lamination" }} className="svc-card group overflow-hidden rounded-lg border bg-card">
              <div className="aspect-[16/9] overflow-hidden bg-background">
                <img src={PHOTOS.lamination} alt="Laminated construction and site documents" loading="lazy" decoding="async" width={1200} height={675} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold">Lamination for site documents</h3>
                <p className="mt-2 text-sm text-muted-foreground">Protect site plans, safety notices, inspection checklists, permits and schedules from dust, moisture, stains and everyday handling.</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">View A3, A4 &amp; ID lamination <ArrowRight className="h-4 w-4" /></span>
              </div>
            </Link>
          </div>
          <p className="mt-5 text-sm text-muted-foreground">Need several sets for a project? Open the service options to request a bulk quotation. Printing and lamination are priced separately.</p>
        </div>
      </section>

      <HowItWorks />

      <section className="flow-reveal container-site py-14 md:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">Election &amp; campaign printing</p>
          <h2 className="display mt-3 text-[2rem] leading-tight sm:text-4xl md:text-5xl">Campaign materials that get you noticed.</h2>
          <p className="mt-5 text-muted-foreground">
            Professional printing for candidates, campaign teams, political parties and organizations — from posters and flyers to stickers and branded campaign materials.
          </p>
          <div className="mt-8">
            <Button asChild size="lg" className="btn-lift h-12 w-full sm:h-11 sm:w-auto">
              <Link to="/services">Request a Campaign Quote <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
        <div className="mt-8 sm:mt-12">
          <CampaignGrid />
        </div>
      </section>

      <section className="flow-reveal container-site pb-14 md:pb-20">
        <div className="grid gap-6 border-t pt-10 md:gap-10 md:pt-14 md:grid-cols-[1fr_1.4fr]">
          <h2 className="display text-2xl sm:text-3xl md:text-4xl">Printing, photocopy &amp; phone accessories in Ngara, Nairobi</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Looking for reliable <Link to="/services" className="font-medium text-foreground underline underline-offset-4">printing services in Ngara, Nairobi</Link>? Walk in like you would at a cyber cafe in Ngara for document printing and <Link to="/services/photocopying-ngara" className="font-medium text-foreground underline underline-offset-4">photocopy services in Ngara</Link>, or send your file on WhatsApp and pick it up ready. We specialise in <Link to="/services/bulk-printing-ngara" className="font-medium text-foreground underline underline-offset-4">bulk printing in Ngara</Link> for students and businesses.
            </p>
            <p>
              We handle sticker printing for Nairobi businesses, bottle label printing for brands across Kenya, business cards, posters, flyers, custom branding and <Link to="/services" className="font-medium text-foreground underline underline-offset-4">campaign printing in Nairobi</Link> for the election season. We also stock <Link to="/shop" className="font-medium text-foreground underline underline-offset-4">phone accessories in Ngara</Link> — chargers, earbuds, cases, screen protectors and Oraimo gear.
            </p>
            <p>
              <Link to="/contact" className="font-medium text-foreground underline underline-offset-4">Contact us</Link> for a quote or directions, or <Link to="/about" className="font-medium text-foreground underline underline-offset-4">learn more about us</Link>.
            </p>
          </div>
        </div>
      </section>

      <FaqSection />

      <section className="flow-reveal container-site">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary p-7 text-primary-foreground sm:rounded-lg sm:p-10 md:flex-row md:items-center md:p-14">
          <div>
            <h2 className="display text-3xl md:text-4xl">Need something printed today?</h2>
            <p className="mt-3 max-w-lg opacity-75">Send us your file on WhatsApp and we'll confirm the price and pickup time.</p>
          </div>
          <a href={waLink("Hello, I'd like to print something.")} target="_blank" rel="noreferrer" className="btn-lift inline-flex w-full shrink-0 items-center justify-center gap-2 sm:w-auto rounded-md bg-whatsapp px-6 py-3.5 font-semibold text-whatsapp-foreground hover:opacity-95">
            <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
          </a>
        </div>
      </section>
    </div>
  );
}

function CampaignGrid() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
      {CAMPAIGN.map((s) => (
        <article key={s.name} className="svc-card group flex w-[78%] shrink-0 snap-start flex-col overflow-hidden rounded-lg border bg-card sm:w-auto">
          <div className="aspect-[4/3] overflow-hidden bg-surface">
            <img src={s.img} alt={`${s.alt} — ${s.name} at Ngara Tech Hub, Nairobi`} loading="lazy" decoding="async" width={944} height={704} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <h3 className="font-bold">{s.name}</h3>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{s.desc}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

