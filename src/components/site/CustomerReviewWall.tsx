import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type PublicReview = {
  id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
  products: { name: string } | null;
};

export function CustomerReviewWall() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["homepage-approved-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_reviews")
        .select("id,customer_name,rating,review_text,created_at,products(name)")
        .eq("status", "approved").order("created_at", { ascending: false }).limit(6);
      if (error) throw error;
      return (data ?? []) as unknown as PublicReview[];
    },
    staleTime: 5 * 60 * 1000,
  });
  if (isLoading || data.length === 0) return null;
  return <section className="border-y bg-surface">
    <div className="container-site py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">CUSTOMER FEEDBACK</p><h2 className="display mt-2 text-3xl sm:text-4xl">What customers say</h2><p className="mt-2 text-sm text-muted-foreground">Recent approved reviews from shoppers at Ngara Tech Hub.</p></div>
        <a href="/shop" className="text-sm font-semibold text-primary underline underline-offset-4">Explore the shop</a>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((review) => <article key={review.id} className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-1 text-amber-500" aria-label={review.rating + " out of 5 stars"}>{Array.from({length:5},(_,index)=><Star key={index} className={"h-4 w-4 " + (index < review.rating ? "fill-current" : "")} />)}</div><time className="text-[11px] text-muted-foreground">{new Date(review.created_at).toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric"})}</time></div>
          <p className="mt-3 line-clamp-4 text-sm leading-relaxed">{review.review_text}</p>
          <div className="mt-4 border-t pt-3"><p className="text-sm font-bold">{review.customer_name}</p>{review.products?.name && <p className="mt-0.5 text-xs text-muted-foreground">About {review.products.name}</p>}</div>
        </article>)}
      </div>
    </div>
  </section>;
}
