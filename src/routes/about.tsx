import { createFileRoute } from "@tanstack/react-router";
import { MapPin, MessageCircle } from "lucide-react";
import printingAsset from "@/assets/branded-merch.png.asset.json";
import accessoriesAsset from "@/assets/phone-accessories.jpg.asset.json";
const printing = printingAsset.url;
const accessories = accessoriesAsset.url;
import shopfront from "@/assets/shopfront.jpg.asset.json";
import { pageHead, localBusinessJsonLd } from "@/lib/seo";
import { BUSINESS, waLink } from "@/lib/business";
import { useFlowReveal } from "@/hooks/use-flow-reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    ...pageHead('/about', 'About Us — Ngara Tech Hub, Printing & Accessories Shop in Ngara, Nairobi', 'Learn about Ngara Tech Hub, a local Ngara, Nairobi business offering reliable printing, photocopying, branding and quality phone accessories.'),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(localBusinessJsonLd) }],
  }),
  component: About,
});

const VALUES = [
  { t: "Accessibility", d: "Technology and print should be within reach of everyone — students, families and growing businesses." },
  { t: "Reliability", d: "We keep our word on quality, timelines and pricing so you can plan with confidence." },
  { t: "Craft", d: "Every print is checked, every accessory chosen with care. Details matter." },
  { t: "Community", d: "We're proudly part of Ngara, and we serve our neighbours like family." },
];

function About() {
  const flowRef = useFlowReveal<HTMLDivElement>();
  return (
    <div ref={flowRef}>
      <section className="container-site grid gap-12 pb-16 pt-16 md:pt-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">About us</p>
          <h1 className="display mt-3 text-5xl md:text-6xl">Practical tech. Reliable print. Right here in Ngara.</h1>
        </div>
        <div className="space-y-5 text-lg text-muted-foreground lg:pt-12">
          <p>Ngara Tech Hub is a neighbourhood shop built around two things people need every day: phone accessories that work, and printing that looks professional.</p>
          <p>We started with a simple idea — that getting a reliable charger, a protective case or a stack of business cards shouldn't mean crossing town or overpaying. So we brought it all under one roof, with honest advice and quick turnaround.</p>
        </div>
      </section>

      <section className="flow-reveal container-site">
        <div className="max-w-2xl">
          <p className="eyebrow">Our shopfront</p>
          <h2 className="display mt-3 text-3xl md:text-4xl">Come and see us in Ngara.</h2>
          <p className="mt-5 text-lg text-muted-foreground">
            That's our door on the ground. Walk in with a memory card, a stack of pages or an
            empty phone — we'll sort out the printing, the photocopying and the accessories in
            one visit.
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
              href={BUSINESS.directions}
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
        <figure className="mt-12">
          <img
            src={shopfront.url}
            alt="The Ngara Tech Hub Cyber shopfront in Ngara, Nairobi — accessories, prints and photocopy"
            loading="lazy"
            width={1440}
            height={720}
            className="aspect-[4/3] w-full rounded-lg object-cover object-[50%_48%] sm:aspect-[2/1] sm:object-[50%_33%]"
          />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Our shop in Ngara — open for walk-in printing, photocopying and phone accessories.
          </figcaption>
        </figure>
      </section>

      <section className="flow-reveal container-site py-24">
        <p className="eyebrow">What we value</p>
        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <div key={v.t} className="border-t pt-6">
              <span className="text-sm font-bold text-brand">0{i + 1}</span>
              <h3 className="mt-3 text-xl font-bold">{v.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flow-reveal container-site">
        <p className="eyebrow">Our space</p>
        <h2 className="display mt-3 text-3xl md:text-4xl">Where the work happens.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <img src={printing} alt="Branded printing work from Ngara Tech Hub, Ngara Nairobi" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-lg object-cover" />
          <img src={accessories} alt="Phone chargers, earbuds and cases on display at Ngara Tech Hub" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-lg object-cover" />
        </div>
      </section>
    </div>
  );
}
