// Per-service detail content + ordering rules for the clickable service cards on /services.
// PRICES: owner-supplied amounts live here (KES). Design assistance has a KES 500
// starting fee; complex work may require a separately approved additional charge.
// Other unpriced fees remain undefined and show "confirmed on WhatsApp".

import { bulkRate as getBulkRate } from "./bulk-prices";
import { DELIVERY_AREAS, calculateDeliveryFee, MATATU_PARCEL_DELIVERY_FEE_KES } from "./delivery-rates";

export type Choice = { label: string; price?: number };
export type OptionGroup = { label: string; choices: Choice[] };
/** Binding add-on choice. `fee` is per bound copy; undefined = confirmed on WhatsApp. */
export type BindingChoice = { label: string; fee?: number | undefined };

export type ServiceDetail = {
  about: string;
  /** Starting price per unit in KES (owner-supplied only). */
  price?: number;
  unit: string; // singular, e.g. "card", "page"
  units: string; // plural
  options: OptionGroup[];
  quantities: number[];
  includes: string[];
  link?: { to: "/services/bulk-printing-ngara" | "/services/photocopying-ngara" | "/shop"; label: string };
  /** Printing jobs get turnaround, delivery, artwork and design-assistance sections. */
  printJob: boolean;
  /** Bulk jobs: order by documents (pages per copy × copies) with a 200-page minimum. */
  documents?: boolean;
  /** Minimum accepted quantity for non-document services, such as bulk scanning. */
  minimumQuantity?: number;
  /** Starting design-assistance fee (KES, per order); complex work is quoted separately for approval. */
  designFee?: number | undefined;
  /** Ask the customer for a custom size (width × height in cm); the price depends on it. */
  customSize?: boolean;
  /** Binding add-on — bulk printing and document printing only. First choice = no binding. */
  binding?: BindingChoice[];
  /** Hide the price tag on the service card; the price comes only from the ordering calculator. */
  hideCardPrice?: boolean;
  /** "Laminate it too" add-on: lamination size and its owner-supplied price per laminated sheet. */
  laminate?: { label: string; fee: number };
};

/* ---------------- Configurable fees ---------------- */

export type TurnaroundId = "rush" | "standard";
export type Turnaround = { id: TurnaroundId; label: string; time: string; days: number; rate: number; min: number; regions: string; nairobiOnly: boolean };

/** Owner-supplied production options: a percentage of the item value with a minimum charge. */
export const TURNAROUND: Turnaround[] = [
  { id: "rush", label: "Rush", time: "Same-day · within 4 hours", days: 0, rate: 0.3, min: 300, regions: "Nairobi only", nairobiOnly: true },
  { id: "standard", label: "Standard", time: "Same-day or next-day · usually within 24 hours", days: 0, rate: 0, min: 0, regions: "All regions", nairobiOnly: false },
];

/** Turnaround charge for an item value; undefined when the item value is not known (e.g. bulk jobs). */
export function turnaroundFee(t: Turnaround, itemValue: number | undefined): number | undefined {
  if (t.rate === 0) return 0;
  if (itemValue === undefined) return undefined;
  return Math.max(t.min, Math.round(itemValue * t.rate));
}

/** Short label for a turnaround card, e.g. "+30% (min KES 300)". */
export const turnaroundRule = (t: Turnaround) => (t.rate === 0 ? "No extra" : `+${Math.round(t.rate * 100)}% (min KES ${t.min.toLocaleString("en-KE")})`);

/** Item value the turnaround percentage applies to: printing + binding, before design and delivery. */
export function itemValue(d: ServiceDetail, s: OrderState): number | undefined {
  const quantity = orderQuantity(d, s);
  if (d.customSize) {
    const sticker = stickerPricing(s.size, quantity);
    if (!sticker.piecesPerSheet) return undefined;
    return quantity * (sticker.unitPrice ?? 0) + (s.stickerLamination && s.stickerLamination !== "None" ? quantity * STICKER_LAMINATION_FEE : 0);
  }
  const unit = d.documents ? bulkPrintRate(quantity, (s.selected["Print colour"] ?? s.selected["Copy colour"] ?? "Black & white") as "Black & white" | "Colour", (s.selected["Print sides"] ?? "Single-sided") as "Single-sided" | "Double-sided") : unitPrice(d, s.selected);
  if (unit === undefined) return undefined;
  let v = unit * quantity;
  if (d.binding && s.binding && s.binding !== d.binding[0]?.label) {
    const b = d.binding.find((x) => x.label === s.binding);
    if (b) { if (b.fee === undefined) return undefined; v += b.fee * Math.max(1, s.boundCopies ?? 1); }
  }
  if (d.laminate && s.laminate) v += d.laminate.fee * laminatedSheets(s);
  return v;
}

export type DeliveryZone = { id: string; label: string; nairobi: boolean; fee?: number | undefined; distanceKm?: number | null };
/** Shared estate rates, reused by the service calculator and online checkout. */
export const DELIVERY_ZONES: DeliveryZone[] = DELIVERY_AREAS.map((area) => {
  const rate = calculateDeliveryFee(area.id)!;
  return { id: area.id, label: area.label, nairobi: area.nairobi, fee: rate.feeKes, distanceKm: rate.distanceKm };
});

/** Owner-supplied lamination prices per sheet (KES), lamination only — printing is extra. */
export const LAMINATION_FEES = { id: 50, a4: 70, a3: 100 } as const;

/** Tape binding fee per bound copy (KES). Not supplied yet. */
export const TAPE_BINDING_FEE: number | undefined = undefined;

export const ARTWORK_TYPES = ["pdf", "ai", "psd", "jpg", "jpeg", "png"];
export const ARTWORK_MAX_BYTES = 50 * 1024 * 1024;

/* ---------------- Services ---------------- */

const SIDES: OptionGroup = { label: "Print sides", choices: [{ label: "Single-sided" }, { label: "Double-sided" }] };
const COLOUR_FIRST: OptionGroup = { label: "Print colour", choices: [{ label: "Colour" }, { label: "Black & white" }] };
const FINISH: OptionGroup = { label: "Finish", choices: [{ label: "Matte" }, { label: "Gloss" }] };

export const SERVICE_DETAILS: Record<string, ServiceDetail> = {
  "Books & Publishing": {
    about: "Custom book printing for novels, workbooks, manuals, reports, programmes and booklets. Choose your format, finished size, page count, paper stock, print colour, binding and quantity to receive a tailored quote.",
    unit: "book", units: "books",
    options: [],
    quantities: [50, 100, 250, 500, 1000],
    includes: ["Paperback, hardcover, Wire-O and saddle-stitched formats", "White, cream, heavy and glossy paper options", "Custom quantities and Nairobi delivery by arrangement", "Final pricing confirmed after specifications and artwork review"],
    designFee: 500,
    printJob: true,
    hideCardPrice: true,
  },

  "Bulk Printing": {
    about: "High-volume document printing from digital files for tender submissions, procurement packs, bid documents, business reports, contracts, training manuals, school materials and office records. Confirm page counts, number of sets, print options and finishing before production.",
    unit: "page", units: "pages",
    price: 2,
    options: [{ label: "Print colour", choices: [{ label: "Black & white", price: 4 }, { label: "Colour", price: 10 }] }, SIDES],
    quantities: [200, 250, 500, 1000],
    includes: ["Black & white or full-colour runs", "Single or double-sided", "Students, offices, churches and schools"],
    link: { to: "/services/bulk-printing-ngara", label: "More about bulk printing in Ngara" },
    printJob: true,
    documents: true,
    binding: [{ label: "No binding", fee: 0 }, { label: "Tape binding", fee: TAPE_BINDING_FEE }, { label: "Stapled" }, { label: "Spiral binding" }],
  },
  "Bulk Photocopying": {
    about: "High-volume photocopying from paper originals for tender submissions, procurement records, contracts, registers, reports, handouts, forms and office documents. Share the number of pages and sets so the final copying specification can be confirmed.",
    unit: "copy", units: "copies",
    price: 2,
    options: [{ label: "Copy colour", choices: [{ label: "Black & white", price: 4 }, { label: "Colour", price: 10 }] }, SIDES],
    quantities: [200, 250, 500, 1000],
    includes: ["Large runs of notes, handouts and forms", "Single or double-sided", "Students, offices, churches and schools"],
    link: { to: "/services/photocopying-ngara", label: "More about photocopying in Ngara" },
    printJob: true,
    documents: true,
    binding: [{ label: "No binding", fee: 0 }, { label: "Tape binding", fee: TAPE_BINDING_FEE }, { label: "Stapled" }, { label: "Spiral binding" }],
  },
  "Bulk Scanning": {
    price: 5,
    about: "Bulk document scanning in Ngara, Nairobi for tender files, procurement records, business archives, contracts, registers, photographs, books and institutional records. Choose searchable PDF, PDF or JPEG output and confirm the scan size and page count.",
    unit: "page", units: "pages",
    options: [
      { label: "What to scan", choices: [{ label: "Documents & files" }, { label: "Photos & pictures" }, { label: "Books & registers" }, { label: "Records & archives" }] },
      { label: "Output file", choices: [{ label: "Searchable PDF" }, { label: "PDF" }, { label: "JPEG images" }] },
      { label: "Scan size", choices: [{ label: "A4" }, { label: "A3" }, { label: "ID & small items" }] },
    ],
    quantities: [200, 250, 500, 1000],
    minimumQuantity: 200,
    includes: ["Searchable PDF or image files", "A4, A3, photos, registers and ID documents", "Files sent on WhatsApp, email or a flash disk"],
    printJob: false,
  },
  Photocopying: {
    about: "Quick, clean copies of documents, IDs, certificates and notes — single copies or small runs.",
    price: 10, unit: "copy", units: "copies",
    options: [{ label: "Copy colour", choices: [{ label: "Black & white", price: 10 }, { label: "Colour", price: 10 }] }, SIDES],
    quantities: [10, 50, 100, 250, 500],
    includes: ["Single copies or bulk runs", "Black & white or colour", "Small jobs done while you wait"],
    link: { to: "/services/photocopying-ngara", label: "More about photocopying in Ngara" },
    printJob: true,
  },
  "Document Printing": {
    about: "Crisp prints for school, office and personal documents from your PDF, Word file or phone.",
    price: 10, unit: "page", units: "pages",
    options: [{ label: "Print colour", choices: [{ label: "Black & white", price: 10 }, { label: "Colour", price: 20 }] }, SIDES],
    quantities: [1, 5, 10, 25, 50],
    includes: ["PDF, Word, images or phone files", "Black & white or colour", "Most small prints ready while you wait"],
    printJob: true,
    binding: [{ label: "No binding", fee: 0 }, { label: "Tape binding", fee: TAPE_BINDING_FEE }],
    laminate: { label: "A4", fee: LAMINATION_FEES.a4 },
  },
  "A3 Printing": {
    about: "Large A3 prints (twice the size of A4) for charts, drawings, timetables, notices, menus and posters.",
    unit: "page", units: "pages",
    options: [{ label: "Print colour", choices: [{ label: "Black & white", price: 20 }, { label: "Colour", price: 30 }] }, SIDES],
    quantities: [1, 5, 10, 25, 50],
    includes: ["A3 size — twice the size of A4", "Black & white or full colour", "From your PDF, image or phone file"],
    printJob: true,
    laminate: { label: "A3", fee: LAMINATION_FEES.a3 },
  },
  "Passport Photo Printing": {
    about: "Passport-size photo printing for official applications. Starting at KES 100 for 2 pieces (KES 50 per piece). Confirm the required photo specifications before printing.",
    price: 100, unit: "2-piece set", units: "2-piece sets",
    options: [],
    quantities: [1, 2, 3, 5, 10, 20],
    includes: ["2 passport-size photo prints per set", "Starting price KES 100 per 2 pieces", "Bring a digital photo or ask us about taking/ preparing one"],
    printJob: true,
  },
  "Photo Printing": {
    about: "Glossy photo printing in Ngara, Nairobi for family pictures, portraits, events and keepsakes. Choose 4 × 6 inch, A5, A4 or A3 prints, Polaroid-style retro sets, photo strips, wallet prints, collages and enlargements. Outsourced photo mounting and framing are available as optional add-ons; standard A4 framing is KES 750 and A3 framing is KES 1,500; other sizes and finishes are quoted separately.",
    price: 50, unit: "photo", units: "photos",
    options: [
      { label: "Photo size", choices: [{ label: "4 × 6 inch", price: 50 }, { label: "A5", price: 50 }, { label: "A4", price: 100 }, { label: "A3", price: 200 }] },
      { label: "Photo mounting", choices: [{ label: "No mounting" }, { label: "A5 mount", price: 400 }, { label: "A4 mount", price: 600 }, { label: "A3 mount", price: 1000 }, { label: "A4 frame", price: 750 }, { label: "A3 frame", price: 1500 }, { label: "Custom mount (quote)" }, { label: "Photo framing (custom quote)" }] },
      { label: "Photo format", choices: [{ label: "Standard glossy photo print" }, { label: "Polaroid-style retro set (10 prints) — KES 400" }, { label: "Retro photo strip — quote" }, { label: "Wallet-size layout — quote" }, { label: "Photo collage — quote" }, { label: "Large photo enlargement — quote" }] },
    ],
    quantities: [1, 5, 10, 20, 50],
    includes: ["Glossy photo paper", "4 × 6 inch KES 50 · A5 KES 50 · A4 KES 100 · A3 KES 200", "Polaroid-style retro set: KES 400 per 10 prints", "Outsourced photo mounting: A5 KES 400 · A4 KES 600 · A3 KES 1,000; A4 framing KES 750 · A3 framing KES 1,500", "Send original, full-resolution files for best print quality"],
    printJob: true,
  },
  Lamination: {
    about: "Professional A3, A4 and ID-size lamination for construction companies, contractors, architects, quantity surveyors, engineers and project managers. Protect architectural drawings, construction and site plans, safety notices, work schedules, inspection checklists, permits, project charts, certificates and photos from moisture, dust, stains and everyday handling. Prices are for lamination only — printing is charged separately.",
    unit: "sheet", units: "sheets",
    options: [{ label: "Size", choices: [{ label: "ID size", price: LAMINATION_FEES.id }, { label: "A4", price: LAMINATION_FEES.a4 }, { label: "A3", price: LAMINATION_FEES.a3 }] }],
    quantities: [1, 2, 5, 10, 20, 50, 100],
    includes: ["A3, A4 and ID-size lamination", "Ideal for drawings, site plans, safety notices and project documents", "Bulk quantities welcome — request a contractor or project quote", "Lamination only — printing charged separately", "Bring ready-printed documents or request a separate printing quote"],
    printJob: false,
  },
  "Business Cards": {
    about: "Sharp, professional business cards on quality card stock that leave a lasting impression.",
    price: 10, unit: "card", units: "cards",
    options: [SIDES, { label: "Paper", choices: [{ label: "Quality card stock" }] }, FINISH],
    quantities: [50, 100, 200, 500, 1000],
    includes: ["Quality card stock", "Single or double-sided", "We can design it for you"],
    designFee: 500,
    printJob: true,
  },
  Envelopes: {
    about: "Branded envelopes printed with your logo, address and contact details.",
    price: 25, unit: "envelope", units: "envelopes",
    options: [{ label: "Size", choices: [{ label: "DL (letter)" }, { label: "C5 (A5)" }, { label: "C4 (A4)" }] }, COLOUR_FIRST],
    quantities: [25, 50, 100, 250, 500],
    includes: ["Your logo and address", "Matches your letterheads and cards"],
    designFee: 500,
    printJob: true,
  },
  Certificates: {
    about: "Certificates for schools, workshops, churches, events and awards — printed with names ready to present.",
    price: 60, unit: "certificate", units: "certificates",
    options: [{ label: "Paper", choices: [{ label: "Quality card stock" }, { label: "Standard printing paper" }] }, FINISH],
    quantities: [1, 10, 25, 50, 100],
    includes: ["Individual names on each certificate", "School, event and award designs"],
    designFee: 500,
    printJob: true,
    laminate: { label: "A4", fee: LAMINATION_FEES.a4 },
  },
  Letterheads: {
    about: "Professional letterheads that make every letter, invoice and quotation look official.",
    price: 45, unit: "letterhead", units: "letterheads",
    options: [{ label: "Paper", choices: [{ label: "Standard printing paper" }, { label: "Quality paper" }] }, COLOUR_FIRST],
    quantities: [25, 50, 100, 250, 500],
    includes: ["Your logo and contact details", "Matches your envelopes and cards"],
    designFee: 500,
    printJob: true,
  },
  "Stickers & Product Labels": {
    about: "We print stickers and labels of all sizes and shapes. Whether you need product labels, thank you stickers, logo stickers, or delivery stickers, we make them for you, fast and at low prices. Order today, ready tomorrow, once your artwork is approved. We print kiss-cut labels of any shape and size, and we deliver to all counties in Kenya.",
    unit: "piece", units: "pieces",
    options: [
      { label: "Type", choices: [{ label: "Stickers" }, { label: "Product labels" }, { label: "Water bottle labels" }] },
    ],
    quantities: [50, 100, 250, 500, 1000],
    includes: ["Printed on TicTac sticker paper", "Sticker printing priced per piece based on the selected size", "Optional matte or glossy lamination at KES 1 per sticker", "Kiss-cut labels in custom shapes and sizes", "Ready tomorrow after artwork approval"],
    designFee: 500,
    printJob: true,
    customSize: true,
    hideCardPrice: true,
  },
  "Posters & Flyers": {
    about: "Eye-catching flyers and posters for events, promotions, churches and announcements.",
    unit: "piece", units: "pieces",
    options: [
      { label: "Type", choices: [{ label: "Flyers", price: 5 }, { label: "Posters", price: 10 }] },
      { label: "Size", choices: [{ label: "A6" }, { label: "A5" }, { label: "A4" }, { label: "A3" }] },
      { label: "Paper", choices: [{ label: "Standard paper" }] },
      COLOUR_FIRST,
    ],
    quantities: [50, 100, 250, 500, 1000],
    includes: ["Events, promotions and announcements", "We can design it for you"],
    designFee: 500,
    printJob: true,
  },
  Brochures: {
    about: "Clear, professional folded brochures that carry your message.",
    price: 70, unit: "brochure", units: "brochures",
    options: [COLOUR_FIRST],
    quantities: [50, 100, 250, 500],
    includes: ["Folded brochures", "We can design it for you"],
    designFee: 500,
    printJob: true,
  },
  "Election & Campaign Printing": {
    about: "Posters, flyers, stickers and branded materials for candidates, campaign teams, parties and organisations.",
    unit: "piece", units: "pieces",
    options: [{ label: "Item", choices: [{ label: "Campaign posters" }, { label: "Flyers & brochures" }, { label: "Campaign stickers" }, { label: "Branded materials" }] }],
    quantities: [100, 500, 1000, 5000],
    includes: ["Candidates, parties and campaign teams", "Large quantities welcome"],
    designFee: 500,
    printJob: true,
  },
  "Corporate Printing & Branding": {
    about: "Branded materials that keep your business consistent and recognisable.",
    unit: "piece", units: "pieces",
    options: [{ label: "Item", choices: [{ label: "Branded stationery" }, { label: "Business cards" }, { label: "Letterheads & envelopes" }, { label: "Other branded materials" }] }],
    quantities: [50, 100, 250, 500],
    includes: ["Consistent branding across materials", "Graphic design available"],
    designFee: 500,
    printJob: true,
  },
  "Phone Accessories": {
    about: "Chargers, earbuds, cases, screen protectors, cables and genuine Oraimo gear — in our Ngara shop.",
    unit: "item", units: "items",
    options: [{ label: "Accessory", choices: [{ label: "Phone charger" }, { label: "Earbuds / earphones" }, { label: "Screen protector" }, { label: "Phone case" }, { label: "Charging cable" }, { label: "Oraimo accessory" }] }],
    quantities: [1, 2, 3, 5],
    includes: ["Android and iPhone", "Genuine Oraimo products"],
    link: { to: "/shop", label: "Browse the online shop" },
    printJob: false,
  },
};

/* ---------------- Pricing ---------------- */


/** Lowest starting price for a service (base or any priced choice). */
export function startingPrice(d: ServiceDetail): number | undefined {
  const prices = [d.price, ...d.options.flatMap((g) => g.choices.map((c) => c.price))].filter((p): p is number => typeof p === "number");
  return prices.length ? Math.min(...prices) : undefined;
}

/** Price tag shown on the service card (undefined = no price tag). */
export function cardPrice(d: ServiceDetail): number | undefined {
  return d.hideCardPrice ? undefined : startingPrice(d);
}

export function bulkPrintRate(quantity: number, colour: "Black & white" | "Colour", sides: "Single-sided" | "Double-sided" = "Single-sided"): number {
  return getBulkRate(quantity, colour === "Colour" ? "colour" : "bw", sides === "Double-sided" ? 2 : 1);
}

/** Internal material basis: KES 18 per A4 sheet, converted into a per-sticker price for customer quotes. */
export const STICKER_A4_SHEET_PRICE = 18;
export const STICKER_LAMINATION_FEE = 1;
export function stickerPricing(size?: string, quantity = 1): { piecesPerSheet: number; sheets: number; unitPrice?: number } {
  const match = size?.match(/^\s*(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)\s*cm\s*$/);
  if (!match) return { piecesPerSheet: 0, sheets: 0 };
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!(width > 0 && height > 0)) return { piecesPerSheet: 0, sheets: 0 };
  const normal = Math.floor(21 / width) * Math.floor(29.7 / height);
  const rotated = Math.floor(21 / height) * Math.floor(29.7 / width);
  const piecesPerSheet = Math.max(normal, rotated);
  if (!piecesPerSheet) return { piecesPerSheet: 0, sheets: 0 };
  const sheets = Math.ceil(Math.max(1, quantity) / piecesPerSheet);
  return { piecesPerSheet, sheets, unitPrice: STICKER_A4_SHEET_PRICE / piecesPerSheet };
}
/** Unit price for the current selection: a priced choice wins, else the base price. */
export function unitPrice(d: ServiceDetail, selected: Record<string, string>): number | undefined {
  if (d.customSize) return undefined;
  if (d === SERVICE_DETAILS["Photo Printing"]) {
    const format = selected["Photo format"] ?? "Standard glossy photo print";
    if (format !== "Standard glossy photo print" || ["Custom mount (quote)", "Photo framing (custom quote)"].includes(selected["Photo mounting"] ?? "")) return undefined;
    const size = d.options.find((group) => group.label === "Photo size")?.choices.find((choice) => choice.label === (selected["Photo size"] ?? "4 × 6 inch"))?.price;
    const mount = d.options.find((group) => group.label === "Photo mounting")?.choices.find((choice) => choice.label === (selected["Photo mounting"] ?? "No mounting"))?.price ?? 0;
    return size === undefined ? undefined : size + mount;
  }
  if (d === SERVICE_DETAILS["Posters & Flyers"]) {
    const flyerRates: Record<string, number> = { A6: 5, A5: 10, A4: 20, A3: 40 };
    const posterRates: Record<string, number> = { A6: 10, A5: 15, A4: 30, A3: 50 };
    const rates = selected["Type"] === "Posters" ? posterRates : flyerRates;
    return rates[selected["Size"] ?? "A6"] ?? rates["A6"];
  }
  for (const g of d.options) {
    const c = g.choices.find((x) => x.label === selected[g.label]);
    if (c && g.choices.some((x) => x.price !== undefined)) return c.price;
  }
  return d.price;
}

export type ArtworkMode = "ready" | "later" | "design";

export type OrderState = {
  selected: Record<string, string>;
  quantity: number;
  turnaround?: TurnaroundId | undefined;
  /** Delivery zone id; undefined = pick up at the shop. */
  zone?: string | undefined;
  /** yyyy-mm-dd */
  date?: string | undefined;
  /** Destination details required for outside-Nairobi parcel dispatch. */
  deliveryTown?: string | undefined;
  deliveryCourier?: string | undefined;
  deliveryMethod?: "doorstep_rider" | "matatu_parcel" | undefined;
  parcelDestination?: string | undefined;
  parcelService?: string | undefined;
  artwork?: ArtworkMode | undefined;
  fileName?: string | undefined;
  binding?: string | undefined;
  boundCopies?: number | undefined;
  notes?: string | undefined;
  /** Custom size in cm, e.g. "5 × 7 cm". */
  size?: string | undefined;
  /** "Laminate it too" add-on chosen. */
  laminate?: boolean | undefined;
  /** Sticker lamination finish; charged per A4 production sheet. */
  stickerLamination?: "None" | "Matte" | "Glossy" | undefined;
  /** Sticker lamination finish; charged per individual sticker. */
  laminatedSheets?: number | undefined;
  /** Bulk jobs: each document's pages per copy and number of copies. */
  documents?: BulkDocument[] | undefined;
};

export type BulkDocument = { pages: number; copies: number };
/** Total printed pages across every document and copy. */
export const documentPages = (docs: BulkDocument[]) => docs.reduce((n, x) => n + (Number.isInteger(x.pages) && x.pages > 0 && Number.isInteger(x.copies) && x.copies > 0 ? x.pages * x.copies : 0), 0);
export const bulkOrderValid = (docs: BulkDocument[]) => docs.length > 0 && docs.every((x) => Number.isInteger(x.pages) && x.pages > 0 && Number.isInteger(x.copies) && x.copies > 0) && documentPages(docs) >= BULK_MIN_PAGES;
export const orderQuantity = (d: ServiceDetail, s: OrderState) => d.documents && s.documents ? documentPages(s.documents) : s.quantity;

/** Sheets to laminate: the customer's number, else the whole order. */
export const laminatedSheets = (s: OrderState) => Math.max(1, s.laminatedSheets ?? s.quantity);

export type QuoteLine = { label: string; amount?: number | undefined };
export type Quote = { lines: QuoteLine[]; total: number; pending: string[]; unit?: number | undefined };

export const turnaroundAllowed = (t: Turnaround, zoneId?: string) =>
  !t.nairobiOnly || !zoneId || DELIVERY_ZONES.find((z) => z.id === zoneId)?.nairobi === true;

const fmt = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

/** Live order breakdown. Amounts that are not configured yet go to `pending`, never guessed. */
export function quoteOrder(d: ServiceDetail, s: OrderState): Quote {
  const lines: QuoteLine[] = [];
  const q = orderQuantity(d, s);
  const unit = d.documents ? bulkPrintRate(q, (s.selected["Print colour"] ?? s.selected["Copy colour"] ?? "Black & white") as "Black & white" | "Colour", (s.selected["Print sides"] ?? "Single-sided") as "Single-sided" | "Double-sided") : d.customSize ? undefined : unitPrice(d, s.selected);
  const quantityLabel = `${q.toLocaleString("en-KE")} ${d.documents ? "printed sides" : q === 1 ? d.unit : d.units}`;
  if (d.customSize) {
    const sticker = stickerPricing(s.size, q);
    if (!sticker.piecesPerSheet) {
      lines.push({ label: quantityLabel });
    } else {
      lines.push({ label: `TicTac sticker printing — ${q.toLocaleString("en-KE")} ${q === 1 ? "sticker" : "stickers"} × ${fmt(sticker.unitPrice ?? 0)} per sticker`, amount: q * (sticker.unitPrice ?? 0) });
      if (s.stickerLamination && s.stickerLamination !== "None") {
        lines.push({ label: `${s.stickerLamination} lamination — ${q.toLocaleString("en-KE")} ${q === 1 ? "sticker" : "stickers"} × ${fmt(STICKER_LAMINATION_FEE)}`, amount: q * STICKER_LAMINATION_FEE });
      }
    }
  } else {
    lines.push({ label: unit !== undefined ? `${quantityLabel} × ${fmt(unit)}` : quantityLabel, amount: unit !== undefined ? unit * q : undefined });
  }

  if (d.binding && s.binding && s.binding !== d.binding[0]?.label) {
    const b = d.binding.find((x) => x.label === s.binding);
    const copies = Math.max(1, s.boundCopies ?? 1);
    if (b) lines.push({ label: `${b.label} × ${copies} ${copies === 1 ? "copy" : "copies"}`, amount: b.fee !== undefined ? b.fee * copies : undefined });
  }
  if (d.laminate && s.laminate) {
    const n = laminatedSheets(s);
    lines.push({ label: `Lamination (${d.laminate.label}) × ${n.toLocaleString("en-KE")} ${n === 1 ? "sheet" : "sheets"}`, amount: d.laminate.fee * n });
  }
  if (d.printJob) {
    if (s.artwork === "design") lines.push({ label: "Designing fee", amount: d.designFee });
    const t = TURNAROUND.find((x) => x.id === (s.turnaround ?? "standard"));
    if (t && t.rate > 0) lines.push({ label: `${t.label} turnaround (${t.time})`, amount: turnaroundFee(t, itemValue(d, s)) });
    const z = DELIVERY_ZONES.find((x) => x.id === s.zone);
  }
  return {
    lines,
    unit,
    total: lines.reduce((sum, l) => sum + (l.amount ?? 0), 0),
    pending: lines.filter((l) => l.amount === undefined).map((l) => l.label),
  };
}

/** Human-readable order lines, shared by the WhatsApp message and the cart. */
export function orderDetails(d: ServiceDetail, s: OrderState): string[] {
  const out = d.options.map((g) => `${g.label}: ${s.selected[g.label]}`);
  if (d.documents && s.documents?.length) out.unshift(...s.documents.map((x, i) => `Document ${i + 1}: ${x.pages} ${x.pages === 1 ? "page" : "pages"} × ${x.copies} ${x.copies === 1 ? "copy" : "copies"}`));
  if (d.customSize) {
    out.unshift(`Size: ${s.size?.trim() || "not sure — please advise"}`);
    out.push("Material: TicTac sticker paper");
    if (s.stickerLamination && s.stickerLamination !== "None") out.push(`Lamination: ${s.stickerLamination}`);
  }
  if (d.binding && s.binding && s.binding !== d.binding[0]?.label) out.push(`Binding: ${s.binding} (${Math.max(1, s.boundCopies ?? 1)} bound ${(s.boundCopies ?? 1) === 1 ? "copy" : "copies"})`);
  if (d.laminate && s.laminate) out.push(`Lamination: ${d.laminate.label} × ${laminatedSheets(s).toLocaleString("en-KE")} ${laminatedSheets(s) === 1 ? "sheet" : "sheets"}`);
  if (d.printJob) {
    const t = TURNAROUND.find((x) => x.id === (s.turnaround ?? "standard"));
    if (t) { const f = turnaroundFee(t, itemValue(d, s)); out.push(`Turnaround: ${t.label} — ${t.time}${t.rate === 0 ? " (no extra)" : f !== undefined ? ` (+${fmt(f)})` : " (charge confirmed on WhatsApp)"}`); }
    const z = DELIVERY_ZONES.find((x) => x.id === s.zone);
    out.push(z ? `Delivery: ${z.label}${s.date ? ` on ${s.date}` : ""} · ${s.deliveryMethod === "matatu_parcel" ? `Matatu Stage Parcel (${fmt(MATATU_PARCEL_DELIVERY_FEE_KES)})` : z.id === "outside-nairobi" ? `Upcountry Courier (${fmt(z.fee ?? 0)})` : `Direct Doorstep Rider (${fmt(z.fee ?? 0)})`}` : "Delivery: I'll pick up at the shop in Ngara");
    if (s.deliveryMethod === "matatu_parcel") {
      if (s.parcelDestination?.trim()) out.push(`Matatu parcel destination / stage: ${s.parcelDestination.trim()}`);
      if (s.parcelService?.trim()) out.push(`Preferred SACCO / matatu service: ${s.parcelService.trim()}`);
    }
    if (z?.id === "outside-nairobi") {
      if (s.deliveryTown?.trim()) out.push(`Destination town: ${s.deliveryTown.trim()}`);
      if (s.deliveryCourier?.trim()) out.push(`Preferred courier / parcel office: ${s.deliveryCourier.trim()}`);
    }
    if (s.artwork === "design") out.push("Artwork: I need design assistance");
    else if (s.artwork === "ready" && s.fileName) out.push(`Artwork: ${s.fileName} (I'll attach it in this chat)`);
    else out.push("Artwork: I'll send it on WhatsApp");
  }
  return out;
}

export function buildOrderMessage(a: { service: string; detail: ServiceDetail; state: OrderState }) {
  const { detail: d, state: s } = a;
  const quote = quoteOrder(d, s);
  const priced = quote.lines.filter((l) => l.amount !== undefined && l.amount > 0);
  return [
    "Order — Ngara Tech Hub",
    "",
    `Service: ${a.service}`,
    `Quantity: ${orderQuantity(d, s).toLocaleString("en-KE")} ${d.documents ? "pages" : s.quantity === 1 ? d.unit : d.units}`,
    ...orderDetails(d, s),
    s.notes?.trim() ? `Notes: ${s.notes.trim()}` : null,
    priced.length ? "" : null,
    ...priced.map((l) => `${l.label}: ${fmt(l.amount ?? 0)}`),
    priced.length ? `Estimated total: ${fmt(quote.total)}` : null,
    quote.pending.length ? `To confirm: ${quote.pending.join(", ")}` : null,
    "",
    "Please confirm the final price before you start.",
  ].filter((l) => l !== null).join("\n");
}

/* ---------------- Price list ---------------- */

export type PriceRow = { service: string; unit: string; items: { label: string; price: number }[]; note?: string };

/** Owner-supplied prices for the Services page price list. Hidden-price and unpriced services are left out. */
export function priceList(names: string[]): PriceRow[] {
  const rows: PriceRow[] = [];
  for (const service of names) {
    const d = SERVICE_DETAILS[service];
    if (!d || d.hideCardPrice) continue;
    const group = d.options.find((g) => g.choices.some((c) => c.price !== undefined));
    const items = group
      ? group.choices.filter((c): c is Choice & { price: number } => c.price !== undefined).map((c) => ({ label: c.label, price: c.price }))
      : d.price !== undefined ? [{ label: "", price: d.price }] : [];
    if (!items.length) continue;
    const note = service === "Lamination" ? "Printing charged separately" : d.laminate ? `Lamination +KES ${d.laminate.fee} / sheet` : undefined;
    rows.push({ service, unit: d.unit, items, ...(note ? { note } : {}) });
  }
  return rows;
}
export const BULK_MIN_PAGES = 200;
