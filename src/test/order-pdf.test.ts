import { describe, expect, it } from "vitest";
import { createOrderPdf } from "@/lib/documents/order-pdf.server";

const order = {
  id: "12345678-abcd-4ef0-9012-1234567890ab",
  customer_name: "Walk-in Customer",
  amount_kes: 400,
  discount_kes: 100,
  items: [{ name: "Ceramic Screen Protector", quantity: 1, unit_price_kes: 500, sale_type: "walk_in_accessory" }],
  created_at: "2026-12-09T13:57:00.000Z",
};
const payment = { amount_kes: 400, payment_method: "cash", payment_reference: "COUNTER-001" };

describe("online printing discount on customer documents", () => {
  it("prints the dedicated online printing discount on invoices and receipts", () => {
    const discountedOrder = { ...order, online_printing_discount_kes: 350 };
    const invoice = Buffer.from(createOrderPdf(discountedOrder, "invoice"), "latin1").toString("latin1");
    const receipt = Buffer.from(createOrderPdf(discountedOrder, "receipt", payment), "latin1").toString("latin1");
    expect(invoice).toContain("First online print order discount");
    expect(receipt).toContain("First online print order discount");
    expect(invoice).toContain("350");
  });
});

describe("80mm receipt PDF", () => {
  it("embeds the Ngara Tech Hub logo as a grayscale image", () => {
    const bytes = createOrderPdf(order, "receipt", payment, "thermal");
    const pdf = Buffer.from(bytes).toString("latin1");

    expect(pdf).toContain("/MediaBox [0 0 226.77");
    expect(pdf).toContain("/XObject << /Logo 7 0 R >>");
    expect(pdf).toContain("/Subtype /Image /Width 360 /Height 248 /ColorSpace /DeviceGray");
    expect(pdf).toContain("/Filter [/ASCIIHexDecode /DCTDecode]");
    expect(pdf).toContain("/Logo Do Q");
  });

  it("prints the confirmed Ngara Rewards balance and conversion on thermal receipts", () => {
    const loyalty = { pointsEarned: 5, pointsRedeemed: 0, previousBalance: 20, newBalance: 25 };
    const pdf = Buffer.from(createOrderPdf(order, "receipt", payment, "thermal", loyalty)).toString("latin1");

    expect(pdf).toContain("NGARA REWARDS");
    expect(pdf).toContain("Earned: +5 pts");
    expect(pdf).toContain("New balance: 25 pts");
    expect(pdf).toContain("10 points = KES 1");
  });

  it("keeps A4 documents unchanged without the thermal logo resource", () => {
    const pdf = Buffer.from(createOrderPdf(order, "receipt", payment, "a4")).toString("latin1");

    expect(pdf).toContain("/MediaBox [0 0 612 792]");
    expect(pdf).not.toContain("/Logo Do Q");
    expect(pdf).not.toContain("/Subtype /Image");
  });
});
