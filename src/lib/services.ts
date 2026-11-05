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

export const CAMPAIGN: Service[] = [
  { name: "Campaign Posters", desc: "Bold, high-impact posters for candidates, parties and campaign teams.", icon: Megaphone },
  { name: "Candidate Flyers & Brochures", desc: "Clear, professional flyers and brochures that carry your message door to door.", icon: Newspaper },
  { name: "Campaign Stickers & Branded Materials", desc: "Stickers and branded campaign materials in any quantity.", icon: Sticker },
  { name: "Party & Candidate Promotional Materials", desc: "Print support for parties, candidates and organizations throughout the election period.", icon: Flag },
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
