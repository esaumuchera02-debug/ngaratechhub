import {
  FileText, Copy, IdCard, Image, Sticker, Droplets, Palette, PenTool,
  Plug, Headphones, Smartphone, Shield, Cable, BatteryCharging, Package,
  Layers, Megaphone, Newspaper, Flag,
  type LucideIcon,
} from "lucide-react";

export type Service = { name: string; desc: string; icon: LucideIcon };

export const PRINTING: Service[] = [
  { name: "Bulk Printing & Photocopying", desc: "High-volume document printing and photocopying in black & white or colour — notes, assignments, reports, manuals and office documents at affordable rates.", icon: Layers },
  { name: "Document Printing", desc: "Crisp black & white and colour prints for school, office and personal documents.", icon: FileText },
  { name: "Photocopying", desc: "Quick, clean copies in single or bulk runs while you wait.", icon: Copy },
  { name: "Business Cards", desc: "Sharp, professional cards on quality card stock that leave a lasting impression.", icon: IdCard },
  { name: "Posters & Flyers", desc: "Eye-catching posters and flyers for events, promotions and announcements.", icon: Image },
  { name: "Stickers & Labels", desc: "Custom-cut stickers and product labels in any shape and size.", icon: Sticker },
  { name: "Water Bottle Labels", desc: "Durable, water-resistant labels that make your bottled product stand out.", icon: Droplets },
  { name: "Custom Branding", desc: "Branded materials that keep your business consistent and recognisable.", icon: Palette },
  { name: "Graphic Design", desc: "Logos, layouts and print-ready artwork designed for your brand.", icon: PenTool },
];

import campaignPostersImg from "@/assets/svc-campaign-posters.jpg";
import campaignFlyersImg from "@/assets/svc-campaign-flyers.jpg";
import campaignStickersImg from "@/assets/svc-campaign-stickers.jpg";
import campaignPromoImg from "@/assets/svc-campaign-promo.jpg";

export type CampaignService = Service & { img: string; alt: string };

export const CAMPAIGN: CampaignService[] = [
  { name: "Campaign Posters", desc: "Bold, high-impact posters for candidates, parties and campaign teams.", icon: Megaphone, img: campaignPostersImg, alt: "Stack of freshly printed campaign posters on a print shop counter" },
  { name: "Candidate Flyers & Brochures", desc: "Clear, professional flyers and brochures that carry your message door to door.", icon: Newspaper, img: campaignFlyersImg, alt: "Printed campaign flyers and folded brochures arranged on a desk" },
  { name: "Campaign Stickers & Branded Materials", desc: "Stickers and branded campaign materials in any quantity.", icon: Sticker, img: campaignStickersImg, alt: "Sheets of printed campaign stickers and branded badges" },
  { name: "Party & Candidate Promotional Materials", desc: "Print support for parties, candidates and organizations throughout the election period.", icon: Flag, img: campaignPromoImg, alt: "Printed promotional materials, badges and branded pens on a table" },
];

export const ACCESSORIES: Service[] = [
  { name: "Phone Chargers", desc: "Reliable fast chargers for Android and iPhone.", icon: Plug },
  { name: "Earbuds & Earphones", desc: "Wired and wireless audio for every budget.", icon: Headphones },
  { name: "Screen Protectors", desc: "Tempered glass fitted for popular phone models.", icon: Shield },
  { name: "Phone Cases", desc: "Protective and stylish cases for many models.", icon: Smartphone },
  { name: "Charging Cables", desc: "USB-C, Lightning and Micro-USB cables built to last.", icon: Cable },
  { name: "Oraimo Accessories", desc: "Genuine Oraimo chargers, power banks and audio.", icon: BatteryCharging },
  { name: "Other Mobile Accessories", desc: "Holders, memory cards, adapters and more.", icon: Package },
];

import bulkImg from "@/assets/svc-bulk.jpg";
import photocopyImg from "@/assets/svc-photocopy.jpg";
import bulkCopyImg from "@/assets/aud-copy-office.jpg";
import colourImg from "@/assets/svc-colour.jpg";
import documentImg from "@/assets/svc-document.jpg";
import stickersAsset from "@/assets/bottle-label.png.asset.json";
const stickersImg = stickersAsset.url;
import cardsAsset from "@/assets/business-cards.png.asset.json";
const cardsImg = cardsAsset.url;
import postersImg from "@/assets/svc-posters.jpg";
import brochuresImg from "@/assets/svc-brochures.jpg";
import campaignImg from "@/assets/svc-campaign.jpg";
import corporateImg from "@/assets/svc-corporate.jpg";
import accessoriesImg from "@/assets/accessories.jpg";
import envelopesImg from "@/assets/svc-envelopes.jpg";
import certificatesImg from "@/assets/svc-certificates.jpg";
import letterheadsImg from "@/assets/svc-letterheads.jpg";

export type ShowcaseService = { name: string; desc: string; img: string; alt: string; cta: "quote" | "whatsapp" };

export const SHOWCASE: ShowcaseService[] = [
  { name: "Bulk Printing", desc: "High-volume printing for notes, assignments, reports and office documents at affordable rates.", img: bulkImg, alt: "Stacks of bulk printed documents beside a printer", cta: "quote" },
  { name: "Bulk Photocopying", desc: "Large photocopy runs of notes, past papers, handouts and forms — affordable and handled in one visit.", img: bulkCopyImg, alt: "Office staff collecting a large photocopying job", cta: "quote" },
  { name: "Photocopying", desc: "Quick, clean copies in single or bulk runs while you wait.", img: photocopyImg, alt: "Document being photocopied on an office copier", cta: "quote" },
  { name: "Document Printing", desc: "Crisp black & white and colour prints for school, office and personal documents.", img: documentImg, alt: "Printed report document on a desk", cta: "quote" },
  { name: "Photo Printing", desc: "Sharp, vibrant prints of your photos — portraits, family pictures and event memories.", img: colourImg, alt: "Full-colour photo prints and ink cartridges", cta: "quote" },
  { name: "Business Cards", desc: "Sharp, professional cards on quality card stock.", img: cardsImg, alt: "Two printed business cards being exchanged", cta: "quote" },
  { name: "Envelopes", desc: "Branded envelopes printed with your logo and address.", img: envelopesImg, alt: "Printed branded envelopes in different sizes", cta: "quote" },
  { name: "Certificates", desc: "Certificates for schools, workshops, events and awards.", img: certificatesImg, alt: "Printed award certificates with gold border and seal", cta: "quote" },
  { name: "Letterheads", desc: "Professional letterheads that make every letter look official.", img: letterheadsImg, alt: "Printed company letterheads with a matching envelope", cta: "quote" },
  { name: "Stickers & Product Labels", desc: "Custom-cut stickers and product and bottle labels in any shape and size.", img: stickersImg, alt: "Custom printed label on a water bottle", cta: "quote" },
  { name: "Posters & Flyers", desc: "Eye-catching posters and flyers for events, promotions and announcements.", img: postersImg, alt: "Printed posters and flyers on a print shop counter", cta: "quote" },
  { name: "Brochures", desc: "Clear, professional folded brochures that carry your message.", img: brochuresImg, alt: "Tri-fold printed brochures", cta: "quote" },
  { name: "Election & Campaign Printing", desc: "Posters, flyers, stickers and branded materials for candidates and campaign teams.", img: campaignImg, alt: "Stacks of campaign posters and stickers", cta: "quote" },
  { name: "Corporate Printing & Branding", desc: "Branded materials that keep your business consistent and recognisable.", img: corporateImg, alt: "Corporate branded stationery set", cta: "quote" },
  { name: "Phone Accessories", desc: "Chargers, earbuds, cases, screen protectors, cables and genuine Oraimo gear.", img: accessoriesImg, alt: "Phone accessories including chargers and earbuds", cta: "whatsapp" },
];

/** Shareable URL slug for each showcase service: /services/printing/<slug>. */
export const SERVICE_SLUGS: Record<string, string> = {
  "Bulk Printing": "bulk-printing",
  "Bulk Photocopying": "bulk-photocopying",
  "Photocopying": "photocopying",
  "Document Printing": "documents",
  "Photo Printing": "photo-printing",
  "Business Cards": "business-cards",
  "Envelopes": "envelopes",
  "Certificates": "certificates",
  "Letterheads": "letterheads",
  "Stickers & Product Labels": "stickers-labels",
  "Posters & Flyers": "flyers",
  "Brochures": "brochures",
  "Election & Campaign Printing": "campaign-printing",
  "Corporate Printing & Branding": "corporate-branding",
  "Phone Accessories": "phone-accessories",
};

export function serviceBySlug(slug: string): ShowcaseService | undefined {
  return SHOWCASE.find((s) => SERVICE_SLUGS[s.name] === slug);
}
