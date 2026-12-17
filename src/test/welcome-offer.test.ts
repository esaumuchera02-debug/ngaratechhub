import { describe, expect, it } from "vitest";
import { normalizeWelcomeOfferPhone } from "@/lib/welcome-offer.functions";

describe("welcome offer Kenyan phone validation", () => {
  it.each([
    ["0712 345 678", "0712345678"],
    ["0712-345-678", "0712345678"],
    ["(0712) 345 678", "0712345678"],
    ["+254 712 345 678", "+254712345678"],
    ["254712345678", "254712345678"],
    ["712345678", "712345678"],
  ])("normalizes formatting for %s", (input, expected) => {
    expect(normalizeWelcomeOfferPhone(input)).toBe(expected);
  });

  it("allows an empty optional phone number", () => {
    expect(normalizeWelcomeOfferPhone("")).toBe("");
    expect(normalizeWelcomeOfferPhone("   ")).toBe("");
  });

  it.each(["123", "071234567", "0812345678", "+254812345678", "07123456789"])(
    "rejects invalid Kenyan mobile number %s",
    (input) => {
      expect(() => normalizeWelcomeOfferPhone(input)).toThrow(
        "Enter a valid Kenyan mobile number, or leave it blank.",
      );
    },
  );
});
