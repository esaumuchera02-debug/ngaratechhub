import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { getFrequentlyBoughtTogether } from "@/lib/shop-growth.functions";
import { formatKES } from "@/lib/business";
import { productSlug } from "@/lib/products";
import { toast } from "sonner";

type SuggestedProduct = { id: string; name: string; price: number | null; image_url: string | null; compatible_models?: string[] | null; available_colours?: string[] | null };

export function CartRecommendations() {
  const { items, add } = useCart();
  const productIds = [...new Set(items.map((item) => item.productId).filter((id): id is string => Boolean(id)))];
  const { data = [] } = useQuery({
    queryKey: ["cart-companion-recommendations", productIds],
    enabled: productIds.length > 0,
    queryFn: async () => {
      const lists = await Promise.all(productIds.slice(0, 3).map((productId) => getFrequentlyBoughtTogether({ data: { productId } })));
      const seen = new Set(productIds);
      return lists.flat().filter((item: SuggestedProduct) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      }).slice(0, 4) as SuggestedProduct[];
    },
    staleTime: 5 * 60 * 1000,
  });
  if (!data.length) return null;
  return <section className="mt-6 rounded-xl border bg-card p-4" aria-labelledby="cart-recommendations-title">
    <h2 id="cart-recommendations-title" className="font-bold">Complete your order</h2>
    <p className="mt-1 text-xs text-muted-foreground">Accessories customers often purchase with items in your cart.</p>
    <div className="mt-3 grid grid-cols-2 gap-3">
      {data.map((item) => {
        const needsOptions = Boolean(item.compatible_models?.length || item.available_colours?.length);
        return <article key={item.id} className="min-w-0 rounded-lg border p-2">
          <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }}>
            <div className="aspect-square overflow-hidden rounded-md bg-surface">{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain" /> : null}</div>
            <p className="mt-2 line-clamp-2 text-xs font-semibold">{item.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatKES(item.price)}</p>
          </Link>
          {item.price != null && (needsOptions
            ? <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} className="mt-2 block w-full rounded-md border px-2 py-2 text-center text-xs font-semibold">Choose options</Link>
            : <button type="button" onClick={() => { add({ id: item.id, productId: item.id, name: item.name, price: item.price, details: [] }); toast.success(`${item.name} added to your cart`); }} className="mt-2 w-full rounded-md border px-2 py-2 text-xs font-semibold">Add to cart</button>)}
        </article>;
      })}
    </div>
  </section>;
}
