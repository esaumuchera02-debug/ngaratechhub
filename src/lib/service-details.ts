// Per-service detail content for the clickable service cards on /services.
// PRICES: only the owner-supplied starting prices live here (KES). Every other
// service shows "price confirmed on WhatsApp" — never invent prices, option
// surcharges, delivery fees or turnaround times.

export type Choice = { label: string; price?: number };
export type OptionGroup = { label: string; choices: Choice[] };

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
};

const SIDES: OptionGroup = { label: "Print sides", choices: [{ label: "Single-sided" }, { label: "Double-sided" }] };
const COLOUR: OptionGroup = { label: "Print colour", choices: [{ label: "Black & white" }, { label: "Colour" }] };
const COLOUR_FIRST: OptionGroup = { label: "Print colour", choices: [{ label: "Colour" }, { label: "Black & white" }] };
const DESIGN: OptionGroup = { label: "Design", choices: [{ label: "I have a design" }, { label: "Design it for me" }] };

export const SERVICE_DETAILS: Record<string, ServiceDetail> = {
  "Bulk Printing": {
    about: "High-volume printing for notes, assignments, past papers, reports, manuals and office documents — handled in one visit.",
    unit: "page", units: "pages",
    options: [COLOUR, SIDES, { label: "Finishing", choices: [{ label: "None" }, { label: "Stapled" }, { label: "Spiral binding" }] }],
    quantities: [50, 100, 250, 500, 1000],
    includes: ["Black & white or full-colour runs", "Single or double-sided", "Students, offices, churches and schools"],
    link: { to: "/services/bulk-printing-ngara", label: "More about bulk printing in Ngara" },
  },
  Photocopying: {
    about: "Quick, clean copies of documents, IDs, certificates and notes — single copies or bulk runs.",
    unit: "copy", units: "copies",
    options: [COLOUR, SIDES],
    quantities: [10, 50, 100, 250, 500],
    includes: ["Single copies or bulk runs", "Black & white or colour", "Small jobs done while you wait"],
    link: { to: "/services/photocopying-ngara", label: "More about photocopying in Ngara" },
  },
  "Document Printing": {
    about: "Crisp prints for school, office and personal documents from your PDF, Word file or phone.",
    price: 20, unit: "page", units: "pages",
    options: [{ label: "Print colour", choices: [{ label: "Black & white", price: 20 }, { label: "Colour", price: 20 }] }, SIDES],
    quantities: [1, 5, 10, 25, 50],
    includes: ["PDF, Word, images or phone files", "Black & white or colour", "Most small prints ready while you wait"],
  },
  "Colour Printing": {
    about: "Vibrant colour prints for photos, charts, presentations and school projects.",
    unit: "page", units: "pages",
    options: [{ label: "Paper", choices: [{ label: "Standard printing paper" }, { label: "Quality card stock" }] }, SIDES],
    quantities: [1, 10, 25, 50, 100],
    includes: ["Photos, charts and presentations", "Standard paper or card stock"],
  },
  "Business Cards": {
    about: "Sharp, professional business cards on quality card stock that leave a lasting impression.",
    price: 10, unit: "card", units: "cards",
    options: [SIDES, DESIGN],
    quantities: [50, 100, 200, 500, 1000],
    includes: ["Quality card stock", "Single or double-sided", "We can design it for you"],
  },
  Envelopes: {
    about: "Branded envelopes printed with your logo, address and contact details.",
    price: 25, unit: "envelope", units: "envelopes",
    options: [COLOUR_FIRST, DESIGN],
    quantities: [25, 50, 100, 250, 500],
    includes: ["Your logo and address", "Matches your letterheads and cards"],
  },
  Certificates: {
    about: "Certificates for schools, workshops, churches, events and awards — printed with names ready to present.",
    price: 60, unit: "certificate", units: "certificates",
    options: [{ label: "Paper", choices: [{ label: "Quality card stock" }, { label: "Standard printing paper" }] }, DESIGN],
    quantities: [1, 10, 25, 50, 100],
    includes: ["Individual names on each certificate", "School, event and award designs"],
  },
  Letterheads: {
    about: "Professional letterheads that make every letter, invoice and quotation look official.",
    price: 45, unit: "letterhead", units: "letterheads",
    options: [COLOUR_FIRST, DESIGN],
    quantities: [25, 50, 100, 250, 500],
    includes: ["Your logo and contact details", "Matches your envelopes and cards"],
  },
  "Stickers & Product Labels": {
    about: "Custom-cut stickers and product labels in any shape and size, including water-resistant bottle labels.",
    unit: "piece", units: "pieces",
    options: [
      { label: "Type", choices: [{ label: "Stickers" }, { label: "Product labels" }, { label: "Water bottle labels" }] },
      { label: "Material", choices: [{ label: "Sticker / label material" }, { label: "Water-resistant label material" }] },
    ],
    quantities: [50, 100, 250, 500, 1000],
    includes: ["Any shape and size", "Water-resistant options for bottles"],
  },
  "Posters & Flyers": {
    about: "Eye-catching flyers and posters for events, promotions, churches and announcements.",
    unit: "piece", units: "pieces",
    options: [{ label: "Type", choices: [{ label: "Flyers", price: 20 }, { label: "Posters" }] }, COLOUR_FIRST, DESIGN],
    quantities: [50, 100, 250, 500, 1000],
    includes: ["Events, promotions and announcements", "We can design it for you"],
  },
  Brochures: {
    about: "Clear, professional folded brochures that carry your message.",
    unit: "brochure", units: "brochures",
    options: [COLOUR_FIRST, DESIGN],
    quantities: [50, 100, 250, 500],
    includes: ["Folded brochures", "We can design it for you"],
  },
  "Election & Campaign Printing": {
    about: "Posters, flyers, stickers and branded materials for candidates, campaign teams, parties and organisations.",
    unit: "piece", units: "pieces",
    options: [{ label: "Item", choices: [{ label: "Campaign posters" }, { label: "Flyers & brochures" }, { label: "Campaign stickers" }, { label: "Branded materials" }] }, DESIGN],
    quantities: [100, 500, 1000, 5000],
    includes: ["Candidates, parties and campaign teams", "Large quantities welcome"],
  },
  "Corporate Printing & Branding": {
    about: "Branded materials that keep your business consistent and recognisable.",
    unit: "piece", units: "pieces",
    options: [{ label: "Item", choices: [{ label: "Branded stationery" }, { label: "Business cards" }, { label: "Letterheads & envelopes" }, { label: "Other branded materials" }] }, DESIGN],
    quantities: [50, 100, 250, 500],
    includes: ["Consistent branding across materials", "Graphic design available"],
  },
  "Phone Accessories": {
    about: "Chargers, earbuds, cases, screen protectors, cables and genuine Oraimo gear — in our Ngara shop.",
    unit: "item", units: "items",
    options: [{ label: "Accessory", choices: [{ label: "Phone charger" }, { label: "Earbuds / earphones" }, { label: "Screen protector" }, { label: "Phone case" }, { label: "Charging cable" }, { label: "Oraimo accessory" }] }],
    quantities: [1, 2, 3, 5],
    includes: ["Android and iPhone", "Genuine Oraimo products"],
    link: { to: "/shop", label: "Browse the online shop" },
  },
};

/** Lowest starting price for a service (base or any priced choice). */
export function startingPrice(d: ServiceDetail): number | undefined {
  const prices = [d.price, ...d.options.flatMap((g) => g.choices.map((c) => c.price))].filter((p): p is number => typeof p === "number");
  return prices.length ? Math.min(...prices) : undefined;
}

/** Unit price for the current selection: a priced choice wins, else the base price. */
export function unitPrice(d: ServiceDetail, selected: Record<string, string>): number | undefined {
  for (const g of d.options) {
    const c = g.choices.find((x) => x.label === selected[g.label]);
    if (c && g.choices.some((x) => x.price !== undefined)) return c.price;
  }
  return d.price;
}

export function buildOrderMessage(a: {
  service: string;
  detail: ServiceDetail;
  selected: Record<string, string>;
  quantity: number;
  notes?: string;
}) {
  const { detail: d } = a;
  const price = unitPrice(d, a.selected);
  const fmt = (n: number) => `KES ${n.toLocaleString("en-KE")}`;
  return [
    "Order — Ngara Tech Hub",
    "",
    `Service: ${a.service}`,
    ...d.options.map((g) => `${g.label}: ${a.selected[g.label]}`),
    `Quantity: ${a.quantity} ${a.quantity === 1 ? d.unit : d.units}`,
    price !== undefined ? `Starting price: ${fmt(price)} per ${d.unit} (estimate ${fmt(price * a.quantity)})` : null,
    a.notes?.trim() ? `Notes: ${a.notes.trim()}` : null,
    "",
    price !== undefined ? "Please confirm the final price and when it can be ready." : "Please confirm the price and when it can be ready.",
  ].filter((l) => l !== null).join("\n");
}
