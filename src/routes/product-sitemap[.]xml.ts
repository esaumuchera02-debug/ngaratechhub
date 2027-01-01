import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin as supabase } from "@/integrations/supabase/client.server";
import { productSlug } from "@/lib/product-slug";

const SITE_URL = "https://www.ngaratech.co.ke";

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/product-sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { data, error } = await supabase
          .from("products")
          .select("id,name,updated_at")
          .eq("active", true)
          .order("updated_at", { ascending: false });

        if (error) {
          console.error("[product-sitemap] Could not load active products", error);
          return new Response("Product sitemap temporarily unavailable", {
            status: 503,
            headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
          });
        }

        const entries = (data ?? []).map((product) => {
          const timestamp = product.updated_at ? Date.parse(product.updated_at) : Number.NaN;
          const lastmod = Number.isNaN(timestamp)
            ? ""
            : `<lastmod>${new Date(timestamp).toISOString()}</lastmod>`;
          const canonicalPath = `/shop/${productSlug({ id: product.id, name: product.name })}`;
          return `<url><loc>${xmlEscape(`${SITE_URL}${canonicalPath}`)}</loc>${lastmod}<changefreq>weekly</changefreq></url>`;
        }).join("");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/shop</loc><changefreq>daily</changefreq></url>
  ${entries}
</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});
