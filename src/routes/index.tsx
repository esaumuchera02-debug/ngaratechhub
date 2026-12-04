import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, MapPin, FileText, GraduationCap, Palette, Wallet, Zap } from "lucide-react";
import { PHOTOS } from "@/lib/photos";
import printingAsset from "@/assets/branded-merch.png.asset.json";
const printing = printingAsset.url;
import accessoriesAsset from "@/assets/phone-accessories.jpg.asset.json";
const accessories = accessoriesAsset.url;
import { Button } from "@/components/ui/button";
import { BUSINESS, waLink } from "@/lib/business";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead, localBusinessJsonLd, pexelsShare } from "@/lib/seo";
import { CAMPAIGN } from "@/lib/services";
import { useReveal } from "@/hooks/use-reveal";
import { FaqSection } from "@/components/site/FaqSection";
import { HowItWorks } from "@/components/site/HowItWorks";
import { FeatureList } from "@/components/site/FeatureList";
import { useFlowReveal } from "@/hooks/use-flow-reveal";
import { FindUsStrip, RealWorkGallery } from "@/components/site/HomeExtras";
import { useOnceReveal } from "@/hooks/use-once-reveal";
import { StudentPrintShortcut } from "@/components/site/StudentPrintShortcut";
import { HeroPrices, PopularServices, FeaturedProducts } from "@/components/site/HomeHighlights";
import { productsQuery } from "@/lib/products";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    ...pageHead('/', 'Bulk Printing, Photocopy & Phone Accessories in Ngara, Nairobi | Ngara Tech Hub', 'Bulk printing and photocopying in Ngara, Nairobi: documents, campaign printing, stickers, bottle labels, business cards, posters and branding — plus phone accessories. Chat on WhatsApp.', pexelsShare(9550363)),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(localBusinessJsonLd) }],
  }),
  component: Index,
  errorComponent: HomeError,
  notFoundComponent: () => <section className="container-site py-16"><h1 className="text-2xl font-bold">Page not found</h1><Button asChild className="mt-4"><Link to="/">Back to home</Link></Button></section>,
});

const TRUST = [
  { icon: MapPin, title: "Opposite Qwetu Parklands", text: "Highlands Plaza · Ground Floor, Ngara." },
  { icon: Clock, title: "Open daily, 9am–7pm", text: "Visit us any day of the week." },
  { icon: Zap, title: "Small prints, while you wait", text: "Most small walk-in printing jobs ready while you wait." },
  { icon: Wallet, title: `M-PESA Till ${BUSINESS.mpesaTill}`, text: `${BUSINESS.payments.join(" · ")} accepted.` },
];

function HomeError() {
  const router = useRouter();
  return <section className="container-site py-16"><h1 className="text-2xl font-bold">We couldn’t load this page</h1><Button className="mt-4" onClick={() => { void router.invalidate(); }}>Try again</Button><Button asChild variant="outline" className="ml-2"><a href={waLink()}>Contact us on WhatsApp</a></Button></section>;
}

function Index() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const flowRef = useFlowReveal<HTMLDivElement>();
  const trustRef = useOnceReveal<HTMLDivElement>({
    selector: ".trust-card",
    containerClass: "trust-on",
    step: 90,
    maxSteps: 3,
    rootMargin: "0px 0px -40px 0px",
    threshold: 0.15,
  });
  return (
    <div ref={flowRef}>
      <section className="relative isolate overflow-hidden">
        <picture>
          <source media="(max-width: 767px)" srcSet={PHOTOS.heroMobile} width={1080} height={1350} />
          <img src={PHOTOS.heroDesktop} alt="Commercial printing press stacking freshly printed sheets" fetchPriority="high" decoding="async" width={2400} height={1142} className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        </picture>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-background/90 via-background/80 to-background/70 md:bg-gradient-to-r md:from-background md:via-background/85 md:to-background/10" />
        <div className="container-site flex items-center py-10 sm:py-12 md:min-h-[580px] md:py-14">
        <div className="fade-up w-full max-w-2xl">
          <p className="eyebrow">Ngara · Nairobi</p>
          <h1 className="display mt-3 text-[2.5rem] leading-[1.05] sm:mt-4 sm:text-5xl md:text-6xl lg:text-7xl">
            Ngara Tech Hub<span className="text-brand">.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base text-muted-foreground sm:mt-6 sm:text-lg">
            Professional printing, photocopying and phone accessories in Ngara. For your assignments, your business and your everyday tech.
          </p>
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <Button asChild size="lg" className="h-12 w-full sm:h-11 sm:w-auto">
              <Link to="/services">Explore Our Services <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 w-full bg-background/70 sm:h-11 sm:w-auto">
              <Link to="/shop">Shop Accessories</Link>
            </Button>
          </div>
          <HeroPrices />
          <Button asChild variant="link" className="mt-3 h-auto justify-start whitespace-normal px-0 text-sm"><a href={waLink("Hello, I'd like to send a file for printing. Please confirm the price and pickup time.")} target="_blank" rel="noreferrer"><WhatsAppIcon className="h-4 w-4 shrink-0" /> Send your file on WhatsApp</a></Button>
        </div>
        </div>
      </section>

      <section className="border-y bg-surface">
        <h2 className="sr-only">Why choose Ngara Tech Hub</h2>
        <div ref={trustRef} className="container-site grid grid-cols-1 divide-y py-2 sm:grid-cols-2 sm:divide-x sm:py-0 md:grid-cols-4 md:divide-y-0">
          {TRUST.map((t) => (
            <div key={t.title} className="trust-card group grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 px-1 py-5 sm:block sm:p-6 md:p-8">
              <span className="trust-chip grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent text-brand">
                <t.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 sm:mt-4">
                  <h3 className="trust-title font-bold">{t.title}</h3>
                  <ArrowRight className="trust-arrow ml-auto hidden h-4 w-4 shrink-0 text-brand sm:block" />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <PopularServices />
      <FeaturedProducts products={products} />
      <RealWorkGallery />

      <section className="flow-reveal container-site py-12 md:py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">What we do</p>
          <h2 className="display mt-3 text-[2rem] leading-tight sm:text-4xl md:text-5xl">Two essentials. One trusted shop.</h2>
        </div>
        <div className="mt-8 grid gap-10 sm:mt-12 md:grid-cols-2 md:gap-6">
          <Feature img={printing} title="Printing & Branding" text="Documents, business cards, posters, stickers, bottle labels and design — done right, done fast." to="/services" cta="See printing services" />
          <Feature img={accessories} title="Phone Accessories" text="Chargers, earbuds, cases, screen protectors, cables and genuine Oraimo gear." to="/shop" cta="Browse the shop" />
        </div>
      </section>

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

      <StudentPrintShortcut />
      <HowItWorks />
      <FindUsStrip />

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

function Feature({ img, title, text, to, cta }: { img: string; title: string; text: string; to: "/services" | "/shop"; cta: string }) {
  return (
    <Link to={to} className="group block">
      <div className="overflow-hidden rounded-lg bg-surface">
        <img src={img} alt={`${title} at Ngara Tech Hub, Nairobi`} loading="lazy" decoding="async" width={1200} height={912} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
      </div>
      <h3 className="mt-5 text-xl font-bold sm:mt-6 sm:text-2xl tracking-tight">{title}</h3>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
        {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
