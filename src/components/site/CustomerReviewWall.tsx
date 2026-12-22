import { queryOptions, useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { productsQuery } from "@/lib/products";

type PublicReview = {
  id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
  product_id: string | null;
};

export const homepageReviewsQuery = queryOptions({
    queryKey: ["homepage-approved-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_reviews")
        .select("id,customer_name,rating,review_text,created_at,product_id")
        .eq("status", "approved").order("created_at", { ascending: false }).limit(6);
      if (error) throw error;
      return (data ?? []) as unknown as PublicReview[];
    },
    staleTime: 5 * 60 * 1000,
});

export function CustomerReviewWall() {
  const { data = [], isLoading } = useQuery(homepageReviewsQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const productName = (id: string | null) => (id ? products.find((p) => p.id === id)?.name : undefined);
  if (isLoading) return <section className="below-fold-content min-h-[420px] border-y bg-surface" aria-label="Customer reviews loading" aria-busy="true"><div className="container-site py-12 md:py-16"><div className="h-3 w-36 animate-pulse rounded bg-muted" /><div className="mt-3 h-9 w-64 max-w-full animate-pulse rounded bg-muted" /><div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-xl border bg-card" />)}</div></div></section>;
  return <section className="below-fold-content min-h-[420px] border-y bg-surface">
    <div className="container-site py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">CUSTOMER FEEDBACK</p><h2 className="display mt-2 text-3xl sm:text-4xl">What customers say</h2><p className="mt-2 text-sm text-muted-foreground">Recent approved reviews from shoppers at Ngara Tech Hub.</p></div>
        <a href="/shop" className="text-sm font-semibold text-primary underline underline-offset-4">Explore the shop</a>
      </div>
      {data.length === 0 ? <p className="mt-7 rounded-xl border bg-card p-5 text-sm text-muted-foreground">Customer reviews will appear here as they are approved.</p> : <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((review) => <article key={review.id} className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-1 text-amber-500" aria-label={review.rating + " out of 5 stars"}>{Array.from({length:5},(_,index)=><Star key={index} className={"h-4 w-4 " + (index < review.rating ? "fill-current" : "")} />)}</div><time className="text-[11px] text-muted-foreground">{new Date(review.created_at).toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric"})}</time></div>
          <p className="mt-3 line-clamp-4 text-sm leading-relaxed">{review.review_text}</p>
          <div className="mt-4 border-t pt-3"><p className="text-sm font-bold">{review.customer_name}</p>{productName(review.product_id) && <p className="mt-0.5 text-xs text-muted-foreground">About {productName(review.product_id)}</p>}</div>
        </article>)}
      </div>}
    </div>
  </section>;
}
