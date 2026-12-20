import { createServerFn } from "@tanstack/react-start";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";

const EMPTY = z.object({});
const APPLY = z.object({ code: z.string().trim().regex(/^[A-Za-z0-9]{8}$/) });

async function getVerifiedReferralIdentity(context: any) {
  const { data: auth, error } = await context.supabase.auth.getUser();
  const user = auth?.user;
  const email = user?.email?.trim().toLowerCase() ?? null;
  const verifiedEmail = email && user?.email_confirmed_at ? email : null;
  let phone: string | null = null;
  if (user) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: manualVerification, error: manualVerificationError } = await (supabaseAdmin as any)
      .from("customer_phone_verifications")
      .select("phone")
      .eq("user_id", user.id)
      .eq("status", "verified")
      .order("verified_at", { ascending: false })
      .limit(1).maybeSingle();
    if (!manualVerificationError && manualVerification?.phone) {
      try { phone = normalizeKenyanPhone(manualVerification.phone); } catch { phone = null; }
    } else if (user.phone && user.phone_confirmed_at) {
      try { phone = normalizeKenyanPhone(user.phone); } catch { phone = null; }
    }
  }
  if (error || !user || !phone) {
    throw new Error("Verify your Kenyan mobile number through your Ngara Tech Hub account to access referrals.");
  }
  return { user, email: verifiedEmail, phone };
}

export const getMyReferralCode = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    const identity = await getVerifiedReferralIdentity(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const referrals = supabaseAdmin as any;
    const existing = await referrals.from("customer_referrals")
      .select("referral_code")
      .eq("referrer_phone", identity.phone)
      .eq("status", "available")
      .is("referred_phone", null)
      .is("referred_email", null)
      // Older deployments may contain duplicate seed rows from before the
      // phone-first unique index was applied. Pick the oldest stable code.
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (existing.error) {
      console.error("[CUSTOMER REFERRALS] Existing phone seed lookup failed", {
        code: existing.error.code, message: existing.error.message,
      });
      throw new Error("Referral details are temporarily unavailable. Please retry.");
    }
    if (existing.data?.referral_code) return { code: existing.data.referral_code };

    // Reuse an older email-based seed code where the verified account email
    // matches, attaching its verified phone instead of creating a duplicate.
    if (identity.email) {
      const legacy = await referrals.from("customer_referrals")
        .select("id,referral_code")
        .eq("referrer_email", identity.email)
        .eq("status", "available")
        .is("referred_email", null).is("referred_phone", null)
        .order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (legacy.error) {
        console.error("[CUSTOMER REFERRALS] Legacy email seed lookup failed", {
          code: legacy.error.code, message: legacy.error.message,
        });
        throw new Error("Referral details are temporarily unavailable. Please retry.");
      }
      if (legacy.data?.referral_code) {
        const linked = await referrals.from("customer_referrals")
          .update({ referrer_phone: identity.phone })
          .eq("id", legacy.data.id).is("referrer_phone", null);
        if (linked.error) throw new Error("We couldn't link your verified phone to your referral code.");
        return { code: legacy.data.referral_code };
      }
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const code = randomBytes(4).toString("hex").toUpperCase();
      const created = await referrals.from("customer_referrals")
        .insert({
          referrer_email: identity.email,
          referrer_phone: identity.phone,
          referral_code: code,
          status: "available",
        })
        .select("referral_code").single();
      if (!created.error && created.data) return { code: created.data.referral_code };
      if (created.error?.code === "23505") {
        const raced = await referrals.from("customer_referrals")
          .select("referral_code").eq("referrer_phone", identity.phone)
          .is("referred_phone", null).is("referred_email", null)
          .order("created_at", { ascending: true }).limit(1).maybeSingle();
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
    const identity = await getVerifiedReferralIdentity(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const referrals = supabaseAdmin as any;
    const { data: referral, error: lookupError } = await referrals.from("customer_referrals")
      .select("id,referrer_email,referrer_phone,status,created_at")
      .eq("referral_code", data.code.toUpperCase())
      .is("referred_email", null).is("referred_phone", null).maybeSingle();
    if (lookupError) throw new Error("We couldn't verify that referral code.");
    if (!referral || referral.status !== "available") throw new Error("That referral link is invalid or has already been used.");

    const accountCreatedAt = new Date(identity.user.created_at).getTime();
    if (!Number.isFinite(accountCreatedAt) || accountCreatedAt < new Date(referral.created_at).getTime()) {
      throw new Error("Referral links are available to newly created customer accounts only.");
    }
    const referrerPhone = referral.referrer_phone
      ? normalizeKenyanPhone(referral.referrer_phone)
      : null;
    if (referrerPhone && referrerPhone === identity.phone) {
      throw new Error("You cannot use your own referral code.");
    }
    if (!referrerPhone && identity.email && referral.referrer_email?.toLowerCase() === identity.email) {
      throw new Error("You cannot use your own referral code.");
    }

    const { data: existingByPhone, error: phoneError } = await referrals.from("customer_referrals")
      .select("id").eq("referred_phone", identity.phone).maybeSingle();
    if (phoneError) throw new Error("We couldn't check your referral status.");
    if (existingByPhone) return { applied: false, message: "A referral has already been applied to this account." };

    // Preserve an older email-attributed referral rather than allowing a second
    // attribution when that customer later verifies a phone number.
    if (identity.email) {
      const { data: existingByEmail, error: emailError } = await referrals.from("customer_referrals")
        .select("id,referred_phone").eq("referred_email", identity.email).maybeSingle();
      if (emailError) throw new Error("We couldn't check your referral status.");
      if (existingByEmail) {
        if (!existingByEmail.referred_phone) {
          const linked = await referrals.from("customer_referrals")
            .update({ referred_phone: identity.phone })
            .eq("id", existingByEmail.id).is("referred_phone", null);
          if (linked.error) throw new Error("We couldn't link your verified phone to the existing referral.");
        }
        return { applied: false, message: "A referral has already been applied to this account." };
      }
    }

    const { error } = await referrals.from("customer_referrals").insert({
      referrer_email: referral.referrer_email,
      referrer_phone: referrerPhone,
      referred_email: identity.email,
      referred_phone: identity.phone,
      referral_code: data.code.toUpperCase(),
      status: "pending",
      attributed_at: new Date().toISOString(),
    });
    if (error?.code === "23505") return { applied: false, message: "A referral has already been applied to this account." };
    if (error) throw new Error("This referral link could not be applied. Please try again.");
    return {
      applied: true,
      message: "Referral applied. After your first qualifying paid order of KES 500 or more, you'll receive 50 points and your referrer will receive 100 points.",
    };
  });
