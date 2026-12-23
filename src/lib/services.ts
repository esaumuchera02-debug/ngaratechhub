import {
  FileText, Copy, IdCard, Image, Sticker, Droplets, Palette, PenTool,
  Plug, Headphones, Smartphone, Shield, Cable, BatteryCharging, Package,
  Layers, Megaphone, Newspaper, Flag,
  type LucideIcon,
} from "lucide-react";

export type Service = { name: string; desc: string; icon: LucideIcon };

export const PRINTING: Service[] = [
  { name: "Bulk Printing & Photocopying", desc: "Bulk document printing from digital files and photocopying from paper originals in Ngara, Nairobi — tender submissions, procurement packs, office records, reports, training manuals, school materials and institutional documents.", icon: Layers },
  { name: "Document Printing", desc: "Crisp black & white and colour prints for school, office and personal documents.", icon: FileText },
  { name: "Photocopying", desc: "Quick, clean copies in single or bulk runs while you wait.", icon: Copy },
  { name: "Business Cards", desc: "Business cards printed on selected card-stock options, with design and finishing confirmed in your quotation.", icon: IdCard },
  { name: "Posters & Flyers", desc: "Eye-catching posters and flyers for events, promotions and announcements.", icon: Image },
  { name: "Stickers & Labels", desc: "Custom-cut stickers and product labels in any shape and size.", icon: Sticker },
  { name: "Water Bottle Labels", desc: "Durable, water-resistant labels that make your bottled product stand out.", icon: Droplets },
  { name: "Custom Branding", desc: "Branded materials that keep your business consistent and recognisable.", icon: Palette },
  { name: "Graphic Design", desc: "Logos, layouts and print-ready artwork designed for your brand.", icon: PenTool },
];

import { PHOTOS } from "@/lib/photos";
const campaignPostersImg = PHOTOS.campaignPosters;
const campaignFlyersImg = PHOTOS.campaignFlyers;
const campaignStickersImg = PHOTOS.campaignStickers;
const campaignPromoImg = PHOTOS.campaignPromo;

export type CampaignService = Service & { img: string; alt: string };

export const CAMPAIGN: CampaignService[] = [
  { name: "Campaign Posters", desc: "Bold, high-impact posters for candidates, parties and campaign teams.", icon: Megaphone, img: campaignPostersImg, alt: "Colourful poster coming off a large-format printer" },
  { name: "Candidate Flyers & Brochures", desc: "Flyers and brochures for campaigns, events and business communication.", icon: Newspaper, img: campaignFlyersImg, alt: "A printed flyer being handed to a passer-by" },
  { name: "Campaign Stickers & Branded Materials", desc: "Stickers and branded campaign materials in any quantity.", icon: Sticker, img: campaignStickersImg, alt: "Assorted printed stickers spread across a table" },
  { name: "Party & Candidate Promotional Materials", desc: "Print support for parties, candidates and organizations throughout the election period.", icon: Flag, img: campaignPromoImg, alt: "Campaigner speaking through a megaphone at an outdoor rally" },
];

export const ACCESSORIES: Service[] = [
  { name: "Phone Chargers", desc: "Chargers for Android and iPhone devices.", icon: Plug },
  { name: "Earbuds & Earphones", desc: "Wired and wireless audio for every budget.", icon: Headphones },
  { name: "Screen Protectors", desc: "Tempered glass fitted for popular phone models.", icon: Shield },
  { name: "Phone Cases", desc: "Protective and stylish cases for many models.", icon: Smartphone },
  { name: "Charging Cables", desc: "USB-C, Lightning and Micro-USB cables built to last.", icon: Cable },
  { name: "Oraimo Accessories", desc: "Genuine Oraimo chargers, power banks and audio.", icon: BatteryCharging },
  { name: "Other Mobile Accessories", desc: "Holders, memory cards, adapters and more.", icon: Package },
];

const bulkImg = PHOTOS.bulk;
const photocopyImg = PHOTOS.photocopy;
const bulkCopyImg = PHOTOS.bulkCopy;
const colourImg = PHOTOS.photoPrints;
const documentImg = PHOTOS.documents;
import stickersAsset from "@/assets/bottle-label.png.asset.json";
const stickersImg = stickersAsset.url;
import cardsAsset from "@/assets/business-cards.png.asset.json";
const cardsImg = cardsAsset.url;
const postersImg = PHOTOS.posters;
const brochuresImg = PHOTOS.brochures;
const campaignImg = PHOTOS.campaign;
const corporateImg = PHOTOS.corporate;
import accessoriesAsset from "@/assets/phone-accessories.jpg.asset.json";
const accessoriesImg = accessoriesAsset.url;
const envelopesImg = PHOTOS.envelopes;
const certificatesImg = PHOTOS.certificates;
const letterheadsImg = PHOTOS.letterheads;
const a3Img = PHOTOS.a3Printing;
const laminationImg = PHOTOS.lamination;
const bulkScanningImg = PHOTOS.bulkScanning;

export type ShowcaseService = { name: string; desc: string; img: string; alt: string; cta: "quote" | "whatsapp" };

export const SHOWCASE: ShowcaseService[] = [
  { name: "Books & Publishing", desc: "Custom paperback books, hardcovers, wire-o manuals and saddle-stitched booklets. Configure your specifications and request a tailored quote.", img: PHOTOS.bulkReports, alt: "Neatly stacked printed books and bound academic reports", cta: "quote" },
  { name: "Bulk Printing", desc: "High-volume printing for notes, assignments, reports and office documents with bulk rates based on quantity and specifications.", img: bulkImg, alt: "Binders packed with bulk printed documents", cta: "quote" },
  { name: "Bulk Photocopying", desc: "Large photocopy runs of notes, past papers, handouts and forms, with quantity and collection timing confirmed before the job.", img: bulkCopyImg, alt: "Man running a copy job on an office photocopier", cta: "quote" },
  { name: "Bulk Scanning", desc: "Large scanning runs of files, records, registers, photos and ID documents — searchable PDFs and images ready to email, print or archive.", img: bulkScanningImg, alt: "Hands placing a stack of documents onto a flatbed scanner", cta: "quote" },
  { name: "Photocopying", desc: "Quick, clean copies in single or bulk runs while you wait.", img: photocopyImg, alt: "Document being placed on a photocopier", cta: "quote" },
  { name: "Document Printing", desc: "Crisp black & white and colour prints for school, office and personal documents.", img: documentImg, alt: "Hands holding freshly printed document pages", cta: "quote" },
  { name: "A3 Printing", desc: "Large A3 prints in black & white or colour — charts, drawings, timetables, notices and posters.", img: a3Img, alt: "Large-format production printer in a print room", cta: "quote" },
  { name: "Construction Printing & Document Protection", desc: "A3 architectural drawings, site plans, safety notices, inspection checklists and project schedules for construction teams. Printing and lamination are charged separately.", img: a3Img, alt: "A3 architectural construction drawings and site plans ready for printing", cta: "quote" },
  { name: "Photo Printing", desc: "Sharp, vibrant prints of your photos — portraits, family pictures and event memories.", img: colourImg, alt: "Hand holding a stack of printed photographs", cta: "quote" },
  { name: "Passport Photo Printing", desc: "Passport-size photo prints for official applications. From KES 100 for 2 pieces.", img: colourImg, alt: "Printed passport-size photographs arranged for collection", cta: "quote" },
  { name: "Lamination", desc: "A3, A4 and ID lamination for architectural drawings, site plans, safety notices, inspection checklists, project schedules, certificates and photos. Bulk rates available for construction teams. Printing charged separately.", img: laminationImg, alt: "Laminated construction plans and site safety documents", cta: "quote" },
  { name: "Business Cards", desc: "Business cards printed on selected card-stock options.", img: cardsImg, alt: "Two printed business cards being exchanged", cta: "quote" },
  { name: "Envelopes", desc: "Branded envelopes printed with your logo and address.", img: envelopesImg, alt: "Neatly fanned paper envelopes", cta: "quote" },
  { name: "Certificates", desc: "Certificates for schools, workshops, events and awards.", img: certificatesImg, alt: "Stack of framed printed certificates", cta: "quote" },
  { name: "Letterheads", desc: "Professional letterheads that make every letter look official.", img: letterheadsImg, alt: "Printed company stationery on a clipboard", cta: "quote" },
  { name: "Stickers & Product Labels", desc: "Custom-cut stickers and product and bottle labels in any shape and size.", img: stickersImg, alt: "Custom printed label on a water bottle", cta: "quote" },
  { name: "Posters & Flyers", desc: "Eye-catching posters and flyers for events, promotions and announcements.", img: postersImg, alt: "Stacks of freshly printed leaflets", cta: "quote" },
  { name: "Brochures", desc: "Folded brochures for events and business communication.", img: brochuresImg, alt: "Folded printed programme brochures", cta: "quote" },
  { name: "Election & Campaign Printing", desc: "Posters, flyers, stickers and branded materials for candidates and campaign teams.", img: campaignImg, alt: "Megaphone raised at a campaign rally", cta: "quote" },
  { name: "Corporate Printing & Branding", desc: "Branded materials that keep your business consistent and recognisable.", img: corporateImg, alt: "Printed brand materials laid out on a desk", cta: "quote" },
  { name: "Phone Accessories", desc: "Chargers, earbuds, cases, screen protectors, cables and genuine Oraimo gear.", img: accessoriesImg, alt: "Phone accessories including chargers and earbuds", cta: "whatsapp" },
];

/** Shareable URL slug for each showcase service: /services/printing/<slug>. */
export const SERVICE_SLUGS: Record<string, string> = {
  "Bulk Printing": "bulk-printing",
  "Bulk Photocopying": "bulk-photocopying",
  "Bulk Scanning": "bulk-scanning",
  "Photocopying": "photocopying",
  "Document Printing": "documents",
  "A3 Printing": "a3-printing",
  "Photo Printing": "photo-printing",
  "Passport Photo Printing": "passport-photo-printing",
  "Lamination": "lamination",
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
