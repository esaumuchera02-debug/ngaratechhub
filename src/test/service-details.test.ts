import { describe, it, expect } from "vitest";
import { SERVICE_DETAILS, buildOrderMessage, startingPrice, unitPrice, type ServiceDetail } from "@/lib/service-details";
import { SHOWCASE } from "@/lib/services";

const d = new Proxy(SERVICE_DETAILS, { get: (t, k: string) => t[k]! }) as Record<string, ServiceDetail>;

describe("owner-supplied printing prices (KES)", () => {
  it("business cards start at 10", () => expect(startingPrice(d["Business Cards"])).toBe(10));
  it("envelopes start at 25", () => expect(startingPrice(d["Envelopes"])).toBe(25));
  it("certificates start at 60", () => expect(startingPrice(d["Certificates"])).toBe(60));
  it("flyers start at 20", () => expect(unitPrice(d["Posters & Flyers"], { Type: "Flyers" })).toBe(20));
  it("letterheads start at 45", () => expect(startingPrice(d["Letterheads"])).toBe(45));
  it("documents: black & white 20, colour 20", () => {
    expect(unitPrice(d["Document Printing"], { "Print colour": "Black & white" })).toBe(20);
    expect(unitPrice(d["Document Printing"], { "Print colour": "Colour" })).toBe(20);
  });
  it("posters have no invented price", () => expect(unitPrice(d["Posters & Flyers"], { Type: "Posters" })).toBeUndefined());
  it("services without a supplied price show none", () => {
    for (const s of ["Bulk Printing", "Photocopying", "Colour Printing", "Stickers & Product Labels", "Brochures", "Election & Campaign Printing", "Corporate Printing & Branding", "Phone Accessories"]) {
      expect(startingPrice(d[s])).toBeUndefined();
    }
  });
  it("every service card has detail content", () => {
    for (const s of SHOWCASE) expect(SERVICE_DETAILS[s.name], s.name).toBeDefined();
  });
});

describe("WhatsApp order message", () => {
  it("includes choices, quantity and estimate", () => {
    const msg = buildOrderMessage({ service: "Business Cards", detail: d["Business Cards"], selected: { "Print sides": "Double-sided", Design: "I have a design" }, quantity: 100 });
    expect(msg).toContain("Print sides: Double-sided");
    expect(msg).toContain("Quantity: 100 cards");
    expect(msg).toContain("KES 10 per card (estimate KES 1,000)");
  });
  it("adds no price line for unpriced services", () => {
    const msg = buildOrderMessage({ service: "Bulk Printing", detail: d["Bulk Printing"], selected: { "Print colour": "Colour", "Print sides": "Single-sided", Finishing: "None" }, quantity: 500 });
    expect(msg).not.toMatch(/KES/);
  });
});
