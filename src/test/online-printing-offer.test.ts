import { describe, expect, it } from "vitest";
import {
  onlinePrintingDiscountForAmount,
  onlinePrintingDiscountForCart,
  isOnlinePrintingDiscountEligible,
} from "@/lib/online-printing-offer";

describe("first online printing promotion", () => {
  it("discounts eligible retail print orders by 10 percent", () => {
    expect(onlinePrintingDiscountForAmount("Posters & Flyers", 1000)).toBe(100);
    expect(onlinePrintingDiscountForAmount("Business Cards", 3500)).toBe(350);
  });

  it("caps the discount at KES 500 per order", () => {
    expect(onlinePrintingDiscountForAmount("Stickers & Product Labels", 5000)).toBe(500);
    expect(onlinePrintingDiscountForAmount("Stickers & Product Labels", 12000)).toBe(500);
  });

  it("keeps bulk printing and non-marketing print services at normal prices", () => {
    expect(onlinePrintingDiscountForAmount("Bulk Printing", 5000)).toBe(0);
    expect(onlinePrintingDiscountForAmount("Bulk Photocopying", 5000)).toBe(0);
    expect(onlinePrintingDiscountForAmount("Document Printing", 1000)).toBe(0);
    expect(isOnlinePrintingDiscountEligible("Bulk Printing")).toBe(false);
  });

  it("applies one KES 500 cap across all eligible print lines in a mixed cart", () => {
    const items = [
      { price: 3500, qty: 1, printOrder: { serviceKey: "Posters & Flyers" } },
      { price: 2500, qty: 1, printOrder: { serviceKey: "Business Cards" } },
      { price: 800, qty: 1, printOrder: { serviceKey: "Bulk Printing" } },
      { price: 600, qty: 1 },
    ];
    expect(onlinePrintingDiscountForCart(items)).toBe(500);
  });
});
