import { createFileRoute } from "@tanstack/react-router";

const STORE_CODE = "17076947473273664158";
const PAGE_SIZE = 1000;

type InventoryProduct = {
  id: string;
  price: number | null;
  in_stock: boolean;
};

function tsvCell(value: string): string {
  // Google expects tab-separated values. Remove control characters so a product
  // identifier can never create extra columns or rows.
  return value.replace(/[\\t\\r\\n]/g, " ").trim();
}

function formatKesPrice(price: number): string {
  return `${price.toFixed(2)} KES`;
}

export const Route = createFileRoute("/api/public/google-local-inventory.tsv")({
  server: {
    handlers: {
      GET: async () => {
        try {
          // Load the service-role client only inside the server handler.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const products: InventoryProduct[] = [];

          // Page through the catalogue so the feed is not silently truncated
          // by PostgREST's default row limit.
          for (let offset = 0; ; offset += PAGE_SIZE) {
            const { data, error } = await supabaseAdmin
              .from("products")
              .select("id,price,in_stock")
              .eq("active", true)
              .order("id", { ascending: true })
              .range(offset, offset + PAGE_SIZE - 1);

            if (error) {
              console.error("[google-local-inventory] Product query failed", error);
              return new Response("Local inventory feed temporarily unavailable.", {
                status: 503,
                headers: {
                  "Content-Type": "text/plain; charset=utf-8",
                  "Cache-Control": "no-store",
                },
              });
            }

            const page = (data ?? []) as InventoryProduct[];
            products.push(...page);
            if (page.length < PAGE_SIZE) break;
          }

          const rows = [
            ["id", "store_code", "availability", "price"].join("\\t"),
            ...products
              .filter((product) =>
                typeof product.id === "string" &&
                product.id.length > 0 &&
                typeof product.price === "number" &&
                Number.isFinite(product.price) &&
                product.price >= 0 &&
                typeof product.in_stock === "boolean"
              )
              .map((product) => [
                tsvCell(product.id),
                STORE_CODE,
                product.in_stock ? "in_stock" : "out_of_stock",
                formatKesPrice(product.price as number),
              ].join("\\t")),
          ];

          return new Response(`${rows.join("\\n")}\\n`, {
            status: 200,
            headers: {
              "Content-Type": "text/tab-separated-values; charset=utf-8",
              "Content-Disposition": 'attachment; filename="google-local-inventory.tsv"',
              "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch (error) {
          console.error("[google-local-inventory] Feed generation failed", error);
          return new Response("Local inventory feed temporarily unavailable.", {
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
