import { createServerFn } from "@tanstack/react-start";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";

const REQUEST = z.object({ phone: z.string().trim().min(9).max(20) });
const CONFIRM = z.object({
  requestId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
  senderPhone: z.string().trim().min(9).max(20),
});
const EMPTY = z.object({});

function codeDigest(code: string) {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Phone verification is not configured.");
  return createHmac("sha256", secret).update("ngara-whatsapp-phone-verification:").update(code).digest("hex");
}

function safeDigestEqual(a: string, b: string) {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

async function requireAdmin(context: any) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId, _role: "admin",
  });
  if (error || !isAdmin) throw new Error("You don't have permission to manage phone verifications.");
}

export const requestWhatsAppPhoneVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => REQUEST.parse(input))
  .handler(async ({ context, data }) => {
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    const user = auth?.user;
    if (authError || !user) throw new Error("Please sign in again before verifying your number.");
    let phone: string;
    try { phone = normalizeKenyanPhone(data.phone); }
    catch { throw new Error("Enter a valid Kenyan mobile number, such as 0712 345 678."); }

    if (user.phone && user.phone_confirmed_at) {
      try {
        if (normalizeKenyanPhone(user.phone) === phone) return { alreadyVerified: true, phone };
      } catch { /* The customer may be changing an older or non-Kenyan auth phone. */ }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await db.from("customer_phone_verifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .gte("created_at", since);
    if (countError) throw new Error("We couldn't check your recent verification requests. Please try again.");
    if ((count ?? 0) >= 5) throw new Error("You've reached the daily verification request limit. Please try again tomorrow.");

    const { data: existing, error: existingError } = await db.from("customer_phone_verifications")
      .select("id,phone,status,expires_at")
      .eq("user_id", context.userId)
      .eq("status", "verified")
      .order("verified_at", { ascending: false })
      .limit(1).maybeSingle();
    if (existingError) throw new Error("We couldn't check your verified mobile number. Please try again.");
    if (existing?.phone === phone) return { alreadyVerified: true, phone };
    const { data: phoneOwner, error: phoneOwnerError } = await db.from("customer_phone_verifications")
      .select("user_id").eq("phone", phone).eq("status", "verified").limit(1).maybeSingle();
    if (phoneOwnerError) throw new Error("We couldn't check whether this number is already linked to another account.");
    if (phoneOwner && phoneOwner.user_id !== context.userId) {
      throw new Error("This mobile number is already verified on another customer account. Please contact the shop for an account review.");
    }

    await db.from("customer_phone_verifications")
      .update({ status: "expired" })
      .eq("user_id", context.userId)
      .eq("status", "pending");

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const { data: created, error: insertError } = await db.from("customer_phone_verifications")
      .insert({
        user_id: context.userId,
        phone,
        verification_code_hash: codeDigest(code),
        status: "pending",
        expires_at: expiresAt,
      })
      .select("id").single();
    if (insertError || !created) throw new Error("We couldn't create your verification request. Please try again.");
    return { alreadyVerified: false, requestId: created.id, phone, code, expiresAt };
  });

export const getMyWhatsAppPhoneVerification = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("customer_phone_verifications")
      .select("id,phone,status,expires_at,verified_at")
      .eq("user_id", context.userId)
      .in("status", ["pending", "verified"])
      .order("created_at", { ascending: false })
      .limit(1).maybeSingle();
    if (error) throw new Error("We couldn't load your mobile verification status.");
    if (data?.status === "pending" && new Date(data.expires_at).getTime() <= Date.now()) {
      await (supabaseAdmin as any).from("customer_phone_verifications")
        .update({ status: "expired" }).eq("id", data.id).eq("status", "pending");
      return { ...data, status: "expired" };
    }
    return data ?? null;
  });

export const getAdminPendingPhoneVerifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("customer_phone_verifications")
      .select("id,user_id,phone,created_at,expires_at")
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) throw new Error("Pending phone verifications could not be loaded.");
    return data ?? [];
  });

export const confirmWhatsAppPhoneVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => CONFIRM.parse(input))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    let senderPhone: string;
    try { senderPhone = normalizeKenyanPhone(data.senderPhone); }
    catch { throw new Error("Enter the WhatsApp sender's valid Kenyan number."); }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: request, error: lookupError } = await db.from("customer_phone_verifications")
      .select("id,user_id,phone,verification_code_hash,expires_at,status")
      .eq("id", data.requestId).maybeSingle();
    if (lookupError || !request || request.status !== "pending") throw new Error("This verification request is no longer pending.");
    if (new Date(request.expires_at).getTime() <= Date.now()) {
      await db.from("customer_phone_verifications").update({ status: "expired" }).eq("id", request.id).eq("status", "pending");
      throw new Error("This code has expired. Ask the customer to request a new one.");
    }
    if (senderPhone !== request.phone) throw new Error("The WhatsApp sender's number does not match the number on the request.");
    if (!safeDigestEqual(codeDigest(data.code), request.verification_code_hash)) throw new Error("The code does not match this request.");

    const { data: existingOwner, error: ownerError } = await db.from("customer_phone_verifications")
      .select("user_id").eq("phone", request.phone).eq("status", "verified").limit(1).maybeSingle();
    if (ownerError) throw new Error("We couldn't check whether this number is already linked to another account.");
    if (existingOwner && existingOwner.user_id !== request.user_id) {
      throw new Error("This mobile number is already verified on another customer account. Please escalate for a manual account review.");
    }

    const { data: updated, error: updateError } = await db.from("customer_phone_verifications")
      .update({ status: "verified", verified_at: new Date().toISOString(), verified_by: context.userId, sender_phone: senderPhone })
      .eq("id", request.id).eq("status", "pending").gt("expires_at", new Date().toISOString())
      .select("id").maybeSingle();
    if (updateError?.code === "23505") throw new Error("This mobile number has just been verified on another account. Please review before proceeding.");
    if (updateError || !updated) throw new Error("This request has already been processed. Refresh the pending list.");
    await db.from("customer_phone_verifications")
      .update({ status: "expired" })
      .eq("user_id", request.user_id)
      .eq("status", "verified")
      .neq("id", request.id);
    return { success: true, phone: request.phone, userId: request.user_id };
  });
