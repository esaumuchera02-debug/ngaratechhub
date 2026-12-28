import { BUSINESS } from "@/lib/business";
import { SERVICE_DETAILS } from "@/lib/service-details";

export type ServiceFaq = { q: string; a: string };

const specific: Record<string, ServiceFaq[]> = {
  "Bulk Printing": [
    { q: "What is the minimum for bulk printing in Ngara?", a: "Bulk printing starts at 200 total pages. Combine pages across multiple documents and copies in the bulk calculator." },
    { q: "Can you print tender documents and procurement submissions?", a: "Yes. We can quote for tender packs, bid documents, procurement schedules, supporting reports and institutional submissions from your supplied digital files. Share the page count, number of sets, colour, sides, binding and deadline. We confirm the price and production timing before printing. You remain responsible for checking tender requirements and submitting the completed documents." },
    { q: "How much does bulk printing cost?", a: "Rates depend on volume, colour and single- or double-sided printing. Use the calculator for an estimate; we confirm the final price before printing." },
  ],
  "Bulk Photocopying": [
    { q: "What is the minimum for bulk photocopying?", a: "Bulk photocopying starts at 200 total pages. You can combine multiple documents and copies in the calculator." },
    { q: "Can you photocopy tender documents, registers and procurement files?", a: "Yes. Bring paper originals for bulk copying of tender packs, procurement records, registers, contracts, reports and other office documents. Tell us the page count, number of sets, colour and sides so we can confirm the quotation." },
    { q: "Can I photocopy in colour or double-sided?", a: "Yes. Choose black & white or colour and single- or double-sided options in the calculator." },
  ],
  "Bulk Scanning": [
    { q: "What is the minimum bulk scanning quantity?", a: "Bulk scanning starts at 200 pages. We can scan tender files, procurement records, documents, photos, books, registers and archives." },
    { q: "Can you digitise business and institutional archives?", a: "Yes. Ask about scanning contracts, financial records, employee files, registers, reports and older paper archives. Share the approximate volume and document condition so we can confirm handling and turnaround." },
    { q: "Which file formats can I receive?", a: "Choose searchable PDF, PDF or JPEG images in the order builder." },
  ],
  "Photocopying": [
    { q: "Can I photocopy just one or a few pages?", a: "Yes. We handle single copies, small runs and larger photocopying jobs." },
    { q: "Do you offer colour and double-sided photocopying?", a: "Yes. Select black & white or colour and single- or double-sided options." },
  ],
  "Document Printing": [
    { q: "Can I print from my phone in Ngara?", a: "Yes. Send your PDF, Word document or image through WhatsApp, or bring it on a flash drive. You can also use this page's order builder." },
    { q: "Do you print in colour and black & white?", a: "Yes. Choose black & white or colour, and single- or double-sided printing." },
  ],
  "A3 Printing": [
    { q: "Can you print A3 drawings, charts and plans?", a: "Yes. We print A3 charts, notices, posters and construction drawings. Share the file and specifications so we can confirm suitability and timing." },
    { q: "Can you laminate A3 prints too?", a: "A3 lamination is available as a separate service. Printing and lamination are charged separately." },
  ],
  "Lamination": [
    { q: "What sizes can you laminate?", a: "We offer ID-size, A4 and A3 lamination. The displayed price is for lamination only. Printing and lamination are charged separately." },
    { q: "Can laminated documents be unlaminated?", a: "Lamination is intended as a lasting protective finish. Removing it can damage the document, so we do not recommend peeling it off." },
    { q: "Do you laminate construction drawings and site notices?", a: "Yes. We handle supported sizes for drawings, site plans, safety notices, inspection checklists, permits and schedules." },
  ],
  "Business Cards": [
    { q: "What is the minimum business card order?", a: "The order builder starts at 50 cards. Choose the quantity, paper and finish to request your quote." },
    { q: "Can you design my business cards?", a: "Yes. Select design assistance or send your logo, wording and preferred style on WhatsApp. Any design fee is confirmed before work begins." },
  ],
  "Posters & Flyers": [
    { q: "Can I order both posters and flyers?", a: "Yes. Choose the product type and share the finished size, quantity, colour requirements and artwork for a quote." },
    { q: "Can you design a poster or flyer for me?", a: "Yes. Choose design assistance or send your brief and branding on WhatsApp. We confirm any design fee before starting." },
  ],
  "Stickers & Product Labels": [
    { q: "Can you print custom-size stickers and product labels?", a: "Yes. Share the shape, dimensions, quantity, intended use and artwork so we can confirm the price." },
    { q: "Can you make water-resistant bottle labels?", a: "Yes. Tell us the labels are for bottles and share the size, quantity and finish you need." },
  ],
  "Photo Printing": [
    { q: "Can I send photos directly from my phone?", a: "Yes. Send the original, full-resolution photo files on WhatsApp or bring them on a flash drive. Avoid screenshots or compressed copies where possible." },
    { q: "How much does glossy photo printing cost in Ngara?", a: "4 × 6 inch prints cost KES 50 each, A5 costs KES 50, A4 costs KES 100 and A3 costs KES 200. Polaroid-style retro sets cost KES 400 per 10 prints." },
    { q: "Do you offer Polaroid prints, photo strips and collages?", a: "Yes. We offer Polaroid-style retro sets, photo strips, wallet-size layouts, collages and enlargements. Send your preferred layout and quantity for confirmation." },
    { q: "Can you print and mount my photo?", a: "Yes. Photo mounting is an outsourced add-on: A5 KES 400, A4 KES 600 and A3 KES 1,000. Standard A4 framing is KES 750 and A3 framing is KES 1,500. Other sizes and custom finishes are quoted separately. We confirm the final price and delivery time before proceeding." },
  ],
  "Envelopes": [{ q: "Can you print our company logo and address on envelopes?", a: "Yes. Share your logo, address details, envelope size and quantity for a quote." }],
  "Certificates": [{ q: "Can you personalise certificates with different names?", a: "Yes. Provide the artwork or design brief and the list of names. We will confirm the layout and production timing." }],
  "Letterheads": [{ q: "Can you print branded company letterheads?", a: "Yes. Share your logo, business details, preferred paper and quantity." }],
  "Brochures": [{ q: "Can you print folded brochures for a business or event?", a: "Yes. Send the artwork or brief, finished size, fold preference and quantity for a quote." }],
  "Election & Campaign Printing": [{ q: "What campaign materials can you print?", a: "We can quote for campaign posters, flyers, brochures, stickers and other branded materials. Share the artwork, sizes and quantities." }],
  "Corporate Printing & Branding": [{ q: "Can you handle several branded print items in one order?", a: "Yes. Send a list of items, quantities, sizes and artwork for a combined quotation." }],
  "Phone Accessories": [{ q: "Can I visit to buy phone accessories near Ngara?", a: "Yes. Visit our shop at Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara. Contact us first if you need a specific phone model or accessory." }],
};

export function serviceFaqs(serviceName: string): ServiceFaq[] {
  const noun = serviceName.toLowerCase();
  const detail = SERVICE_DETAILS[serviceName];
  const timing = detail?.printJob
    ? "The available production options are Standard (3 days), Express (2 days) and Rush (24 hours in Nairobi). The final collection time is confirmed with you before production."
    : "Timing depends on the quantity, size and job requirements. Contact us with the details and we will confirm the collection time before starting.";
  const isLamination = serviceName === "Lamination";
  const locationFaq: ServiceFaq = isLamination
    ? { q: "Where can I get lamination near me in Ngara or Fig Tree?", a: "Visit Ngara Tech Hub at " + BUSINESS.location + ". We are opposite Qwetu Parklands. Use the Google Maps directions link below." }
    : { q: "Where can I get " + noun + " near me in Ngara, Nairobi?", a: "Visit Ngara Tech Hub at " + BUSINESS.location + ". We are opposite Qwetu Parklands. Use the Google Maps directions link below." };
  const timingFaq: ServiceFaq = isLamination
    ? { q: "How long does lamination take?", a: "Most small walk-in lamination jobs are completed in minutes while you wait. Larger quantities may take longer; contact us with the size and quantity to confirm." }
    : { q: "How quickly can my " + noun + " order be ready?", a: timing };
  return [
    locationFaq,
    timingFaq,
    { q: "How do I send my files or place an order?", a: "Use this page's order builder, WhatsApp us at " + BUSINESS.phoneDisplay + ", email " + BUSINESS.email + ", or bring files on a flash drive to the counter. Please wait for our confirmation before assuming a job is in production." },
    ...(specific[serviceName] ?? []),
    ...(!isLamination ? [{ q: "Where exactly is Ngara Tech Hub and when are you open?", a: "We are at " + BUSINESS.location + ". Opening hours: " + BUSINESS.hours.map((h) => h.days + ": " + h.time).join("; ") + "." }] : []),
  ];
}
