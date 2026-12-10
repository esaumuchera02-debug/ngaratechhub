import { createServerFn } from "@tanstack/react-start";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const EMPTY = z.object({});
const APPLY = z.object({ code: z.string().trim().regex(/^[A-Za-z0-9]{8}$/) });

export const getMyReferralCode = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    const email = auth.user?.email?.trim().toLowerCase();
    if (authError || !email || !auth.user?.email_confirmed_at) throw new Error("Verify your email to access referrals.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await (supabaseAdmin as any).from("customer_referrals")
      .select("referral_code").eq("referrer_email", email).is("referred_email", null).maybeSingle();
    if (existing.error) throw new Error("Referral details are temporarily unavailable.");
    if (existing.data?.referral_code) return { code: existing.data.referral_code };
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = randomBytes(4).toString("hex").toUpperCase();
      const created = await (supabaseAdmin as any).from("customer_referrals")
        .insert({ referrer_email: email, referral_code: code, status: "available" })
        .select("referral_code").single();
      if (!created.error && created.data) return { code: created.data.referral_code };
      if (created.error?.code === "23505") {
        const raced = await (supabaseAdmin as any).from("customer_referrals")
          .select("referral_code").eq("referrer_email", email).is("referred_email", null).maybeSingle();
        if (raced.data?.referral_code) return { code: raced.data.referral_code };
        continue;
      }
      throw new Error("We couldn't create your referral link. Please try again.");
    }
    throw new Error("We couldn't create your referral link. Please try again.");
  });

export const applyReferralCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => APPLY.parse(input))
  .handler(async ({ context, data }) => {
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    const email = auth.user?.email?.trim().toLowerCase();
    if (authError || !email || !auth.user?.email_confirmed_at) throw new Error("Verify your email before applying a referral.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: referral, error: lookupError } = await (supabaseAdmin as any).from("customer_referrals")
      .select("id,referrer_email,status,created_at").eq("referral_code", data.code.toUpperCase()).is("referred_email", null).maybeSingle();
    if (lookupError) throw new Error("We couldn't verify that referral code.");
    if (!referral || referral.status !== "available") throw new Error("That referral link is invalid or has already been used.");
    const accountCreatedAt = new Date(auth.user.created_at).getTime();
    if (!Number.isFinite(accountCreatedAt) || accountCreatedAt < new Date(referral.created_at).getTime()) {
      throw new Error("Referral links are available to newly created customer accounts only.");
    }
    if (referral.referrer_email.toLowerCase() === email) throw new Error("You cannot use your own referral code.");
    const { data: existing, error: existingError } = await (supabaseAdmin as any).from("customer_referrals")
      .select("id").eq("referred_email", email).maybeSingle();
    if (existingError) throw new Error("We couldn't check your referral status.");
    if (existing) return { applied: false, message: "A referral has already been applied to this account." };
    const { error } = await (supabaseAdmin as any).from("customer_referrals").insert({
      referrer_email: referral.referrer_email,
      referral_code: data.code.toUpperCase(),
      referred_email: email,
      status: "pending",
      attributed_at: new Date().toISOString(),
    });
    if (error?.code === "23505") return { applied: false, message: "A referral has already been applied to this account." };
    if (error) throw new Error("This referral link could not be applied. Please try again.");
    return { applied: true, message: "Referral applied. Your bonus points will be added after your first qualifying paid order of KES 500 or more." };
  });
