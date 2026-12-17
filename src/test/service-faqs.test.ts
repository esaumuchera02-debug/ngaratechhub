import { describe, expect, it } from "vitest";
import { SERVICE_SLUGS } from "@/lib/services";
import { serviceFaqs } from "@/lib/service-faqs";

describe("local service FAQs", () => {
  it("provides useful local questions for every service detail route", () => {
    for (const serviceName of Object.keys(SERVICE_SLUGS)) {
      const faqs = serviceFaqs(serviceName);
      expect(faqs.length, serviceName).toBeGreaterThanOrEqual(4);
      expect(faqs.some((faq) => faq.q.toLowerCase().includes("near me")), serviceName).toBe(true);
      expect(faqs.some((faq) => faq.a.includes("Highlands Plaza")), serviceName).toBe(true);
      expect(faqs.some((faq) => faq.a.includes("+254 769 705 399")), serviceName).toBe(true);
    }
  });

  it("includes accurate service-specific minimums and formats", () => {
    expect(serviceFaqs("Bulk Printing").some((faq) => faq.a.includes("200 total pages"))).toBe(true);
    expect(serviceFaqs("Business Cards").some((faq) => faq.a.includes("50 cards"))).toBe(true);
    expect(serviceFaqs("Lamination").some((faq) => faq.a.includes("Printing and lamination are charged separately"))).toBe(true);
  });
});
