import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type Review = { id: string; customer_name: string; rating: number; review_text: string; verified_purchase: boolean; created_at: string };

export function ProductReviews({ productId }: { productId: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [saving, setSaving] = useState(false);
  const reviews = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_reviews").select("id,customer_name,rating,review_text,verified_purchase,created_at").eq("product_id", productId).eq("status", "approved").order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      return (data ?? []) as Review[];
    },
  });
  const average = useMemo(() => reviews.data?.length ? reviews.data.reduce((sum, item) => sum + item.rating, 0) / reviews.data.length : 0, [reviews.data]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("product_reviews").insert({
      product_id: productId,
      customer_name: name.trim(),
      customer_email: email.trim().toLowerCase(),
      rating,
      review_text: reviewText.trim(),
      status: "pending",
      verified_purchase: false,
      order_id: null,
    });
    setSaving(false);
    if (error) { toast.error("We couldn't submit your review. Please try again."); return; }
    setName(""); setEmail(""); setReviewText(""); setRating(5);
    toast.success("Thanks! Your review has been sent for approval.");
  }

  return <section className="mt-14 border-t pt-8" aria-labelledby="product-reviews-title">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 id="product-reviews-title" className="text-2xl font-bold">Customer reviews</h2><p className="mt-1 text-sm text-muted-foreground">Reviews are checked by our team before appearing publicly.</p></div>
      <div className="text-sm"><strong>{reviews.data?.length ?? 0}</strong> reviews{reviews.data?.length ? <span className="ml-2 text-amber-500">★ {average.toFixed(1)} / 5</span> : null}</div>
    </div>
    {reviews.isLoading ? <p className="mt-5 text-sm text-muted-foreground">Loading reviews…</p> : reviews.data?.length ? <ul className="mt-5 grid gap-3 md:grid-cols-2">{reviews.data.map((review) => <li key={review.id} className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{review.customer_name}</strong><span className="text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString("en-KE")}</span></div><div className="mt-1 flex items-center gap-1 text-amber-500" aria-label={review.rating + " out of 5 stars"}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={"h-3.5 w-3.5 " + (i < review.rating ? "fill-current" : "")} />)}</div><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{review.review_text}</p>{review.verified_purchase && <span className="mt-3 inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Verified purchase</span>}</li>)}</ul> : <p className="mt-5 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">No approved reviews yet. Be the first to share your experience.</p>}
    <form onSubmit={submit} className="mt-7 grid max-w-2xl gap-3 rounded-xl border bg-card p-5">
      <h3 className="font-semibold">Write a review</h3>
      <div className="grid gap-3 sm:grid-cols-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" required maxLength={80} /><Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Email address (not shown)" aria-label="Email address" required maxLength={255} /></div>
      <label className="text-sm font-medium">Your rating <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="ml-3 h-9 rounded-md border bg-background px-2">{[5,4,3,2,1].map((value) => <option key={value} value={value}>{value} stars</option>)}</select></label>
      <Textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="What did you think of this product?" required minLength={10} maxLength={1200} rows={4} />
      <p className="text-xs text-muted-foreground">Your email is used for moderation only and is not displayed. Submitting a review does not automatically mark it as a verified purchase.</p>
      <Button type="submit" disabled={saving}>{saving ? "Submitting…" : "Submit review"}</Button>
    </form>
  </section>;
}
