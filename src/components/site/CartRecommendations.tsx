import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { getFreeDeliveryEligibleSubtotal } from "@/components/site/FreeDeliveryProgress";
import { FREE_NAIROBI_DELIVERY_THRESHOLD_KES } from "@/lib/delivery-rates";
import { getFrequentlyBoughtTogether } from "@/lib/shop-growth.functions";
import { formatKES } from "@/lib/business";
import { productSlug } from "@/lib/products";
import { toast } from "sonner";

type SuggestedProduct = { id: string; name: string; price: number | null; image_url: string | null; compatible_models?: string[] | null; available_colours?: string[] | null };

export function CartRecommendations() {
  const headingId = useId();
  const { items, add } = useCart();
  const productIds = [...new Set(items.map((item) => item.productId).filter((id): id is string => Boolean(id)))];
  const eligibleSubtotal = getFreeDeliveryEligibleSubtotal(items);
  const remainingForFreeDelivery = Math.max(0, FREE_NAIROBI_DELIVERY_THRESHOLD_KES - eligibleSubtotal);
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
      }).slice(0, 3) as SuggestedProduct[];
    },
    staleTime: 5 * 60 * 1000,
  });
  if (!data.length) return null;
  return <section className="mt-6 rounded-xl border bg-card p-4" aria-labelledby={headingId}>
    <h2 id={headingId} className="font-bold">You might also need</h2>
    <p className="mt-1 text-xs text-muted-foreground">{remainingForFreeDelivery > 0 ? `Add relevant accessories to your order — you're ${formatKES(remainingForFreeDelivery)} away from free Nairobi delivery.` : "Your order qualifies for free Nairobi delivery. These accessories may complete your setup."}</p>
    <div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
      {data.map((item) => {
        const needsOptions = Boolean(item.compatible_models?.length || item.available_colours?.length);
        return <article key={item.id} className="w-[min(31vw,8.5rem)] shrink-0 snap-start rounded-xl border bg-background p-2 sm:w-36">
          <div className="relative aspect-square overflow-hidden rounded-md bg-surface">
            <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} aria-label={`View ${item.name}`} className="block h-full w-full">
              {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain" /> : null}
            </Link>
            {item.price != null && (needsOptions
              ? <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} aria-label={`Choose options for ${item.name}`} className="absolute bottom-1.5 right-1.5 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-md"><span aria-hidden="true" className="text-lg leading-none">+</span></Link>
              : <button type="button" onClick={() => { add({ id: item.id, productId: item.id, name: item.name, price: item.price, details: [] }); toast.success(`${item.name} added to your cart`); }} aria-label={`Add ${item.name} to cart`} className="absolute bottom-1.5 right-1.5 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-md"><span aria-hidden="true" className="text-lg leading-none">+</span></button>)}
          </div>
          <Link to="/shop/$productId" params={{ productId: productSlug({ id: item.id, name: item.name }) }} className="block">
            <p className="mt-2 line-clamp-2 text-xs font-semibold">{item.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatKES(item.price)}</p>
          </Link>
        </article>;
      })}
    </div>
  </section>;
}
