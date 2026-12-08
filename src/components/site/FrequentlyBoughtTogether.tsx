import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getFrequentlyBoughtTogether } from "@/lib/shop-growth.functions";
import { formatKES } from "@/lib/business";
import { productSlug } from "@/lib/products";

export function FrequentlyBoughtTogether({ productId }: { productId: string }) {
  const { data = [] } = useQuery({
    queryKey: ["frequently-bought-together", productId],
    queryFn: () => getFrequentlyBoughtTogether({ data: { productId } }),
    staleTime: 5 * 60 * 1000,
  });
  if (!data.length) return null;
  return (
    <section className="mt-12 border-t pt-8" aria-labelledby="frequently-bought-title">
      <h2 id="frequently-bought-title" className="text-2xl font-bold">Frequently bought together</h2>
      <p className="mt-2 text-sm text-muted-foreground">Based on products customers have purchased together.</p>
      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.map((item: { id: string; name: string; price: number | null; image_url: string | null }) => (
          <Link key={item.id} to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} className="group min-w-0">
            <div className="aspect-square overflow-hidden rounded-lg bg-surface">
              {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain transition-transform group-hover:scale-105" /> : <div className="grid h-full place-items-center text-muted-foreground">Product</div>}
            </div>
            <h3 className="mt-2 font-semibold group-hover:underline">{item.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{item.price != null ? formatKES(item.price) : "Price on request"}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
