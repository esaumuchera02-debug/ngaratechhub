import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, FileText, GraduationCap, MapPin, MessageCircle, Palette, Wallet, Zap, Smile } from "lucide-react";
import hero from "@/assets/hero.jpg";
import printing from "@/assets/printing.jpg";
import accessories from "@/assets/accessories.jpg";
import shopfront from "@/assets/shopfront.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { BUSINESS, waLink } from "@/lib/business";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead, localBusinessJsonLd } from "@/lib/seo";
import { CAMPAIGN } from "@/lib/services";
import { useReveal } from "@/hooks/use-reveal";
import { HowItWorks } from "@/components/site/HowItWorks";
import { FeatureList } from "@/components/site/FeatureList";
import { useFlowReveal } from "@/hooks/use-flow-reveal";
import { useOnceReveal } from "@/hooks/use-once-reveal";

export const Route = createFileRoute("/")({
  head: () => ({
    ...pageHead('/', 'Bulk Printing, Photocopy & Phone Accessories in Ngara, Nairobi | Ngara Tech Hub', 'Bulk printing and photocopying in Ngara, Nairobi: documents, campaign printing, stickers, bottle labels, business cards, posters and branding — plus phone accessories. Chat on WhatsApp.'),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(localBusinessJsonLd) }],
  }),
  component: Index,
});

const TRUST = [
  { icon: BadgeCheck, title: "Quality Products", text: "Accessories and print materials we stand behind." },
  { icon: Wallet, title: "Affordable Pricing", text: "Fair prices for students, families and businesses." },
  { icon: Zap, title: "Fast Service", text: "Most printing jobs ready while you wait." },
  { icon: Smile, title: "Customer Satisfaction", text: "Friendly help before, during and after every order." },
];

function Index() {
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
        <img src={hero} alt="Phone accessories, business cards, flyers and sticker printing at Ngara Tech Hub, Ngara Nairobi" fetchPriority="high" decoding="async" width={1600} height={1104} className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-background/90 via-background/80 to-background/70 md:bg-gradient-to-r md:from-background md:via-background/85 md:to-background/10" />
        <div className="container-site flex min-h-[560px] items-center py-20 md:min-h-[640px]">
        <div className="fade-up max-w-2xl">
          <p className="eyebrow">Ngara · Nairobi</p>
          <h1 className="display mt-4 text-5xl md:text-6xl lg:text-7xl">
            Your Everyday Tech &amp; Printing Partner<span className="text-brand">.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            From quality phone accessories to professional printing solutions, we make your everyday needs easier, faster, and more affordable.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/services">Explore Our Services <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/shop">Shop Accessories</Link>
            </Button>
          </div>
        </div>
        </div>
      </section>

      <section className="border-y bg-surface">
        <div ref={trustRef} className="container-site grid grid-cols-2 divide-x divide-y md:grid-cols-4 md:divide-y-0">
          {TRUST.map((t) => (
            <div key={t.title} className="trust-card group p-6 md:p-8">
              <span className="trust-chip grid h-11 w-11 place-items-center rounded-lg bg-accent text-brand">
                <t.icon className="h-5 w-5" />
              </span>
              <div className="mt-4 flex items-center gap-2">
                <h3 className="trust-title font-bold">{t.title}</h3>
                <ArrowRight className="trust-arrow ml-auto h-4 w-4 shrink-0 text-brand" />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.text}</p>
            </div>
          ))}
        </div>
      </section>

      <HowItWorks />

      <section className="flow-reveal container-site py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">What we do</p>
          <h2 className="display mt-3 text-4xl md:text-5xl">Two essentials. One trusted shop.</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <Feature img={printing} title="Printing & Branding" text="Documents, business cards, posters, stickers, bottle labels and design — done right, done fast." to="/services" cta="See printing services" />
          <Feature img={accessories} title="Phone Accessories" text="Chargers, earbuds, cases, screen protectors, cables and genuine Oraimo gear." to="/shop" cta="Browse the shop" />
        </div>
      </section>

      <section className="flow-reveal border-y bg-surface">
        <div className="container-site py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">Bulk printing &amp; photocopying</p>
            <h2 className="display mt-3 text-4xl md:text-5xl">Big jobs, fair prices, ready fast.</h2>
            <p className="mt-5 text-muted-foreground">
              Affordable high-volume printing and photocopying for university and college students, offices, NGOs and businesses — in black &amp; white or colour, with reliable turnaround.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/services/bulk-printing-ngara">Bulk Printing in Ngara <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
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
        </div>
      </section>

      <section className="flow-reveal container-site py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">Election &amp; campaign printing</p>
          <h2 className="display mt-3 text-4xl md:text-5xl">Campaign materials that get you noticed.</h2>
          <p className="mt-5 text-muted-foreground">
            Professional printing for candidates, campaign teams, political parties and organizations — from posters and flyers to stickers and branded campaign materials.
          </p>
          <div className="mt-8">
            <Button asChild size="lg" className="btn-lift">
              <Link to="/services">Request a Campaign Quote <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
        <div className="mt-12">
          <CampaignGrid />
        </div>
      </section>

      <section className="flow-reveal container-site pb-20">
        <div className="grid gap-10 border-t pt-14 md:grid-cols-[1fr_1.4fr]">
          <h2 className="display text-3xl md:text-4xl">Printing, photocopy &amp; phone accessories in Ngara, Nairobi</h2>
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


      <section className="flow-reveal container-site">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="eyebrow">Our shopfront</p>
            <h2 className="display mt-3 text-3xl md:text-4xl">Walk in, or send your file ahead.</h2>
            <p className="mt-5 text-lg text-muted-foreground">
              That's our door in Ngara. Bring a memory card, a stack of pages or an empty phone —
              printing, photocopying and phone accessories, sorted in one visit.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Accessories", "Prints", "Photocopy", "Cyber services"].map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-border bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=Ngara,+Nairobi,+Kenya"
                target="_blank"
                rel="noreferrer"
                className="btn-lift inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
              >
                <MapPin className="h-4 w-4" /> Get Directions
              </a>
              <a
                href={waLink("Hello Ngara Tech Hub, I'd like to ask about your services.")}
                target="_blank"
                rel="noreferrer"
                className="btn-lift inline-flex items-center gap-2 rounded-md border border-border px-5 py-3 text-sm font-semibold"
              >
                <MessageCircle className="h-4 w-4 text-brand" /> Chat on WhatsApp
              </a>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              {BUSINESS.location} · {BUSINESS.phoneDisplay}
            </p>
          </div>
          <figure>
            <img
              src={shopfront.url}
              alt="The Ngara Tech Hub Cyber shopfront in Ngara, Nairobi — accessories, prints and photocopy"
              loading="lazy"
              width={1440}
              height={1920}
              className="aspect-square w-full rounded-lg object-cover object-[50%_25%]"
            />
            <figcaption className="mt-3 text-sm text-muted-foreground">
              Our shop in Ngara — open for walk-in printing, photocopying and phone accessories.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="flow-reveal container-site">
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-primary p-10 text-primary-foreground md:flex-row md:items-center md:p-14">
          <div>
            <h2 className="display text-3xl md:text-4xl">Need something printed today?</h2>
            <p className="mt-3 max-w-lg opacity-75">Send us your file on WhatsApp and we'll confirm the price and pickup time.</p>
          </div>
          <a href={waLink("Hello, I'd like to print something.")} target="_blank" rel="noreferrer" className="btn-lift inline-flex shrink-0 items-center gap-2 rounded-md bg-whatsapp px-6 py-3.5 font-semibold text-whatsapp-foreground hover:opacity-95">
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
    <div ref={ref} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {CAMPAIGN.map((s) => (
        <article key={s.name} className="svc-card group flex flex-col overflow-hidden rounded-lg border bg-card">
          <div className="aspect-[4/3] overflow-hidden bg-surface">
            <img src={s.img} alt={`${s.alt} — ${s.name} at Ngara Tech Hub, Nairobi`} loading="lazy" decoding="async" width={944} height={704} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-1 flex-col p-6">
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
      <h3 className="mt-6 text-2xl font-bold tracking-tight">{title}</h3>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
        {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
