import { describe, it, expect } from "vitest";
import {
  DELIVERY_ZONES, SERVICE_DETAILS, TURNAROUND, buildOrderMessage, orderDetails, cardPrice, quoteOrder, priceList, startingPrice, turnaroundAllowed, unitPrice, bulkPrintRate,
  type ServiceDetail, BULK_MIN_PAGES, documentPages, bulkOrderValid,
} from "@/lib/service-details";
import { cartWhatsAppMessage, refreshConfiguredPrintItem } from "@/lib/cart";
import { SHOWCASE, SERVICE_SLUGS } from "@/lib/services";

function get(name: string): ServiceDetail {
  const x = SERVICE_DETAILS[name];
  if (!x) throw new Error(`missing ${name}`);
  return x;
}
const base = (d: ServiceDetail) => Object.fromEntries(d.options.map((g) => [g.label, g.choices[0]?.label ?? ""]));

describe("print calculator delivery choices", () => {
  it("includes Matatu Stage Parcel fee and handoff details in the calculator order summary", () => {
    const d = get("Business Cards");
    const details = orderDetails(d, {
      selected: base(d), quantity: 100, zone: "ruiru", deliveryMethod: "matatu_parcel",
      parcelDestination: "Ruiru Town — Super Metro Stage", parcelService: "Super Metro",
    });
    expect(details).toContain("Delivery: Ruiru · Matatu Stage Parcel (KES 200)");
    expect(details).toContain("Matatu parcel destination / stage: Ruiru Town — Super Metro Stage");
    expect(details).toContain("Preferred SACCO / matatu service: Super Metro");
  });
});

describe("bulk document minimum", () => {
  it("requires at least 200 total pages for both bulk services", () => {
    expect(BULK_MIN_PAGES).toBe(200);
    expect(bulkOrderValid([{ pages: 199, copies: 1 }])).toBe(false);
    expect(bulkOrderValid([{ pages: 40, copies: 5 }])).toBe(true);
    expect(bulkOrderValid([{ pages: 20, copies: 5 }, { pages: 25, copies: 4 }])).toBe(true);
    for (const name of ["Bulk Printing", "Bulk Photocopying"]) expect(get(name).documents).toBe(true);
  });
  it("counts pages across documents and copies, not sheets", () => {
    expect(documentPages([{ pages: 40, copies: 5 }, { pages: 10, copies: 3 }])).toBe(230);
  });
  it("does not allow empty, zero, fractional or invalid document counts", () => {
    for (const docs of [[], [{ pages: 0, copies: 200 }], [{ pages: 200, copies: 0 }], [{ pages: 200.5, copies: 1 }], [{ pages: NaN, copies: 200 }]]) expect(bulkOrderValid(docs)).toBe(false);
  });
  it("bulk messages and quotes use document totals and confirmed rates", () => {
    for (const name of ["Bulk Printing", "Bulk Photocopying"]) {
      const d = get(name);
      const state = { selected: base(d), quantity: 1, documents: [{ pages: 40, copies: 5 }, { pages: 10, copies: 3 }] };
      const msg = buildOrderMessage({ service: name, detail: d, state });
      expect(msg).toContain("Quantity: 230 pages");
      expect(msg.indexOf("Document 1:")).toBeLessThan(msg.indexOf("Document 2:"));
      const rate = 4;
      expect(quoteOrder(d, state).total).toBe(230 * rate);
      expect(quoteOrder(d, state).lines[0]?.amount).toBe(230 * rate);
      expect(msg).toContain(`Estimated total: KES ${(230 * rate).toLocaleString("en-KE")}`);
    }
  });
});

describe("owner-supplied printing prices (KES)", () => {
  it("business cards start at 10", () => expect(startingPrice(get("Business Cards"))).toBe(10));
  it("envelopes start at 25", () => expect(startingPrice(get("Envelopes"))).toBe(25));
  it("certificates start at 60", () => expect(startingPrice(get("Certificates"))).toBe(60));
  it("flyers and posters use the confirmed size-specific prices", () => {
    const d = get("Posters & Flyers");
    const flyerRates = { A6: 5, A5: 10, A4: 20, A3: 40 };
    const posterRates = { A6: 10, A5: 15, A4: 30, A3: 50 };
    for (const [size, price] of Object.entries(flyerRates)) {
      expect(unitPrice(d, { Type: "Flyers", Size: size })).toBe(price);
      expect(quoteOrder(d, { selected: { ...base(d), Type: "Flyers", Size: size }, quantity: 10 }).total).toBe(price * 10);
    }
    for (const [size, price] of Object.entries(posterRates)) {
      expect(unitPrice(d, { Type: "Posters", Size: size })).toBe(price);
      expect(quoteOrder(d, { selected: { ...base(d), Type: "Posters", Size: size }, quantity: 10 }).total).toBe(price * 10);
    }
    expect(startingPrice(d)).toBe(5);
    expect(d.options.find((group) => group.label === "Paper")?.choices.map((choice) => choice.label)).toEqual(["Standard paper"]);
  });
  it("letterheads start at 45", () => expect(startingPrice(get("Letterheads"))).toBe(45));
  it("documents: black & white 10, colour 20", () => {
    expect(unitPrice(get("Document Printing"), { "Print colour": "Black & white" })).toBe(10);
    expect(unitPrice(get("Document Printing"), { "Print colour": "Colour" })).toBe(20);
  });
  it.each([
    ["Bulk Printing", "Print colour", "Black & white", 4, 800],
    ["Bulk Printing", "Print colour", "Colour", 10, 2000],
    ["Bulk Photocopying", "Copy colour", "Black & white", 4, 800],
    ["Bulk Photocopying", "Copy colour", "Colour", 10, 2000],
  ] as const)("%s %s %s uses KES %i per page", (service, group, colour, rate, total) => {
    const d = get(service);
    const state = { selected: { ...base(d), [group]: colour }, quantity: 1, documents: [{ pages: 40, copies: 5 }] };
    const quote = quoteOrder(d, state);
    expect(unitPrice(d, state.selected)).toBe(rate);
    expect(quote.unit).toBe(rate);
    expect(quote.total).toBe(200 * rate);
  });
  it("photo printing starts at 50 for 4 × 6 inch glossy prints", () => {
    expect(startingPrice(get("Photo Printing"))).toBe(50);
    expect(quoteOrder(get("Photo Printing"), { selected: {}, quantity: 3 }).total).toBe(300);
  });
  it("colour printing was renamed to photo printing", () => {
    expect(SHOWCASE.some((s) => s.name === "Colour Printing")).toBe(false);
    expect(SHOWCASE.some((s) => s.name === "Photo Printing")).toBe(true);
  });
  it("bulk printing card starting price is KES 2, the lowest bulk rate", () => {
    expect(cardPrice(get("Bulk Printing"))).toBe(2);
  });
  it("photocopying starts at KES 10 per copy", () => {
    expect(unitPrice(get("Photocopying"), { "Copy colour": "Black & white" })).toBe(10);
    expect(unitPrice(get("Photocopying"), { "Copy colour": "Colour" })).toBe(10);
    expect(cardPrice(get("Photocopying"))).toBe(10);
  });
  it("brochures are 70 each", () => {
    expect(startingPrice(get("Brochures"))).toBe(70);
    expect(quoteOrder(get("Brochures"), { selected: base(get("Brochures")), quantity: 50 }).total).toBe(3500);
  });
  it("bulk photocopying card starting price is KES 2, the same as bulk printing", () => {
    expect(cardPrice(get("Bulk Photocopying"))).toBe(2);
  });
  it("A3 printing: black & white 20, colour 30 per page", () => {
    const d = get("A3 Printing");
    expect(unitPrice(d, { "Print colour": "Black & white" })).toBe(20);
    expect(unitPrice(d, { "Print colour": "Colour" })).toBe(30);
    expect(cardPrice(d)).toBe(20);
    expect(quoteOrder(d, { selected: { ...base(d), "Print colour": "Colour" }, quantity: 10 }).total).toBe(300);
  });
  it("lamination: ID size 50, A4 70, A3 100 — printing not included", () => {
    const d = get("Lamination");
    expect(unitPrice(d, { Size: "ID size" })).toBe(50);
    expect(unitPrice(d, { Size: "A4" })).toBe(70);
    expect(unitPrice(d, { Size: "A3" })).toBe(100);
    expect(quoteOrder(d, { selected: { Size: "A4" }, quantity: 3 }).total).toBe(210);
    expect(d.about).toMatch(/printing is charged separately/);
  });
  it("other cards still show their starting price", () => expect(cardPrice(get("Business Cards"))).toBe(10));
  it("posters use their selected size price", () => expect(unitPrice(get("Posters & Flyers"), { Type: "Posters", Size: "A4" })).toBe(30));
  it("stickers use sheet-based pricing rather than a per-piece card price", () => {
    expect(startingPrice(get("Stickers & Product Labels"))).toBeUndefined();
    expect(cardPrice(get("Stickers & Product Labels"))).toBeUndefined();
    for (const s of ["Election & Campaign Printing", "Corporate Printing & Branding", "Phone Accessories"]) {
      expect(startingPrice(get(s))).toBeUndefined();
    }
  });
  it("every standard service card has detail content", () => {
    for (const s of SHOWCASE.filter((s) => s.name !== "Construction Printing & Document Protection")) expect(SERVICE_DETAILS[s.name], s.name).toBeDefined();
  });
});

describe("bulk scanning", () => {
  const d = get("Bulk Scanning");
  it("is on the services page with its own page", () => {
    expect(SHOWCASE.some((s) => s.name === "Bulk Scanning")).toBe(true);
    expect(SERVICE_SLUGS["Bulk Scanning"]).toBe("bulk-scanning");
  });
  it("uses the owner-confirmed KES 5 per page", () => {
    expect(startingPrice(d)).toBe(5);
    expect(cardPrice(d)).toBe(5);
    expect(quoteOrder(d, { selected: base(d), quantity: 500 }).total).toBe(2500);
  });
  it("sends the scanning choices with the confirmed price", () => {
    const msg = buildOrderMessage({ service: "Bulk Scanning", detail: d, state: { selected: { ...base(d), "Output file": "Searchable PDF" }, quantity: 500 } });
    expect(msg).toContain("Quantity: 500 pages");
    expect(msg).toContain("Output file: Searchable PDF");
    expect(msg).toContain("500 pages × KES 5: KES 2,500");
    expect(msg).toContain("Estimated total: KES 2,500");
  });
  it("requires at least 200 pages without using the document calculator", () => {
    expect(d.minimumQuantity).toBe(200);
    expect(d.documents).toBeUndefined();
  });
});

describe("turnaround options", () => {
  const d = get("Business Cards");
  const q = (turnaround: "rush" | "standard") => quoteOrder(d, { selected: base(d), quantity: 100, turnaround }).total;
  it("standard same-day / next-day production adds nothing", () => expect(q("standard")).toBe(1000));
  // 100 cards = KES 1,000 item value
  it("rush adds 30% of the item value", () => expect(q("rush")).toBe(1300));
  it("rush has a KES 300 minimum", () => expect(quoteOrder(d, { selected: base(d), quantity: 10, turnaround: "rush" }).total).toBe(400));
  it("offers only standard and rush with same-day production windows", () => {
    expect(TURNAROUND.map((option) => option.id)).toEqual(["rush", "standard"]);
    expect(TURNAROUND.find((option) => option.id === "rush")?.time).toBe("Same-day · within 4 hours");
    expect(TURNAROUND.find((option) => option.id === "standard")?.time).toContain("usually within 24 hours");
  });
  it("rush on a KES 5,000 order adds KES 1,500", () => expect(quoteOrder(d, { selected: base(d), quantity: 500, turnaround: "rush" }).total).toBe(6500));
  it("bulk rush uses total document pages rather than the legacy quantity", () => {
    const b = get("Bulk Printing");
    const quote = quoteOrder(b, { selected: base(b), quantity: 1, documents: [{ pages: 40, copies: 5 }, { pages: 10, copies: 3 }], turnaround: "rush" });
    expect(quote.lines[1]?.amount).toBe(300);
    expect(quote.total).toBe(1220);
    expect(quote.pending).toEqual([]);
  });
  it("rush is Nairobi only", () => {
    const rush = TURNAROUND.find((t) => t.id === "rush");
    if (!rush) throw new Error("Missing rush turnaround");
    expect(turnaroundAllowed(rush, "outside-nairobi")).toBe(false);
    expect(turnaroundAllowed(rush, "ngara")).toBe(true);
    expect(turnaroundAllowed(rush, undefined)).toBe(true);
  });
});

describe("fees the owner has not supplied are never guessed", () => {
  it("adds the KES 500 starting design fee to eligible custom-artwork services", () => {
    const services = ["Business Cards", "Posters & Flyers", "Letterheads", "Certificates", "Stickers & Product Labels", "Envelopes", "Brochures", "Books & Publishing"];
    for (const name of services) {
      const d = get(name);
      expect(d.designFee).toBe(500);
      const quote = quoteOrder(d, { selected: base(d), quantity: 1, artwork: "design", size: d.customSize ? "5 × 7 cm" : undefined });
      expect(quote.lines.some((line) => line.label === "Designing fee" && line.amount === 500)).toBe(true);
      expect(quote.pending).not.toContain("Designing fee");
    }
    const flyers = quoteOrder(get("Posters & Flyers"), { selected: { ...base(get("Posters & Flyers")), Type: "Flyers" }, quantity: 100, artwork: "design" });
    expect(flyers.total).toBe(1000);
  });
  it("no designing fee when the customer has artwork", () => {
    const d = get("Business Cards");
    expect(quoteOrder(d, { selected: base(d), quantity: 100, artwork: "ready" }).lines.map((l) => l.label)).not.toContain("Designing fee");
  });
  it("delivery fees use the configured Ngara estate rate", () => {
    const d = get("Business Cards");
    const quote = quoteOrder(d, { selected: base(d), quantity: 100, zone: "ngara" });
    expect(quote.total).toBe(1000);
    expect(quote.pending).toEqual([]);
  });
  it("tape binding is pending and only offered on bulk and document printing", () => {
    const d = get("Bulk Printing");
    const quote = quoteOrder(d, { selected: base(d), quantity: 200, binding: "Tape binding", boundCopies: 4 });
    expect(quote.total).toBe(800);
    expect(quote.pending).toContain("Tape binding × 4 copies");
    const withTape = Object.entries(SERVICE_DETAILS).filter(([, x]) => x.binding?.some((b) => b.label === "Tape binding")).map(([n]) => n);
    expect(withTape.sort()).toEqual(["Bulk Photocopying", "Bulk Printing", "Document Printing"]);
  });
});


describe("saved configured printing cart quotes", () => {
  it("refreshes an old A3 line from the current price source instead of retaining a stale confirmation flag", () => {
    const detail = get("A3 Printing");
    const item = {
      id: "svc-A3 Printing-old",
      name: "A3 Printing — 1 page",
      price: null,
      qty: 1,
      pending: ["The printing specifications or price need confirmation."],
      printOrder: {
        serviceKey: "A3 Printing",
        state: { selected: base(detail), quantity: 1, turnaround: "standard" as const },
      },
    };
    const refreshed = refreshConfiguredPrintItem(item);
    expect(refreshed.price).toBe(20);
    expect(refreshed.pending).toBeUndefined();
    expect(refreshed.lines?.[0]?.amount).toBe(20);
  });

  it("includes the configured estate delivery fee in saved printing cart quotes", () => {
    const detail = get("Business Cards");
    const item = {
      id: "svc-business-cards-pending",
      name: "Business Cards — 100 cards",
      price: null,
      qty: 1,
      printOrder: {
        serviceKey: "Business Cards",
        state: { selected: base(detail), quantity: 100, turnaround: "standard" as const, zone: "ngara" },
      },
    };
    const refreshed = refreshConfiguredPrintItem(item);
    expect(refreshed.price).toBe(1000);
    expect(refreshed.pending).toBeUndefined();
  });

  it("does not rewrite bulk-calculator lines that use their dedicated structured quote", () => {
    const item = {
      id: "svc-bulk-structured",
      name: "Bulk Printing — 200 pages",
      price: 800,
      qty: 1,
      printOrder: {
        serviceKey: "Bulk Printing",
        state: { selected: base(get("Bulk Printing")), quantity: 200, documents: [{ pages: 200, copies: 1 }] },
        bulkJob: { documents: [{ pages: 200, copies: 1 }], colour: "bw" as const, paper: "white80" as const, binding: "none" as const, sides: "single" as const },
      },
    };
    expect(refreshConfiguredPrintItem(item)).toBe(item);
  });
});

describe("WhatsApp order message", () => {
  it("includes choices, quantity, turnaround and estimate", () => {
    const d = get("Business Cards");
    const msg = buildOrderMessage({ service: "Business Cards", detail: d, state: { selected: { ...base(d), "Print sides": "Double-sided" }, quantity: 100, turnaround: "standard", artwork: "design" } });
    expect(msg).toContain("Print sides: Double-sided");
    expect(msg).toContain("Quantity: 100 cards");
    expect(msg).toContain("Turnaround: Standard — Same-day or next-day · usually within 24 hours (no extra)");
    expect(msg).toContain("Estimated total: KES 1,500");
    expect(msg).toContain("Designing fee: KES 500");
  });
  it("prices black & white photocopies at KES 10 each", () => {
    const d = get("Photocopying");
    const msg = buildOrderMessage({ service: "Photocopying", detail: d, state: { selected: base(d), quantity: 500 } });
    expect(msg).toContain("Estimated total: KES 5,000");
  });
  it("prices colour photocopies at KES 10 each", () => {
    const d = get("Photocopying");
    const msg = buildOrderMessage({ service: "Photocopying", detail: d, state: { selected: { ...base(d), "Copy colour": "Colour" }, quantity: 200 } });
    expect(msg).toContain("Estimated total: KES 2,000");
  });
  it("bulk photocopying message includes the tiered price estimate", () => {
    const d = get("Bulk Photocopying");
    const msg = buildOrderMessage({ service: "Bulk Photocopying", detail: d, state: { selected: base(d), quantity: 1000 } });
    expect(msg).toContain("Estimated total: KES 3,000");
  });
  it("adds no price line for unpriced services", () => {
    const d = get("Stickers & Product Labels");
    const msg = buildOrderMessage({ service: "Stickers & Product Labels", detail: d, state: { selected: base(d), quantity: 50 } });
    expect(msg).not.toMatch(/KES/);
  });
  it("cart message carries the chosen options", () => {
    const msg = cartWhatsAppMessage([{ id: "x", name: "Business Cards — 100 cards", price: 1000, qty: 1, details: ["Finish: Gloss"] }]);
    expect(msg).toContain("Finish: Gloss");
    expect(msg).toContain("KES 1,000");
  });
});

describe("stickers use per-piece pricing and optional per-piece lamination", () => {
  const d = get("Stickers & Product Labels");
  it("calculates printing price per sticker from the number that fit on an A4 sheet", () => {
    const quote = quoteOrder(d, { selected: base(d), quantity: 50, size: "5 × 7 cm" });
    expect(quote.total).toBe(56.25);
    expect(quote.lines[0]?.label).toContain("50 stickers × KES 1.125 per sticker");
    expect(quote.lines[0]?.amount).toBe(56.25);
  });
  it("adds KES 1 per sticker for matte or glossy lamination", () => {
    for (const finish of ["Matte", "Glossy"] as const) {
      const quote = quoteOrder(d, { selected: base(d), quantity: 50, size: "5 × 7 cm", stickerLamination: finish });
      expect(quote.total).toBe(106.25);
      expect(quote.lines[1]?.amount).toBe(50);
      const message = buildOrderMessage({ service: "Stickers & Product Labels", detail: d, state: { selected: base(d), quantity: 50, size: "5 × 7 cm", stickerLamination: finish } });
      expect(message).toContain("Material: TicTac sticker paper");
      expect(message).toContain(`Lamination: ${finish}`);
      expect(message).toContain("Estimated total: KES 106.25");
    }
  });
  it("charges no lamination when none is selected", () => {
    expect(quoteOrder(d, { selected: base(d), quantity: 50, size: "5 × 7 cm", stickerLamination: "None" }).total).toBe(56.25);
  });
  it("keeps an unknown size pending instead of inventing a quote", () => {
    const quote = quoteOrder(d, { selected: base(d), quantity: 50 });
    expect(quote.total).toBe(0);
    expect(quote.pending.length).toBeGreaterThan(0);
  });
  it("uses the approved hero copy and identifies the TicTac material", () => {
    expect(d.about).toContain("We print stickers and labels of all sizes and shapes.");
    expect(d.about).toContain("we deliver to all counties in Kenya.");
    expect(d.includes.join(" ")).toContain("TicTac sticker paper");
  });
});

describe("laminate it too", () => {
  const b = (d: ServiceDetail) => Object.fromEntries(d.options.map((g) => [g.label, g.choices[0]?.label ?? ""]));
  it("A3 B&W x10 laminated adds KES 100 per sheet", () => {
    const d = get("A3 Printing");
    expect(quoteOrder(d, { selected: b(d), quantity: 10, laminate: true }).total).toBe(1200);
  });
  it("documents laminate only chosen sheets at KES 70", () => {
    const d = get("Document Printing");
    expect(quoteOrder(d, { selected: b(d), quantity: 10, laminate: true, laminatedSheets: 2 }).total).toBe(240);
  });
  it("no lamination when not chosen", () => {
    const d = get("Document Printing");
    expect(quoteOrder(d, { selected: b(d), quantity: 10 }).total).toBe(100);
  });
  it("price list includes confirmed bulk rates", () => {
    const rows = priceList(["Bulk Printing", "Bulk Photocopying", "A3 Printing"]).map((r) => r.service);
    expect(rows).toEqual(["Bulk Printing", "Bulk Photocopying", "A3 Printing"]);
  });
});

describe("owner-approved tiered bulk printing and photocopying rates", () => {
  it.each([
    [200, "Black & white", "Single-sided", 4],
    [200, "Black & white", "Double-sided", 3.5],
    [500, "Black & white", "Single-sided", 3.5],
    [500, "Black & white", "Double-sided", 3],
    [1000, "Black & white", "Single-sided", 3],
    [1000, "Black & white", "Double-sided", 2.5],
    [2500, "Black & white", "Single-sided", 2.5],
    [2500, "Black & white", "Double-sided", 2],
    [200, "Colour", "Single-sided", 10],
    [200, "Colour", "Double-sided", 9],
    [500, "Colour", "Single-sided", 8],
    [500, "Colour", "Double-sided", 7],
    [1000, "Colour", "Single-sided", 6],
    [1000, "Colour", "Double-sided", 5.5],
    [2500, "Colour", "Single-sided", 6],
    [2500, "Colour", "Double-sided", 5.5],
  ] as const)("uses the %s-page %s %s rate", (qty, colour, sides, expected) => {
    expect(bulkPrintRate(qty, colour, sides)).toBe(expected);
  });
});


describe("upcountry parcel destination details", () => {
  it("includes the destination town and preferred parcel office in the WhatsApp order message", () => {
    const d = get("Stickers & Product Labels");
    const message = buildOrderMessage({ service: "Stickers & Product Labels", detail: d, state: {
      selected: base(d), quantity: 50, size: "5 × 7 cm", zone: "outside-nairobi", date: "2026-12-24",
      deliveryTown: "Eldoret", deliveryCourier: "Fargo Courier — Eldoret office",
    } });
    expect(message).toContain("Delivery: Outside Nairobi (upcountry courier) on 2026-12-24");
    expect(message).toContain("Destination town: Eldoret");
    expect(message).toContain("Preferred courier / parcel office: Fargo Courier — Eldoret office");
  });
});
