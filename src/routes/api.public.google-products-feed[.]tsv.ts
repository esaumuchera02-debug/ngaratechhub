import { createFileRoute } from "@tanstack/react-router";
import { productImageRequestUrl } from "@/lib/product-image-path";
import { productBrand } from "@/lib/shop-catalogue";

const SITE_URL = "https://www.ngaratech.co.ke";
const PAGE_SIZE = 1000;

type CatalogueProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number | null;
  image_url: string | null;
  in_stock: boolean;
  active: boolean;
};

function tsvCell(value: string): string {
  return value.replace(/[\t\r\n]/g, " ").trim();
}

function absoluteImageUrl(value: string | null): string | null {
  if (!value) return null;
  const resolved = productImageRequestUrl(value);
  if (!resolved) return null;
  try {
    const url = new URL(resolved, SITE_URL);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function formatKesPrice(price: number): string {
  return `${price.toFixed(2)} KES`;
}

export const Route = createFileRoute("/api/public/google-products-feed.tsv")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const products: CatalogueProduct[] = [];

          // Keep the primary catalogue IDs identical to the local inventory feed.
          for (let offset = 0; ; offset += PAGE_SIZE) {
            const { data, error } = await supabaseAdmin
              .from("products")
              .select("id,name,description,price,image_url,in_stock,active")
              .eq("active", true)
              .order("id", { ascending: true })
              .range(offset, offset + PAGE_SIZE - 1);

            if (error) {
              console.error("[google-products-feed] Product query failed", error);
              return new Response("Product feed temporarily unavailable.", {
                status: 503,
                headers: {
                  "Content-Type": "text/plain; charset=utf-8",
                  "Cache-Control": "no-store",
                },
              });
            }

            const page = (data ?? []) as CatalogueProduct[];
            products.push(...page);
            if (page.length < PAGE_SIZE) break;
          }

          const rows = [
            ["id", "title", "description", "link", "image_link", "availability", "price", "condition", "brand"].join("\t"),
            ...products.flatMap((product) => {
              const imageLink = absoluteImageUrl(product.image_url);
              if (
                !product.id ||
                !product.name?.trim() ||
                !imageLink ||
                typeof product.price !== "number" ||
                !Number.isFinite(product.price) ||
                product.price < 0 ||
                typeof product.in_stock !== "boolean"
              ) return [];

              const inferredBrand = productBrand({ name: product.name, description: product.description });
              const brand = inferredBrand === "Other" ? "Unbranded" : inferredBrand;
              return [[
                tsvCell(product.id),
                tsvCell(product.name),
                tsvCell(product.description?.trim() || product.name),
                `${SITE_URL}/shop/${encodeURIComponent(product.id)}`,
                imageLink,
                product.in_stock ? "in_stock" : "out_of_stock",
                formatKesPrice(product.price),
                "new",
                tsvCell(brand),
              ].join("\t")];
            }),
          ];

          return new Response(`${rows.join("\n")}\n`, {
            status: 200,
            headers: {
              "Content-Type": "text/tab-separated-values; charset=utf-8",
              "Content-Disposition": 'attachment; filename="google-products-feed.tsv"',
              "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch (error) {
          console.error("[google-products-feed] Feed generation failed", error);
          return new Response("Product feed temporarily unavailable.", {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store",
            },
          });
        }
      },
    },
  },
});
