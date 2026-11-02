import { describe, it, expect } from "vitest";
import { containsPrice, isPrintingEnquiry } from "@/lib/enquiry-reply";

describe("enquiry reply rules", () => {
  it("only printing services get drafts", () => {
    expect(isPrintingEnquiry("Business Cards")).toBe(true);
    expect(isPrintingEnquiry("Phone Chargers")).toBe(false);
    expect(isPrintingEnquiry(null)).toBe(false);
  });
  it("flags invented prices", () => {
    expect(containsPrice("That will be KES 500 for 100 cards")).toBe(true);
    expect(containsPrice("Around 300/= per page")).toBe(true);
    expect(containsPrice("We'll confirm the exact price once we know the quantity.")).toBe(false);
  });
});
