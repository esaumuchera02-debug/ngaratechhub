import { createFileRoute } from "@tanstack/react-router";
import { productSlug } from "@/lib/product-slug";
import { SITE_URL } from "@/lib/seo";

export const STATIC_PATHS = [
  ["/", "1.0"],
  ["/services", "0.9"],
  ["/construction-printing-nairobi", "0.9"],
  ["/services/bulk-printing-ngara", "0.9"],
  ["/services/photocopying-ngara", "0.9"],
  ["/services/printing/bulk-printing", "0.8"],
  ["/services/printing/bulk-photocopying", "0.8"],
  ["/services/printing/bulk-scanning", "0.8"],
  ["/services/printing/photocopying", "0.8"],
  ["/services/printing/documents", "0.8"],
  ["/services/printing/a3-printing", "0.8"],
  ["/services/printing/photo-printing", "0.8"],
  ["/services/printing/lamination", "0.8"],
  ["/services/printing/business-cards", "0.8"],
  ["/services/printing/envelopes", "0.8"],
  ["/services/printing/certificates", "0.8"],
  ["/services/printing/letterheads", "0.8"],
  ["/services/printing/passport-photo-printing", "0.8"],
  ["/services/printing/stickers-labels", "0.8"],
  ["/services/printing/flyers", "0.8"],
  ["/services/printing/brochures", "0.8"],
  ["/services/printing/campaign-printing", "0.8"],
  ["/services/printing/corporate-branding", "0.8"],
  ["/services/printing/ready-made-print-packages", "0.8"],
  ["/services/academic-printing-ngara", "0.9"],
  ["/services/printing/phone-accessories", "0.8"],
  ["/shop", "0.9"],
  ["/about", "0.6"],
  ["/contact", "0.8"],
  ["/privacy", "0.4"],
  ["/cookies", "0.4"],
  ["/terms", "0.3"],
  ["/refunds", "0.3"],
] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("products")
            .select("id,name,updated_at")
            .eq("active", true);

          if (error) throw error;

          const staticUrls = STATIC_PATHS.map(([path, priority]) =>
            `<url><loc>${escapeXml(`${SITE_URL}${path}`)}</loc><priority>${priority}</priority></url>`,
          );

          const productUrls = (data ?? []).map((product) => {
            const date = product.updated_at ? new Date(product.updated_at) : null;
            const lastmod = date && !Number.isNaN(date.getTime())
              ? `<lastmod>${date.toISOString().slice(0, 10)}</lastmod>`
              : "";
            const loc = `${SITE_URL}/shop/${productSlug({ id: product.id, name: product.name })}`;
            return `<url><loc>${escapeXml(loc)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.7</priority></url>`;
          });

          const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...productUrls].map((url) => `  ${url}`).join("\n")}
</urlset>`;

          return new Response(xml, {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=300, s-maxage=300",
            },
          });
        } catch (error) {
          console.error("[sitemap] Failed to generate sitemap", error);
          return new Response("Unable to generate sitemap", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      },
    },
  },
});
