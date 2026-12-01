import { describe, expect, it } from "vitest";
import { customerWaLink } from "@/lib/enquiry-reply";
describe("customerWaLink", () => {
  it("converts local Kenyan numbers", () => expect(customerWaLink("0712 345 678")).toBe("https://wa.me/254712345678"));
  it("keeps international numbers", () => expect(customerWaLink("+254 712 345678")).toBe("https://wa.me/254712345678"));
  it("rejects too-short numbers", () => expect(customerWaLink("123")).toBeNull());
});
