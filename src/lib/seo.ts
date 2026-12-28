import { BUSINESS } from "./business";

export const SITE_URL = "https://www.ngaratech.co.ke";

/** Share-sized (1200x630) absolute URL for a Pexels photo already shown on the page. */
export function pexelsShare(pexelsId: number) {
  return `https://images.pexels.com/photos/${pexelsId}/pexels-photo-${pexelsId}.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop`;
}

/** Per-page head: unique title/description, OG/Twitter tags and a self-referencing canonical. */
export function pageHead(path: string, title: string, description: string, image?: string) {
  const url = `${SITE_URL}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:site_name", content: BUSINESS.name },
      { property: "og:locale", content: "en_KE" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(image
        ? [
            { property: "og:image", content: image },
            { name: "twitter:image", content: image },
          ]
        : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

/** Utility and admin pages retain metadata, but must not enter search results. */
export function privatePageHead(path: string, title: string, description: string) {
  const head = pageHead(path, title, description);
  return {
    ...head,
    meta: head.meta.map((meta) =>
      "name" in meta && meta.name === "robots" ? { name: "robots", content: "noindex, follow" } : meta,
    ),
  };
}

/** LocalBusiness JSON-LD — only verified details (name, area, phone, services). */
export const localBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": ["LocalBusiness", "Organization"],
  "@id": `${SITE_URL}/#business`,
  name: BUSINESS.name,
  description:
    "Phone accessories, printing, photocopying, document services, stickers, bottle labels, business cards, posters and branding in Ngara, Nairobi.",
  url: SITE_URL,
  telephone: `+${BUSINESS.whatsapp}`,
  email: BUSINESS.email,
  hasMap: BUSINESS.directions,
  paymentAccepted: BUSINESS.payments.join(", "),
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: `${String(BUSINESS.openHour).padStart(2, "0")}:00`,
    closes: `${String(BUSINESS.closeHour).padStart(2, "0")}:00`,
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "Highlands Plaza, Ground Floor, Opposite Qwetu Parklands",
    addressLocality: "Ngara, Nairobi",
    addressRegion: "Nairobi",
    addressCountry: "KE",
  },
  areaServed: { "@type": "City", name: "Nairobi" },
  knowsAbout: [
    "Printing services",
    "Bulk printing",
    "Photocopying",
    "Document scanning",
    "Document printing",
    "Glossy photo printing",
    "Polaroid-style photo prints",
    "Photo strips and photo collages",
    "Photo mounting",
    "Campaign printing",
    "Sticker printing",
    "Bottle label printing",
    "Business cards",
    "Posters and flyers",
    "Branding",
    "Phone accessories",
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Services",
    itemListElement: [
      "Bulk printing and photocopying",
      "Bulk document scanning",
      "Document printing",
      "Photo printing",
      "Polaroid-style photo prints",
      "Photo mounting",
      "A3 printing",
      "Lamination",
      "Photocopying",
      "Election and campaign printing",
      "Business card printing",
      "Poster and flyer printing",
      "Sticker and label printing",
      "Water bottle label printing",
      "Custom branding",
      "Graphic design",
      "Phone accessories",
    ].map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
  },
};
