import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { submitProductReview } from "@/lib/product-review.functions";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type Review = { id: string; customer_name: string; rating: number; review_text: string; verified_purchase: boolean; created_at: string };

export function ProductReviews({ productId }: { productId: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [filter, setFilter] = useState<number | null>(null);
  const saveReview = useServerFn(submitProductReview);
  const reviews = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_reviews").select("id,customer_name,rating,review_text,verified_purchase,created_at").eq("product_id", productId).eq("status", "approved").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as Review[];
    },
  });
  const average = useMemo(() => reviews.data?.length ? reviews.data.reduce((sum, item) => sum + item.rating, 0) / reviews.data.length : 0, [reviews.data]);
  const counts = useMemo(() => [5,4,3,2,1].map((value) => ({ value, count: reviews.data?.filter((review) => review.rating === value).length ?? 0 })), [reviews.data]);
  const visibleReviews = useMemo(() => (reviews.data ?? []).filter((review) => filter === null || review.rating === filter), [reviews.data, filter]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ageGuardianConfirmed) { toast.error("Please confirm the adult or parent/guardian declaration."); return; }
    setSaving(true);
    try {
      await saveReview({ data: { productId, name: name.trim(), email: email.trim(), phone: phone.trim(), rating, reviewText: reviewText.trim(), ageGuardianConfirmed: true } });
    } catch {
      setSaving(false);
      toast.error("We couldn't submit your review. Please try again.");
      return;
    }
    setSaving(false);
    setName(""); setEmail(""); setPhone(""); setReviewText(""); setRating(5); setAgeGuardianConfirmed(false); setFormOpen(false);
    toast.success("Thanks! Your review has been sent for approval.");
  }

  return <section id="product-reviews" className="mt-14 scroll-mt-24 border-t pt-8" aria-labelledby="product-reviews-title">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 id="product-reviews-title" className="text-2xl font-bold">Customer reviews</h2><p className="mt-1 text-sm text-muted-foreground">Reviews are checked by our team before appearing publicly.</p></div>
      <div className="text-sm"><strong>{reviews.data?.length ?? 0}</strong> reviews{reviews.data?.length ? <span className="ml-2 text-amber-500">★ {average.toFixed(1)} / 5</span> : null}</div>
    </div>
    {reviews.isLoading ? <p className="mt-5 text-sm text-muted-foreground">Loading reviews…</p> : reviews.data?.length ? <>
      <div className="mt-5 grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[auto_1fr] sm:p-5">
        <div className="min-w-28 text-center"><p className="text-4xl font-extrabold tabular-nums">{average.toFixed(1)}</p><div className="mt-1 flex justify-center text-amber-500">{Array.from({length:5},(_,i)=><Star key={i} className={`h-4 w-4 ${i < Math.round(average) ? "fill-current" : ""}`} />)}</div><p className="mt-1 text-xs text-muted-foreground">Based on {reviews.data.length} reviews</p></div>
        <div className="space-y-2">{counts.map(({value,count})=><button key={value} type="button" onClick={()=>setFilter(filter===value?null:value)} className={`flex w-full items-center gap-2 rounded px-1 py-0.5 text-xs ${filter===value?"bg-primary/10": "hover:bg-muted"}`}><span className="w-8 text-left">{value} ★</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-amber-400" style={{width:`${reviews.data!.length ? count/reviews.data!.length*100 : 0}%`}} /></span><span className="w-6 text-right tabular-nums">{count}</span></button>)}</div>
      </div>
      {filter !== null && <button type="button" onClick={()=>setFilter(null)} className="mt-3 text-xs font-semibold text-primary underline">Clear {filter}-star filter</button>}
      <ul className="mt-5 grid gap-3 md:grid-cols-2">{visibleReviews.map((review) => <li key={review.id} className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{review.customer_name}</strong><span className="text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString("en-KE")}</span></div><div className="mt-1 flex items-center gap-1 text-amber-500" aria-label={review.rating + " out of 5 stars"}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={"h-3.5 w-3.5 " + (i < review.rating ? "fill-current" : "")} />)}</div><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{review.review_text}</p>{review.verified_purchase && <span className="mt-3 inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Verified buyer</span>}</li>)}</ul>
      {!visibleReviews.length && <p className="mt-4 text-sm text-muted-foreground">No reviews at this rating yet.</p>}
    </> : <div className="mt-5 rounded-xl border border-dashed bg-muted/30 p-5"><p className="font-semibold">No reviews yet.</p><p className="mt-1 text-sm text-muted-foreground">Used this item? Help fellow students and locals in Ngara choose the right gear by sharing your experience.</p><Button type="button" variant="outline" className="mt-3" onClick={()=>setFormOpen(true)}>Write the first review</Button></div>}
    <div className="mt-6">
      <Button type="button" variant="outline" onClick={()=>setFormOpen(!formOpen)}>{formOpen ? <><ChevronUp className="mr-2 h-4 w-4"/>Close review form</> : <><ChevronDown className="mr-2 h-4 w-4"/>Write a review</>}</Button>
      {formOpen && <form onSubmit={submit} className="mt-4 grid max-w-2xl gap-3 rounded-xl border bg-card p-5">
        <h3 className="font-semibold">Share your experience</h3>
        <div className="grid gap-3 sm:grid-cols-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" required maxLength={80} /><Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Email address (not shown)" aria-label="Email address" required maxLength={255} /><Input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="Phone number (optional, for order matching)" aria-label="Phone number (optional)" maxLength={20} /></div>
        <fieldset><legend className="text-sm font-medium">Your rating</legend><div className="mt-2 flex items-center gap-2" role="radiogroup" aria-label="Choose a star rating">{[1,2,3,4,5].map((value)=><button key={value} type="button" role="radio" aria-checked={rating===value} aria-label={`${value} stars`} onClick={()=>setRating(value)} className="rounded p-1 text-amber-500 focus-visible:outline-2 focus-visible:outline-ring"><Star className={`h-8 w-8 ${value<=rating?"fill-current":"opacity-35"}`} /></button>)}</div></fieldset>
        <Textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="What did you think of this product?" required minLength={10} maxLength={1200} rows={4} />
        <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this review and consenting to the processing needed to moderate it.</span></label>
        <p className="text-xs text-muted-foreground">Your email and optional phone number are used for moderation and order matching only; neither is displayed publicly.</p>
        <Button type="submit" disabled={saving}>{saving ? "Submitting…" : "Submit review"}</Button>
      </form>}
    </div>
  </section>;
}
