import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { BUSINESS, waLink } from "@/lib/business";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { PRINTING, ACCESSORIES } from "@/lib/services";
import { OpenStatus } from "@/components/site/OpenStatus";
import { TrustBadges } from "@/components/site/TrustBadges";
import { pageHead } from "@/lib/seo";
import { MpesaPayment } from "@/components/site/MpesaPayment";
import shopfront from "@/assets/shopfront.jpg.asset.json";

export const Route = createFileRoute("/contact")({
  head: () => ({
    ...pageHead('/contact', 'Contact Ngara Tech Hub — Printing & Phone Accessories in Ngara, Nairobi', 'Contact Ngara Tech Hub in Ngara, Nairobi on WhatsApp or phone +254 769 705 399. Send a printing enquiry or ask about phone accessories.'),
  }),
  component: Contact,
});

function Contact() {\n  const [mapLoaded, setMapLoaded] = useState(false);
  return (
    <section className="container-site pb-10 pt-16 md:pt-24">
      <p className="eyebrow">Contact</p>
      <h1 className="display mt-3 text-5xl md:text-6xl">Contact Ngara Tech Hub.</h1>
      <p className="mt-4 max-w-lg text-lg text-muted-foreground">WhatsApp is the fastest way to reach us — send a message, a photo or your print file.</p>

      <a href={waLink("Hello Ngara Tech Hub!")} target="_blank" rel="noreferrer" className="btn-lift mt-8 inline-flex items-center gap-2 rounded-md bg-whatsapp px-6 py-3.5 font-semibold text-whatsapp-foreground hover:opacity-95">
        <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
      </a>
      <div className="mt-6"><TrustBadges /></div>

      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-8">
          <div>
            <h2 className="display mb-6 text-2xl md:text-3xl">Visit or contact our Ngara shop</h2>
            <div className="space-y-8">
          <Item icon={MapPin} title="Location">{BUSINESS.location}</Item>
          <Item icon={Phone} title="Phone"><a href={`tel:+${BUSINESS.whatsapp}`} className="hover:text-foreground">{BUSINESS.phoneDisplay}</a></Item>
          <Item icon={Mail} title="Email"><a href={`mailto:${BUSINESS.email}`} className="hover:text-foreground">{BUSINESS.email}</a></Item>
          <Item icon={Clock} title="Business hours">
            <OpenStatus className="mb-2 text-sm font-semibold text-foreground" />
            <ul className="space-y-1">
              {BUSINESS.hours.map((h) => (
                <li key={h.days} className="flex justify-between gap-6"><span>{h.days}</span><span>{h.time}</span></li>
              ))}
            </ul>
          </Item>
          <div className="overflow-hidden rounded-lg border">
            <img src={shopfront.url} alt="Ngara Tech Hub shopfront at Highlands Plaza" loading="lazy" className="aspect-[4/3] w-full object-cover" />
            <p className="border-y px-4 py-3 text-sm font-medium">Our shop · Ground floor, opposite Qwetu Parklands</p>
            {mapLoaded ? <iframe title="Map to Ngara Tech Hub" src={BUSINESS.mapEmbed} className="h-72 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /> : <div className="flex min-h-40 flex-col items-center justify-center gap-3 bg-muted/30 p-5 text-center"><p className="text-sm text-muted-foreground">Load the Google Map only if you want the interactive map. Google may receive your IP address when it loads.</p><button type="button" onClick={() => setMapLoaded(true)} className="rounded-lg border bg-card px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Load Google Map</button></div>}
          </div>
          <a href={BUSINESS.directions} target="_blank" rel="noreferrer" className="btn-lift flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 sm:inline-flex sm:w-auto text-sm font-semibold text-primary-foreground">
            <MapPin className="h-4 w-4" /> Get Directions
          </a>
          <MpesaPayment />
            </div>
          </div>
        </div>
        <div className="rounded-lg border p-6 md:p-10">
          <h2 className="text-2xl font-bold tracking-tight">Send an enquiry</h2>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">We usually reply within business hours.</p>
          <EnquiryForm services={[...PRINTING, ...ACCESSORIES].map((s) => s.name)} />
        </div>
      </div>
    </section>
  );
}

function Item({ icon: Icon, title, children }: { icon: typeof MapPin; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground"><Icon className="h-5 w-5" /></div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-bold">{title}</h3>
        <div className="mt-1 text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}
