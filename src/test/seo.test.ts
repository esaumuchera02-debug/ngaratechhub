import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pageHead, privatePageHead, localBusinessJsonLd, SITE_URL } from "@/lib/seo";
import { SERVICE_SLUGS } from "@/lib/services";
import { STATIC_PATHS } from "@/routes/sitemap[.]xml";

describe("Search indexing policy", () => {
  it("identifies the primary custom domain, not its redirecting hosting alias", () => {
    expect(SITE_URL).toBe("https://www.ngaratech.co.ke");
    expect(pageHead("/services", "Services", "Printing services").links).toEqual([
      { rel: "canonical", href: "https://www.ngaratech.co.ke/services" },
    ]);
  });

  it("uses a self-referencing published canonical for each public page", () => {
    for (const path of ["/", "/shop", "/services", "/about", "/contact", "/services/academic-printing-ngara", ...Object.values(SERVICE_SLUGS).map((slug) => `/services/printing/${slug}`)]) {
      const head = pageHead(path, path, "Page description");
      expect(head.links).toEqual([{ rel: "canonical", href: `${SITE_URL}${path}` }]);
      expect(head.meta).toContainEqual({ name: "robots", content: "index, follow" });
    }
  });

  it("keeps administration out of search results", () => {
    for (const path of ["/admin", "/auth"]) {
      expect(privatePageHead(path, "Administration", "Private page").meta).toContainEqual({ name: "robots", content: "noindex, follow" });
    }
  });

  it("lists exactly the 32 public content URLs, excluding cart and admin", () => {
    const urls = STATIC_PATHS.map(([path]) => `${SITE_URL}${path}`);
    const paths = ["/", "/services", "/construction-printing-nairobi", "/services/bulk-printing-ngara", "/services/photocopying-ngara", "/shop", "/about", "/contact", "/privacy", "/cookies", "/terms", "/refunds", "/services/printing/ready-made-print-packages", "/services/academic-printing-ngara", ...Object.values(SERVICE_SLUGS).map((slug) => `/services/printing/${slug}`)];
    expect(urls).toHaveLength(33);
    expect(new Set(urls)).toEqual(new Set(paths.map((path) => `${SITE_URL}${path}`)));
    expect(urls).not.toContain(`${SITE_URL}/cart`);
    expect(urls).not.toContain(`${SITE_URL}/admin`);
  });

  it("applies public crawl access and sitemap discovery to Googlebot", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    const google = robots.split(/User-agent: Googlebot\s*/)[1]?.split(/User-agent:/)[0];
    expect(google).toContain("Allow: /");
    expect(google).toContain("Disallow: /admin");
    expect(google).not.toMatch(/Disallow: \/\s*$/m);
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it("uses verified daily opening hours, payments and one business identity", () => {
    expect(localBusinessJsonLd["@type"]).toEqual(["LocalBusiness", "Organization"]);
    expect(localBusinessJsonLd["@id"]).toBe(`${SITE_URL}/#business`);
    expect(localBusinessJsonLd.telephone).toBe("+254769705399");
    expect(localBusinessJsonLd.openingHoursSpecification.dayOfWeek).toHaveLength(7);
    expect(localBusinessJsonLd.openingHoursSpecification.opens).toBe("09:00");
    expect(localBusinessJsonLd.openingHoursSpecification.closes).toBe("19:00");
    expect(localBusinessJsonLd.paymentAccepted).toBe("M-PESA, Card, Cash");
  });
});