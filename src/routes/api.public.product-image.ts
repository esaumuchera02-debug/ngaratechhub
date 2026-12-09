import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { productImageStoragePath } from "@/lib/product-image-path";

const imagePathSchema = z.string().trim().min(1).max(500).refine(
  (path) => !path.startsWith("/") && !path.includes("..") && !path.includes("\\") && !path.includes("\0"),
);
const PRODUCT_IMAGE_FIELDS = "id,active,image_url,colour_images,variant_images";
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

type ProductImageRow = {
  id: string;
  active: boolean;
  image_url: string | null;
  colour_images: Record<string, string> | null;
  variant_images: Record<string, Record<string, string>> | null;
};

function productUsesImage(product: ProductImageRow, path: string) {
  const values = [
    product.image_url,
    ...Object.values(product.colour_images ?? {}),
    ...Object.values(product.variant_images ?? {}).flatMap((images) => Object.values(images ?? {})),
  ];
  return values.some((value) => productImageStoragePath(value) === path);
}

export const Route = createFileRoute("/api/public/product-image")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const parsed = imagePathSchema.safeParse(new URL(request.url).searchParams.get("path"));
        if (!parsed.success) return new Response("Image not found.", { status: 404 });
        const path = parsed.data;

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: products, error } = await supabaseAdmin.from("products").select(PRODUCT_IMAGE_FIELDS);
          if (error) return new Response("Image unavailable.", { status: 503 });
          const rows = (products ?? []) as unknown as ProductImageRow[];
          let allowed = rows.some((product) => product.active && productUsesImage(product, path));

          // Hidden product images require a currently signed-in administrator on every request.
          if (!allowed) {
            const match = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "");
            if (match?.[1]) {
              const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(match[1]);
              if (!authError && authData.user) {
                const { data: adminRole } = await supabaseAdmin.from("user_roles")
                  .select("id").eq("user_id", authData.user.id).eq("role", "admin").maybeSingle();
                allowed = Boolean(adminRole) && rows.some((product) => productUsesImage(product, path));
              }
            }
          }
          if (!allowed) return new Response("Image not found.", { status: 404 });

          const { data: image, error: downloadError } = await supabaseAdmin.storage.from("product-images").download(path);
          if (downloadError || !image || !ALLOWED_IMAGE_TYPES.has(image.type)) {
            return new Response("Image not found.", { status: 404 });
          }
          return new Response(image, {
            headers: {
              "Content-Type": image.type,
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
              "Content-Disposition": "inline",
            },
          });
        } catch {
          return new Response("Image unavailable.", { status: 503 });
        }
      },
    },
  },
});
