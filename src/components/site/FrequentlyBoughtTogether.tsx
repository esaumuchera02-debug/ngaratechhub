import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { getFrequentlyBoughtTogether } from "@/lib/shop-growth.functions";
import { formatKES } from "@/lib/business";
import { productSlug } from "@/lib/products";
import { toast } from "sonner";

type Companion = { id: string; name: string; price: number | null; image_url: string | null; compatible_models?: string[] | null; available_colours?: string[] | null };
export function FrequentlyBoughtTogether({ productId }: { productId: string }) {
  const { add, setOpen } = useCart();
  const { data = [] } = useQuery({
    queryKey: ["frequently-bought-together", productId],
    queryFn: () => getFrequentlyBoughtTogether({ data: { productId } }),
    staleTime: 5 * 60 * 1000,
  });
  if (!data.length) return null;
  return (
    <section className="mt-12 border-t pt-8" aria-labelledby="frequently-bought-title">
      <h2 id="frequently-bought-title" className="text-2xl font-bold">Frequently bought together</h2>
      <p className="mt-2 text-sm text-muted-foreground">Suggestions based on products purchased together. Check phone compatibility before adding an accessory.</p>
      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.map((item: Companion) => {
          const needsOptions = Boolean(item.compatible_models?.length || item.available_colours?.length);
          return (
            <article key={item.id} className="min-w-0 rounded-xl border bg-card p-3">
              <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} className="group block">
                <div className="aspect-square overflow-hidden rounded-lg bg-surface">
                  {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain transition-transform group-hover:scale-105" /> : <div className="grid h-full place-items-center text-muted-foreground">Product</div>}
                </div>
                <h3 className="mt-2 font-semibold group-hover:underline">{item.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{item.price != null ? formatKES(item.price) : "Price on request"}</p>
              </Link>
              {item.price != null && (needsOptions
                ? <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} className="mt-3 block w-full rounded-md border px-3 py-2 text-center text-xs font-semibold">Choose options</Link>
                : <button type="button" onClick={() => {
                    add({ id: item.id, productId: item.id, name: item.name, price: item.price, details: [] });
                    toast.success(`${item.name} added to your cart`);
                    setOpen(true);
                  }} className="mt-3 w-full rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Add to cart</button>)}
            </article>
          );
        })}
      </div>
    </section>
  );
}
