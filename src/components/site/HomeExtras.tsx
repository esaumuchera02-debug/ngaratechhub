import { MapPin, Navigation, ChevronDown, Phone, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import shopfront from "@/assets/shopfront.jpg.asset.json";
import { BUSINESS, waLink } from "@/lib/business";
import { OpenStatus } from "@/components/site/OpenStatus";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import cards from "@/assets/business-cards.png.asset.json";
import labels from "@/assets/bottle-label.png.asset.json";
import merch from "@/assets/branded-merch.png.asset.json";
import phones from "@/assets/phone-accessories.jpg.asset.json";

export function FindUsStrip() {
  const [showMap, setShowMap] = useState(false);
  return (
    <section className="border-y bg-accent/40">
      <div className="container-site flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-background text-brand"><MapPin className="h-5 w-5" /></span>
          <div>
            <p className="font-bold">Highlands Plaza, Ground Floor</p>
            <p className="text-sm text-muted-foreground">Opposite Qwetu Parklands, Ngara, Nairobi</p>
            <p className="mt-1 text-sm"><OpenStatus className="font-semibold text-foreground" /></p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" aria-expanded={showMap} aria-controls="shop-location" onClick={() => setShowMap((open) => !open)}><MapPin /> {showMap ? "Hide map & shop" : "View map & shop"}<ChevronDown className={showMap ? "rotate-180" : ""} /></Button>
          <Button asChild><a href={BUSINESS.directions} target="_blank" rel="noreferrer"><Navigation className="h-4 w-4" /> Get Directions</a></Button>
          <Button asChild variant="outline"><a href={`tel:+${BUSINESS.whatsapp}`}><Phone className="h-4 w-4" /> Call</a></Button>
          <Button asChild variant="outline"><a href={waLink("Hello Ngara Tech Hub, I need assistance.")} target="_blank" rel="noreferrer"><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a></Button>
        </div>
      </div>
      {showMap && <div id="shop-location" className="container-site grid gap-5 pb-7 md:grid-cols-2"><figure><img src={shopfront.url} alt="Ngara Tech Hub shopfront at Highlands Plaza" loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" /><figcaption className="mt-2 text-sm text-muted-foreground">Our shop entrance · Highlands Plaza ground floor</figcaption></figure><iframe title="Find Ngara Tech Hub at Highlands Plaza" src={BUSINESS.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="aspect-[4/3] w-full rounded-lg border" /></div>}
    </section>
  );
}

const WORK = [
  { src: cards.url, alt: "Business cards printed at Ngara Tech Hub", label: "Business cards" },
  { src: labels.url, alt: "Bottle labels printed at Ngara Tech Hub", label: "Bottle labels" },
  { src: merch.url, alt: "Branded printing work from Ngara Tech Hub", label: "Branding" },
  { src: phones.url, alt: "Phone accessories at Ngara Tech Hub", label: "Phone accessories" },
];

export function RealWorkGallery() {
  return (
    <section className="below-fold-content container-site py-14 md:py-20">
      <p className="eyebrow">From our shop</p>
      <h2 className="display mt-2 text-3xl md:text-4xl">Jobs we've done</h2>
      <div className="mt-8 -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain touch-auto px-5 pb-2 md:mx-0 md:px-0 md:grid md:grid-cols-4 md:overflow-visible">
        {WORK.map((w) => (
          <figure key={w.label} className="svc-card w-[75%] shrink-0 snap-start snap-always overflow-hidden rounded-xl border bg-card md:w-auto">
            <img src={w.src} alt={w.alt} loading="lazy" draggable={false} className="aspect-[4/3] w-full object-cover" />
            <figcaption className="px-4 py-3 text-sm font-semibold">{w.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
