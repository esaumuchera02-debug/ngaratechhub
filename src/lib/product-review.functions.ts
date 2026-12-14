import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const reviewInput = z.object({
  productId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(20).optional().default(""),
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().trim().min(10).max(1200),
  ageGuardianConfirmed: z.literal(true),
});

export const submitProductReview = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => reviewInput.parse(input))
  .handler(async ({ data }) => {
    const { createHmac } = await import("node:crypto");
    const email = data.email.toLowerCase();
    const rateLimitSecret = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";\n    if (!rateLimitSecret) throw new Error("Review submission is temporarily unavailable.");\n    const emailHash = createHmac("sha256", rateLimitSecret).update(email).digest("hex");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: allowed, error: rateError } = await (supabaseAdmin as any).rpc("consume_public_rate_limit", {
      p_scope: "product-review-submit", p_key_hash: emailHash, p_limit: 5, p_window_seconds: 3600,
    });
    if (rateError || !allowed) throw new Error("Too many review submissions. Please try again later.");
    const { data: review, error } = await (supabaseAdmin as any).from("product_reviews").insert({
      product_id: data.productId,
      age_guardian_confirmed_at: new Date().toISOString(),
      customer_name: data.name,
      customer_email: email,
      customer_phone: data.phone.trim() || null,
      rating: data.rating,
      review_text: data.reviewText,
      status: "pending",
      verified_purchase: false,
      order_id: null,
    }).select("id").single();
    if (error || !review) throw new Error("We could not submit your review. Please try again.");
    const { data: verified, error: verifyError } = await (supabaseAdmin as any).rpc("verify_product_review_purchase", { p_review_id: review.id });
    if (verifyError) console.error("[REVIEWS] Purchase verification unavailable", { reviewId: review.id, code: verifyError.code });
    return { submitted: true, verifiedPurchase: verified === true };
  });
